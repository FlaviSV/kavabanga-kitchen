import { chromium } from "playwright-core";
import { connect, seed } from "./db.js";
import { build } from "./server.js";
import assert from "node:assert/strict";
const db = await connect("memory"),
  app = await build(db, { staticDir: process.env.KITCHEN_SMOKE_DIST });
const pw = crypto.randomUUID();
await seed(db, [pw, crypto.randomUUID(), crypto.randomUUID()]);
let url = await app.listen({ host: "127.0.0.1", port: 0 });
let browser = await chromium.launch({
  channel: process.env.CHROME_CHANNEL || "chrome",
  headless: true,
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await p.route("https://telegram.org/js/telegram-web-app.js?65", (route) =>
    route.abort(),
  );
  p.setDefaultTimeout(4000);
  const pic = {
    name: "one.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  };
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400 && r.status() !== 401)
      console.log(r.url(), r.status());
  });
  await p.goto(url);
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const fill = (name, v) =>
    p
      .locator('[name="' + name + '"]')
      .first()
      .fill(v);
  await click("На главный экран");
  await p.getByRole("heading", { name: "Через Safari на iPhone" }).waitFor();
  await click("Закрыть панель");
  const manifest = await (
    await p.request.get(url + "/kitchen.webmanifest")
  ).json();
  assert.equal(manifest.display, "standalone");
  assert((await p.request.get(url + manifest.icons[0].src)).ok());
  await fill("login", "admin");
  await fill("password", pw);
  await click("Войти");
  for (const name of [
    "График",
    "План",
    "Гости и бонусы",
    "Аналитика",
    "Склад",
    "Накладные",
    "Команда и доступ",
    "Реестр тортов",
    "Отчёт о прибылях и убытках",
  ]) {
    await click(name);
    await p
      .locator("h1")
      .getByText(name)
      .or(p.locator("h1").filter({ hasText: name }))
      .first()
      .waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
    await click("Настроить раздел");
    const panel = p.getByRole("dialog");
    await panel.getByRole("button", { name: "Сохранить вид" }).waitFor();
    assert(
      await panel.evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    );
    await p.keyboard.press("Escape");
    await panel.waitFor({ state: "hidden" });
  }
  await click("Заказы");
  await click("Настроить раздел");
  await click("Справочник");
  if (!(await p.locator(".catalogAdd").evaluate((detail) => detail.open)))
    await p.getByText("Добавить позицию", { exact: true }).click();
  await p
    .getByRole("dialog")
    .getByRole("textbox", { name: "Название" })
    .fill("Карамель");
  await click("Добавить");
  await p
    .getByRole("dialog")
    .getByText("Карамель · кг", { exact: true })
    .waitFor();
  await click("Изделия на продажу");
  await p
    .getByRole("dialog")
    .getByRole("textbox", { name: "Название" })
    .fill("Буэно");
  await p.getByRole("dialog").getByLabel("Вес одной штуки, кг").fill("1.2");
  await p.getByRole("dialog").getByLabel("Фото изделия").setInputFiles(pic);
  await click("Добавить");
  await p
    .getByRole("dialog")
    .getByText("Буэно · шт", { exact: true })
    .waitFor();
  await click("Закрыть панель");
  await click("Накладные");
  await click("Настроить раздел");
  await click("Справочник");
  await p
    .getByRole("dialog")
    .getByRole("textbox", { name: "Название" })
    .fill("Подложка");
  await click("Добавить");
  await p
    .getByRole("dialog")
    .getByText("Подложка · шт", { exact: true })
    .waitFor();
  await click("Вид");
  await p.getByLabel("Показывать в основном меню").uncheck();
  await click("Сохранить вид");
  await p.getByText("Вид раздела сохранён").waitFor();
  await click("Закрыть панель");
  await p.reload();
  await click("Ещё");
  await p
    .getByRole("dialog", { name: "Другие разделы" })
    .getByRole("button", { name: "Накладные" })
    .click();
  await click("Настроить раздел");
  await click("Сбросить вид");
  await p.getByText("Вид раздела сохранён").waitFor();
  await click("Закрыть панель");
  await click("Гости и бонусы");
  await click("＋ Новый гость");
  await p.getByLabel("ФИО", { exact: true }).fill("Анна Проверочная");
  await p.getByLabel("Дата рождения", { exact: true }).fill("1995-02-25");
  await p.getByLabel("Номер телефона", { exact: true }).fill("+79991115533");
  await p.getByLabel("Соцсеть", { exact: true }).fill("@anna");
  await click("Добавить гостя");
  const guest = p.locator("article").filter({ hasText: "Анна Проверочная" });
  await guest.getByText("@anna").waitFor();
  await guest.getByLabel("Сумма", { exact: true }).fill("120");
  await guest.getByRole("button", { name: "Начислить бонусы" }).click();
  await guest.getByText("120 б.", { exact: true }).waitFor();
  await guest.getByLabel("Сумма", { exact: true }).fill("20");
  await guest.getByRole("button", { name: "Уменьшить баланс" }).click();
  await guest.getByText("100 б.", { exact: true }).waitFor();
  await guest.getByRole("button", { name: "История" }).click();
  await guest.getByText(/120 → 100/).waitFor();
  await p
    .getByRole("heading", { name: "Гости и операции в Excel" })
    .waitFor({ state: "hidden" });
  await click("Excel");
  await p.getByRole("heading", { name: "Гости и операции в Excel" }).waitFor();
  await click("Команда и доступ");
  const teamPass = crypto.randomUUID();
  p.on("dialog", (dialog) => dialog.accept());
  await p.getByLabel("Общий пароль", { exact: false }).fill(teamPass);
  await click("Сохранить общий вход");
  await p.waitForFunction(() => !document.querySelector("fieldset").disabled);
  await click("Заказы");
  await click("＋ Новый заказ");
  for (const n of ["item", "channel", "location"])
    await p.locator('[name="' + n + '"]').selectOption({ index: 1 });
  await fill("customer", "Проверка");
  await fill("contact", "+79995113455");
  await fill("socialHandle", "@test_order");
  await fill("kg", "2");
  await fill("title", "Морской бриз");
  await fill("design", "Голубые волны");
  await p
    .locator("input[type=file]")
    .first()
    .setInputFiles([pic, { ...pic, name: "two.png" }]);
  await click("Открыть Референс 1");
  await click("Далее");
  await click("Закрыть фото");
  await click("＋ Добавить позицию");
  await p.locator('[name="item"]').nth(1).selectOption({ index: 1 });
  await p.locator('[name="kg"]').nth(1).fill("1.25");
  await p.locator('[name="title"]').nth(1).fill("Полярная ночь");
  await click("＋ Добавить позицию");
  const line3 = p
    .locator("summary")
    .filter({ hasText: "Позиция 3" })
    .locator("..");
  await line3.locator("select").first().selectOption("Продукт");
  await line3.locator('[name="item"]').selectOption({ label: "Буэно" });
  await line3.locator('[name="qty"]').fill("1");
  await line3.getByRole("button", { name: "Открыть Фото изделия 1" }).waitFor();

  await fill("due", "2027-01-06");
  await fill("time", "11:00");
  await fill("note", "Собрать к открытию");
  await fill("private", "Согласовать упаковку");
  await fill("price", "3500");
  await p.getByLabel("Как оплачен заказ").selectOption("cash");
  await p.getByText("Черновик сохранён", { exact: true }).waitFor();
  await click("Закрыть");
  await p.getByRole("button", { name: /^Черновики/ }).click();
  await click("Продолжить");
  await p.getByRole("heading", { name: "Новый заказ" }).waitFor();
  assert.equal(
    await p.locator('[name="contact"]').inputValue(),
    "+79995113455",
  );
  await p
    .getByRole("button", { name: "Открыть Фото черновика 1" })
    .first()
    .click();
  await p.waitForFunction(
    () => document.querySelector("dialog img")?.naturalWidth > 0,
  );
  await click("Закрыть фото");
  await p.getByText(/Сохранить заказ/).click();
  await p.getByLabel("Период").selectOption("all");
  await p
    .getByRole("button", { name: /Открыть заказ.*Полярная ночь/ })
    .waitFor();
  const preview = p
    .getByRole("article", { name: /^Заказ №/ })
    .filter({ hasText: "Морской бриз" });
  await preview.getByText("06.01.2027 11:00", { exact: true }).waitFor();
  await preview.getByText("3 500 ₽", { exact: true }).waitFor();
  await preview.getByText("@test_order", { exact: true }).waitFor();
  await preview.getByText("Собрать к открытию", { exact: false }).waitFor();
  await preview.getByText("Согласовать упаковку", { exact: false }).waitFor();
  await preview.getByText("Карамель", { exact: false }).first().waitFor();
  await preview.getByRole("link", { name: "+79995113455" }).waitFor();
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await preview.getByRole("button", { name: "Открыть Референс 1" }).click();
  await p.waitForFunction(
    () => document.querySelector("dialog img")?.naturalWidth > 0,
  );
  await click("Закрыть фото");
  await preview.waitFor();
  await p.setViewportSize({ width: 1366, height: 800 });
  await click("Календарь заказов");
  await p.getByLabel("Дата выдачи").fill("2027-01-06");
  await p.getByRole("button", { name: /Открыть заказ.*Морской бриз/ }).click();
  await p
    .getByRole("region", { name: "Контакты клиента" })
    .getByText("@test_order")
    .waitFor();
  await p
    .getByRole("region", { name: "Контакты клиента" })
    .getByText("Instagram")
    .waitFor();
  await click("Изменить контакты");
  await fill("socialHandle", "@test_changed");
  await click("Сохранить контакты");
  await p
    .getByRole("region", { name: "Контакты клиента" })
    .getByText("@test_changed")
    .waitFor();
  await click("Открыть Референс 1");
  await p.keyboard.press("Escape");
  await p.locator("dialog").waitFor({ state: "detached" });
  await click("Изменить");
  await p.locator("summary").filter({ hasText: "Позиция 2" }).click();
  await p.locator("[name=title]").nth(1).fill("Северное сияние");
  await p.getByText(/Сохранить заказ/).click();
  await p.getByText("Северное сияние", { exact: true }).waitFor();
  await click("Назад к заказам");
  assert.equal(await p.getByLabel("Дата выдачи").inputValue(), "2027-01-06");
  await preview.getByText("@test_changed", { exact: true }).waitFor();
  await click("В меню");
  const menu = p.getByRole("dialog", { name: "Меню Kitchen" });
  await menu.getByRole("button", { name: "График", exact: true }).waitFor();
  await click("Закрыть панель");

  const worker = await browser.newPage({
    viewport: { width: 390, height: 844 },
  });
  await worker.route(
    "https://telegram.org/js/telegram-web-app.js?65",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: "window.Telegram={WebApp:{platform:'ios',isVersionAtLeast:(version)=>version==='8.0',ready(){},onEvent(){},offEvent(){},checkHomeScreenStatus(callback){callback('missed');},addToHomeScreen(){window.shortcutRequested=true;}}};",
      }),
  );
  worker.setDefaultTimeout(5000);
  await worker.goto(url + "#tgWebAppData=ignored");
  await worker.locator("[name=login]").fill("kitchen");
  await worker.locator("[name=password]").fill(teamPass);
  await worker.getByText("Войти", { exact: true }).click();
  await worker.locator("[name=profile]").selectOption("2");
  await worker.getByText("Войти", { exact: true }).click();
  await worker.getByRole("heading", { name: "Торты и изделия" }).waitFor();
  const persisted = (await worker.context().cookies()).find(
    ({ name }) => name === "sid",
  );
  assert(persisted.expires > Date.now() / 1000 + 29 * 86400);
  await worker.reload();
  await worker.getByRole("heading", { name: "Торты и изделия" }).waitFor();
  await worker.getByRole("button", { name: "На главный экран" }).click();
  await worker.getByRole("button", { name: "Добавить ярлык Telegram" }).click();
  assert(await worker.evaluate(() => window.shortcutRequested));
  await worker.getByRole("button", { name: "Закрыть панель" }).click();
  await worker.getByRole("button", { name: /^Новые заказы/ }).click();
  await worker
    .getByRole("dialog", { name: "Новые заказы" })
    .getByText(/Морской бриз/)
    .waitFor();
  await worker.getByRole("button", { name: "Отметить прочитанными" }).click();
  await worker.getByText("Новых заказов нет.").waitFor();
  await worker.getByRole("button", { name: "Закрыть панель" }).click();
  await worker.getByRole("button", { name: "Все даты", exact: true }).click();
  await worker.getByText("Северное сияние", { exact: true }).waitFor();
  await worker.getByText("Морской бриз", { exact: true }).waitFor();
  const workshopCard = worker
    .getByRole("article", { name: /^Заказ №/ })
    .filter({ hasText: "Морской бриз" });
  await workshopCard.getByText("06.01.2027 11:00", { exact: true }).waitFor();
  await workshopCard.getByText(/Самовывоз/).waitFor();
  await workshopCard.getByText("Проверка", { exact: true }).waitFor();
  await workshopCard
    .getByText("Собрать к открытию", { exact: false })
    .waitFor();
  await workshopCard.getByText("1.2 кг · 1 шт.", { exact: true }).waitFor();
  const workshopContacts = workshopCard.getByRole("region", {
    name: "Контакты клиента",
  });
  await workshopContacts.getByRole("link", { name: "+79995113455" }).waitFor();
  await workshopContacts.getByText("@test_changed", { exact: true }).waitFor();
  await workshopCard.getByText("3 500 ₽", { exact: true }).waitFor();
  assert.equal(
    await workshopCard
      .getByRole("checkbox", { name: /Ознакомился с заказом/ })
      .isChecked(),
    false,
  );
  assert(
    await worker.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await worker.getByText("Голубые волны", { exact: true }).waitFor();
  assert.equal(
    await worker.getByText("Согласовать упаковку", { exact: true }).count(),
    0,
  );
  await worker.getByRole("button", { name: "Открыть Фото изделия 1" }).click();
  await worker.waitForFunction(
    () => document.querySelector("dialog img")?.naturalWidth > 0,
  );
  await worker.getByRole("button", { name: "Закрыть фото" }).click();
  await worker.getByRole("button", { name: "Открыть Референс 1" }).click();
  await worker.getByRole("button", { name: "Увеличить" }).click();
  await worker.getByRole("button", { name: "Далее" }).click();
  assert.equal(await worker.locator("dialog").isVisible(), true);
  await worker.waitForFunction(
    () => document.querySelector("dialog img")?.naturalWidth > 0,
  );
  await worker.getByRole("button", { name: "Закрыть фото" }).click();
  assert.equal(browser.contexts().length, 2);
  await worker.getByRole("button", { name: "Календарь", exact: true }).click();
  await worker.locator("input[type=date]").fill("2027-01-06");
  await worker.getByText("Северное сияние", { exact: true }).waitFor();
  await worker.getByText("Морской бриз", { exact: true }).waitFor();
  await worker
    .getByText(/Карамель/)
    .first()
    .waitFor();
  await worker
    .getByRole("button", { name: "Открыть торт · Морской бриз" })
    .click();
  await worker.getByText("Голубые волны").waitFor();
  assert.equal(
    await worker
      .getByRole("checkbox", { name: "Торт готов", exact: true })
      .isEnabled(),
    true,
  );
  const acknowledge = worker.getByRole("checkbox", {
    name: /Ознакомился с заказом/,
  });
  assert.equal(await acknowledge.isChecked(), false);
  await acknowledge.click();
  await worker.waitForFunction(
    () => document.querySelector(".orderAcknowledgement input")?.checked,
  );
  await click("Обновить");
  await preview
    .locator(".orderAcknowledgements")
    .getByText("Сергей", { exact: true })
    .waitFor();
  const [shift] = await db.tx((q) =>
    q("select ((now() at time zone 'Europe/Moscow')::date)::text as day"),
  );
  await click("График");
  await p.locator("input[type=date]").fill(shift.day);
  await p.locator("[name=uid]").selectOption("2");
  await click("Добавить в график");
  await p.getByText(/Сергей · 07:00 — 19:00/).waitFor();
  await click("План");
  await click("Создать план");
  const tomorrow = p
    .getByRole("heading", { name: "Торты и изделия на завтра", exact: true })
    .locator("..");
  await tomorrow.getByText("＋ Добавить задачу", { exact: true }).click();
  const positionInput = tomorrow.locator('select[name="line"]');
  const productOption = positionInput
    .locator("option")
    .filter({ hasText: /· Буэно$/ });
  await positionInput.selectOption(await productOption.getAttribute("value"));
  assert.equal(await tomorrow.getByLabel("Задание").count(), 0);
  assert.equal(await tomorrow.getByLabel("Объём").count(), 0);
  await tomorrow.getByRole("button", { name: "Добавить", exact: true }).click();
  await tomorrow.locator("article").filter({ hasText: "Буэно" }).waitFor();
  assert.equal(await productOption.count(), 0);
  assert.equal(
    await positionInput
      .locator("option")
      .filter({ hasText: /· Морской бриз$/ })
      .count(),
    1,
  );
  const stock = p
    .getByRole("heading", { name: "Пополнение заготовок цеха", exact: true })
    .locator("..");
  await stock.getByText("＋ Добавить задачу", { exact: true }).click();
  await stock.getByLabel("Задание").fill("Проверка плана");
  await stock.getByLabel("Объём").fill("1");
  await stock.getByRole("button", { name: "Добавить", exact: true }).click();
  await stock.getByText("Проверка плана").waitFor();
  await click("Утвердить план");
  await p.getByRole("button", { name: /^Открыть план на / }).click();
  const taskRow = stock
    .locator("article")
    .filter({ hasText: "Проверка плана" });
  await taskRow.getByText("Изменить задачу", { exact: true }).click();
  await taskRow.getByLabel("Задание").fill("Обновлённая задача");
  await taskRow.getByRole("button", { name: "Сохранить задачу" }).click();
  await stock.getByText("Обновлённая задача").waitFor();
  await worker.getByRole("button", { name: "Мой график", exact: true }).click();
  await worker.locator("input[type=date]").fill(shift.day);
  await worker.getByRole("button", { name: "Обновить" }).click();
  await worker.getByText(/Сергей \(вы\).*07:00 — 19:00/).waitFor();
  assert.equal(
    await worker
      .getByRole("button", { name: "Открыть смену", exact: true })
      .count(),
    0,
  );
  await worker.getByRole("button", { name: "Мой план", exact: true }).click();
  const workerTask = worker
    .locator("article")
    .filter({ hasText: "Обновлённая задача" });
  await workerTask
    .getByRole("button", { name: "✓ Выполнено", exact: true })
    .click();
  await workerTask.getByText(/^✓ Выполнено [0-9]/).waitFor();
  await worker.getByRole("button", { name: "Календарь", exact: true }).click();
  await worker.locator("input[type=date]").fill("2027-01-06");
  await worker.getByRole("button", { name: "Открыть изделие · Буэно" }).click();
  const productReady = worker.getByRole("checkbox", {
    name: "Изделие готово",
    exact: true,
  });
  const undoReady = worker.getByRole("button", { name: "Снять готовность" });
  await productReady.click();
  await undoReady.click();
  await productReady.waitFor();
  assert.equal(await productReady.isChecked(), false);
  await productReady.click();
  await undoReady.waitFor();
  await worker.getByRole("button", { name: "Назад к выдачам" }).click();
  await worker
    .getByRole("button", { name: "Открыть торт · Морской бриз" })
    .click();
  await worker
    .getByRole("checkbox", { name: "Торт готов", exact: true })
    .first()
    .click();
  await worker.getByRole("button", { name: "Подтвердить готовность" }).click();
  await worker.getByLabel("Фото на весах").setInputFiles(pic);
  await worker.getByRole("button", { name: "Открыть Весы 1" }).waitFor();
  await undoReady.click();
  await worker
    .getByRole("checkbox", { name: "Торт готов", exact: true })
    .click();
  await worker.getByRole("button", { name: "Подтвердить готовность" }).click();
  await worker.getByRole("button", { name: "Открыть Весы 1" }).waitFor();
  await worker.getByLabel("Контент для Instagram").waitFor();
  await worker
    .getByRole("checkbox", { name: "Накладная", exact: true })
    .click();
  await worker
    .getByRole("button", { name: "Открыть Референс 1" })
    .first()
    .waitFor();
  await worker.getByRole("button", { name: "Открыть Весы 1" }).waitFor();
  await worker.getByLabel("Название продукта").fill("Крем");
  await worker.getByLabel("Вес", { exact: true }).fill("0.3");
  await worker.getByRole("button", { name: "Сохранить черновик" }).click();
  await worker.getByRole("heading", { name: /Черновик/ }).waitFor();
  assert.equal(
    await worker.getByLabel("Название продукта").inputValue(),
    "Крем",
  );
  await worker.getByRole("button", { name: "Отправить на проверку" }).click();
  await worker.getByText("Крем · 0.3 кг").waitFor();
  await click("Накладные");
  await p.getByRole("button", { name: "Открыть Весы 1" }).waitFor();
  await click("Реестр тортов");
  await p.getByText("Тортов · 2", { exact: true }).waitFor();
  await p.getByRole("button", { name: /Убрать в архив заказ/ }).click();
  await click("Накладные");
  await p.getByRole("button", { name: "Архив накладных" }).waitFor();
  assert.equal(await p.getByRole("heading", { name: /^Заказ №/ }).count(), 0);
  await click("Архив накладных");
  await p.getByText(/Заказ в архиве · На проверке/).waitFor();
  assert.equal(
    await p.getByRole("button", { name: "Подтвердить", exact: true }).count(),
    0,
  );
  await click("Реестр тортов");
  await p.getByLabel("Показать").selectOption("archive");
  await click("Восстановить");
  await p.getByLabel("Показать").selectOption("active");
  await p.getByText("Тортов · 2", { exact: true }).waitFor();
  assert(
    !/Согласовать упаковку/.test(await worker.locator("body").innerText()),
  );
  await click("Отчёт о прибылях и убытках");
  await fill("category", "Сырьё");
  await fill("note", "Тестовая закупка");
  await fill("amount", "300");
  await click("Добавить расход");
  await p.getByText("Тестовая закупка", { exact: true }).waitFor();
  await click("Заказы");
  await click("＋ Новый заказ");
  for (const n of ["item", "channel", "location"])
    await p.locator('[name="' + n + '"]').selectOption({ index: 1 });
  await fill("title", "Заказ без контактов");
  await fill("kg", "1.5");
  await fill("price", "1650");
  await p.getByLabel("Как оплачен заказ").selectOption("cash");
  await p.getByRole("button", { name: /Сохранить заказ/ }).click();
  await p.getByLabel("Период", { exact: false }).selectOption("all");
  await p
    .getByRole("button", { name: /Открыть заказ.*Заказ без контактов/ })
    .click();
  await p.getByRole("region", { name: "Контакты клиента" }).waitFor();
  await worker
    .getByRole("button", { name: "Торты и изделия", exact: true })
    .click();
  await worker.getByRole("button", { name: "Все даты", exact: true }).click();
  await worker
    .getByRole("button", {
      name: "Открыть торт · Заказ без контактов",
      exact: true,
    })
    .waitFor();
  assert.deepEqual(errors, []);
  console.log("Browser OK");
} finally {
  await browser.close();
  await app.close();
  await db.close();
}
