import { iikoServer } from "./iiko-server.js";

const client = iikoServer();
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(new Date());
let mainAuthFailed = false;
for (const [label, read, entry] of [
  ["Склады", client.stores, /<corporateItemDto(?:\s|>)/gi],
  ["Расходная накладная", () => client.outgoingInvoice(process.argv[2] || "18583"), /<document(?:\s|>)/gi],
  ["Явки " + day, () => client.attendance(day), /<attendanceDto(?:\s|>)/gi],
]) {
  if (mainAuthFailed && label === "Расходная накладная") {
    console.log(label + " · пропущено после ошибки входа");
    continue;
  }
  try {
    const xml = await read();
    if (!/^\s*</.test(xml) || /<(?:html|error|exception)\b/i.test(xml))
      throw Error("Ответ не похож на данные iikoServer");
    console.log(label + " · записей " + [...xml.matchAll(entry)].length);
  } catch (error) {
    console.error(label + " · " + error.message);
    process.exitCode = 1;
    if (label === "Склады" && /auth|ключ сессии/.test(error.message)) mainAuthFailed = true;
  }
}
