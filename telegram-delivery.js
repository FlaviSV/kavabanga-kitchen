import { z } from "zod";
import { check } from "./common.js";

export const validTelegramToken = (token) =>
  /^\d+:[\w-]{25,}$/.test(token ?? "");

async function enqueue(q, event, chat, message) {
  await q(
    "insert into telegram_outbox(event,chat,message) values($1,$2,$3) on conflict(event) do nothing",
    event,
    chat,
    Array.from(message).slice(0, 3900).join(""),
  );
}
export async function notifyOrder(q, oid) {
  const [order] = await q(
    "select due::text,info->>'time' as time,info->>'place' as place from production_orders where id=$1",
    oid,
  );
  if (!order) return;
  const [announced] = await q(
    "insert into order_announcements(oid) values($1) on conflict do nothing returning oid",
    oid,
  );
  if (!announced) return;
  const [delivery] = await q(
    "select chat from telegram_delivery where id=1 and orders and chat<>''",
  );
  if (!delivery) return;
  const lines = await q(
    "select title,qty,kg,kind from order_items where oid=$1 and active order by position",
    oid,
  );
  const date = order.due.split("-").reverse().join(".");
  await enqueue(
    q,
    "order:" + oid,
    delivery.chat,
    [
      "Kitchen · новый заказ №" + oid,
      "Выдача " + [date, order.time, order.place].filter(Boolean).join(" · "),
      ...lines.map(
        (line) =>
          "• " +
          line.title +
          " · " +
          line.kg +
          " кг" +
          (line.kind === "Продукт" ? " · " + line.qty + " шт." : ""),
      ),
    ].join("\n"),
  );
}

export async function planReport(q, day) {
  const rows = await q(
    `select t.oid,t.category,t.stock_item,t.description,t.unit,t.qty,t.result,t.fin,t.missed_at,t.miss_reason,i.title,u.name
    from tasks t left join order_items i on i.id=t.line left join users u on u.id=t.uid
    where t.day=$1 and not t.canceled order by t.category,t.priority,t.id`,
    day,
  );
  const done = rows.filter((t) => t.fin);
  const lines = rows.map((t) => {
    const title =
      t.title ||
      (t.oid
        ? "Заказ №" + t.oid
        : t.stock_item
          ? t.description
          : "Задача категории " + t.category);
    return (
      (t.fin ? "✓ " : t.missed_at ? "× " : "• ") +
      title +
      " · " +
      (t.result ?? t.qty) +
      " " +
      t.unit +
      (t.fin
        ? " · " + t.name
        : t.missed_at
          ? " · " + t.name + " · " + t.miss_reason
          : "")
    );
  });
  return {
    rows,
    done,
    text: [
      "Kitchen · " + day.split("-").reverse().join("."),
      "Готово " + done.length + " из " + rows.length,
      ...lines,
    ].join("\n"),
  };
}

export async function notifyCompletion(q, taskId) {
  const [delivery] = await q(
    "select * from telegram_delivery where id=1 and chat<>''",
  );
  if (!delivery) return;
  const [task] = await q(
    `select t.day::text as date,p.approved,p.version,t.oid,t.result,t.unit,i.title,u.name
    from tasks t join plans p using(day) left join order_items i on i.id=t.line join users u on u.id=t.uid where t.id=$1`,
    taskId,
  );
  if (delivery.tasks)
    await enqueue(
      q,
      "task:" + taskId,
      delivery.chat,
      "Kitchen · задача выполнена\n" +
        (task.title ||
          (task.oid ? "Заказ №" + task.oid : "Задача №" + taskId)) +
        " · " +
        task.result +
        " " +
        task.unit +
        " · " +
        task.name,
    );
  if (delivery.plans && task.approved) {
    const report = await planReport(q, task.date);
    if (report.rows.length === report.done.length)
      await enqueue(
        q,
        "plan:" + task.date + ":" + task.version,
        delivery.chat,
        "План выполнен\n" + report.text,
      );
  }
}

export async function telegramCommand(q, action, body) {
  if (action === "telegramConfig") {
    const data = z
      .object({
        chat: z
          .string()
          .trim()
          .regex(/^(?:-?[0-9]{1,20})?$/),
        tasks: z.boolean(),
        plans: z.boolean(),
        orders: z.boolean().optional(),
      })
      .parse(body);
    await q(
      "insert into telegram_delivery(id,chat,tasks,plans,orders) values(1,$1,$2,$3,coalesce($4,true)) on conflict(id) do update set (chat,tasks,plans,orders)=($1,$2,$3,coalesce($4,telegram_delivery.orders))",
      data.chat,
      data.tasks,
      data.plans,
      data.orders ?? null,
    );
    return { message: "Настройки Telegram сохранены" };
  }
  const date = z.iso.date().parse(body.day);
  const report = await planReport(q, date);
  if (action === "reportCopy") return { text: report.text };
  check(
    validTelegramToken(process.env.TELEGRAM_BOT_TOKEN),
    "Укажите токен уведомлений на сервере",
  );
  const [delivery] = await q(
    "select chat from telegram_delivery where id=1 and chat<>''",
  );
  check(delivery, "Укажите ID чата");
  await enqueue(q, "manual:" + crypto.randomUUID(), delivery.chat, report.text);
  return { message: "Отчёт поставлен в очередь отправки" };
}

export function startTelegramDelivery(db, token) {
  if (!validTelegramToken(token)) return;
  let busy = false;
  const timer = setInterval(async () => {
    if (busy) return;
    busy = true;
    let job;
    try {
      job = await db.tx(
        async (q) =>
          (
            await q(`update telegram_outbox set status='sending',attempts=attempts+1
        where event=(select event from telegram_outbox where status='queued' and next_at<=now() order by next_at limit 1 for update skip locked)
        returning *`)
          )[0],
      );
      if (!job) return;
      const response = await fetch(
        "https://api.telegram.org/bot" + token + "/sendMessage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: job.chat, text: job.message }),
          signal: AbortSignal.timeout(12000),
        },
      );
      const result = await response.json();
      if (result.error_code === 429 && job.attempts < 8) {
        const delay = Math.max(
          5,
          Math.min(86400, Number(result.parameters?.retry_after) || 60),
        );
        await db.tx((q) =>
          q(
            "update telegram_outbox set status='queued',next_at=now()+$2*interval '1 second' where event=$1",
            job.event,
            delay,
          ),
        );
      } else {
        await db.tx((q) =>
          q(
            "update telegram_outbox set status=$2,last_error=$3 where event=$1",
            job.event,
            result.ok ? "sent" : "failed",
            result.ok ? null : "Ответ Telegram " + response.status,
          ),
        );
      }
    } catch {
      if (job)
        await db
          .tx((q) =>
            q(
              "update telegram_outbox set status='unknown',last_error='Telegram не подтвердил доставку' where event=$1",
              job.event,
            ),
          )
          .catch(() => {});
    } finally {
      busy = false;
    }
  }, 3000);
  timer.unref();
}
