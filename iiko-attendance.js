import { SaxesParser } from "saxes";
import { z } from "zod";
import { iikoServer } from "./iiko-server.js";

const terminal = "iiko-kitchen";
const intervalMs = 5 * 60 * 1000;
const allowedFields = new Set([
  "id",
  "employeeId",
  "dateFrom",
  "dateTo",
  "personalDateFrom",
  "personalDateTo",
]);
const timestamp = z.iso.datetime({ offset: true });

export function attendanceFromXml(xml, mapping) {
  const parser = new SaxesParser();
  const path = [];
  const result = new Map();
  let entry;
  parser.on("doctype", () => {
    throw Error("Неподдерживаемый тип XML iiko");
  });
  parser.on("opentag", ({ name }) => {
    path.push(name);
    if (path.length === 1 && name !== "attendances")
      throw Error("iiko не вернула журнал явок");
    if (path.length === 2 && name === "attendance") entry = {};
  });
  parser.on("text", (text) => {
    const field = path[2];
    if (entry && path.length === 3 && allowedFields.has(field))
      entry[field] = (entry[field] ?? "") + text;
  });
  parser.on("closetag", () => {
    if (entry && path.length === 2) {
      const uid = mapping.get(entry.employeeId?.trim().toLowerCase());
      if (uid) {
        const externalId = z.uuid().parse(entry.id?.trim()).toLowerCase();
        const beg = new Date(
          timestamp.parse(
            entry.personalDateFrom?.trim() || entry.dateFrom?.trim(),
          ),
        ).toISOString();
        const end = entry.personalDateTo?.trim() || entry.dateTo?.trim();
        const fin = end ? new Date(timestamp.parse(end)).toISOString() : null;
        if (fin === beg) {
          entry = null;
          path.pop();
          return;
        }
        if (fin && fin < beg) throw Error("Некорректный интервал явки iiko");
        const existing = result.get(externalId);
        if (
          existing &&
          (existing.uid !== uid || existing.beg !== beg || existing.fin !== fin)
        )
          throw Error("iiko вернула разные данные под одним идентификатором");
        result.set(externalId, { uid, externalId, beg, fin });
      }
      entry = null;
    }
    path.pop();
  });
  try {
    parser.write(xml).close();
  } catch {
    throw Error("Не удалось разобрать журнал явок iiko");
  }
  return [...result.values()];
}

export async function syncIikoAttendance(db, client = iikoServer()) {
  const getMapping = async (q) => {
    const rows = await q(
      "select m.uid,m.external_id from attendance_card_map m join users u on u.id=m.uid where m.terminal=$1 and u.active and not u.admin order by m.uid",
      terminal,
    );
    return new Map(
      rows.map(({ uid, external_id }) => [external_id.toLowerCase(), uid]),
    );
  };
  const mapping = await db.tx(getMapping);
  if (!mapping.size)
    throw Error("Нет сопоставленных сотрудников для явок iiko");
  const to = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Moscow",
  }).format(new Date());
  const from = new Date(Date.parse(to) - 6 * 86400000)
    .toISOString()
    .slice(0, 10);
  const entries = attendanceFromXml(await client.attendance(from, to), mapping);
  return db.tx(async (q) => {
    const current = await getMapping(q);
    if (
      current.size !== mapping.size ||
      [...mapping].some(([id, uid]) => current.get(id) !== uid)
    )
      throw Error("Сопоставление сотрудников изменилось");
    let updated = 0;
    for (const { uid, externalId, beg, fin } of entries) {
      const changed = await q(
        `insert into attendance (uid,beg,fin,iiko_id)
        select $1::integer,$2::timestamptz,$3::timestamptz,$4::uuid
        where not exists (select 1 from attendance where uid=$1 and beg=$2 and iiko_id is null)
        on conflict (iiko_id) do update set beg=excluded.beg,fin=excluded.fin
          where attendance.uid=excluded.uid and not attendance.iiko_manual
            and (attendance.beg,attendance.fin) is distinct from (excluded.beg,excluded.fin)
        returning id`,
        uid,
        beg,
        fin,
        externalId,
      );
      updated += changed.length;
    }
    return { matched: entries.length, updated };
  });
}

export function startIikoAttendance(db, env = process.env) {
  if (env.IIKO_ATTENDANCE_ENABLED !== "1") return;
  const client = iikoServer(env);
  async function poll() {
    try {
      const result = await syncIikoAttendance(db, client);
      console.log("iiko attendance", result);
    } catch (error) {
      const message = error.message;
      const safe = /^(?:auth|employees\/attendance) · HTTP \d{3}$/.test(message)
        ? message
        : "check credentials, mapping, response and database";
      console.error("iiko attendance sync failed:", safe);
    } finally {
      setTimeout(poll, intervalMs).unref();
    }
  }
  void poll();
}
