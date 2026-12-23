import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  check,
  valid,
  str,
  id,
  qty,
  day,
  money,
  guest,
  phone,
  register,
  credit,
} from "./common.js";
import { collectItems, saveItems } from "./items.js";
import { similarGuests, socialColumn, socialKey } from "./guest-identity.js";
import { socialFromSource, socialNetworks } from "./order-contacts.js";
import { readDraft, removeDraft } from "./drafts.js";
import { notifyOrder } from "./telegram-delivery.js";
const contactFields = z.object({
  customer: z.string().trim().max(1500).default(""),
  contact: z.string().trim().max(1500).default(""),
  socialNetwork: z.enum(["", ...socialNetworks]).optional(),
  socialHandle: z.string().trim().max(150).optional(),
});
function contactInfo(fields, origin) {
  const socialNetwork = fields.socialNetwork || socialFromSource(origin);
  valid(!fields.socialHandle || socialNetwork, "Выберите соцсеть");
  return {
    customer: fields.customer,
    contact: fields.contact,
    socialNetwork,
    socialHandle: fields.socialHandle || "",
  };
}
export async function commerce(a, b, q, u) {
  switch (a) {
    case "orderGuestMatches": {
      const { name, raw, handle } = z
        .object({
          name: z.string().trim().max(1500),
          raw: z.string().trim().max(1500),
          handle: z.string().trim().max(150).default(""),
        })
        .parse(b);
      return q(
        `select id,name,raw,birth::text,social,balance from guests where active
        and ((length($1)>=2 and position($1 in lower(name))>0) or lower(name)=$1
          or (length($2)>=5 and position($2 in phone)>0)
          or ($3<>'' and position($3 in ${socialColumn})>0))
        order by coalesce(phone=$2,false) desc,
          ($3<>'' and (${socialColumn}=$3 or split_part(${socialColumn},'·',2)=$3)) desc,
          (lower(name)=$1) desc,id limit 10`,
        name.toLowerCase(),
        phone(raw),
        socialKey(handle),
      );
    }
    case "guestList": {
      const { term, page, birthday } = z
        .object({
          term: z.string().trim().max(250).default(""),
          page: z.number().int().min(0).max(100000).default(0),
          birthday: z.boolean().default(false),
        })
        .parse(b);
      const rows = await q(
        `select id,name,raw,birth::text,social,balance from guests where active
        and (position($1 in lower(name))>0 or position($1 in lower(coalesce(social,'')))>0
          or ($2<>'' and position($2 in phone)>0))
        and (not $3 or to_char(birth,'MMDD') in (
          select to_char((now() at time zone 'Europe/Moscow')::date+i,'MMDD')
          from generate_series(0,(select days from settings)) i))
        order by lower(name),id limit 31 offset $4`,
        term.toLowerCase(),
        phone(term),
        birthday,
        page * 30,
      );
      return { rows: rows.slice(0, 30), more: rows.length > 30 };
    }
    case "search": {
      let term = str
        .min(2)
        .parse(b.term)
        .toLowerCase()
        .replace(/[%_\\]/g, "");
      valid(term.length >= 2);
      return q(
        "select id,name,raw,birth::text,social,balance from guests where active and (position($1 in lower(name))>0 or ($2<>'' and position($2 in phone)>0)) order by (phone=$2) desc,id limit 10",
        term,
        phone(term),
      );
    }
    case "guest": {
      let g = guest.parse(b);
      valid(b.confirm === true, "Подтвердите регистрацию");
      const matches = await similarGuests(q, g);
      valid(
        !matches.length || b.separate === true,
        "Найден похожий гость. Проверьте совпадение.",
      );
      return { id: await register(q, g) };
    }
    case "guestUpdate": {
      const gid = id.parse(b.id);
      const g = guest.parse(b);
      const [old] = await q(
        "select phone,name,social from guests where id=$1 and active",
        gid,
      );
      valid(old, "Гость не найден");
      if (
        old.phone !== (phone(g.raw) || null) ||
        socialKey(old.social) !== socialKey(g.social) ||
        old.name.toLowerCase() !== g.name.toLowerCase()
      ) {
        const matches = await similarGuests(q, g, gid);
        valid(
          !matches.length || b.separate === true,
          "Найден похожий гость. Проверьте совпадение.",
        );
      }
      await q(
        "update guests set name=$2,raw=$3,phone=$4,birth=$5,social=$6 where id=$1",
        gid,
        g.name,
        g.raw,
        phone(g.raw) || null,
        g.birth ?? null,
        g.social || null,
      );
      return { message: "Карточка сохранена" };
    }
    case "card": {
      let gid = id.parse(b.id);
      return {
        guest: (
          await q(
            "select *,birth::text as birthday from guests where id=$1",
            gid,
          )
        )[0],
        ledger: await q(
          "select * from ledger where gid=$1 order by id desc",
          gid,
        ),
        orders: await q(
          "select id,due::text,price from orders where guest=$1",
          gid,
        ),
      };
    }
    case "birthdays":
      return q(
        "select id,name,raw,birth::text,balance from guests where active and to_char(birth,'MMDD') in (select to_char((now() at time zone 'Europe/Moscow')::date+i,'MMDD') from generate_series(0,(select days from settings)) i)",
      );
    case "settings":
      await q(
        "update settings set days=$1,rate=$2,cap=$3",
        b.days == null
          ? null
          : z.coerce.number().int().min(0).max(365).parse(b.days),
        1,
        b.cap ? money.max(100).parse(b.cap) : null,
      );
      break;
    case "adjust": {
      const delta = z.coerce.number().finite().parse(b.delta);
      qty.parse(Math.abs(delta));
      await credit(
        q,
        u,
        id.parse(b.id),
        z.uuid().parse(b.event),
        delta,
        b.reason
          ? str.parse(b.reason)
          : delta > 0
            ? "Ручное начисление"
            : "Ручное уменьшение баланса",
        { correction: true },
      );
      return { message: delta > 0 ? "Бонусы начислены" : "Баланс уменьшен" };
    }
    case "quote": {
      const [g] = await q(
        "select balance,cap from guests cross join settings where guests.id=$1",
        id.parse(b.id),
      );
      const points = qty.parse(b.points),
        total = money.parse(b.price);
      valid(
        g && points <= +g.balance && points <= total,
        "Превышен баланс или цена",
      );
      valid(
        g.cap != null && points * 100 <= total * Number(g.cap),
        "Лимит не установлен или превышен",
      );
      return {
        message: "Только расчёт. Остаток " + (total - points).toFixed(2) + " ₽",
      };
    }
    case "redeem":
      check(false, "Списание отключено до согласования");
      break;
    case "archive": {
      const oid = id.parse(b.id);
      const [order] = await q(
        "select id,archived from orders where id=$1 for update",
        oid,
      );
      valid(order, "Заказ не найден");
      if (order.archived) return { message: "Заказ уже в архиве" };
      valid(
        !(
          await q(
            "select id from tasks where oid=$1 and not canceled and beg is not null and fin is null",
            oid,
          )
        ).length,
        "По заказу есть задача в работе. Завершите её перед архивированием.",
      );
      await q(
        "update tasks set canceled=true,source=null where oid=$1 and not canceled and beg is null",
        oid,
      );
      await q(
        "update orders set archived=true,revision=revision+1 where id=$1",
        oid,
      );
      return { message: "Заказ в архиве" };
    }
    case "restoreOrder":
      valid(
        (
          await q(
            "update orders set archived=false,revision=revision+1 where id=$1 and archived returning id",
            id.parse(b.id),
          )
        ).length,
        "Заказ не найден в архиве",
      );
      return {
        message:
          "Заказ восстановлен. Отменённые задачи можно добавить в план заново.",
      };
    case "orderPickupTime": {
      const time = z.iso.time({ precision: -1 }).parse(b.time);
      const [changed] = await q(
        "update orders set info=jsonb_set(info,'{time}',to_jsonb($2::text)),revision=revision+1 where id=$1 and revision=$3 and not archived returning id",
        id.parse(b.id),
        time,
        id.parse(b.revision),
      );
      valid(changed, "Заказ изменился или находится в архиве. Обновите карточку.");
      return { message: "Время выдачи сохранено" };
    }
    case "orderContact": {
      const oid = id.parse(b.id);
      const [old] = await q(
        "select info->>'origin' as origin from orders where id=$1 and not archived",
        oid,
      );
      valid(old, "Заказ не найден");
      const contact = contactInfo(contactFields.parse(b), old.origin);
      const [changed] = await q(
        "update orders set info=info||$2::jsonb,revision=revision+1 where id=$1 and revision=$3 and not archived returning id",
        oid,
        JSON.stringify(contact),
        id.parse(b.revision),
      );
      valid(changed, "Заказ изменился. Обновите карточку.");
      return { message: "Контакты заказа сохранены" };
    }
    case "order": {
      const draft = b.draft ? await readDraft(q, u, b.draft.id) : null;
      if (draft)
        valid(
          id.parse(b.draft.revision) === draft.revision &&
            (b.id ?? null) === (draft.data.source ?? null) &&
            (b.revision ?? null) === (draft.data.sourceRevision ?? null),
          "Черновик изменился. Откройте свежую версию.",
        );
      let wasReleased = false;
      let previousMode;
      if (b.id) {
        id.parse(b.id);
        const [previous] = await q(
          "select info->>'paymentMode' as mode, exists(select 1 from production_orders where id=$1) as released from orders where id=$1",
          b.id,
        );
        previousMode = previous?.mode;
        wasReleased = previous?.released ?? false;
        valid(
          !(
            await q(
              "select 1 from payments where oid=$1 union all select 1 from tasks where oid=$1 and not canceled",
              b.id,
            )
          ).length,
          "Есть платежи или задачи. Требуется отдельное решение.",
        );
      } else valid(a === "order");
      const info = contactFields
        .extend({
          location: id,
          channel: id,
          time: z.iso.time({ precision: -1 }).or(z.literal("")).optional(),
          delivery: z.boolean(),
          address: z.string().optional(),
          recipient: z.string().optional(),
          note: z.string().optional(),
          private: z.string().optional(),
          design: z.string().optional(),
        })
        .parse(b);
      if (info.delivery)
        valid(
          info.address?.trim() && info.time,
          "Укажите адрес и время доставки",
        );
      async function lookup(key, kind) {
        const [v] = await q(
          "select * from catalog where id=$1 and kind=$2 and active",
          id.parse(key),
          kind,
        );
        valid(v, "Проверьте справочник");
        return v;
      }
      info.place = (await lookup(info.location, "Точка")).name;
      info.origin = (await lookup(info.channel, "Канал")).name;
      Object.assign(info, contactInfo(info, info.origin));
      const lines = await collectItems(q, b, lookup);
      const first = lines[0];
      info.kind = lines.length === 1 ? first.kind : "Несколько позиций";
      delete info.design;
      const kg = lines.reduce((n, l) => n + Math.round(l.kg * 1000), 0) / 1000;
      const count = lines.reduce((n, l) => n + l.qty, 0);
      const mode = z
        .enum(["pending", "transfer", "cash", "cashPaid", "barter"])
        .parse(b.payment?.mode ?? previousMode ?? "pending");
      info.paymentMode = mode;
      const catalogTotal =
        !b.id && lines.every((l) => l.catalogPrice != null)
          ? lines.reduce(
              (sum, l) => sum + Math.round(l.catalogPrice * 100) * l.qty,
              0,
            ) / 100
          : undefined;
      let price = mode === "barter" ? 0 : money.parse(b.price ?? catalogTotal),
        gid = b.guest ? id.parse(b.guest) : null;
      const guestMode = z
        .enum(["auto", "unlinked", "create"])
        .optional()
        .parse(b.guestMode);
      if (gid) {
        valid(
          guestMode !== "create",
          "Выберите существующую карту или создайте новую",
        );
        const [linked] = await q(
          "select id from guests where id=$1 and active",
          gid,
        );
        valid(linked, "Гость не найден");
      } else if (
        guestMode === "create" ||
        (guestMode === "auto" && info.customer && info.contact)
      ) {
        valid(
          info.customer || (info.socialHandle && socialKey(info.socialHandle)),
          "Для бонусной карты укажите имя или ник в соцсети",
        );
        const candidate = guest.safeParse({
          name: info.customer || info.socialHandle,
          raw: info.contact,
          birth: b.guestBirth || null,
          social: info.socialHandle
            ? info.socialNetwork + " · " + info.socialHandle
            : null,
        });
        valid(
          candidate.success,
          "Проверьте дату рождения и телефон. Телефон можно оставить пустым.",
        );
        const g = candidate.data;
        const matches = await similarGuests(q, g);
        valid(
          !matches.length,
          "Похожая карта уже есть. На шаге «Клиент» выберите гостя или снимите галочку создания карты.",
        );
        gid = await register(q, g);
      }
      let auto = Math.round(Math.round(price * 100) / 1000),
        award =
          mode !== "barter" && gid && b.award != null
            ? z.coerce.number().int().nonnegative().max(1e7).parse(b.award)
            : auto;
      info.auto = auto;
      const args = [
        day.parse(b.due),
        lines.map((l) => l.title).join(", "),
        kg,
        count,
        JSON.stringify(info),
        gid,
        price,
        gid && mode !== "barter" ? award : null,
        award !== auto ? str.parse(b.reason) : null,
      ];
      const [r] = b.id
        ? await q(
            "update orders set (due,product,kg,qty,info,guest,price,award,reason)=($1,$2,$3,$4,$5,$6,$7,$8,$9),revision=revision+1 where id=$10 and revision=$11 and not archived returning id",
            ...args,
            b.id,
            id.parse(b.revision),
          )
        : await q(
            "insert into orders(due,product,kg,qty,info,guest,price,award,reason,author) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id",
            ...args,
            u,
          );
      valid(r, "Обновите заказ");
      const ids = await saveItems(q, r.id, lines, u, draft?.id);
      if (b.payment || !b.id) {
        await q(
          "update orders set production_release=$2 where id=$1",
          r.id,
          ["cash", "barter"].includes(mode) ? "cash" : "payment",
        );
        if (mode === "transfer" || mode === "cashPaid") {
          await commerce(
            "pay",
            {
              id: r.id,
              amount: b.payment.amount,
              event: randomUUID(),
              paid: day.parse(b.payment.date),
              method: mode === "transfer" ? "Перевод" : "Наличные",
            },
            q,
            u,
          );
        }
      }
      if (!wasReleased) await notifyOrder(q, r.id);
      if (draft) await removeDraft(q, u, draft.id);
      return { ...r, lines: ids };
    }
    case "pay": {
      const event = z.uuid().parse(b.event),
        oid = id.parse(b.id);
      if (
        (
          await q(
            "select id from payments where event=$1 and oid=$2",
            event,
            oid,
          )
        ).length
      )
        return { message: "Платёж уже зарегистрирован" };
      const [o] = await q(
        "select *,price-coalesce((select sum(amount) from payments where oid=$1),0) as rest from orders where id=$1 and not archived for update",
        oid,
      );
      valid(
        o?.info?.paymentMode !== "barter",
        "Бартерный заказ не принимает денежную оплату",
      );
      if (b.rest != null)
        valid(+b.rest === +o?.rest, "Остаток изменился. Обновите заказ.");
      let amount = money.parse(b.amount);
      valid(o && amount <= +o.rest, "Превышен остаток или заказ закрыт");
      const [p] = await q(
        "insert into payments(oid,amount,method,paid,event) values($1,$2,$3,$4,$5) returning id",
        oid,
        amount,
        z.enum(["Наличные", "Перевод"]).parse(b.method),
        b.paid ? day.parse(b.paid) : null,
        event,
      );
      if (amount === +o.rest && o.production_release === "payment")
        await notifyOrder(q, oid);
      if (o.guest && amount === +o.rest && Number.isInteger(+o.award)) {
        await credit(q, u, o.guest, event, +o.award, o.reason || "10%", {
          oid,
          payment: p.id,
        });
        return { message: "Начислено " + o.award };
      }
      return {
        message: o.guest
          ? "Предоплата записана. Начисление после полной оплаты."
          : "Платёж записан",
      };
    }
    default:
      check(false);
  }
}
