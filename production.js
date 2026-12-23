import {
  savePreparation,
  stockLot,
  dateLot,
  buildPlan,
  missed,
} from "./preparation.js";
import { saveDocument, saveDefaults } from "./documents.js";
import { notifyCompletion } from "./telegram-delivery.js";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { check, valid, str, id, qty, day, money } from "./common.js";
const itemDescription =
  "left(concat_ws(' · ',i.title,case when i.product<>i.title then i.product end,i.design,nullif(o.info->>'note','')),1500)";
const itemUnit = "case when i.kind='Продукт' then 'шт' else 'кг' end";
const itemQuantity = "case when i.kind='Продукт' then i.qty else i.kg end";
export const startedOrderTask = `t.beg is not null and t.category=1 and exists(
  select 1 from order_items i join production_orders o on o.id=i.oid
  where i.id=t.line and i.active
)`;
export function attachment(value) {
  const data = Buffer.from(z.string().parse(value), "base64");
  const mime =
    data.subarray(0, 3).toString("hex") === "ffd8ff"
      ? "image/jpeg"
      : data.subarray(0, 8).toString("hex") === "89504e470d0a1a0a"
        ? "image/png"
        : data.subarray(4, 8).toString() === "ftyp"
          ? "video/mp4"
          : null;
  return { data, mime };
}
async function invoiceSnapshot(q, invoice, actor) {
  await q(
    "insert into invoice_history(invoice,revision,actor,snapshot) values($1,$2,$3,$4)",
    invoice.id,
    invoice.revision,
    actor,
    JSON.stringify(invoice),
  );
}
async function checkInvoiceOrder(q, task) {
  const [order] = await q(
    "select o.id from tasks t join orders o on o.id=t.oid where t.id=$1 and not o.archived",
    task,
  );
  valid(order, "Заказ накладной в архиве. Сначала восстановите заказ.");
}
export async function production(a, b, q, user) {
  const u = user.id,
    admin = user.admin;
  async function worker(uid) {
    valid(
      (
        await q(
          "select id from users where active and not admin and id=$1",
          id.parse(uid),
        )
      ).length,
      "Выберите кондитера",
    );
  }
  const shift = (date, uid) =>
    q(
      "select 1 from shifts join users on users.id=uid where day=$1 and uid=$2 and active and not admin",
      date,
      uid,
    );
  async function own(task) {
    const [t] = await q(
      `select t.* from tasks t join plans using(day) where t.id=$1 and uid=$2
       and (approved or fin is not null or (${startedOrderTask})) and not canceled for update of t`,
      id.parse(task),
      u,
    );
    check(t);
    return t;
  }
  async function ensurePlan(d, { allowApproved = false } = {}) {
    await q(
      "insert into plans(day) values($1) on conflict(day) do nothing",
      day.parse(d),
    );
    if (!allowApproved)
      valid(
        !(await q("select day from plans where day=$1 and approved", d)).length,
        "План утверждён",
      );
  }
  switch (a) {
    case "catalog": {
      let { kind, name, unit, amount } = z
        .object({
          kind: z.enum([
            "Точка",
            "Канал",
            "Начинка",
            "Продукт",
            "Сырьё",
            "Полуфабрикат",
            "Компонент",
          ]),
          name: str,
          unit: z.enum(["г", "кг", "шт", "л", "мл"]),
          amount: z.coerce.number().nonnegative().max(1e6).multipleOf(0.001),
        })
        .parse(b);
      valid(kind !== "Продукт" || amount > 0, "Нужен вес единицы в кг");
      const [item] = b.id
        ? await q(
            "update catalog set name=$2,amount=$3,active=$4 where id=$1 and kind=$5 returning id",
            id.parse(b.id),
            name,
            amount,
            z.boolean().parse(b.active),
            kind,
          )
        : await q(
            "insert into catalog(kind,name,unit,amount) values($1,$2,$3,$4) returning id",
            kind,
            name,
            unit,
            amount,
          );
      valid(item, "Позиция не найдена");
      if (b.sale_price !== undefined && kind === "Продукт") {
        const price =
          b.sale_price === "" || b.sale_price === null
            ? null
            : money.parse(b.sale_price);
        await q("update catalog set sale_price=$2 where id=$1", item.id, price);
      }
      if (b.data !== undefined) {
        valid(kind === "Продукт", "Фото доступно для изделий на продажу");
        if (b.data === null) {
          await q("delete from catalog_photos where item=$1", item.id);
        } else {
          const { mime, data } = attachment(b.data);
          valid(
            mime?.startsWith("image/") && data.length <= 8 * 1024 * 1024,
            "Фото изделия должно быть JPEG или PNG до 8 МБ",
          );
          await q(
            "insert into catalog_photos(item,rev,mime,data) values($1,$2,$3,$4) on conflict(item) do update set rev=excluded.rev,mime=excluded.mime,data=excluded.data",
            item.id,
            randomUUID(),
            mime,
            data,
          );
        }
      }
      return item;
    }
    case "shift":
      await worker(b.uid);
      await q(
        "insert into shifts(uid,day,beg,fin) values($1,$2,'07:00','19:00') on conflict(uid,day) do update set beg=excluded.beg,fin=excluded.fin",
        b.uid,
        day.parse(b.day),
      );
      break;
    case "unshift":
      await q("delete from shifts where id=$1", id.parse(b.id));
      break;
    case "correct":
      str.parse(b.reason);
      await q(
        "update attendance set beg=$2,fin=$3,iiko_manual=(iiko_id is not null) where id=$1",
        id.parse(b.id),
        z.iso.datetime().parse(b.beg),
        z.iso.datetime().parse(b.fin),
      );
      break;
    case "generate":
      await ensurePlan(b.day);
      return buildPlan(q, b.day);
    case "missTask":
    case "restoreTask":
      return missed(q, b, user, a === "restoreTask");
    case "prepSettings":
      return savePreparation(q, b);
    case "dateLot":
      return dateLot(q, b);
    case "saveDocument":
      return saveDocument(q, b, user, invoiceSnapshot);
    case "documentDefaults":
      return saveDefaults(q, b);
    case "task": {
      await ensurePlan(b.day, { allowApproved: true });
      const category = id.max(3).parse(b.category);
      const taskId = b.id ? id.parse(b.id) : null;
      const [previous] = taskId
        ? await q(
            "select * from tasks where day=$1 and id=$2 and beg is null and not canceled",
            b.day,
            taskId,
          )
        : [];
      valid(!taskId || previous, "Задача уже начата или отменена");
      const lineId = previous
        ? previous.line
        : b.line
          ? id.parse(b.line)
          : null;
      const orderId = previous ? previous.oid : b.oid ? id.parse(b.oid) : null;
      const items =
        lineId || (!previous && orderId)
          ? await q(
              `select i.id,i.oid,${itemDescription} as description,${itemUnit} as unit,${itemQuantity} as qty
             from order_items i join production_orders o on o.id=i.oid
             where i.active and ($1::int is null or i.id=$1) and ($2::int is null or o.id=$2)`,
              lineId,
              orderId,
            )
          : [];
      valid(
        !(lineId || (!previous && orderId)) || items.length === 1,
        "Выберите доступную позицию заказа",
      );
      const [item] = items;
      if (item && (!previous || previous.category !== category)) {
        const [duplicate] = await q(
          "select id from tasks where line=$1 and category=$2 and not canceled and ($3::int is null or id<>$3)",
          item.id,
          category,
          taskId,
        );
        valid(!duplicate, "Эта позиция заказа уже добавлена в раздел плана");
      }
      const stockItem = b.stock_item ? id.parse(b.stock_item) : null;
      const [stock] = stockItem
        ? await q(
            "select name,unit from catalog where id=$1 and active and kind='Полуфабрикат'",
            stockItem,
          )
        : [];
      valid(
        !stockItem || (stock && category !== 1),
        "Выберите складскую позицию для выпуска",
      );
      const fromOrder = !previous && item && !stock;
      const args = [
        b.day,
        category,
        stock?.name ||
          (fromOrder
            ? item.description
            : str.parse(b.description ?? previous?.description)),
        stock?.unit ||
          (fromOrder ? item.unit : str.parse(b.unit ?? previous?.unit)),
        qty.parse(fromOrder ? item.qty : (b.qty ?? previous?.qty)),
        id.max(99).parse(b.priority),
        stockItem,
      ];
      if (taskId)
        valid(
          (
            await q(
              "update tasks set category=$2,description=$3,unit=$4,qty=$5,priority=$6,stock_item=$7,uid=null,source=case when calculation is not null then null else source end,calculation=null where day=$1 and id=$8 and beg is null and not canceled returning id",
              ...args,
              taskId,
            )
          ).length,
        );
      else {
        await q(
          "insert into tasks(day,category,description,unit,qty,priority,stock_item,oid,line,source) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
          ...args,
          item?.oid ?? null,
          item?.id ?? null,
          item && category === 1 ? "cake-" + item.id : null,
        );
      }
      break;
    }
    case "cancel":
      await ensurePlan(b.day, { allowApproved: true });
      valid(
        (
          await q(
            "update tasks set canceled=true,source=null where id=$1 and day=$2 and beg is null and not canceled returning id",
            id.parse(b.id),
            b.day,
          )
        ).length,
      );
      break;
    case "approve": {
      await ensurePlan(b.day);
      valid(
        (
          await q(
            "select 1 from tasks where day=$1 and not canceled and fin is null",
            b.day,
          )
        ).length,
        "Добавьте задачи в план",
      );
      valid(
        (
          await q(
            "select 1 from shifts join users on users.id=uid where day=$1 and active and not admin",
            b.day,
          )
        ).length,
        "Укажите смену в графике на этот день",
      );
      await q(
        "update plans set approved=true,version=version+1 where day=$1",
        b.day,
      );
      break;
    }
    case "revise":
      valid(
        false,
        "Утверждённый план не снимается. Редактируйте задачи, которые ещё не начались",
      );
      break;
    case "startOrderItem":
    case "cakeDone": {
      const [today] = await q(
        "select ((now() at time zone 'Europe/Moscow')::date)::text as date",
      );
      const [item] = await q(
        `select i.*, ${itemUnit} as unit,${itemQuantity} as planned_qty
         from order_items i join production_orders o on o.id=i.oid where i.id=$1 and i.active`,
        id.parse(b.line),
      );
      valid(item, "Позиция заказа недоступна цеху");
      const [existing] = await q(
        "select * from tasks where line=$1 and category=1 and not canceled order by (fin is not null) desc,(beg is not null) desc,id limit 1",
        item.id,
      );
      valid(!existing?.missed_at, "Сначала верните задачу в работу в плане");
      if (a === "startOrderItem") {
        valid(
          item.kind === "Торт",
          "Фото перед готовностью требуется для торта",
        );
        if (existing) {
          valid(!existing.fin, "Позиция уже готова");
          check(
            !existing.beg || existing.uid === u,
            "Позиция уже в работе у коллеги",
          );
          await q(
            "update tasks set uid=$2,beg=coalesce(beg,now()) where id=$1",
            existing.id,
            u,
          );
          return { task: existing.id };
        }
        await q(
          "insert into plans(day) values($1) on conflict(day) do nothing",
          today.date,
        );
        const [started] = await q(
          "insert into tasks(day,category,source,oid,line,description,unit,qty,priority,uid,beg) values($1,1,'cake-'||$2::int,$3,$2,$4,$5,$6,1,$7,now()) returning id",
          today.date,
          item.id,
          item.oid,
          item.title,
          item.unit,
          item.planned_qty,
          u,
        );
        return { task: started.id };
      }
      if (item.kind === "Торт") {
        valid(
          existing &&
            (
              await q(
                "select id from media where task=$1 and kind='Весы' limit 1",
                existing.id,
              )
            ).length,
          "Сначала отправьте фото торта на весах",
        );
      }
      const result = qty.parse(
        item.kind === "Торт"
          ? b.result
          : existing && existing.unit !== item.unit
            ? existing.qty
            : item.planned_qty,
      );
      if (existing) {
        valid(!existing.fin, "Позиция уже готова");
        check(
          !existing.beg || existing.uid === u,
          "Позиция уже в работе у коллеги",
        );
        await q(
          "update tasks set uid=$2,beg=coalesce(beg,now()),fin=now(),result=$3 where id=$1",
          existing.id,
          u,
          result,
        );
        await notifyCompletion(q, existing.id);
        return { task: existing.id };
      }
      await q(
        "insert into plans(day) values($1) on conflict(day) do nothing",
        today.date,
      );
      const [done] = await q(
        "insert into tasks(day,category,source,oid,line,description,unit,qty,priority,uid,beg,fin,result) values($1,1,'cake-'||$2::int,$3,$2,$4,$5,$6,1,$7,now(),now(),$8) returning id",
        today.date,
        item.id,
        item.oid,
        item.title,
        item.unit,
        item.planned_qty,
        u,
        result,
      );
      await notifyCompletion(q, done.id);
      return { task: done.id };
    }
    case "reopenOrderItem": {
      const [task] = await q(
        `select t.id,t.uid,t.fin,t.day::text as date,p.version from tasks t join plans p using(day)
         where t.id=$1 and not t.canceled and t.stock_item is null and (${startedOrderTask}) for update of t`,
        id.parse(b.id),
      );
      check(
        task && (admin || task.uid === u),
        "Снять готовность может руководитель или кондитер, который её отметил",
      );
      valid(
        task.fin &&
          new Date(task.fin).toISOString() ===
            z.iso.datetime().parse(b.finishedAt),
        "Статус изменился. Обновите карточку заказа",
      );
      const [invoice] = await q(
        "select * from invoices where task=$1 or id in (select invoice from invoice_tasks where task=$1)",
        task.id,
      );
      valid(
        !invoice ||
          ["Черновик", "Возвращена", "На проверке"].includes(invoice.status),
        "Накладная уже подтверждена или передана в iiko. Сначала верните её на доработку",
      );
      if (invoice?.status === "На проверке") {
        await invoiceSnapshot(q, invoice, u);
        await q(
          "update invoices set status='Черновик',revision=revision+1 where id=$1",
          invoice.id,
        );
      }
      await q("update tasks set fin=null,result=null where id=$1", task.id);
      await q(
        "delete from telegram_outbox where status='queued' and event in ($1,$2)",
        "task:" + task.id,
        "plan:" + task.date + ":" + task.version,
      );
      return { task: task.id, message: "Позиция возвращена в работу" };
    }
    case "start":
    case "finish": {
      const [t] = await q(
        `select t.*, t.day::text as shift_day from tasks t join plans using(day)
         where t.id=$1 and not canceled and (approved or ($2 and (${startedOrderTask}))) for update of t`,
        id.parse(b.id),
        a === "finish",
      );
      check(t && !t.fin && !t.missed_at);
      check(
        t.beg ? t.uid === u : (await shift(t.shift_day, u)).length,
        t.beg ? "Задачу уже взял коллега" : "Задача доступна сотрудникам смены",
      );
      if (a === "start") {
        valid(!t.beg);
        await q("update tasks set uid=$2,beg=now() where id=$1", t.id, u);
      } else {
        const result = qty.parse(b.result);
        if (t.unit === "шт")
          valid(Number.isInteger(result), "Укажите целое количество штук");
        if (t.category === 1 && t.line) {
          const [line] = await q(
            "select kind from order_items where id=$1",
            t.line,
          );
          if (line?.kind === "Торт") {
            valid(
              (
                await q(
                  "select id from media where task=$1 and kind='Весы' limit 1",
                  t.id,
                )
              ).length,
              "Сначала отправьте фото торта на весах",
            );
          }
        }
        if (t.category === 1 && t.line)
          valid(
            !(
              await q(
                "select id from tasks where line=$1 and category=1 and fin is not null and not canceled",
                t.line,
              )
            ).length,
            "Эта позиция уже готова",
          );
        await q(
          "update tasks set uid=$2,beg=coalesce(beg,now()),fin=now(),result=$3,note=$4 where id=$1",
          t.id,
          u,
          result,
          z
            .string()
            .max(1500)
            .parse(b.note ?? ""),
        );
        if (t.stock_item) {
          const [move] = await q(
            "insert into movements(item,actor,delta,kind,reason,production_task) values($1,$2,$3,'Приход','Выпуск по плану',$4) returning id",
            t.stock_item,
            u,
            result,
            t.id,
          );
          await stockLot(q, move.id, t.stock_item, result);
        }
        await notifyCompletion(q, t.id);
        return { task: t.id };
      }
      break;
    }
    case "move": {
      const item = id.parse(b.item),
        kind = z.enum(["Приход", "Расход", "Корректировка"]).parse(b.kind);
      let delta =
        qty.parse(Math.abs(b.delta)) *
        (kind === "Расход" || (kind === "Корректировка" && b.delta < 0)
          ? -1
          : 1);
      valid(
        (
          await q(
            "select id from catalog where id=$1 and active and kind in ('Сырьё','Полуфабрикат') and coalesce((select sum(delta) from movements where item=$1),0)+$2>=0",
            item,
            delta,
          )
        ).length,
        "Недостаточно остатка",
      );
      const [move] = await q(
        "insert into movements(item,actor,delta,kind,reason) values($1,$2,$3,$4,$5) returning id",
        item,
        u,
        delta,
        kind,
        str.parse(b.reason),
      );
      await stockLot(q, move.id, item, delta, b);
      break;
    }
    case "invoice": {
      const t = admin
        ? (
            await q(
              "select * from tasks where id=$1 and not canceled",
              id.parse(b.task),
            )
          )[0]
        : await own(b.task);
      valid(
        t?.oid && t.fin && t.category === 1,
        "Сначала отметьте, что торт готов",
      );
      await checkInvoiceOrder(q, t.id);
      const draftSave = b.draft === true;
      const lines = z
        .array(
          z.object({
            id: id.optional(),
            name: str.optional(),
            unit: z.enum(["г", "кг", "шт", "л", "мл"]).optional(),
            qty: draftSave ? qty.optional() : qty,
          }),
        )
        .min(draftSave ? 0 : 1)
        .max(100)
        .parse(b.lines);
      for (const l of lines) {
        if (!l.id) {
          l.name = draftSave ? l.name || "" : str.parse(l.name);
          l.unit = l.unit || "кг";
          continue;
        }
        const [c] = await q(
          "select name,coalesce(unit,'кг') unit from catalog where id=$1 and kind in ('Компонент','Начинка','Продукт','Сырьё','Полуфабрикат') and active",
          l.id,
        );
        valid(c);
        Object.assign(l, c);
      }
      const [old] = await q(
        "select * from invoices where task=$1 or id in (select invoice from invoice_tasks where task=$1)",
        t.id,
      );
      valid(!old?.doc, "Откройте актуальную форму накладной");
      if (old) {
        valid(
          admin || ["Черновик", "Возвращена"].includes(old.status),
          "Накладная уже отправлена на проверку",
        );
        valid(
          id.parse(b.revision) === old.revision,
          "Откройте актуальную версию накладной",
        );
        await invoiceSnapshot(q, old, u);
        await q(
          "update invoices set kg=$2,lines=$3,note=$4,status=$5,revision=revision+1,review_note=null,entered=null,manager=null where id=$1",
          old.id,
          qty.parse(b.kg),
          JSON.stringify(lines),
          z
            .string()
            .max(1500)
            .parse(b.note ?? ""),
          draftSave ? "Черновик" : "На проверке",
        );
      } else {
        await q(
          "insert into invoices(task,uid,kg,lines,note,status) values($1,$2,$3,$4,$5,$6)",
          t.id,
          t.uid,
          qty.parse(b.kg),
          JSON.stringify(lines),
          z
            .string()
            .max(1500)
            .parse(b.note ?? ""),
          draftSave ? "Черновик" : "На проверке",
        );
      }
      break;
    }
    case "withdrawInvoice": {
      const [old] = await q(
        "select * from invoices where id=$1 and uid=$2",
        id.parse(b.id),
        u,
      );
      check(old, "Накладная недоступна");
      if (old.task) await checkInvoiceOrder(q, old.task);
      valid(
        old.status === "На проверке" && old.revision === id.parse(b.revision),
        "Вернуть можно только актуальную накладную, которая ещё на проверке",
      );
      await invoiceSnapshot(q, old, u);
      await q(
        "update invoices set status='Черновик',revision=revision+1 where id=$1",
        old.id,
      );
      return { message: "Накладная возвращена в черновик" };
    }
    case "invoiceReview":
    case "iiko": {
      check(admin);
      const [old] = await q(
        `select i.*, t.oid as order_id, o.info->>'paymentMode' as payment_mode
         from invoices i left join tasks t on t.id=i.task left join orders o on o.id=t.oid
         where i.id=$1 for update of i`,
        id.parse(b.id),
      );
      valid(
        old && id.parse(b.revision) === old.revision,
        "Откройте актуальную версию накладной",
      );
      if (old.task) await checkInvoiceOrder(q, old.task);
      valid(a !== "iiko", "Интеграция iiko отключена");
      const next = z.enum(["Возвращена", "Подтверждена"]).parse(b.status);
      valid(
        old.status === "На проверке" ||
          (next === "Возвращена" &&
            ["Подтверждена", "Выгружена"].includes(old.status)),
        "Проверьте статус накладной",
      );
      const note = next === "Возвращена" ? str.parse(b.note) : null;
      if (
        !old.doc &&
        next === "Подтверждена" &&
        old.payment_mode === "barter"
      ) {
        await q(
          `insert into expenses(day,category,note,amount,actor,barter_invoice)
           values((now() at time zone 'Europe/Moscow')::date,'Реклама',$1,$2,$3,$4)
           on conflict(barter_invoice) do update set
             day=excluded.day, amount=excluded.amount, actor=excluded.actor, void=false`,
          "Бартер · заказ №" + old.order_id + " · накладная №" + old.id,
          money.parse(b.barterCost),
          u,
          old.id,
        );
      }
      if (next === "Возвращена") {
        await q(
          "update expenses set void=true where barter_invoice=$1 and not void",
          old.id,
        );
      }
      await invoiceSnapshot(q, old, u);
      await q(
        "update invoices set status=$2,revision=revision+1,review_note=$3,manager=$4,reviewed_at=now(),entered=case when $2='Выгружена' then now() else null end where id=$1",
        old.id,
        next,
        note,
        u,
      );
      return { message: next };
    }
    case "stageRef":
    case "upload": {
      let line = null;
      if (a === "stageRef") check(admin);
      else if (b.task) await own(b.task);
      else {
        check(admin);
        const rows = await q(
          "select i.id from order_items i join orders o on i.oid=o.id where o.id=$1 and not o.archived and i.active and i.kind='Торт' and ($2::int is null or i.id=$2)",
          id.parse(b.oid),
          b.line ? id.parse(b.line) : null,
        );
        valid(rows.length === 1, "Выберите торт");
        line = rows[0].id;
      }
      const { mime, data } = attachment(b.data);
      valid(
        mime && data.length <= 8 * 1024 * 1024,
        "JPEG, PNG или MP4 до 8 МБ",
      );
      if (a === "stageRef" || !b.task || b.kind === "Весы")
        valid(
          mime.startsWith("image/"),
          "Референс должен быть в формате JPEG или PNG",
        );
      if (a === "stageRef") {
        const token = randomUUID();
        await q(
          "delete from pending_refs where created<now()-interval '1 hour'",
        );
        await q(
          "insert into pending_refs(token,owner_id,mime,data) values($1,$2,$3,$4)",
          token,
          u,
          mime,
          data,
        );
        return { token };
      }
      await q(
        "insert into media(task,oid,kind,mime,data,line) values($1,$2,$3,$4,$5,$6)",
        b.task || null,
        b.task ? null : b.oid,
        b.task
          ? z.enum(["Весы", "Стол", "Instagram"]).parse(b.kind)
          : "Референс",
        mime,
        data,
        line,
      );
      return { bytes: data.length };
    }
    default:
      check(false);
  }
}
