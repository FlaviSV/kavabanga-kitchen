import { z } from "zod";
import { check, valid, id, day, qty } from "./common.js";
import { lineError, totalCents, requisites } from "./document-math.js";
const text = z.string().trim().max(250).default("");
const fields = z.object(
  Object.fromEntries(Object.keys(requisites).map((k) => [k, text])),
);
export async function saveDefaults(q, b) {
  const settings = fields.parse(b);
  for (const [key, label] of Object.entries(requisites))
    valid(
      key === "supplier" || settings[key],
      "Заполните поле «" + label + "»",
    );
  await q("update workshop_settings set defaults=$1", JSON.stringify(settings));
}
const row = z.object({
  name: z.string().trim().max(1500),
  qty: text,
  price: text,
  unit: z.enum(["шт", "кг", "г", "л", "мл"]),
  code: text,
  task: id.optional(),
  id: id.optional(),
});
export async function saveDocument(q, b, user, snapshot) {
  const request = z.uuid().parse(b.request),
    draft = b.draft === true;
  const [previous] = await q(
    "select * from invoices where id=$1 for update",
    b.id ? id.parse(b.id) : null,
  );
  if (b.id) {
    check(previous && (user.admin || previous.uid === user.id));
    valid(
      ["Черновик", "Возвращена"].includes(previous.status) &&
        previous.revision === b.revision,
      "Обновите список. Версия или статус уже изменились",
    );
  } else {
    const [repeat] = await q(
      "select id,uid from invoices where request_id=$1",
      request,
    );
    if (repeat) {
      check(repeat.uid === user.id);
      return { id: repeat.id };
    }
  }
  const doc = z
    .object({
      date: day,
      time: z.iso.time({ precision: -1 }),
      concept: text,
      payment: text,
    })
    .parse(b.doc);
  doc.fields =
    previous?.doc?.fields ??
    (await q("select defaults from workshop_settings"))[0].defaults;
  const lines = z.array(row).max(100).parse(b.lines);
  const ids = lines.map((r) => r.task).filter(Boolean);
  valid(new Set(ids).size === ids.length, "Позиция заказа повторяется");
  const tasks = await q(
    `select t.id,t.uid,t.oid,t.fin,t.canceled,t.category,o.info->>'paymentMode' as mode from tasks t join production_orders o on o.id=t.oid join order_items i on i.id=t.line and i.active where t.id=any($1::int[])`,
    ids,
  );
  valid(
    tasks.length === ids.length && new Set(tasks.map((t) => t.oid)).size <= 1,
    "Выберите готовые позиции одного активного заказа",
  );
  check(
    tasks.every(
      (t) =>
        t.fin &&
        !t.canceled &&
        t.category === 1 &&
        (user.admin || t.uid === user.id),
    ),
  );
  if (previous?.task)
    valid(
      ids.includes(previous.task),
      "Сохраните связь с исходной позицией заказа",
    );
  const [dup] = await q(
    "select id from invoices where id is distinct from $1::int and (task=any($2::int[]) or id in(select invoice from invoice_tasks where task=any($2::int[])))",
    previous?.id ?? null,
    ids,
  );
  valid(!dup, "Позиция уже в другой накладной. Обновите список");
  if (!draft) {
    valid(lines.length, "Добавьте позицию");
    lines.forEach((line, index) => {
      const error = lineError(line, tasks[0]?.mode === "barter");
      valid(!error, "Строка " + (index + 1) + " · " + error);
    });
    doc.total = totalCents(lines) / 100;
    valid(doc.total <= 1e7, "Сумма превышает допустимую");
  }
  const status = draft ? "Черновик" : "На проверке";
  const data = [
    previous?.task ?? ids[0] ?? null,
    b.kg ? qty.parse(b.kg) : null,
    JSON.stringify(lines),
    z
      .string()
      .max(1500)
      .parse(b.note ?? ""),
    status,
    JSON.stringify(doc),
  ];
  let invoice = previous?.id;
  if (previous) {
    await snapshot(q, previous, user.id);
    await q(
      "update invoices set task=$1,kg=$2,lines=$3,note=$4,status=$5,doc=$6,review_note=null,manager=null,reviewed_at=null,revision=revision+1 where id=$7",
      ...data,
      invoice,
    );
    await q("delete from invoice_tasks where invoice=$1", invoice);
  } else {
    invoice = (
      await q(
        "insert into invoices(task,kg,lines,note,status,doc,uid,request_id) values($1,$2,$3,$4,$5,$6,$7,$8) returning id",
        ...data,
        user.id,
        request,
      )
    )[0].id;
  }
  if (ids.length)
    await q(
      "insert into invoice_tasks(task,invoice) select unnest($1::int[]),$2",
      ids,
      invoice,
    );
  return {
    id: invoice,
    message: draft ? "Черновик сохранён" : "Накладная на согласовании",
  };
}
