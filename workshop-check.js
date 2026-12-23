import { chromium } from "playwright-core";
import { connect, seed } from "./db.js";
import { build } from "./server.js";
import assert from "node:assert/strict";
import fs from "node:fs";
process.env.TELEGRAM_BOT_TOKEN = "";
const db = await connect("memory"),
  app = await build(db, { staticDir: process.env.CHECK_DIST || "dist" });
const pw = crypto.randomUUID(),
  pass = crypto.randomUUID();
await seed(db, [pw, pass, crypto.randomUUID()]);
const url = await app.listen({ host: "127.0.0.1", port: 0 });
const demo = process.argv.includes("--demo");
const browser = await chromium.launch({ channel: "chrome", headless: !demo });
let p;
const errors = [];
const api = async (page, action, data = {}, status = 200) => {
  const res = await page.request.post(url + "/api/" + action, {
    headers: { "x-kitchen": "1" },
    data,
  });
  assert.equal(
    res.status(),
    status,
    action + " " + (await res.text()).slice(0, 120),
  );
  return res.json();
};
async function login(login, password) {
  const tab = await browser.newPage({ viewport: { width: 390, height: 844 } });
  tab.setDefaultTimeout(4500);
  tab.on("pageerror", (err) => {
    errors.push(err.message);
    console.error(err.message);
  });
  await tab.route("https://**", (r) => {
    if (r.request().url().includes("iiko")) errors.push("iiko");
    return r.abort();
  });
  await tab.addInitScript(() => {
    window.taps = 0;
    window.scrolls = 0;
    document.addEventListener("click", () => window.taps++);
    window.addEventListener("scroll", () => window.scrolls++);
  });
  await api(tab, "login", { login, password });
  return tab;
}
const click = (label) =>
  p
    .getByRole("button", { name: label, exact: typeof label === "string" })
    .filter({ visible: true })
    .first()
    .click();
const dir = ".tools/workshop-shots/";
fs.mkdirSync(dir, { recursive: true });
async function shot(name, widths = [375, 390]) {
  const style = await p.addStyleTag({
    content: ".dock,.canvas .documents .docBottom{position:static!important}",
  });
  try {
    for (const width of widths) {
      await p.setViewportSize({
        width,
        height: width === 375 ? 812 : width === 430 ? 932 : 844,
      });
      await p.screenshot({
        path: dir + name + "-" + width + ".png",
        fullPage: true,
      });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        name + width,
      );
    }
  } finally {
    await style.evaluate((e) => e.remove());
  }
}
const reset = () =>
  p.evaluate(() => {
    window.taps = 0;
    window.scrolls = 0;
  });
const measure = async (step) =>
  console.log(step, await p.evaluate(() => [window.taps, window.scrolls]));
try {
  const owner = await login("admin", pw),
    cook = await login("sergey", pass);
  const m = (...args) => api(owner, ...args),
    c = (...args) => api(cook, ...args);
  const [{ day, due }] = await db.tx((q) =>
    q(
      "select (now() at time zone 'Europe/Moscow')::date::text as day,((now() at time zone 'Europe/Moscow')::date+1)::text due",
    ),
  );
  async function catalog(kind, name, amount, unit) {
    return (await m("catalog", { kind, name, amount, unit })).id;
  }
  const filling = await catalog("Начинка", "Фисташка и малина", 0, "кг"),
    product = await catalog("Продукт", "Буэно", 0.4, "шт"),
    cream = await catalog("Полуфабрикат", "Крем фисташковый", 1, "кг");
  const order = {
    location: 1,
    channel: 9,
    delivery: false,
    due,
    price: 3600,
    payment: { mode: "cash" },
  };
  const cake = {
    kind: "Торт",
    title: "Вишнёвый винтаж",
    kg: 1.5,
    item: filling,
  };
  const sets = { kind: "Продукт", qty: 2, item: product };
  const ready = async (line) => {
    const { task } = await c("startOrderItem", { line });
    await c("upload", {
      task,
      kind: "Весы",
      data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    });
    await c("cakeDone", { line, result: 1.5 });
    return task;
  };
  const first = await m("order", { ...order, items: [cake] });
  const task = await ready(first.lines[0]);
  p = cook;
  await p.goto(url);
  await click("Накладные");
  await p.locator(".docTicket").first().waitFor();
  await shot("list", [375, 430, 820, 1366, 390]);
  await reset();
  await click(/Заказ №1/);
  await p.locator(".docLine").waitFor();
  await shot("new");
  await click("На согласование");
  await p.locator(".docPaper").waitFor({ state: "hidden" });
  await measure("create");
  p = owner;
  await p.goto(url);
  await click("Накладные");
  await reset();
  await click(/№1/);
  await shot("review");
  await click("Подтвердить");
  await p.locator(".docPaper").waitFor({ state: "hidden" });
  await measure("approve");
  await shot("empty");
  const photo =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  const { token } = await m("stageRef", { data: photo });
  await m("catalog", {
    id: product,
    kind: "Продукт",
    name: "Буэно",
    unit: "шт",
    amount: 0.4,
    active: true,
    data: photo,
  });
  const multi = await m("order", {
    ...order,
    items: [{ ...cake, refs: [token] }, sets],
  });
  await m("shift", { day, uid: 2 });
  await m("prepSettings", {
    item: cream,
    days: 2,
    rules: [
      { product, rate: 0.3 },
      { product: filling, rate: 0.2 },
    ],
  });
  await m("move", {
    kind: "Приход",
    delta: 4,
    item: cream,
    reason: "Старая партия",
    expires: day,
    made: day,
  });
  await m("move", {
    kind: "Приход",
    delta: 0.5,
    item: cream,
    reason: "Свежая партия",
  });
  await m("generate", { day });
  const stockId = (await m("state")).tasks.find(
    (t) => t.stock_item === cream,
  ).id;
  await m("generate", { day });
  const tasks = (await m("state")).tasks;
  const active = tasks.filter((t) => t.oid === multi.id);
  assert.equal(active.length, 4);
  const stock = tasks.filter((t) => t.stock_item === cream);
  assert.equal(stock.length, 1);
  assert.equal(stockId, stock[0].id);
  assert.equal(Number(stock[0].qty), 1.4);
  console.log("forecast", stock[0].qty);
  const original = (await m("state")).orders.find(order => order.id === multi.id);
  const editTime = { id: multi.id, revision: original.revision, time: "17:45" };
  await c("orderPickupTime", editTime, 403);
  await m("orderPickupTime", editTime);
  await m("orderPickupTime", editTime, 409);
  const updated = (await m("state")).orders.find(order => order.id === multi.id);
  assert.deepEqual(updated, { ...original, revision: original.revision + 1, info: { ...original.info, time: "17:45" } });
  assert.equal((await c("state")).calendar.find(order => order.id === multi.id).time, "17:45");
  await m("approve", { day });
  if (demo || process.argv.includes("--demo-check")) {
    const sample = await m("order", { ...order, items: [cake, sets] });
    await ready(sample.lines[0]);
    await c("cakeDone", { line: sample.lines[1] });
    const pair = (await c("state")).tasks.filter(
      (t) => t.oid === sample.id && t.fin,
    );
    assert.equal(pair.length, 2);
    await c("saveDocument", {
      request: crypto.randomUUID(),
      lines: [{ name: "Тестовый набор", qty: "2", price: "600", unit: "шт" }],
      doc: { date: day, time: "11:00" },
    });
    for (const tab of [owner, cook]) {
      p = tab;
      await p.reload();
      await click("Накладные");
      await p.locator(".docTicket").first().waitFor();
      await p.evaluate(() => {
        document.title = "Учебный режим · Kitchen";
      });
    }
    await cook.bringToFront();
    console.log(
      "Тестовая база готова. Режимы руководителя и кондитера открыты в двух окнах Chrome.",
    );
    if (demo) {
      await Promise.all(
        [owner, cook].map((tab) =>
          tab.isClosed()
            ? null
            : new Promise((resolve) => tab.once("close", resolve)),
        ),
      );
    }
  } else {
    const miss = active.find((t) => t.category === 2);
    await c("missTask", { id: miss.id, reason: " " }, 409);
    p = cook;
    await p.reload();
    await click("Мой план");
    const planState = await c("state");
    const cakeRef = planState.media.find(
      (m) => m.line === multi.lines[0] && m.kind === "Референс",
    );
    const productRef = planState.calendar
      .find((order) => order.id === multi.id)
      .items.find((item) => item.id === multi.lines[1]).photo;
    for (const [title, src] of [
      [cake.title, "/media/" + cakeRef.id],
      ["Буэно", "/product-photo/" + productRef],
    ]) {
      const tasks = p.locator("article").filter({ hasText: title });
      assert.equal(await tasks.count(), 2);
      for (const task of await tasks.all())
        assert.deepEqual(
          await task
            .locator("img")
            .evaluateAll((images) =>
              images.map((image) => image.getAttribute("src")),
            ),
          [src],
        );
    }
    const prepBox = p
      .locator("section")
      .filter({ hasText: "Заготовки на завтра" })
      .last();
    await prepBox
      .getByRole("button", { name: "Не выполнено", exact: true })
      .first()
      .click();
    await p.getByLabel("Причина невыполнения").fill("Закончился крем");
    await shot("reason-input");
    await click("Сохранить причину");
    await p.getByRole("button", { name: "× 1" }).waitFor();
    assert.equal(
      (await m("state")).tasks.find((t) => t.id === miss.id).miss_reason,
      "Закончился крем",
    );
    await c("finish", { id: miss.id, result: 1 }, 403);
    const supply = p
      .locator("section")
      .filter({ hasText: "Полуфабрикаты" })
      .last();
    await supply
      .getByRole("button", { name: "Выполнено", exact: true })
      .first()
      .click();
    await click("Подтвердить готовность");
    await p
      .getByRole("button", { name: /Готово ·/ })
      .first()
      .waitFor();
    await p.getByText("Подтвердить готовность").waitFor({ state: "hidden" });
    await c("finish", { id: stock[0].id, result: 1.4 }, 403);
    assert.equal((await m("state")).lots.length, 3);
    p = cook;
    await p.reload();
    await click("Мой план");
    await shot("plan");
    await click(/× 1/);
    await shot("reason");
    await ready(multi.lines[0]);
    await c("cakeDone", { line: multi.lines[1] });
    await p.reload();
    await click("Накладные");
    await click(/Заказ №2/);
    assert.equal(await p.locator(".docLine").count(), 2);
    await p.setViewportSize({ width: 375, height: 410 });
    await p.getByLabel("Цена, ₽").first().focus();
    await p.getByLabel("Цена, ₽").first().scrollIntoViewIfNeeded();
    assert(
      await p
        .getByLabel("Цена, ₽")
        .first()
        .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight + 1),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await click("На согласование");
    await p.locator("[role=alert]").first().waitFor();
    await shot("error");
    await p.getByLabel("Цена, ₽").nth(0).fill("1000");
    await p.getByLabel("Цена, ₽").nth(1).fill("800");
    await click(/Услуга/);
    await shot("multi", [375, 430, 820, 1366, 390]);
    await click("В черновики");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    await click(/№2/);
    await click("Изменить накладную");
    await click("На согласование");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    const doc = (await c("state")).invoices.find((i) => i.id === 2);
    assert.equal(doc.task_ids.length, 2);
    assert.equal(doc.doc.total, 3600);
    await c(
      "invoiceReview",
      { id: 2, revision: doc.revision, status: "Подтверждена" },
      403,
    );
    p = owner;
    await p.reload();
    await click("Накладные");
    await click(/№2/);
    await click("Вернуть");
    await p.getByLabel("Причина возврата").fill("Проверьте вес");
    await shot("return");
    await click("Вернуть на исправление");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    p = cook;
    await p.reload();
    await click("Накладные");
    await click(/№2/);
    await click("Изменить накладную");
    await shot("edit");
    await click("На согласование");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    p = owner;
    await p.reload();
    await click("Накладные");
    await click(/№2/);
    await click("Подтвердить");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    await click("Создать");
    await click(/Строка/);
    await p
      .getByLabel("Название 1")
      .fill(
        "Очень длинное название изделия из справочника для проверки узкого экрана",
      );
    await p.context().setOffline(true);
    await click("К накладным");
    await click("Продолжить ввод");
    assert((await p.getByLabel("Название 1").inputValue()).startsWith("Очень"));
    await p.context().setOffline(false);
    await p.getByLabel("Кол-во").fill("1");
    await p.getByLabel("Цена, ₽").fill("500");
    await click("На согласование");
    await p.locator(".docPaper").waitFor({ state: "hidden" });
    await click("Ещё");
    await click("Склад");
    await shot("stock");
    const payload = {
      request: crypto.randomUUID(),
      lines: [{ name: "Тест списка", qty: "1", price: "15", unit: "шт" }],
      doc: { date: day, time: "11:00" },
    };
    await c("documentDefaults", {}, 403);
    await c("prepSettings", {}, 403);
    for (const v of [
      { price: "0" },
      { qty: "0" },
      { qty: "1.2" },
      { name: "" },
      { price: "-55" },
    ])
      await c(
        "saveDocument",
        { ...payload, lines: [{ ...payload.lines[0], ...v }] },
        409,
      );
    const saved = await c("saveDocument", payload);
    assert.equal((await c("saveDocument", payload)).id, saved.id);
    await c("saveDocument", { ...payload, id: saved.id, revision: 1 }, 409);
    for (let i = 1; i <= 16; i++)
      await c("saveDocument", {
        ...payload,
        request: crypto.randomUUID(),
        note: "Накладная " + i,
      });
    p = owner;
    await p.reload();
    await click("Накладные");
    await shot("long");
    await p.getByLabel("Поиск накладных").fill("Очень длинное");
    assert.equal(await p.locator(".docTicket").count(), 1);
    await click("Ещё");
    await click("Склад");
    await p
      .getByText(/Срок годности и нормы/)
      .first()
      .click();
    await p.getByText("Движения", { exact: true }).first().click();
    await p.getByText("Даты прихода или партия списания").first().click();
    await shot("stock-settings");
  }
  assert.deepEqual(errors, []);
  console.log("OK");
} catch (err) {
  console.error((await p?.locator("body").innerText())?.slice(0, 620));
  await p?.screenshot({ path: dir + "failed.png" });
  throw err;
} finally {
  await browser.close();
  await app.close();
  await db.close();
}
