import { z } from "zod";
import { id, qty, valid } from "./common.js";

const spec = z.object({
  line: id.optional(),
  kind: z.enum(["Торт", "Продукт"]),
  title: z.string().trim().max(120).optional(),
  item: id,
  kg: z.unknown().optional(),
  qty: z.unknown().optional(),
  design: z.string().max(1500).optional(),
  refs: z.array(z.uuid()).max(30).default([]),
});
export async function collectItems(q, b, lookup) {
  const raw = b.items ?? [b];
  const values = z.array(spec).min(1).max(100).parse(raw);
  const old = b.id
    ? await q(
        "select * from order_items where oid=$1 and active order by position",
        b.id,
      )
    : [];
  if (b.items === undefined && old.length) {
    valid(old.length === 1, "Откройте заказ в обновлённом приложении");
    values[0].line = old[0].id;
    if (!values[0].title && old[0].title !== old[0].product)
      values[0].title = old[0].title;
  }
  const result = [];
  const seen = new Set();
  for (const v of values) {
    const cake = v.kind === "Торт";
    const original = old.find((l) => l.id === v.line);
    if (v.line) {
      valid(
        original && !seen.has(v.line),
        "Позиция уже изменена или принадлежит другому заказу",
      );
      seen.add(v.line);
    }
    const snapshot =
      original && original.item === v.item && original.kind === v.kind;
    const c = snapshot
      ? { name: original.product, amount: original.unit_weight }
      : await lookup(v.item, cake ? "Начинка" : v.kind);
    const count = cake ? 1 : id.max(100000).parse(v.qty);
    valid(cake || !v.refs.length, "Референсы доступны только для тортов");
    const kg = cake
      ? qty.parse(v.kg)
      : (Math.round(+c.amount * 1000) * count) / 1000;
    valid(kg > 0, "Нужен вес изделия");
    result.push({
      ...v,
      title: cake && v.title ? v.title : c.name,
      kg,
      qty: count,
      product: c.name,
      catalogPrice: cake ? null : c.sale_price,
      unit_weight: c.amount,
      design: cake ? v.design?.trim() || null : null,
    });
  }
  return result;
}
export async function saveItems(q, oid, items, uid, draft) {
  await q("update order_items set active=false where oid=$1 and active", oid);
  const ids = [];
  for (const [i, l] of items.entries()) {
    const args = [
      oid,
      i + 1,
      l.kind,
      l.title,
      l.item,
      l.product,
      l.unit_weight,
      l.kg,
      l.qty,
      l.design,
    ];
    const [record] = l.line
      ? await q(
          "update order_items set (position,kind,title,item,product,unit_weight,kg,qty,design,active)=($2,$3,$4,$5,$6,$7,$8,$9,$10,true) where oid=$1 and id=$11 returning id",
          ...args,
          l.line,
        )
      : await q(
          "insert into order_items(oid,position,kind,title,item,product,unit_weight,kg,qty,design) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) returning id",
          ...args,
        );
    valid(record);
    ids.push(record.id);
    for (const token of l.refs) {
      const refs = draft
        ? await q(
            `insert into media(oid,line,kind,mime,data)
         select $3,$4,'Референс',mime,data from order_draft_photos
         where token=$1 and owner=$2 and draft=$5 returning id`,
            token,
            uid,
            oid,
            record.id,
            draft,
          )
        : await q(
            `with src as (delete from pending_refs where token=$1 and owner_id=$2 and created>now()-interval '1 hour' returning mime,data)
    insert into media(oid,line,kind,mime,data) select $3,$4,'Референс',mime,data from src returning id`,
            token,
            uid,
            oid,
            record.id,
          );
      valid(refs.length, "Истёк срок загрузки. Выберите фотографии заново.");
    }
  }
  return ids;
}
