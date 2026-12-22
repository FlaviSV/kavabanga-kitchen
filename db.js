import pg from "pg";
import { readFileSync, readdirSync } from "node:fs";
import bcrypt from "bcryptjs";
import path from "node:path";
import os from "node:os";
export async function connect(url = process.env.DATABASE_URL) {
  const external = !!url && url !== "memory";
  if (process.env.NODE_ENV === "production" && !external)
    throw Error("DATABASE_URL required");
  const db = external
    ? new pg.Pool({ connectionString: url, max: Number(process.env.KITCHEN_DB_POOL_MAX || 10) })
    : new (await import("@electric-sql/pglite")).PGlite(
        url === "memory" ? undefined : path.join(os.homedir(), ".kavabanga-pg"),
      );
  async function tx(fn) {
    async function call(c) {
      const q = async (s, ...p) => (await c.query(s, p)).rows;
      if (external) await q("select pg_advisory_xact_lock(735422)");
      return fn(q, (s) => (external ? c.query(s) : c.exec(s)));
    }
    if (!external) return db.transaction(call);
    const c = await db.connect();
    try {
      await c.query("begin");
      let r = await call(c);
      await c.query("commit");
      return r;
    } catch (e) {
      await c.query("rollback");
      throw e;
    } finally {
      c.release();
    }
  }
  await tx(async (q, exec) => {
    await q(
      "create table if not exists schema_versions(name text primary key)",
    );
    for (const file of readdirSync("migrations").sort()) {
      if (
        !(await q("select * from schema_versions where name=$1", file)).length
      ) {
        await exec(readFileSync("migrations/" + file, "utf8"));
        await q("insert into schema_versions values($1)", file);
      }
    }
  });
  return { tx, close: () => (external ? db.end() : db.close()) };
}
export async function seed(db, passwords) {
  const adminOnly = passwords.slice(1).every((p) => !p);
  if (adminOnly) passwords = passwords.slice(0, 1);
  if (
    passwords.slice(1).includes(passwords[0]) ||
    passwords.some((p) => !p || p.length < 12 || Buffer.byteLength(p) > 72)
  )
    throw Error(
      "Требуются пароли (отдельный для руководителя) от 12 символов до 72 байт",
    );
  await db.tx(async (q) => {
    for (const [i, login] of ["admin", "sergey", "regina"]
      .slice(0, passwords.length)
      .entries())
      await q(
        "insert into users(login,name,hash,admin) values($1,$2,$3,$4)",
        login,
        ["Руководитель", "Сергей", "Регина"][i],
        await bcrypt.hash(passwords[i], 11),
        i === 0,
      );
  });
}
