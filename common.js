import { z } from "zod";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
export const id = z.coerce.number().int().positive().max(2147483647),
  day = z.iso.date(),
  str = z.string().trim().min(1).max(1500),
  qty = z.coerce.number().positive().max(1e7).multipleOf(0.001),
  money = qty.multipleOf(0.01);
export function check(condition, message = "Доступ запрещён", status = 403) {
  if (!condition) throw Object.assign(Error(message), { statusCode: status });
}
export function valid(condition, message = "Проверьте данные") {
  check(condition, message, 409);
}
export const sha = (x) => createHash("sha256").update(x).digest("hex");
export function telegram(data, key) {
  check(key && typeof data === "string");
  let p = new URLSearchParams(data),
    hash = p.get("hash");
  p.delete("hash");
  p.sort();
  const digest = createHmac(
    "sha256",
    createHmac("sha256", "WebAppData").update(key).digest(),
  )
    .update([...p].map((pair) => pair.join("=")).join("\n"))
    .digest();
  check(
    /^[a-f0-9]{64}$/.test(hash) &&
      timingSafeEqual(digest, Buffer.from(hash, "hex")),
  );
  let age = Date.now() / 1000 - Number(p.get("auth_date"));
  check(age >= -15 && age < 300);
  return String(JSON.parse(p.get("user")).id);
}
export const phone = (x) =>
  x
    .replace(/\D/g, "")
    .replace(/^8(?=\d{10}$)/, "7")
    .replace(/^(?=\d{10}$)/, "7");
export const guest = z.object({
  name: str,
  raw: z
    .string()
    .trim()
    .max(1500)
    .refine(
      (x) => !x || (/^\+?[\d ()-]+$/.test(x) && /^\d{11}$/.test(phone(x))),
    )
    .default(""),
  birth: day.nullish(),
  social: z.string().trim().max(250).nullish(),
});
export async function register(q, g) {
  return (
    await q(
      "insert into guests(name,raw,phone,birth,social) values($1,$2,$3,$4,$5) returning id",
      g.name,
      g.raw,
      phone(g.raw) || null,
      g.birth ?? null,
      g.social || null,
    )
  )[0].id;
}
export async function credit(
  q,
  uid,
  gid,
  event,
  delta,
  reason,
  { oid = null, payment = null, batch = null, correction = false } = {},
) {
  valid(delta >= 0 || correction, "Оплата бонусами отключена");
  const [g] = await q(
    "select balance,active from guests where id=$1 for update",
    gid,
  );
  valid(g && (!correction || g.active), "Гость не найден");
  if (correction) {
    const [existing] = await q(
      "select gid,actor,delta,reason,oid,payment,batch from ledger where event=$1",
      event,
    );
    if (existing) {
      valid(
        existing.gid === gid &&
          existing.actor === uid &&
          Number(existing.delta) === delta &&
          existing.reason === reason &&
          !existing.oid &&
          !existing.payment &&
          !existing.batch,
        "Операция уже использована",
      );
      return;
    }
  }
  valid(
    delta >= 0 || Math.abs(delta) <= Number(g.balance),
    "Недостаточно бонусов",
  );
  await q(
    "insert into ledger(gid,event,actor,before,delta,after,reason,oid,payment,batch) values($1,$2,$3,$4,$5,$4::numeric+$5::numeric,$6,$7,$8,$9)",
    gid,
    event,
    uid,
    g.balance,
    delta,
    reason,
    oid,
    payment,
    batch,
  );
  await q("update guests set balance=balance+$2 where id=$1", gid, delta);
}
