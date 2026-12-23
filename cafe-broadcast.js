import { z } from "zod";
import { check, day, id, sha, valid } from "./common.js";
import { validTelegramToken } from "./telegram-delivery.js";
import {
  broadcastFields,
  broadcastParts,
  broadcastSample,
  defaultBroadcast,
  orderPayment,
  renderBroadcast,
} from "./cafe-broadcast-template.js";

const cafeNames = [
  "франко",
  "симферополь франко",
  "пушкина",
  "саки",
  "евпатория",
  "бахчисарай",
  "ак-мечеть",
];
const chatId = z
  .string()
  .trim()
  .regex(/^-?[1-9]\d{0,15}$/);
const template = z.object({
  enabled: z.boolean(),
  time: z.iso.time({ precision: -1 }),
  summary: z.boolean(),
  format: z.enum(["short", "custom"]).optional(),
  paymentInstructions: z.string().trim().max(300).optional(),
  photos: z.boolean(),
  hideEmpty: z.boolean(),
  boldLabels: z.boolean(),
  testChat: chatId.or(z.literal("")),
  title: z.string().trim().max(120),
  intro: z.string().trim().max(1000),
  outro: z.string().trim().max(1000),
  fields: z
    .array(
      z.object({
        key: z.enum(Object.keys(broadcastFields)),
        label: z.string().trim().max(45),
        enabled: z.boolean(),
      }),
    )
    .length(Object.keys(broadcastFields).length)
    .refine((rows) => new Set(rows.map((row) => row.key)).size === rows.length),
});

export async function broadcastConfig(q) {
  const [settings] = await q(
    "select config from cafe_broadcast_settings where id=1",
  );
  return settings?.config ?? defaultBroadcast;
}

async function cafes(q) {
  return q(
    `select c.id,c.name,b.chat,b.active,
      (select status from cafe_broadcast_jobs j where j.location=c.id order by id desc limit 1) as last_status
      from catalog c left join cafe_broadcast_chats b on b.location=c.id
      where c.kind='Точка' and c.active and (lower(c.name)=any($1::text[]) or b.location is not null)
      order by c.name,c.id`,
    cafeNames,
  );
}

async function queue(
  q,
  { event, chat, location = null, order = null, due = null, kind, body },
) {
  await q(
    `insert into cafe_broadcast_jobs(event,chat,location,oid,due,revision,kind,body)
    values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(event) do nothing`,
    event,
    chat,
    location,
    order?.id ?? null,
    due,
    order?.revision ?? null,
    kind,
    JSON.stringify(body),
  );
}

const orderSql = `select o.id,o.revision,o.archived,o.due::text,o.info,o.price,
  c.name place,c.id location,
  coalesce((select sum(amount) from payments where oid=o.id),0) paid,
  coalesce((select jsonb_agg(jsonb_build_object(
    'id',i.id,'title',i.title,'kind',i.kind,'product',i.product,'kg',i.kg,'qty',i.qty,'design',i.design,
    'photos',coalesce((select jsonb_agg(m.id order by m.id) from media m where m.oid=o.id and m.line=i.id and m.kind='Референс' and m.mime in ('image/jpeg','image/png')),'[]'::jsonb),
    'catalogPhoto',(select p.rev from catalog_photos p where p.item=i.item)) order by i.position)
    from order_items i where i.oid=o.id and i.active),'[]'::jsonb) items
  from orders o left join catalog c on c.id::text=o.info->>'location' and c.kind='Точка'`;

const placements = (rows) =>
  new Map(rows.filter((r) => r.active && r.chat).map((r) => [r.id, r]));
const workAllowed = () => process.env.KITCHEN_CAFE_BROADCAST_APPROVED === "1";
const phoneAllowed = () => process.env.KITCHEN_CAFE_BROADCAST_PHONE === "1";

function snapshot(order, config) {
  const lines = renderBroadcast(order, config, phoneAllowed());
  const photos =
    config.format === "short" || config.photos
      ? order.items.flatMap((item) =>
          item.photos?.length
            ? (config.format === "short"
                ? item.photos.slice(0, 1)
                : item.photos
              ).map((media) => ({ media, line: item.id }))
            : item.catalogPhoto
              ? [{ rev: item.catalogPhoto, line: item.id }]
              : [],
        )
      : [];
  const significant = order.items.map(
    ({ title, kind, product, kg, qty, design }) => [
      title,
      kind,
      product,
      kg,
      qty,
      design,
    ],
  );
  return {
    lines,
    photos,
    signature: sha(
      JSON.stringify([
        order.due,
        order.location,
        order.info?.time,
        significant,
        lines,
        photos,
      ]),
    ),
  };
}

async function publishOrder(
  q,
  order,
  target,
  config,
  kind,
  event,
  snap = snapshot(order, config),
) {
  const lines = [...snap.lines];
  if (kind === "update")
    lines.unshift({ value: "Изменение заказа №" + order.id, bold: true });
  if (!lines.length) lines.push({ value: "Заказ №" + order.id });
  const messages = broadcastParts(lines);
  const caption =
    snap.photos.length &&
    messages.length === 1 &&
    messages[0].text.length <= 960
      ? messages.shift()
      : null;
  const base = {
    location: target.id,
    chat: target.chat,
    order,
    due: order.due,
    kind,
  };
  const selection =
    kind === "selection" ? order.items.map((item) => item.id) : undefined;
  for (const [part, photo] of snap.photos.entries()) {
    const item = order.items.find((i) => i.id === photo.line);
    const label = {
      value: (config.format === "short"
        ? item.kind === "Торт"
          ? "Торт"
          : item.title
        : "Заказ №" + order.id + " · " + item.title
      ).slice(0, 900),
    };
    const [fallback] = broadcastParts([label]);
    await queue(q, {
      ...base,
      event: event + ":photo:" + part,
      body: {
        photo,
        selection,
        ...(part === 0 && caption ? caption : fallback),
      },
    });
  }
  for (const [part, body] of messages.entries()) {
    await queue(q, {
      ...base,
      event: event + ":text:" + part,
      body: { ...body, selection },
    });
  }
}

async function orderPlan(q, date, routes, cakesOnly = false) {
  const cakeCondition = cakesOnly
    ? " and exists(select 1 from order_items i where i.oid=o.id and i.active and i.kind='Торт')"
    : "";
  return (
    await q(
      orderSql +
        " where not o.archived and o.due=$1" +
        cakeCondition +
        " and not exists(select 1 from cafe_broadcast_selection s join order_items i on i.id=s.line where s.due=o.due and i.oid=o.id)" +
        " order by o.info->>'time',o.id",
      date,
    )
  ).filter((order) => routes.has(order.location) && order.items.length);
}

async function admitRun(q, date, config, routes, cakesOnly = false) {
  const [created] = await q(
    "insert into cafe_broadcast_runs(due) values($1) on conflict do nothing returning due",
    date,
  );
  if (!created) return 0;
  const orders = await orderPlan(q, date, routes, cakesOnly);
  for (const target of routes.values()) {
    const group = orders.filter((order) => order.location === target.id);
    if (!group.length) continue;
    if (config.summary) {
      const payment = new Map();
      for (const order of group) {
        const status = orderPayment(order);
        payment.set(status, (payment.get(status) ?? 0) + 1);
      }
      const count = group
        .flatMap((order) => order.items)
        .reduce((sum, item) => sum + Number(item.qty), 0);
      await queue(q, {
        event: "summary:" + date + ":" + target.id,
        chat: target.chat,
        location: target.id,
        due: date,
        kind: "summary",
        body: {
          text: [
            date.split("-").reverse().join(".") + " · " + target.name,
            "Заказов " + group.length + ", изделий " + count,
            ...[...payment].map(([key, value]) => key + " " + value),
          ].join("\n"),
        },
      });
    }
    for (const order of group) {
      const snap = snapshot(order, config);
      await publishOrder(
        q,
        order,
        target,
        config,
        "order",
        "run:" + date + ":" + order.id,
        snap,
      );
      await q(
        `insert into cafe_broadcast_orders(oid,location,chat,due,signature,template)
        values($1,$2,$3,$4,$5,$6) on conflict(oid) do update
        set location=excluded.location,chat=excluded.chat,due=excluded.due,signature=excluded.signature,template=excluded.template,canceled=false`,
        order.id,
        target.id,
        target.chat,
        date,
        snap.signature,
        JSON.stringify(config),
      );
    }
  }
  return orders.length;
}

export async function refreshPublishedOrders(q, config, routes, today) {
  const previous = await q(
    "select *,due::text as delivery_day from cafe_broadcast_orders where due>=$1 and not canceled",
    today,
  );
  for (const old of previous) {
    const [order] = await q(orderSql + " where o.id=$1", old.oid);
    if (!order) continue;
    const currentTarget = routes.get(order.location);
    const moved =
      old.location !== order.location || old.delivery_day !== order.due;
    if (
      !order.archived &&
      !moved &&
      snapshot(order, old.template).signature === old.signature
    )
      continue;
    const snap = snapshot(order, config);
    const event = "change:" + old.oid + ":" + crypto.randomUUID();
    await q(
      "update cafe_broadcast_jobs set status='skipped',completed=now() where oid=$1 and chat=$2 and status='queued' and kind in ('order','update')",
      order.id,
      old.chat,
    );
    if (order.archived || moved) {
      const oldTarget = routes.get(old.location);
      const [wasSent] = await q(
        `select id from cafe_broadcast_jobs
        where oid=$1 and chat=$2 and due=$3 and kind in ('order','update')
        and status in ('sent','sending','unknown') limit 1`,
        order.id,
        old.chat,
        old.delivery_day,
      );
      if (wasSent && oldTarget?.chat === old.chat) {
        await queue(q, {
          event: event + ":old",
          chat: old.chat,
          location: old.location,
          order,
          due: old.delivery_day,
          kind: order.archived ? "cancel" : "move",
          body: {
            text:
              "Заказ №" +
              order.id +
              (order.archived
                ? " отменён."
                : " перенесён. В прежнюю дату или точку заказ не поступит."),
          },
        });
      }
    }
    const target =
      !order.archived &&
      (moved
        ? currentTarget
        : currentTarget?.chat === old.chat
          ? currentTarget
          : null);
    if (target) {
      await publishOrder(
        q,
        order,
        target,
        config,
        "update",
        event + ":new",
        snap,
      );
      await q(
        "update cafe_broadcast_orders set location=$2,chat=$3,due=$4,signature=$5,template=$6 where oid=$1",
        order.id,
        target.id,
        target.chat,
        order.due,
        snap.signature,
        JSON.stringify(config),
      );
    } else {
      await q(
        "update cafe_broadcast_orders set canceled=true where oid=$1",
        order.id,
      );
    }
  }
}

export async function broadcastCommand(q, action, body) {
  const config = await broadcastConfig(q);
  if (action === "broadcastPick") {
    check(
      validTelegramToken(process.env.TELEGRAM_BOT_TOKEN),
      "Токен бота Kitchen не настроен",
    );
    const oid = id.parse(body.id);
    const revision = id.parse(body.revision);
    const lines = z.array(id).min(1).max(100).parse(body.lines);
    const selected = new Set(lines);
    const [order] = await q(
      orderSql + " where o.id=$1 and not o.archived",
      oid,
    );
    valid(
      order && order.revision === revision,
      "Заказ изменился. Откройте свежую карточку.",
    );
    const target = placements(await cafes(q)).get(order.location);
    valid(target, "У точки выдачи нет активного Telegram-чата");
    const items = order.items.filter((item) => selected.has(item.id));
    valid(items.length === lines.length, "Выберите позиции из этого заказа");
    const [bulk] = await q(
      "select 1 from cafe_broadcast_orders where oid=$1 and due=$2 and not canceled",
      oid,
      order.due,
    );
    valid(!bulk, "Заказ уже включён в рассылку на эту дату");
    const event = "selection:" + crypto.randomUUID();
    const reserved = await q(
      "insert into cafe_broadcast_selection(due,line,event) select $1,unnest($2::int[]),$3 on conflict do nothing returning line",
      order.due,
      lines,
      event,
    );
    valid(
      reserved.length === lines.length,
      "Позицию уже отправили или поставили в очередь",
    );
    await publishOrder(
      q,
      { ...order, items },
      target,
      config,
      "selection",
      event,
    );
    return { message: "Позиции поставлены в очередь Telegram" };
  }
  if (action === "broadcastHistory") {
    const location = body.location ? id.parse(body.location) : null;
    const due = body.date ? day.parse(body.date) : null;
    const status = z
      .enum([
        "",
        "queued",
        "sending",
        "checked",
        "sent",
        "failed",
        "unknown",
        "skipped",
      ])
      .parse(body.status ?? "");
    const history = await q(
      `select id,location,chat,oid,due::text,revision,kind,status,created,completed,message_id,error
      from cafe_broadcast_jobs where ($1::int is null or location=$1)
      and ($2::date is null or due=$2) and ($3='' or status=$3) order by id desc limit 100`,
      location,
      due,
      status,
    );
    return { history };
  }
  const rows = await cafes(q);
  if (action === "broadcastState")
    return {
      config,
      cafes: rows,
      approved: workAllowed(),
      allowPhone: phoneAllowed(),
    };
  if (action === "broadcastSave") {
    const next = template.parse(body.config);
    valid(!next.enabled || workAllowed(), "Рабочую рассылку ещё не разрешили");
    valid(
      !next.testChat || rows.every((row) => row.chat !== next.testChat),
      "Тестовый чат совпадает с рабочим",
    );
    valid(
      next.format === "short" ||
        phoneAllowed() ||
        !next.fields.some((f) => f.key === "phone" && f.enabled),
      "Включение телефонов требует отдельного разрешения",
    );
    await q(
      "insert into cafe_broadcast_settings values(1,$1) on conflict(id) do update set config=excluded.config",
      JSON.stringify(next),
    );
    return { message: "Настройки сохранены" };
  }
  if (action === "broadcastPreview") {
    return {
      messages: broadcastParts(
        renderBroadcast(
          broadcastSample,
          template.parse(body.config),
          phoneAllowed(),
        ),
      ),
    };
  }
  if (action === "broadcastChat") {
    const location = id.parse(body.location);
    valid(
      rows.some((row) => row.id === location),
      "Выберите существующую кофейню",
    );
    const chat = chatId.or(z.literal("")).parse(body.chat);
    valid(!chat || chat.startsWith("-"), "Для кофейни укажите ID группы");
    valid(
      !chat || chat !== config.testChat,
      "Рабочая группа совпадает с тестовым чатом",
    );
    valid(
      !chat || rows.every((row) => row.id === location || row.chat !== chat),
      "Чат уже привязан к другой точке",
    );
    if (chat)
      await q(
        `insert into cafe_broadcast_chats values($1,$2,$3)
      on conflict(location) do update set chat=excluded.chat,active=excluded.active`,
        location,
        chat,
        body.active === true,
      );
    else
      await q("delete from cafe_broadcast_chats where location=$1", location);
    return { message: "Привязка сохранена" };
  }
  if (action === "broadcastCheck" || action === "broadcastTest") {
    check(
      validTelegramToken(process.env.TELEGRAM_BOT_TOKEN),
      "Токен рабочего бота не настроен",
    );
    const row =
      action === "broadcastCheck"
        ? rows.find((r) => r.id === id.parse(body.location))
        : null;
    const chat =
      row?.chat || (action === "broadcastTest" ? config.testChat : "");
    valid(chat, "Сначала сохраните ID чата");
    const event = action + ":" + crypto.randomUUID();
    if (action === "broadcastCheck") {
      await queue(q, {
        event,
        chat,
        location: row.id,
        kind: "check",
        body: {},
      });
    } else {
      valid(
        rows.every((r) => r.chat !== chat),
        "Для теста нужен отдельный чат",
      );
      const messages = broadcastParts([
        { value: "Тест Kitchen", bold: true },
        ...renderBroadcast(
          broadcastSample,
          template.parse(body.config),
          phoneAllowed(),
        ),
      ]);
      for (const [index, message] of messages.entries())
        await queue(q, {
          event: event + ":" + index,
          chat,
          kind: "test",
          body: message,
        });
    }
    return {
      message: "Запрос поставлен в очередь. Результат появится в истории",
    };
  }
  const date = day.parse(body.date);
  const cakesOnly = body.cakesOnly === true;
  const routes = placements(rows);
  const orders = await orderPlan(q, date, routes, cakesOnly);
  const fingerprint = sha(
    JSON.stringify([
      date,
      cakesOnly,
      config,
      [...routes],
      orders.map((order) => [
        order.id,
        order.revision,
        snapshot(order, config).signature,
      ]),
    ]),
  );
  if (action === "broadcastPlan") {
    return {
      fingerprint,
      approved: workAllowed(),
      total: orders.length,
      groups: [...routes.values()]
        .map((target) => ({
          name: target.name,
          orders: orders
            .filter((order) => order.location === target.id)
            .map((order) => ({
              id: order.id,
              messages: broadcastParts(
                renderBroadcast(order, config, phoneAllowed()),
              ),
            })),
        }))
        .filter((group) => group.orders.length),
    };
  }
  valid(
    action === "broadcastRun" && workAllowed(),
    "Рабочую рассылку ещё не разрешили",
  );
  check(
    validTelegramToken(process.env.TELEGRAM_BOT_TOKEN),
    "Токен рабочего бота не настроен",
  );
  valid(
    body.confirm === true && body.fingerprint === fingerprint,
    "Обновите предпросмотр перед отправкой",
  );
  valid(orders.length, "На эту дату нет заказов для настроенных точек");
  const admitted = await admitRun(q, date, config, routes, cakesOnly);
  valid(admitted, "На эту дату рассылка уже была сформирована");
  return { message: "Рассылка в очереди · " + admitted + " заказов" };
}

const moscowClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Moscow",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export async function scheduleBroadcast(q, now = new Date()) {
  const config = await broadcastConfig(q);
  if (!config.enabled || !workAllowed()) return;
  const parts = Object.fromEntries(
    moscowClock.formatToParts(now).map((part) => [part.type, part.value]),
  );
  const today = [parts.year, parts.month, parts.day].join("-");
  const tomorrow = new Date(Date.parse(today) + 86400000)
    .toISOString()
    .slice(0, 10);
  const routes = placements(await cafes(q));
  if (routes.size && parts.hour + ":" + parts.minute >= config.time)
    await admitRun(q, tomorrow, config, routes);
  await refreshPublishedOrders(q, config, routes, today);
}

async function telegram(token, method, parameters, fetcher) {
  const json = !(parameters instanceof FormData);
  const response = await fetcher(
    "https://api.telegram.org/bot" + token + "/" + method,
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: json ? { "Content-Type": "application/json" } : undefined,
      body: json ? JSON.stringify(parameters) : parameters,
    },
  );
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw Error("Нет подтверждения Telegram");
  }
  if (payload.ok === true && response.ok)
    return { ok: true, data: payload.result };
  const status = Number(payload.error_code) || response.status;
  if (status >= 500) throw Error("Нет подтверждения Telegram");
  return {
    ok: false,
    status,
    retry:
      status === 429 ? Number(payload.parameters?.retry_after) || 60 : null,
  };
}

const isAllowedMember = (member) =>
  ["creator", "administrator", "member"].includes(member?.status) ||
  (member?.status === "restricted" &&
    member.is_member &&
    member.can_send_messages &&
    member.can_send_photos);

async function checkGroup(token, job, fetcher) {
  const chat = await telegram(token, "getChat", { chat_id: job.chat }, fetcher);
  if (!chat.ok) return chat;
  if (!["group", "supergroup"].includes(chat.data?.type))
    return { ok: false, status: 400 };
  const bot = await telegram(token, "getMe", {}, fetcher);
  if (!bot.ok) return bot;
  const result = await telegram(
    token,
    "getChatMember",
    { chat_id: job.chat, user_id: bot.data.id },
    fetcher,
  );
  if (!result.ok) return result;
  const allowed =
    isAllowedMember(result.data) &&
    (result.data.status !== "member" ||
      !chat.data.permissions ||
      (chat.data.permissions.can_send_messages === true &&
        chat.data.permissions.can_send_photos === true));
  return allowed ? result : { ok: false, status: 403 };
}

async function claim(q, canSend, onlyDue = null) {
  // An interrupted request may already have reached Telegram. Keep it visible for review.
  await q(`update cafe_broadcast_jobs set status='unknown',completed=now(),error='Доставка не подтверждена'
    where status='sending' and claimed_at<now()-interval '2 minutes'`);
  const [job] = await q(
    `update cafe_broadcast_jobs
    set status='sending',attempts=attempts+1,claimed_at=now()
    where id=(select id from cafe_broadcast_jobs where status='queued' and next_at<=now()
      and ($1 or kind in ('test','check','selection'))
      and ($2::date is null or (due=$2 and kind in ('order','summary')))
      order by next_at,id limit 1 for update skip locked)
    returning *,due::text as delivery_day`,
    canSend,
    onlyDue,
  );
  if (!job) return;
  const config = await broadcastConfig(q);
  const routes = await cafes(q);
  const routed = routes.some(
    (route) =>
      route.id === job.location &&
      route.chat === job.chat &&
      (job.kind === "check" || route.active),
  );
  const test = job.kind === "test";
  const allowed = test
    ? config.testChat === job.chat &&
      !routes.some((route) => route.chat === job.chat)
    : routed;
  if (!allowed) {
    await q(
      "update cafe_broadcast_jobs set status='skipped',completed=now(),error='Привязка чата изменена' where id=$1",
      job.id,
    );
    return;
  }
  if (job.oid && ["order", "update", "selection"].includes(job.kind)) {
    const [order] = await q(
      "select id from orders where id=$1 and not archived and due=$2 and info->>'location'=$3::text",
      job.oid,
      job.delivery_day,
      job.location,
    );
    let activeSelection = true;
    if (job.kind === "selection") {
      const active = await q(
        "select id from order_items where oid=$1 and active and id=any($2::int[])",
        job.oid,
        job.body.selection,
      );
      activeSelection = active.length === job.body.selection.length;
    }
    if (!order || !activeSelection) {
      await q(
        "update cafe_broadcast_jobs set status='skipped',completed=now(),error='Заказ перенесён или отменён' where id=$1",
        job.id,
      );
      return;
    }
  }
  const photo = job.body.photo;
  if (photo) {
    const [image] = photo.media
      ? await q(
          "select mime,data from media where id=$1 and oid=$2 and line=$3 and kind='Референс' and mime in ('image/jpeg','image/png')",
          photo.media,
          job.oid,
          photo.line,
        )
      : await q(
          "select p.mime,p.data from catalog_photos p join order_items i on p.item=i.item where p.rev=$1 and i.oid=$2 and i.id=$3 and i.active",
          photo.rev,
          job.oid,
          photo.line,
        );
    job.image = image;
  }
  return job;
}

export async function deliverCafeJob(
  db,
  token,
  fetcher = fetch,
  onlyDue = null,
) {
  const job = await db.tx((q) => claim(q, workAllowed(), onlyDue));
  if (!job) return;
  let result;
  try {
    if (job.kind === "check") result = await checkGroup(token, job, fetcher);
    else if (job.image) {
      const { mime, data } = job.image;
      const form = new FormData();
      form.set("chat_id", job.chat);
      form.set("caption", job.body.text);
      form.set("caption_entities", JSON.stringify(job.body.entities ?? []));
      form.set(
        "photo",
        new Blob([data], { type: mime }),
        mime === "image/png" ? "item.png" : "item.jpg",
      );
      result = await telegram(token, "sendPhoto", form, fetcher);
      if (!result.ok && result.status === 400)
        result = await telegram(
          token,
          "sendMessage",
          {
            chat_id: job.chat,
            text: job.body.text,
            entities: job.body.entities,
          },
          fetcher,
        );
    } else {
      result = await telegram(
        token,
        "sendMessage",
        { chat_id: job.chat, text: job.body.text, entities: job.body.entities },
        fetcher,
      );
    }
  } catch {
    await db.tx((q) =>
      q(
        "update cafe_broadcast_jobs set status='unknown',completed=now(),error='Нет подтверждения Telegram' where id=$1",
        job.id,
      ),
    );
    return;
  }
  await db.tx((q) => {
    if (result.retry != null && job.attempts < 8) {
      return q(
        "update cafe_broadcast_jobs set status='queued',next_at=now()+$2*interval '1 second',error='Telegram просит повторить позже' where id=$1",
        job.id,
        Math.max(5, Math.min(86400, result.retry)),
      );
    }
    const status = result.ok
      ? job.kind === "check"
        ? "checked"
        : "sent"
      : "failed";
    return q(
      "update cafe_broadcast_jobs set status=$2,completed=now(),message_id=$3,error=$4 where id=$1",
      job.id,
      status,
      result.ok ? (result.data?.message_id ?? null) : null,
      result.ok ? null : "Ответ Telegram " + result.status,
    );
  });
}

export function startCafeBroadcast(db, token) {
  if (!validTelegramToken(token)) return;
  let busy = false;
  let nextSchedule = 0;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      if (Date.now() >= nextSchedule && workAllowed()) {
        nextSchedule = Date.now() + 60000;
        await db.tx((q) => scheduleBroadcast(q));
      }
      await deliverCafeJob(db, token);
    } catch {
      console.error(
        "Kitchen cafe broadcast worker could not complete its check",
      );
    } finally {
      busy = false;
    }
  }, 3500);
  timer.unref();
}
