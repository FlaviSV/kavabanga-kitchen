import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { createInterface } from "node:readline";
import { PGlite } from "@electric-sql/pglite";
import { connect } from "../db.js";

// Parent tables precede tables that reference them.
const tables = [
  "users", "team_login", "catalog", "settings", "guests", "orders", "payments",
  "batches", "ledger", "shifts", "attendance", "plans", "order_items", "tasks",
  "movements", "invoices", "media", "invoice_history", "expenses",
  "iiko_catalog_map", "attendance_card_map", "telegram_delivery", "telegram_outbox", "audit",
  "view_preferences", "catalog_photos", "order_drafts", "order_draft_photos", "order_announcements", "order_notice_reads", "order_acknowledgements",
];
const skipped = ["sessions", "pending_refs", "schema_versions", "cook_devices"];
const version = "kavabanga-transfer-v1";

async function checkSchema(q, allowLegacy = false) {
  const found = (await q("select tablename from pg_tables where schemaname='public'")).map(x=>x.tablename).sort();
  const expected = allowLegacy ? tables.filter((t, i) => i <= tables.indexOf("audit") || found.includes(t)) : tables;
  const ignored = skipped.filter((t) => !allowLegacy || t !== "cook_devices" || found.includes(t));
  if (found.join(",") !== [...expected,...ignored].sort().join(",")) throw new Error("Схема базы отличается от ожидаемой");
  return expected;
}

async function exportSnapshot(source, destination) {
  const db = new PGlite(source);
  const output = await open(destination,"wx",0o600);
  const count = {};
  try {
    await db.transaction(async connection => {
      const q = async (s, ...p) => (await connection.query(s,p)).rows;
      const sourceTables = await checkSchema(q, true);
      await output.write(version+"\n");
      for (const table of sourceTables) {
        count[table]=0;
        await output.write("table:"+table+"\n");
        for(let offset=0;;offset+=16){
          const batch=await q(`select row_to_json(t)::text as json from ${table} t order by t.ctid limit 16 offset $1`,offset);
          for(const row of batch) await output.write(row.json+"\n");
          count[table]+=batch.length;
          if(batch.length<16)break;
        }
      }
      await output.write("counts:"+JSON.stringify(count)+"\n");
    });
    console.log("Экспортировано таблиц",tables.length,"записей",Object.values(count).reduce((a,b)=>a+b,0));
  } finally {await output.close();await db.close();}
}

async function importSnapshot(file) {
  const address = new URL(process.env.DATABASE_URL);
  if (address.pathname !== "/kitchen" || address.username !== "kitchen_app") throw new Error("Требуется отдельная БД Kitchen");
  const db=await connect();
  let input;
  try {
    await db.tx(async q=>{
      await checkSchema(q);
      for(const table of tables.filter(t=>!["catalog","settings"].includes(t))){
        if((await q(`select 1 from ${table} limit 1`)).length)throw new Error("База назначения уже используется");
      }
      await q("delete from catalog");
      await q("delete from settings");
      // Migration 006 deliberately preserves historical shifts with different hours.
      // Restore those rows before reinstating enforcement for future writes.
      await q("alter table shifts drop constraint shifts_check1");
      let step=-1, table, sawHeader=false, completed=false;
      const count={};
      input=createInterface({input:file==="-"?process.stdin:createReadStream(file),crlfDelay:Infinity});
      for await(const line of input){
        if(!sawHeader){
          if(line!==version)throw new Error("Неизвестный формат снимка");
          sawHeader=true;
        }else if(completed)throw new Error("Лишние данные после итогов");
        else if(line.startsWith("table:")){
          table=line.slice(6);
          if(table!==tables[++step])throw new Error("Неожиданный порядок таблиц");
          count[table]=0;
        }else if(line.startsWith("counts:")){
          if(step<tables.indexOf("audit")||JSON.stringify(count)!==line.slice(7))throw new Error("Неполный снимок");
          completed=true;
        }else{
          if(!table||!line.startsWith("{"))throw new Error("Неизвестная строка снимка");
          const record = table === "telegram_delivery"
            ? "(jsonb_build_object('orders',true)||$1::jsonb)::json"
            : "$1::json";
          await q(`insert into ${table} select * from json_populate_record(null::${table},${record})`,line);
          count[table]++;
        }
      }
      if(!completed)throw new Error("Не найден конец снимка");
      await q("alter table shifts add constraint shifts_check1 check(beg='07:00' and fin='19:00') not valid");
      for(const table of tables){
        const [sequence]=await q("select pg_get_serial_sequence($1,'id') as name from information_schema.columns where table_schema='public' and table_name=$1 and column_name='id'",table);
        if(sequence?.name)await q(`select setval($1,coalesce(max(id),1),count(*)>0) from ${table}`,sequence.name);
      }
      await q("update telegram_outbox set status='unknown',last_error='Отправка была прервана переносом' where status='sending'");
      for(const table of tables){
        const [actual]=await q(`select count(*)::int as n from ${table}`);
        if(actual.n!==(count[table]??0))throw new Error("Число записей после переноса отличается");
      }
      if(!(await q("select 1 from users where active and admin limit 1")).length)throw new Error("В снимке нет активного руководителя");
    });
    console.log("Импорт проверен. Пользователи, заказы и вложения перенесены. Войдите заново.");
  } finally {input?.close();await db.close();}
}

try {
  const [action, source, destination]=process.argv.slice(2);
  if (action==="export"&&source&&destination) await exportSnapshot(source,destination);
  else if(action==="import"&&source)await importSnapshot(source);
  else throw new Error("Использование: export <копия PGlite> <снимок> или import <снимок>");
} catch (error) {
  console.error("Перенос остановлен:",error.code||error.message);
  process.exitCode=1;
}
