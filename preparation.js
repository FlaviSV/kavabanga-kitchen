import { z } from "zod";
import { check, valid, id, qty, day } from "./common.js";

const round = (value) => Math.round(value * 1000) / 1000;
const dateSQL = "(now() at time zone 'Europe/Moscow')::date";

export async function savePreparation(q, b) {
  const item = id.parse(b.item);
  const days = b.days ? id.max(3650).parse(b.days) : null;
  const rules = z
    .array(z.object({ product: id, rate: qty }))
    .max(500)
    .parse(b.rules);
  valid(
    new Set(rules.map((r) => r.product)).size === rules.length,
    "Повтор изделия в нормах",
  );
  valid(
    (
      await q(
        "update catalog set shelf_days=$2 where id=$1 and active and kind='Полуфабрикат' returning id",
        item,
        days,
      )
    ).length,
  );
  await q("delete from prep_rules where prep=$1", item);
  for (const rule of rules) {
    valid(
      (
        await q(
          "insert into prep_rules(product,prep,rate) select id,$1,$2 from catalog where id=$3 and kind in ('Начинка','Продукт') returning product",
          item,
          rule.rate,
          rule.product,
        )
      ).length,
    );
  }
  return { message: "Срок и нормы сохранены" };
}

export async function stockLot(q, movement, item, delta, body = {}) {
  const [prep] = await q(
    "select shelf_days from catalog where id=$1 and kind='Полуфабрикат'",
    item,
  );
  if (!prep) return;
  if (delta > 0) {
    const made = body.made ? day.parse(body.made) : null;
    const expires = body.expires ? day.parse(body.expires) : null;
    const added = await q(
      `with d as (select coalesce($4::date,${dateSQL}) as made)
 insert into prep_lots(movement,item,original,remaining,made,expires)
 select $1,$2,$3,$3,made,coalesce($5::date,made+$6::int) from d
 where made<=${dateSQL} and ($5::date is null or $5::date>=made) returning id`,
      movement,
      item,
      delta,
      made,
      expires,
      prep.shelf_days,
    );
    valid(added.length, "Проверьте даты партии");
    return;
  }
  let rest = -delta;
  const lots = await q(
    "select id,remaining from prep_lots where item=$1 and remaining>0 and ($2::int is null or id=$2) and (not $3::boolean or expires>=(now() at time zone 'Europe/Moscow')::date or (expires is null and $4::boolean)) order by expires nulls last,id for update",
    item,
    body.lot ? id.parse(body.lot) : null,
    body.kind === "Расход",
    prep.shelf_days == null,
  );
  for (const lot of lots) {
    const used = Math.min(rest, Number(lot.remaining));
    await q(
      "update prep_lots set remaining=remaining-$2 where id=$1",
      lot.id,
      used,
    );
    rest = round(rest - used);
    if (!rest) break;
  }
  valid(!rest, "Недостаточно остатка. Проверьте количество и сроки партий");
}

export async function dateLot(q, b) {
  valid(
    (
      await q(
        `update prep_lots set made=$2,expires=$3 where id=$1 and remaining>0 and expires is null and $2::date<=${dateSQL} and $3::date>=$2::date returning id`,
        id.parse(b.lot),
        day.parse(b.made),
        day.parse(b.expires),
      )
    ).length,
    "Проверьте даты и состояние партии",
  );
}

export async function buildPlan(q, date) {
  const rows = await q(
    `select i.*,o.info->>'note' as note from production_orders o join order_items i on i.oid=o.id
 where o.due=$1::date+1 and i.active and not exists(select 1 from tasks done where done.line=i.id and done.category=1 and done.fin is not null and not done.canceled) order by o.id,i.position`,
    date,
  );
  const rules = await q(
    "select r.*,c.name,c.unit from prep_rules r join catalog c on c.id=r.prep where c.active",
  );
  const needs = new Map();
  for (const line of rows) {
    const product = line.kind === "Продукт";
    const amount = Number(product ? line.qty : line.kg),
      unit = product ? "шт" : "кг";
    const parts = rules
      .filter((r) => r.product === line.item)
      .map((r) => {
        const required =
          Math.ceil(
            (Math.round(r.rate * 1000) * Math.round(amount * 1000)) / 1000,
          ) / 1000;
        needs.set(r.prep, round((needs.get(r.prep) || 0) + required));
        return r.name + " · " + required + " " + r.unit;
      });
    const title = [
      line.title,
      line.title !== line.product && line.product,
      line.design,
      line.note,
    ]
      .filter(Boolean)
      .join(" · ")
      .slice(0, 1500);
    for (const category of [1, 2]) {
      const source = (category === 1 ? "cake-" : "prep-") + line.id;
      const desc =
        category === 1
          ? title
          : line.title +
            " · " +
            (parts.join(", ") || "Уточнить состав и нормы");
      await q(
        `insert into tasks(day,category,source,oid,line,description,unit,qty,priority)
      select $1,$2,$3,$4,$5,$6,$7,$8,$2 where not exists(
      select 1 from tasks where line=$5 and category=$2 and not canceled and source is distinct from $3)
      on conflict(source) do update set description=excluded.description,unit=excluded.unit,qty=excluded.qty
      where tasks.day=excluded.day and tasks.category=2 and tasks.beg is null and not tasks.canceled`,
        date,
        category,
        source,
        line.oid,
        line.id,
        desc.slice(0, 1500),
        unit,
        amount,
      );
    }
  }
  // Recompute only untouched draft proposals. Locked and manually entered tasks count as incoming.
  const proposals = [];
  const items = await q(
    `select c.id,c.name,c.amount,c.unit,c.shelf_days,($1::date+1)::text as use_day,
 coalesce((select sum(remaining) from prep_lots where item=c.id and (expires>=$1::date+1 or (expires is null and c.shelf_days is null))),0) as usable,
 coalesce((select sum(remaining) from prep_lots where item=c.id and expires is null),0) as unknown,
 coalesce((select sum(remaining) from prep_lots where item=c.id and expires<$1::date+1),0) as expired,
 coalesce((select sum(t.qty) from tasks t join plans p on p.day=t.day where t.stock_item=c.id and t.day<=$1::date and (p.approved or t.day=$1)
 and not (t.day=$1 and t.calculation is not null and t.beg is null) and (c.shelf_days is null or t.day+c.shelf_days>=$1::date+1) and not t.canceled and t.fin is null and t.missed_at is null),0) as incoming
 from catalog c where active and kind='Полуфабрикат'`,
    date,
  );
  for (const item of items) {
    const need = needs.get(item.id) || 0;
    const deficit = round(
      need + Number(item.amount) - item.usable - item.incoming,
    );
    if (deficit <= 0) continue;
    const source = "stock-" + item.id + "-" + date;
    proposals.push(source);
    await q(
      `insert into tasks(day,category,source,description,unit,qty,priority,stock_item,calculation)
 values($1,3,$2,$3,$4,$5,3,$6,$7) on conflict(source) do update set qty=excluded.qty,unit=excluded.unit,calculation=excluded.calculation,description=excluded.description where tasks.beg is null and tasks.calculation is not null and not tasks.canceled`,
      date,
      source,
      item.name,
      item.unit,
      deficit,
      item.id,
      JSON.stringify({ ...item, need }),
    );
  }
  await q(
    "update tasks set canceled=true,source=null where day=$1 and beg is null and calculation is not null and not canceled and not (source=any($2::text[]))",
    date,
    proposals,
  );
}

export async function missed(q, b, user, restore) {
  const [task] = await q(
    `select t.*,exists(select 1 from shifts where day=t.day and uid=$2) as scheduled from tasks t join plans p using(day)
 where t.id=$1 and p.approved and not t.canceled and t.fin is null for update of t`,
    id.parse(b.id),
    user.id,
  );
  valid(task, "Задача уже закрыта или недоступна");
  check(
    task.beg ? task.uid === user.id || (restore && user.admin) : task.scheduled,
  );
  if (restore) {
    valid(task.missed_at, "Задача уже в работе");
    await q(
      "update tasks set missed_at=null,miss_reason=null,beg=null,uid=null where id=$1",
      task.id,
    );
  } else {
    valid(!task.missed_at, "Причина уже записана");
    valid(
      typeof b.reason === "string" &&
        b.reason.trim().length > 0 &&
        b.reason.length <= 1500,
      "Укажите причину невыполнения",
    );
    await q(
      "update tasks set missed_at=now(),miss_reason=$2,uid=$3,beg=coalesce(beg,now()) where id=$1",
      task.id,
      b.reason.trim(),
      user.id,
    );
  }
}
