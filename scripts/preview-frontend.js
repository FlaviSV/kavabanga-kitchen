import { existsSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { build } from "../server.js";
import { connect, seed } from "../db.js";

if (!existsSync("dist-local/index.html")) {
  throw new Error("Сначала выполните npm run build из корня проекта");
}

process.env.NODE_ENV = "development";
delete process.env.TELEGRAM_BOT_TOKEN;
const db = await connect("memory");
const password = randomBytes(18).toString("base64url");
let app;

try {
  await seed(db, [password]);
  app = await build(db, { staticDir: "dist-local" });
  app.addHook("onClose", () => db.close());
  const address = await app.listen({ host: "127.0.0.1", port: 3100 });
  console.log(address);
  console.log("Тестовый логин admin");
  console.log("Одноразовый локальный пароль", password);
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => {
      app.close().catch((error) => {
        console.error(error);
        process.exitCode = 1;
      });
    });
  }
} catch (error) {
  if (app) await app.close();
  else await db.close();
  throw error;
}
