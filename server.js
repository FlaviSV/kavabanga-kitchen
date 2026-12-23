import Fastify from "fastify";
import cookie from "@fastify/cookie";
import limit from "@fastify/rate-limit";
import serve from "@fastify/static";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { connect } from "./db.js";
import { check, valid, str, id, sha } from "./common.js";
import { commerce } from "./orders.js";
import { production, startedOrderTask } from "./production.js";
import { state } from "./state.js";
import { sheet } from "./excel.js";
import { startTelegramDelivery, telegramCommand } from "./telegram-delivery.js";
import { finance } from "./finance.js";
import { menuPages, viewFields } from "./interface.js";
import { draftCommand } from "./drafts.js";
import { startIikoAttendance } from "./iiko-attendance.js";
import { broadcastCommand, startCafeBroadcast } from "./cafe-broadcast.js";
const cookLifetime = 30 * 24 * 60 * 60;
export async function build(db, { staticDir = "dist" } = {}) {
  const app = Fastify({ bodyLimit: 12 * 1024 * 1024 });
  await app.register(cookie);
  await app.register(limit, { max: 240, timeWindow: 60000 });
  app.addHook("onRequest", async (req, res) => {
    res
      .header("Cache-Control", "no-store")
      .header("X-Content-Type-Options", "nosniff")
      .header(
        "Content-Security-Policy",
        "default-src 'self'; script-src 'self' https://telegram.org/js/telegram-web-app.js; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'",
      );
  });
  app.setErrorHandler((e, req, res) => {
    let code =
      e instanceof z.ZodError
        ? 400
        : (e.statusCode ?? (/^2[23]/.test(e.code) ? 409 : 500));
    if (code === 500)
      console.error("API", req.params?.action, e.code ?? e.name);
    res.code(code).send({
      error:
        code === 429
          ? "Слишком много запросов"
          : e.statusCode && code < 500
            ? e.message
            : code === 500
              ? "Ошибка сервера"
              : "Проверьте поля и отсутствие дубликатов",
    });
  });
  if (existsSync(staticDir))
    await app.register(serve, { root: resolve(staticDir) });
  app.get("/healthz", async (_req, reply) => {
    try {
      await db.tx((q) => q("select 1"));
      return { ok: true };
    } catch {
      return reply.code(503).send({ ok: false });
    }
  });
  async function session(req, q) {
    const [user] = await q(
      "select id,name,admin from users join sessions on uid=id where token=$1 and active and expires>now()",
      sha(req.cookies.sid ?? ""),
    );
    check(user, "Войдите в систему", 401);
    return user;
  }
  const secureCookie = (req) =>
    process.env.NODE_ENV === "production" ||
    req.headers["x-forwarded-proto"] === "https" ||
    req.hostname.endsWith(".trycloudflare.com");
  function setSessionCookie(req, res, sid, expires) {
    const secure = secureCookie(req);
    res.setCookie("sid", sid, {
      httpOnly: true,
      secure,
      sameSite: secure ? "none" : "strict",
      path: "/",
      ...(expires ? { expires } : {}),
    });
  }
  async function signIn(req, res, q, uid, expires, device = null) {
    const sid = randomBytes(32).toString("hex");
    await q(
      "insert into sessions(token,uid,expires,remembered,device) values($1,$2,coalesce($3,now()+interval '12 hours'),$4,$5)",
      sha(sid),
      uid,
      expires,
      !!expires,
      device,
    );
    setSessionCookie(req, res, sid, expires);
  }
  app.get("/media/:id", async (req, res) =>
    db.tx(async (q) => {
      const user = await session(req, q);
      const [file] = await q(
        `select mime,data from media m where m.id=$1 and ($2 or exists(select 1 from tasks t join plans using(day) where (approved or fin is not null or (${startedOrderTask})) and not canceled and uid=$3 and t.id=m.task) or (m.kind='Весы' and exists(select from tasks t join order_items i on i.id=t.line join production_orders o on o.id=i.oid where t.id=m.task and t.fin is not null and t.category=1 and not t.canceled and i.active and not o.archived)) or exists(select 1 from order_items i join production_orders o on o.id=i.oid where i.id=m.line and i.active and not o.archived))`,
        id.parse(req.params.id),
        user.admin,
        user.id,
      );
      check(file);
      res.type(file.mime);
      return Buffer.from(file.data);
    }),
  );
  app.get("/product-photo/:rev", async (req, res) =>
    db.tx(async (q) => {
      const { admin } = await session(req, q);
      const [photo] = await q(
        `select p.mime,p.data from catalog_photos p join catalog c on c.id=p.item
         where p.rev=$1 and ($2 or c.active or exists(
           select 1 from order_items i join production_orders o on o.id=i.oid
           where i.item=c.id and i.kind='Продукт' and i.active))`,
        z.uuid().parse(req.params.rev),
        admin,
      );
      check(photo, "Фото не найдено", 404);
      return res.type(photo.mime).send(Buffer.from(photo.data));
    }),
  );
  app.get("/draft-photo/:draft/:token", async (req, res) =>
    db.tx(async (q) => {
      const { id: owner, admin } = await session(req, q);
      check(admin);
      const [photo] = await q(
        `select p.mime,p.data from order_draft_photos p join order_drafts d on d.id=p.draft and d.owner=p.owner
         where p.draft=$1 and p.owner=$2 and p.token=$3`,
        z.uuid().parse(req.params.draft),
        owner,
        z.uuid().parse(req.params.token),
      );
      check(photo, "Фото черновика не найдено", 404);
      return res.type(photo.mime).send(Buffer.from(photo.data));
    }),
  );
  async function handler(req, res) {
    check(
      req.headers["x-kitchen"] === "1" &&
        req.headers["content-type"]?.startsWith("application/json"),
    );
    const a = req.params.action,
      b = z.record(z.string(), z.unknown()).parse(req.body);
    return db.tx(async (q) => {
      if (a === "telegram") check(false, "Используйте логин и пароль");
      if (a === "resumeCook") {
        check(secureCookie(req));
        const key = sha(
          z
            .string()
            .regex(/^[a-f0-9]{64}$/)
            .parse(b.key),
        );
        const [device] = await q(
          "select d.uid,d.expires from cook_devices d join users u on u.id=d.uid where token=$1 and d.expires>now() and u.active and not u.admin",
          key,
        );
        check(device, "Войдите в систему", 401);
        await signIn(req, res, q, device.uid, new Date(device.expires), key);
        return { ok: true };
      }
      if (a === "login") {
        const login = str.parse(b.login);
        const [account] = await q(
          "select id,hash,admin from users where active and login=$1 union all select null::int,hash,false from team_login where login=$1",
          login,
        );
        check(
          account &&
            (await bcrypt.compare(
              z
                .string()
                .max(72)
                .refine((x) => Buffer.byteLength(x) <= 72)
                .parse(b.password),
              account.hash,
            )),
          "Неверный логин или пароль",
        );
        let user = account;
        if (!account.id) {
          const profiles = await q(
            "select id,name from users where active and not admin order by name",
          );
          valid(profiles.length, "Руководителю нужно добавить кондитера");
          if (!b.profile) return { profiles };
          user = profiles.find((x) => x.id === id.parse(b.profile));
          check(user);
        }
        const expires = user.admin
          ? null
          : new Date(Date.now() + cookLifetime * 1000);
        let deviceKey;
        if (expires) {
          await q(
            "delete from cook_devices where uid=$1 and expires<=now()",
            user.id,
          );
          await q(
            "delete from sessions where uid=$1 and expires<=now()",
            user.id,
          );
          if (b.rememberDevice === true && secureCookie(req)) {
            deviceKey = randomBytes(32).toString("hex");
            await q(
              "insert into cook_devices(token,uid,expires) values($1,$2,$3)",
              sha(deviceKey),
              user.id,
              expires,
            );
          }
        }
        await signIn(
          req,
          res,
          q,
          user.id,
          expires,
          deviceKey ? sha(deviceKey) : null,
        );
        await q(
          "insert into audit(actor,action) values($1,$2)",
          user.id,
          account.id ? a : "team_login",
        );
        return { ok: true, deviceKey };
      }
      const user = await session(req, q),
        u = user.id;
      if (a === "logout") {
        await q(
          "delete from cook_devices where token=(select device from sessions where token=$1)",
          sha(req.cookies.sid),
        );
        await q("delete from sessions where token=$1", sha(req.cookies.sid));
        res.clearCookie("sid", { path: "/" });
        return { ok: true };
      }
      if (a === "state") {
        if (!user.admin) {
          const expires = new Date(Date.now() + cookLifetime * 1000);
          const [old] = await q(
            "update sessions set expires=$2,remembered=true where token=$1 and not remembered returning uid",
            sha(req.cookies.sid),
            expires,
          );
          if (old) setSessionCookie(req, res, req.cookies.sid, expires);
        }
        return state(q, user);
      }
      if (a === "viewPreferences") {
        const { page, options } = z
          .object({
            page: z.number().int(),
            options: z.record(z.string(), z.unknown()),
          })
          .parse(b);
        check(menuPages(user.admin).includes(page));
        const fields = viewFields(page, user.admin);
        for (const [key, value] of Object.entries(options)) {
          valid(Object.hasOwn(fields, key), "Неизвестный параметр раздела");
          const field = fields[key];
          valid(
            field.options
              ? field.options.some(([option]) => option === value)
              : typeof value === "boolean",
            "Недопустимое значение настройки",
          );
        }
        await q(
          "insert into view_preferences(uid,page,options) values($1,$2,$3) on conflict(uid,page) do update set options=excluded.options",
          u,
          page,
          JSON.stringify(options),
        );
        return { message: "Вид раздела сохранён" };
      }
      if (a === "readOrderNotices") {
        check(!user.admin);
        const [latest] = await q(
          "select at::text as at from order_announcements where oid=$1",
          id.parse(b.id),
        );
        if (latest)
          await q(
            "insert into order_notice_reads(uid,through) values($1,$2) on conflict(uid) do update set through=greatest(order_notice_reads.through,excluded.through)",
            u,
            latest.at,
          );
        return { ok: true };
      }
      if (a === "acknowledgeOrder") {
        check(!user.admin);
        const [order] = await q(
          "select id,revision from production_orders where id=$1",
          id.parse(b.id),
        );
        valid(order, "Заказ недоступен цеху");
        valid(
          order.revision === id.parse(b.revision),
          "Заказ изменился. Обновите карточку и проверьте данные.",
        );
        await q(
          "insert into order_acknowledgements(oid,revision,uid) values($1,$2,$3) on conflict do nothing",
          order.id,
          order.revision,
          u,
        );
        return { ok: true };
      }
      check(
        user.admin ||
          [
            "start",
            "finish",
            "missTask",
            "restoreTask",
            "saveDocument",
            "cakeDone",
            "startOrderItem",
            "withdrawInvoice",
            "reopenOrderItem",
            "invoice",
            "upload",
          ].includes(a),
      );
      let result;
      if (
        [
          "orderDraft",
          "saveOrderDraft",
          "orderDraftPhoto",
          "deleteOrderDraft",
        ].includes(a)
      )
        return draftCommand(q, u, a, b);
      if (a === "profitLoss") return finance(a, b, q, u);
      if (["telegramConfig", "reportCopy", "reportSend"].includes(a))
        return telegramCommand(q, a, b);
      if (
        [
          "broadcastState",
          "broadcastSave",
          "broadcastChat",
          "broadcastCheck",
          "broadcastHistory",
          "broadcastPreview",
          "broadcastPlan",
          "broadcastRun",
          "broadcastPick",
          "broadcastTest",
        ].includes(a)
      )
        return broadcastCommand(q, a, b);
      if (["expense", "expenseVoid"].includes(a))
        result = await finance(a, b, q, u);
      else if (a === "team") {
        const login = str.max(64).parse(b.login);
        valid(
          !(await q("select id from users where login=$1", login)).length,
          "Этот логин занят",
        );
        const pass = z
          .string()
          .min(12)
          .refine((x) => Buffer.byteLength(x) <= 72)
          .parse(b.password);
        for (const admin of await q("select hash from users where admin"))
          valid(
            !(await bcrypt.compare(pass, admin.hash)),
            "Выберите пароль, отличный от пароля руководителя",
          );
        await q(
          "insert into team_login(login,hash) values($1,$2) on conflict(singleton) do update set login=excluded.login,hash=excluded.hash",
          login,
          await bcrypt.hash(pass, 11),
        );
        await q(
          "delete from sessions where uid in (select id from users where not admin)",
        );
        await q("delete from cook_devices");
      } else if (a === "staff") {
        if (!b.id)
          valid(
            !(
              await q(
                "select login from team_login where login=$1",
                str.parse(b.login),
              )
            ).length,
            "Логин занят",
          );
        const tg = null;
        let hash = null;
        if (b.password) {
          valid(
            str.min(12).parse(b.password) &&
              Buffer.byteLength(b.password) <= 72,
          );
          for (const other of await q("select hash from users where admin"))
            valid(
              !(await bcrypt.compare(b.password, other.hash)),
              "Выберите другой пароль",
            );
          hash = await bcrypt.hash(b.password, 11);
        }
        if (b.id) {
          valid(id.parse(b.id) !== u || b.active === true);
          if (hash)
            valid(
              !(await q("select id from users where admin and id=$1", b.id))
                .length,
            );
          await q(
            "update users set tg=$2,active=$3,hash=coalesce($4,hash) where id=$1",
            b.id,
            tg,
            z.boolean().parse(b.active),
            hash,
          );
          await q("delete from sessions where uid=$1", b.id);
          await q("delete from cook_devices where uid=$1", b.id);
        } else {
          valid(hash);
          await q(
            "insert into users(login,name,hash,tg) values($1,$2,$3,$4)",
            str.parse(b.login),
            str.parse(b.name),
            hash,
            tg,
          );
        }
      } else if (["preview", "import", "export"].includes(a)) {
        result = await sheet(a, b, q, u);
        if (a === "export")
          res.type(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          );
        if (a === "preview") return result;
      } else if (
        [
          "search",
          "guest",
          "guestList",
          "guestUpdate",
          "orderGuestMatches",
          "orderContact",
          "orderPickupTime",
          "card",
          "birthdays",
          "settings",
          "adjust",
          "order",
          "archive",
          "restoreOrder",
          "pay",
          "quote",
          "redeem",
        ].includes(a)
      ) {
        result = await commerce(a, b, q, u);
        if (
          [
            "search",
            "card",
            "birthdays",
            "guestList",
            "orderGuestMatches",
          ].includes(a)
        )
          return result;
      } else result = await production(a, b, q, user);
      const { password, data, ...details } = b;
      await q(
        "insert into audit(actor,action,details) values($1,$2,$3)",
        u,
        a,
        JSON.stringify({
          ...details,
          result: Buffer.isBuffer(result) ? undefined : result,
        }),
      );
      return result ?? { ok: true };
    });
  }
  app.post(
    "/api/:action",
    {
      config: {
        rateLimit: {
          max: (req) =>
            ["login", "telegram", "resumeCook"].includes(req.params.action)
              ? 12
              : 240,
          keyGenerator: (req) => req.ip + ":" + req.params.action,
          timeWindow: 60000,
        },
      },
    },
    handler,
  );
  return app;
}
if (import.meta.main) {
  const db = await connect();
  const app = await build(db);
  startTelegramDelivery(db, process.env.TELEGRAM_BOT_TOKEN);
  console.log(
    await app.listen({
      port: Number(process.env.PORT || 3000),
      host: process.env.HOST || "127.0.0.1",
    }),
  );
  startIikoAttendance(db);
  startCafeBroadcast(db, process.env.TELEGRAM_BOT_TOKEN);
}
