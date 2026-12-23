import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "playwright-core";
import { connect, seed } from "./db.js";
import { build } from "./server.js";

// Enables the selection controls. This server does not start the delivery worker.
process.env.TELEGRAM_BOT_TOKEN = "123:" + "x".repeat(35);
process.env.KITCHEN_CAFE_BROADCAST_APPROVED = "0";
const db = await connect("memory");
const password = crypto.randomUUID();
const cookPassword = crypto.randomUUID();
const app = await build(db, {
  staticDir: process.env.KITCHEN_SMOKE_DIST || "dist",
});
const shots = process.env.KITCHEN_SHOTS;
let browser;
try {
  await seed(db, [password, cookPassword]);
  const url = await app.listen({ host: "127.0.0.1", port: 0 });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("https://**", (route) => route.abort());
  const request = (page, action, data = {}) =>
    page.request.post(url + "/api/" + action, {
      headers: { "x-kitchen": "1" },
      data,
    });
  assert.equal(
    (await request(page, "login", { login: "admin", password })).status(),
    200,
  );
  await page.goto(url);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Настроить раздел");
  await click("Telegram");
  await page
    .getByRole("heading", { name: "Рассылка заказов", exact: true })
    .waitFor();
  const panel = page.locator(".broadcastPanel");
  const cafes = await panel.locator("form").count();
  assert.equal(cafes, 6);
  if (shots) await fs.mkdir(shots, { recursive: true });
  for (const [tab, file] of [
    ["Чаты кофеен", "chats"],
    ["Расписание", "schedule"],
    ["Конструктор сообщений", "template"],
    ["История рассылок", "history"],
  ]) {
    await click(tab);
    if (file === "template") {
      assert.equal(
        await panel.locator("pre").innerText(),
        "Торт\nНабор Буэно\nКлиент: Тестовый клиент\nНе оплачено",
      );
      await click("Свой шаблон");
      await panel
        .getByLabel("Заголовок", { exact: true })
        .fill("Заказы на завтра");
      assert.match(await panel.locator("pre").innerText(), /Заказы на завтра/);
      assert.match(await panel.locator("pre").innerText(), /Буэно/);
      assert.equal(
        await panel
          .getByRole("checkbox", { name: "Телефон", exact: true })
          .isEnabled(),
        false,
      );
      await click("Короткий шаблон");
      assert.doesNotMatch(
        await panel.locator("pre").innerText(),
        /Пожелания|Ферреро|Выдача/,
      );
    }
    if (file === "schedule") {
      assert.equal(
        await panel
          .getByRole("checkbox", { name: "Рассылать заказы на завтра" })
          .isEnabled(),
        false,
      );
    }
    for (const width of [375, 390, 430, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      assert.ok(
        await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 2),
        file + " " + width,
      );
      if (shots && width === 390) {
        await panel.scrollIntoViewIfNeeded();
        await page.screenshot({ path: shots + "/" + file + "-390.png" });
      }
    }
  }
  const date = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" })
    .format(new Date());
  const { order, product } = await db.tx(async (q) => {
    const [location] = await q("select id from catalog where name='Саки'");
    const [order] = await q(
      "insert into orders(due,price,info,product,kg,qty) values($1,2500,$2,'Тест',1,1) returning id",
      date,
      JSON.stringify({ location: location.id }),
    );
    const [, product] = await q(
      `insert into order_items(oid,position,kind,title,item,product,kg,qty)
       values($1,1,'Торт','Тестовый торт',$2,'Тест',1,1),
             ($1,2,'Продукт','Буэно',$2,'Буэно',1,1) returning id`,
      order.id,
      location.id,
    );
    await q("insert into cafe_broadcast_chats values($1,'-10030',true)", location.id);
    return { order, product };
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.getByRole("button", { name: new RegExp("Открыть заказ №" + order.id + " ·") }).click();
  await page.getByRole("checkbox", { name: "Отправить в Telegram · Буэно", exact: true }).check();
  const send = page.getByRole("button", { name: "Отправить в чат «Саки» · 1" });
  if (shots) {
    await send.scrollIntoViewIfNeeded();
    await page.screenshot({ path: shots + "/order-pick-390.png", fullPage: true });
  }
  await send.click();
  await page.getByText("В очереди Telegram", { exact: true }).waitFor();
  assert.deepEqual(
    await db.tx((q) => q("select line from cafe_broadcast_selection")),
    [{ line: product.id }],
  );
  const cook = await browser.newPage();
  assert.equal(
    (
      await request(cook, "login", { login: "sergey", password: cookPassword })
    ).status(),
    200,
  );
  assert.equal((await request(cook, "broadcastState")).status(), 403);
  assert.equal(
    (await request(cook, "broadcastRun", { confirm: true })).status(),
    403,
  );
  assert.equal((await request(cook, "broadcastPick", { id: order.id, lines: [product.id] })).status(), 403);
  assert.deepEqual(errors, []);
  console.log("Cafe broadcast settings verified at 375, 390, 430 and 1280 px");
} finally {
  await browser?.close();
  await app.close();
  await db.close();
}
