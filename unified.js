import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "./db.js";
import { build } from "./server.js";
import { startTelegramDelivery } from "./telegram-delivery.js";

const db = await connect();
let child, expiry;
const app = await build(db);
const origin = await app.listen({ host: "127.0.0.1", port: 3000 });
startTelegramDelivery(db, process.env.TELEGRAM_BOT_TOKEN);
console.log("Kitchen · основная база ·", origin);
const input = process.stdin;
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  clearTimeout(expiry);
  child?.kill();
  await app.close();
  await db.close();
  process.exit();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

function openTunnel() {
  const exe = ".tools/cloudflared.exe";
  if (
    createHash("sha256").update(readFileSync(exe)).digest("hex") !==
    "6957105acaf646bd45a85f651057bde93738a7124dc41d6324f8abfe530a7264"
  )
    throw Error("Проверьте cloudflared");
  const { SystemRoot, TEMP, TMP, USERPROFILE, LOCALAPPDATA, APPDATA, PATH } =
    process.env;
  child = spawn(
    exe,
    ["tunnel", "--protocol", "http2", "--url", origin, "--no-autoupdate"],
    {
      env: { SystemRoot, TEMP, TMP, USERPROFILE, LOCALAPPDATA, APPDATA, PATH },
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"],
    },
  );
  let output = "",
    ready = false;
  child.stderr.on("data", (chunk) => {
    if (ready) return;
    output = (output + chunk).slice(-20000);
    const address = output.match(
      /https:\/\/[a-z0-9-]+(?:\.z[0-9]+)?\.trycloudflare\.com(?=[\s|]|$)/,
    )?.[0];
    if (!address || !output.includes("Registered tunnel connection")) return;
    ready = true;
    writeFileSync(".tools/unified-url.txt", address);
    console.log("Новый адрес для /setmenubutton в BotFather:");
    console.log(address);
    console.log(
      "Туннель на 2 часа. Не закрывайте окно. Ctrl+C остановит сервер.",
    );
  });
  expiry = setTimeout(() => child.kill(), 7200000);
  child.once("close", () => {
    clearTimeout(expiry);

    if (!closing) {
      console.log("Туннель закрыт. Локальный вход продолжает работать.");
      prompt();
    }
  });
}
function prompt() {
  console.log(
    "Enter — открыть Kitchen через Cloudflare на 2 часа. Токен не нужен. Ctrl+C — выход.",
  );
  function receive(chunk) {
    if (!chunk.toString().trim()) {
      input.off("data", receive);
      input.pause();
      openTunnel();
    }
  }
  input.on("data", receive);
}
if (process.argv.includes("--open-tunnel")) openTunnel();
else prompt();
