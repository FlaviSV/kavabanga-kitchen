import { validTelegramToken } from "./telegram-delivery.js";
import { startedOrderTask } from "./production.js";

export async function state(q, user) {
  const { id, admin } = user;
  let where = admin ? "" : " where uid=" + Number(id);
  const tasks = await q(
    `select t.*,t.day::text as date,p.version,o.due::text as due,coalesce(i.title,o.product) product,i.kind as item_kind from tasks t join plans p using(day) left join orders o on o.id=t.oid left join order_items i on i.id=t.line where not canceled ${admin ? "" : `and ((t.beg is not null and t.uid=${Number(id)} and (approved or t.fin is not null or (${startedOrderTask}))) or (approved and t.beg is null and exists(select from shifts s where s.day=t.day and s.uid=${Number(id)})))`} order by priority,t.id`,
  );
  const result = {
    user,
    views: Object.fromEntries(
      (
        await q("select page,options from view_preferences where uid=$1", id)
      ).map(({ page, options }) => [page, options]),
    ),
    tasks,
    shifts: await q("select *,day::text as date from shifts" + where),
    attendance: await q(
      "select * from attendance" + where + " order by id desc",
    ),
    invoices: await q(
      `select i.*,t.oid as order_id,coalesce(o.archived,true) as order_archived
       from invoices i join tasks t on t.id=i.task left join orders o on o.id=t.oid
       ${admin ? "" : "where i.uid=$1 and not o.archived"} order by i.id desc`,
      ...(admin ? [] : [id]),
    ),
    catalog: await q(
      "select c.*,p.rev as photo,coalesce((select sum(delta) from movements where item=c.id),0) stock from catalog c left join catalog_photos p on p.item=c.id " +
        (admin
          ? ""
          : "where active and kind in ('Сырьё','Полуфабрикат','Компонент','Начинка','Продукт')") +
        " order by c.id",
    ),
    media: await q(
      "select id,oid,task,mime,kind,at,line from media m" +
        (admin
          ? ""
          : ` where task in (select id from tasks t join plans using(day) where (approved or fin is not null or (${startedOrderTask})) and not canceled and uid=` +
            Number(id) +
            ") or (m.kind='Весы' and exists(select from tasks t join order_items i on i.id=t.line join production_orders o on o.id=i.oid where t.id=m.task and t.fin is not null and t.category=1 and not t.canceled and i.active and not o.archived)) or exists(select 1 from order_items i join production_orders o on o.id=i.oid where i.id=m.line and i.active and not o.archived)") +
        " order by id",
    ),
  };
  if (!admin)
    result.schedule = await q(
      "select s.id,s.day::text as date,s.uid,u.name,s.beg,s.fin from shifts s join users u on u.id=s.uid where not u.admin order by s.day,u.name",
    );
  if (!admin)
    result.orderNotices = await q(
      `select a.oid as id,a.at::text as at,o.due::text as date,o.product,o.info->>'place' as place,
       count(*) over()::int as count
       from order_announcements a join production_orders o on o.id=a.oid
       where a.at>coalesce((select through from order_notice_reads where uid=$1),'-infinity')
       order by a.at desc,a.oid desc limit 25`,
      id,
    );
  if (!admin)
    result.cakeStatus = await q(
      "select line,max(id) filter(where fin is not null) as task,max(fin) as finished_at,bool_or(fin is not null) done,bool_or(beg is not null and fin is null and uid<>$1) taken from tasks where category=1 and line is not null and not canceled group by line",
      id,
    );
  if (!admin)
    result.calendar = await q(
      `select o.id,o.revision,confirmation.at as acknowledged_at,
       o.due::text as date,o.product,o.kg,o.qty,o.price,o.price-payment.paid as rest,
       payment.entries as payments,o.info->>'note' as note,o.info->>'kind' as kind,
       o.info->>'place' as place,o.info->>'time' as time,o.info->>'customer' as customer,
       o.info->>'contact' as contact,o.info->>'origin' as origin,
       o.info->>'socialNetwork' as "socialNetwork",o.info->>'socialHandle' as "socialHandle",
       coalesce(o.info->>'delivery'='true',false) delivery,
       case when o.info->>'delivery'='true' then o.info->>'address' end as address,
       case when o.info->>'delivery'='true' then o.info->>'recipient' end as recipient
       from production_orders o
       left join order_acknowledgements confirmation
         on confirmation.oid=o.id and confirmation.revision=o.revision and confirmation.uid=$1
       cross join lateral (
         select coalesce(sum(p.amount),0) as paid,
         coalesce(jsonb_agg(jsonb_build_object('id',p.id,'method',p.method,'date',p.paid::text,'amount',p.amount)
           order by p.paid,p.id),'[]'::jsonb) as entries
         from payments p where p.oid=o.id
       ) payment order by o.due,o.id`,
      id,
    );
  if (admin)
    Object.assign(result, {
      telegramDelivery: (
        await q("select chat,tasks,plans,orders from telegram_delivery")
      )[0],
      telegramRunning: validTelegramToken(process.env.TELEGRAM_BOT_TOKEN),
      telegramQueue: await q(
        "select event,status,last_error from telegram_outbox order by next_at desc limit 12",
      ),
      team: (await q("select login from team_login"))[0]?.login,
      orderDrafts: await q(
        "select id,updated_at,data->'fields'->>'customer' as customer,data->'fields'->>'due' as due,data->>'source' as source from order_drafts where owner=$1 order by updated_at desc",
        id,
      ),
      users: await q(
        "select id,name,login,active,admin from users order by id",
      ),
      orders: await q(
        `select o.*,due::text as date,price-coalesce((select sum(amount) from payments where oid=o.id),0) rest,
         coalesce((select jsonb_agg(jsonb_build_object('uid',a.uid,'name',u.name,'at',a.at) order by a.at,a.uid)
           from order_acknowledgements a join users u on u.id=a.uid
           where a.oid=o.id and a.revision=o.revision),'[]'::jsonb) acknowledgements
         from orders o where not archived order by due,id`,
      ),
      cakeRegister: await q(
        `select o.id,o.due::text as date,o.price,o.archived,o.info->>'time' as time,o.info->>'customer' as customer,
         jsonb_agg(jsonb_build_object('id',i.id,'title',i.title,'kg',i.kg) order by i.position) as cakes
         from orders o join order_items i on i.oid=o.id and i.active and i.kind='Торт'
         group by o.id order by o.due desc,o.id desc`,
      ),
      released: await q("select id from production_orders"),
      invoiceHistory: await q(
        "select invoice,revision,at,actor,snapshot->>'status' status,snapshot->>'kg' kg,snapshot->'lines' lines,snapshot->>'note' note from invoice_history order by revision desc",
      ),
      payments: await q("select *,paid::text as date from payments"),
      plans: await q("select *,day::text as date from plans"),
      movements: await q("select * from movements order by id desc"),
      settings: (await q("select * from settings"))[0],
      audit: await q("select * from audit order by id desc limit 100"),
      batches: await q("select hash,actor,at from batches"),
    });
  const records = admin ? result.orders : result.calendar;
  const byId = new Map(
    records.map((o) => {
      o.items = [];
      return [o.id, o];
    }),
  );
  const items = await q(
    "select i.id,i.oid,i.kind,i.title,i.product,i.design,i.kg,i.qty,i.position,p.rev as photo" +
      (admin ? ",i.item,i.unit_weight" : "") +
      (admin
        ? " from order_items i join orders o"
        : " from order_items i join production_orders o") +
      " on o.id=i.oid left join catalog_photos p on p.item=i.item and i.kind='Продукт' where i.active and not o.archived order by i.oid,i.position",
  );
  for (const item of items) byId.get(item.oid).items.push(item);
  return result;
}
