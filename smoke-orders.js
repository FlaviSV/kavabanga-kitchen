import { chromium } from "playwright-core";
import { connect, seed } from "./db.js";
import { build } from "./server.js";
import assert from "node:assert/strict";
import { resolve } from "node:path";
process.env.TELEGRAM_BOT_TOKEN = "";
const db = await connect("memory"),
  app = await build(db, {
    staticDir: process.env.KITCHEN_SMOKE_DIST || "dist",
  });
const pw = crypto.randomUUID();
const cook = crypto.randomUUID();
await seed(db, [pw, cook, crypto.randomUUID()]);
const url = await app.listen({ host: "127.0.0.1", port: 0 });
const browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  headless: true,
});
const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [];
p.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message, err.stack.slice(0, 300));
});
p.on("response", (r) => {
  if (r.status() >= 400 && r.status() !== 401) console.log(r.status(), r.url());
});
p.setDefaultTimeout(4800);
const snap = async (label) => {
  if (process.env.KITCHEN_SHOTS)
    await p.screenshot({
      path: resolve(process.env.KITCHEN_SHOTS, label + ".png"),
    });
};
const click = (name) =>
  p
    .getByRole("button", { name, exact: true })
    .filter({ visible: true })
    .first()
    .click();
const field = (name) => p.locator('[name="' + name + '"]').first();
const api = async (action, data = {}) => {
  const res = await p.request.post(url + "/api/" + action, {
    headers: { "x-kitchen": "1" },
    data,
  });
  assert.equal(
    res.status(),
    200,
    action + " " + (await res.text()).slice(0, 140),
  );
  return res.json();
};
try {
  await p.route("https://**", (route) => route.abort());
  await p.goto(url);
  await field("login").fill("admin");
  await field("password").fill(pw);
  await click("Войти");
  await p
    .getByRole("heading", { name: "Заказы", exact: true })
    .first()
    .waitFor();
  const due = (
    await db.tx((q) =>
      q("select ((now() at time zone 'Europe/Moscow')::date)::text d"),
    )
  )[0].d;
  const catalog = (kind, name, amount = 1) =>
    api("catalog", {
      kind,
      name,
      amount,
      unit: kind === "Продукт" ? "шт" : "кг",
    });
  const { id: item } = await catalog("Начинка", "Ваниль");
  const { id: product } = await catalog("Продукт", "Бокс макарон", 0.35);
  const order = {
    due,
    location: 3,
    channel: 9,
    delivery: false,
    price: 4200,
    payment: { mode: "cash" },
  };
  const items = [];
  for (const [index, title] of [
    "Вишнёвый винтаж",
    "Зефирное настроение",
  ].entries()) {
    const data = await p.evaluate((index) => {
      const c = document.createElement("canvas");
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext("2d");
      ctx.fillStyle = index ? "#9b4864" : "#7f9db3";
      ctx.fillRect(0, 0, 128, 128);
      ctx.fillStyle = "white";
      ctx.font = "52px Arial";
      ctx.fillText(String(index + 1), 44, 81);
      return c.toDataURL().split(",")[1];
    }, index);
    const { token } = await api("stageRef", { data });
    items.push({ kind: "Торт", title, item, kg: 1.6, refs: [token] });
  }
  await api("order", { ...order, items });
  const old = await api("order", {
    ...order,
    items: [{ kind: "Продукт", qty: 2, item: product }],
  });
  const repeated = await api("order", {
    ...order,
    items: [1, 1].map((qty) => ({ kind: "Продукт", qty, item: product })),
  });
  await p.reload();
  await p.locator(".ticket .photoStack").first().waitFor();
  await snap("list");
  assert.equal(await p.locator(".photoStack img").count(), 2);
  assert.equal(
    await p.locator(".ticket .unitsBadge.multiple").first().textContent(),
    "2 шт.",
  );
  const repeatedTicket = p.getByRole("button", {
    name: new RegExp("Открыть заказ №" + repeated.id + " ·"),
  });
  assert.equal(
    await repeatedTicket.locator(".unitsBadge").textContent(),
    "2 шт.",
  );
  assert.match(await repeatedTicket.locator(".taste").textContent(), /0,7 кг/);
  await p.locator("button.photoStack").click();
  await p.locator("dialog.viewer").waitFor();
  const first = await p.locator("dialog.viewer img").getAttribute("src");
  await p.keyboard.press("ArrowRight");
  await p.waitForFunction(
    (first) =>
      document.querySelector("dialog.viewer img")?.getAttribute("src") !==
      first,
    first,
  );
  await p.keyboard.press("Escape");
  await p.locator("dialog.viewer").waitFor({ state: "hidden" });
  await click("Настроить раздел");
  await click("Справочник");
  await click("Изделия на продажу");
  await p.locator("summary").filter({ hasText: "Бокс макарон" }).click();
  const form = p
    .locator("details[open] form")
    .filter({ has: p.locator("input[name=sale_price]") })
    .last();
  await form.locator("[name=sale_price]").fill("650");
  await form.locator("button:not([type=button])").first().click();
  await p.locator("summary").filter({ hasText: "650" }).first().waitFor();
  await click("Закрыть панель");
  await click("Новый заказ");
  await p.locator(".builder .grid select").first().selectOption("Продукт");
  await field("item").selectOption(String(product));
  await click("Увеличить количество");
  assert.equal(await field("qty").inputValue(), "2");
  assert.equal(await field("price").inputValue(), "1300");
  await snap("builder");
  await click("Клиент");
  await field("channel").selectOption({ label: "Instagram" });
  await field("customer").fill("Тест");
  await field("socialHandle").fill("@kitchen_demo");
  await p.getByRole("checkbox", { name: /Создать бонусную карту/ }).check();
  await snap("guest");
  await click("Выдача");
  await field("location").selectOption("3");
  await field("due").fill(due);
  await click("Оплата");
  await field("price").fill("1100");
  await click("Изделия");
  await click("Увеличить количество");
  assert.equal(await field("price").inputValue(), "1100");
  await click("Уменьшить количество");
  await click("Оплата");
  await click("Вернуть цену каталога");
  assert.equal(await field("price").inputValue(), "1300");
  await field("price").fill("1100");
  await p.getByLabel("Как оплачен заказ").selectOption("transfer");
  await snap("payment");
  await click("В черновики");
  await p.getByRole("button", { name: /Черновики/ }).click();
  await click("Продолжить черновик");
  await click("Клиент");
  assert(
    await p
      .getByRole("checkbox", { name: /Создать бонусную карту/ })
      .isChecked(),
  );
  assert.equal(await field("socialHandle").inputValue(), "@kitchen_demo");
  await click("Оплата");
  assert.equal(await field("price").inputValue(), "1100");
  await p
    .getByRole("button", { name: /Сохранить заказ/ })
    .first()
    .click();
  await p.locator(".builder").waitFor({ state: "hidden" });
  const state = await api("state");
  assert.equal(+state.orders.find((row) => row.id === old.id).price, 4200);
  const updated = state.orders.find(
    (row) => row.info.socialHandle === "@kitchen_demo",
  );
  assert.equal(+updated.price, 1100);
  assert.equal(+updated.items[0].qty, 2);
  const { guest } = await api("card", { id: updated.guest });
  assert.equal(guest.phone, null);
  assert.equal(+guest.balance, 110);
  assert.equal(guest.social, "Instagram · @kitchen_demo");
  for (const width of [320, 390, 1366]) {
    await p.setViewportSize({ width, height: 820 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  for (const name of [
    "График",
    "Гости и бонусы",
    "Аналитика",
    "Склад",
    "Команда и доступ",
    "Реестр тортов",
    "Денежный отчёт",
  ]) {
    await click("Ещё");
    await click(name);
    await p.getByRole("heading", { name, exact: true }).first().waitFor();
  }
  await click("Заказы");
  await click("Календарь заказов");
  await p.locator("h1").filter({ hasText: "Календарь" }).waitFor();
  await api("logout");
  await p.reload();
  await field("login").fill("sergey");
  await field("password").fill(cook);
  await click("Войти");
  await click("Все заказы");
  await p.locator(".photoStack").first().waitFor();
  assert.equal(await p.locator(".photoStack img").count(), 2);
  assert.equal(await p.locator(".ticket .unitsBadge.multiple").count(), 3);
  await p
    .locator(".ticket .facts")
    .filter({ hasText: "Бокс макарон" })
    .first()
    .click();
  await p.locator(".detail .unitsBadge.multiple").waitFor();
  assert(!(await p.locator("body").innerText()).includes("@kitchen_demo"));
  await snap("cook");
  assert.deepEqual(errors, []);
  console.log(
    "OK orders, pictures, product price, guest, old order and quantities",
  );
} catch (e) {
  console.error((await p.locator("body").innerText()).slice(0, 750));
  await snap("failed");
  throw e;
} finally {
  await browser.close();
  await app.close();
  await db.close();
}
