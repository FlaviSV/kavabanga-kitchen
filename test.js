import { createHmac } from "node:crypto";
import { telegram } from "./common.js";
test("Telegram проверяет HMAC, срок и подмену", () => {
  const key = crypto.randomUUID();
  const sign = (age) => {
    const p = new URLSearchParams({
      auth_date: String(Math.floor(Date.now() / 1000) - age),
      user: JSON.stringify({ id: 42 }),
    });
    const secret = createHmac("sha256", "WebAppData").update(key).digest();
    p.set(
      "hash",
      createHmac("sha256", secret)
        .update([...p].map((e) => e.join("=")).join("\n"))
        .digest("hex"),
    );
    return p.toString();
  };
  assert.equal(telegram(sign(0), key), "42");
  assert.throws(() => telegram(sign(360), key));
  assert.throws(() => telegram(sign(1) + "&x=y", key));
});
import test from "node:test";
import assert from "node:assert/strict";
import { connect, seed } from "./db.js";
import { build } from "./server.js";
import Excel from "exceljs";
import { fixtureIntegration } from "./integration-adapters.js";

test("Тестовый адаптер не отправляет документы и устраняет повтор событий", async () => {
  const sample = {
    id: "1",
    terminal: "door",
    externalId: "A",
    at: "2026-12-22T07:00:00+03:00",
    direction: "in",
  };
  const adapter = fixtureIntegration({ attendance: [sample, sample] });
  assert.equal((await adapter.readAttendance("door")).length, 1);
  await assert.rejects(() => adapter.createInvoice());
  assert.equal(await adapter.readActualCost(), null);
});
test("Kitchen", async (t) => {
  const db = await connect(process.env.KITCHEN_TEST_URL || "memory"),
    app = await build(db);
  const health = await app.inject("/healthz");
  assert.equal(health.statusCode, 200);
  assert.deepEqual(health.json(), { ok: true });
  t.after(async () => {
    await app.close();
    await db.close();
  });
  let passwords = [1, 2, 3].map(() => crypto.randomUUID());
  await seed(db, passwords);
  function client(extraHeaders = {}) {
    let cookie = "";
    return async (a, b = {}, status = 200) => {
      if (a === "media" || a === "product-photo" || a === "draft-photo") {
        const res = await app.inject({
          url: "/" + a + "/" + b.id + (b.token ? "/" + b.token : ""),
          headers: { cookie },
        });
        assert.equal(res.statusCode, status);
        return res.rawPayload;
      }
      let res = await app.inject({
        url: "/api/" + a,
        method: "POST",
        headers: { cookie, "x-kitchen": "1", ...extraHeaders },
        payload: b,
      });
      assert.equal(res.statusCode, status, a + " " + res.body.slice(0, 200));
      if (res.cookies.length) cookie = "sid=" + res.cookies[0].value;
      return a === "export" && status === 200 ? res.rawPayload : res.json();
    };
  }
  async function weigh(worker, line) {
    const { task } = await worker("startOrderItem", { line });
    await worker("upload", {
      task,
      kind: "Весы",
      data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    });
  }
  const [m, s, r] = [client(), client(), client()];
  await m("state", {}, 401);
  await m("telegram", { data: "bad" }, 403);
  for (const [i, c] of [m, s, r].entries())
    await c("login", {
      login: ["admin", "sergey", "regina"][i],
      password: passwords[i],
    });
  await t.test("Общий вход без Telegram", async () => {
    const team = client(),
      credentials = { login: "kitchen", password: crypto.randomUUID() };
    await m("team", credentials);
    const profiles = (await team("login", credentials)).profiles;
    assert.equal(profiles.length, 2);
    await team("state", {}, 401);
    await team("login", { ...credentials, profile: 1 }, 403);
    await team("login", { ...credentials, profile: 2 });
    assert.equal((await team("state")).user.id, 2);
    await team("team", credentials, 403);
    await s("login", { login: "sergey", password: passwords[1] });
    await r("login", { login: "regina", password: passwords[2] });
  });
  await t.test("Изоляция", async () => {
    for (const a of [
      "order",
      "adjust",
      "guest",
      "search",
      "approve",
      "export",
      "move",
      "pay",
      "staff",
    ])
      await s(a, { admin: true }, 403);
    for (const k of ["orders", "payments", "users", "audit", "settings"])
      assert(!Object.hasOwn(await s("state"), k));
  });
  await t.test("Личный вид разделов и доступ по ролям", async () => {
    const options = { compact: true, pinned: false, stock: "low" };
    await m("viewPreferences", { page: 5, options });
    assert.deepEqual((await m("state")).views[5], options);
    assert.equal((await s("state")).views[5], undefined);
    await s("viewPreferences", { page: 5, options: { stock: "all" } });
    await s("viewPreferences", { page: 8, options: {} }, 403);
    await s(
      "viewPreferences",
      { page: 5, options: { stock: "anything" } },
      409,
    );
    await s("viewPreferences", { page: 5, options: { admin: true } }, 409);
    await s("viewPreferences", { page: 5, options: {} });
    assert.deepEqual((await s("state")).views[5], {});
    assert.deepEqual((await m("state")).views[5], options);
  });
  await t.test(
    "Кондитер восстанавливает вход на устройстве, выход отзываёт доступ",
    async () => {
      const tls = { "x-forwarded-proto": "https" };
      const first = client(tls),
        restored = client(tls),
        another = client(tls);
      const { deviceKey } = await first("login", {
        login: "sergey",
        password: passwords[1],
        rememberDevice: true,
      });
      assert.match(deviceKey, /^[0-9a-f]{64}$/);
      assert.equal(
        (
          await client(tls)("login", {
            login: "admin",
            password: passwords[0],
            rememberDevice: true,
          })
        ).deviceKey,
        undefined,
      );
      await client()("resumeCook", { key: deviceKey }, 403);
      await restored("resumeCook", { key: deviceKey });
      assert.equal((await restored("state")).user.id, 2);
      await restored("logout");
      await another("resumeCook", { key: deviceKey }, 401);
      await first("state", {}, 401);
      const login = await app.inject({
        method: "POST",
        url: "/api/login",
        headers: { "x-kitchen": "1", ...tls },
        payload: { login: "regina", password: passwords[2] },
      });
      assert.equal(login.statusCode, 200);
      assert(login.cookies[0].httpOnly && login.cookies[0].secure);
      assert(Date.parse(login.cookies[0].expires) > Date.now() + 29 * 86400000);
    },
  );
  const catalog = (kind, name, amount = 0) =>
    m("catalog", { kind, name, unit: "кг", amount });
  const item = (await catalog("Начинка", "Вишня")).id;
  const day = "2027-01-03",
    order = {
      kind: "Торт",
      payment: { mode: "cash" },
      item,
      customer: "Тест",
      contact: "123",
      location: 1,
      channel: 9,
      delivery: false,
      due: "2027-01-04",
      kg: 1.5,
      price: 3500,
    };
  const g = {
    name: "Тест",
    raw: "8 (999) 111-22-33",
    birth: "2000-01-01",
    confirm: true,
  };
  await t.test("Гости и два типа заказа", async () => {
    await m("guest", g);
    await m("guest", g, 409);
    assert.equal((await m("search", { term: "+7999111" })).length, 1);
    await m("order", { ...order, guest: 1 });
    await m("order", {
      ...order,
      kind: "Продукт",
      qty: 3,
      item: (await catalog("Продукт", "Тест", 0.15)).id,
    });
    let [a, b] = (await m("state")).orders;
    for (const c of [s, r]) {
      const state = await c("state");
      assert.equal(state.tasks.length, 0);
      assert.equal(state.calendar.length, 2);
      assert.equal(state.calendar[0].date, order.due);
      assert.deepEqual(Object.keys(state.calendar[0]).sort(), [
        "acknowledged_at",
        "date",
        "delivery",
        "id",
        "items",
        "kg",
        "kind",
        "note",
        "paymentMode",
        "paymentStatus",
        "payments",
        "place",
        "price",
        "product",
        "qty",
        "revision",
        "time",
      ]);
      assert.equal(state.calendar[0].delivery, false);
    }
    assert.equal(+a.award, 350);
    assert.equal(+b.kg, 0.45);
    assert.equal(b.guest, null);
  });
  await t.test("Платежи и повторы", async () => {
    const b = {
      id: 1,
      amount: 500,
      method: "Перевод",
      event: crypto.randomUUID(),
    };
    await m("pay", b);
    assert.equal((await m("card", { id: 1 })).ledger.length, 0);
    const last = { ...b, event: crypto.randomUUID(), amount: 3000 };
    await Promise.all([m("pay", last), m("pay", last)]);
    assert.equal(+(await m("card", { id: 1 })).guest.balance, 350);
    await m("redeem", { id: 1 }, 403);
  });
  await t.test("Смена, план, исполнение, склад, накладная", async () => {
    let stock = await catalog("Полуфабрикат", "Крем", 2);
    await m("move", {
      item: stock.id,
      delta: 1,
      reason: "Тест",
      kind: "Приход",
    });
    await m("shift", { day, uid: 2, beg: "08:00", fin: "14:00" });
    await m("generate", { day });
    await m("generate", { day });
    let tasks = (await m("state")).tasks;
    assert.equal(tasks.length, 5);
    for (let task of tasks) await m("task", { ...task, day, uid: 2 });
    assert.equal((await s("state")).tasks.length, 0);
    await m("approve", { day });
    assert.equal((await r("state")).tasks.length, 0);
    let [task] = (await s("state")).tasks;
    assert.equal(task.oid, 1);
    await r("start", task, 403);
    await m("approve", { day }, 409);
    await m("revise", { day }, 409);
    await m("task", { ...task, day, description: "Уточнённая задача" });
    assert.equal(
      (await s("state")).tasks.find((t) => t.id === task.id).description,
      "Уточнённая задача",
    );
    const plan = (await m("state")).plans.find((p) => p.date === day);
    assert.equal(plan.approved, true);
    assert.equal(plan.version, 1);
    await s("start", task);
    await m(
      "task",
      { ...task, day, description: "Попытка сменить начатую задачу" },
      409,
    );
    await s("finish", { id: task.id, result: 1.6 }, 409);
    await weigh(s, task.line);
    await s("finish", { id: task.id, result: 1.6 });
    assert((await s("state")).tasks[0].fin);
    assert.equal((await m("state")).movements.length, 1);
    await s("invoice", {
      task: task.id,
      kg: 1.6,
      lines: [{ id: (await catalog("Компонент", "Шоколад")).id, qty: 0.2 }],
    });
    await m("iiko", { id: 1, revision: 1 }, 409);
    await m("invoiceReview", { id: 1, revision: 1, status: "Подтверждена" });
    await m("iiko", { id: 1, revision: 2 }, 409);
    await m("invoiceReview", {
      id: 1,
      revision: 2,
      status: "Возвращена",
      note: "Уточнить состав",
    });
    const replacement = {
      task: task.id,
      revision: 3,
      kg: 1.6,
      draft: true,
      lines: [],
    };
    await s("invoice", replacement);
    await s("invoice", replacement, 409);
    await s("invoice", {
      ...replacement,
      revision: 4,
      draft: false,
      lines: [{ name: "Крем", unit: "г", qty: 100 }],
    });
    assert.equal((await m("state")).invoices[0].status, "На проверке");
    assert.equal((await m("state")).invoiceHistory.length, 4);
  });
  await t.test("Ручное начисление, лимит расчёта и округление", async () => {
    let { id } = await m("order", {
      ...order,
      guest: 1,
      award: 500,
      reason: "Согласовано",
    });
    await m("pay", {
      id,
      amount: 3500,
      event: crypto.randomUUID(),
      method: "Наличные",
    });
    assert.equal(+(await m("card", { id: 1 })).guest.balance, 850);
    let other = await m("order", { ...order, price: 105, guest: 1 });
    assert.equal(
      +(await m("state")).orders.find((o) => o.id === other.id).award,
      11,
    );
    await m("settings", { cap: 10, days: 365 });
    assert((await m("birthdays")).length);
    await m("quote", { id: 1, points: 101, price: 1000 }, 409);
    await m("quote", { id: 1, points: 851, price: 10000 }, 409);
    await m("quote", { id: 1, points: 100, price: 1000 });
    assert.equal(+(await m("card", { id: 1 })).guest.balance, 850);
  });
  await t.test("Позднее фото и чужой доступ", async () => {
    const t = (await s("state")).tasks[0];
    await s("upload", {
      task: t.id,
      kind: "Весы",
      data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    });
    assert.equal((await s("state")).tasks[0].fin, t.fin);
    const weighing = (await r("state")).media.find(
      (f) => f.task === t.id && f.kind === "Весы",
    );
    assert(weighing);
    await r("media", weighing);
    await s("upload", {
      task: t.id,
      kind: "Instagram",
      data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    });
    assert(
      !(await r("state")).media.some(
        (f) => f.task === t.id && f.kind === "Instagram",
      ),
    );
  });
  await t.test(
    "Два торта и изделие, референсы, доступ и задачи накануне",
    async () => {
      const png =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
      await s("stageRef", { data: png }, 403);
      const { token } = await m("stageRef", { data: png });
      const items = [
        {
          kind: "Торт",
          title: "Облака",
          design: "Белый крем",
          kg: 1.55,
          item,
          refs: [token],
        },
        { kind: "Торт", title: "Звёзды", kg: 2, item },
        {
          kind: "Продукт",
          item: (await catalog("Продукт", "Эклер", 0.1)).id,
          qty: 3,
        },
      ];
      const request = {
        ...order,
        items,
        guest: 1,
        customer: "Секретный клиент",
        private: "Личная запись",
        contact: "89995557777",
        note: "Упаковать",
        due: "2027-01-06",
      };
      const { id: oid, lines } = await m("order", request);
      const card = (await m("state")).orders.find((o) => o.id === oid);
      assert.equal(+card.kg, 3.85);
      assert.equal(+card.award, 350);
      for (const client of [s, r]) {
        const data = await client("state"),
          found = data.calendar.find((o) => o.id === oid);
        assert.equal(found.date, "2027-01-06");
        assert.equal(found.items.length, 3);
        assert.equal(found.items[0].title, "Облака");
        assert.equal(found.items[0].design, "Белый крем");
        assert.equal(found.note, "Упаковать");
        assert.equal(found.customer, undefined);
        assert.equal(found.contact, undefined);
        assert.equal(+found.price, request.price);
        assert(
          !/Личная запись|award|guest|private/.test(JSON.stringify(found)),
        );
        const ref = data.media.find((x) => x.line === lines[0]);
        assert.equal((await client("media", ref)).toString("base64"), png);
      }
      const ref = (await m("state")).media.find((x) => x.line === lines[0]);
      await client()("media", ref, 401);
      await m("order", { ...request, items: [] }, 400);
      await m("order", request, 409);
      await m("upload", { data: png, oid: 1, line: lines[1] }, 409);
      const revised = items
        .map((i, k) => ({ ...i, line: lines[k], refs: [] }))
        .reverse();
      await m("order", { ...request, id: oid, revision: 1, items: revised });
      const day = "2027-01-05";
      await m("generate", { day });
      await m("generate", { day });
      const tasks = (await m("state")).tasks.filter((t) => t.oid === oid);
      assert.equal(tasks.length, 6);
      for (const category of [1, 2])
        assert.deepEqual(
          tasks
            .filter((t) => t.category === category)
            .map((t) => t.line)
            .sort(),
          [...lines].sort(),
        );
      assert.equal(
        (await s("state")).tasks.filter((t) => t.oid === oid).length,
        0,
      );
      const ledger = (await m("card", { id: 1 })).ledger.length;
      await m("pay", {
        id: oid,
        amount: 3500,
        event: crypto.randomUUID(),
        method: "Наличные",
      });
      assert.equal((await m("card", { id: 1 })).ledger.length, ledger + 1);
    },
  );
  await t.test("График, выпуск на склад и две строки накладной", async () => {
    const [clock] = await db.tx((q) =>
      q("select ((now() at time zone 'Europe/Moscow')::date)::text as day"),
    );
    const day = clock.day;
    const { id: stock } = await catalog("Полуфабрикат", "Буэно", 0.7);
    await m("task", {
      day,
      category: 3,
      stock_item: stock,
      qty: 1,
      priority: 1,
    });
    for (const uid of [2, 3])
      await m("shift", { day, uid, beg: "08:00", fin: "18:00" });
    await m("approve", { day });
    assert.equal(
      (await s("state")).shifts.find((x) => x.date === day).beg,
      "07:00:00",
    );
    await s("clock", { start: true }, 403);
    assert.equal((await s("state")).attendance.length, 0);
    await m("telegramConfig", { chat: "-100123", tasks: true, plans: true });
    const task = (await s("state")).tasks.find((t) => t.stock_item === stock);
    assert((await r("state")).tasks.some((t) => t.id === task.id));
    await r("start", { id: task.id });
    await s("finish", { id: task.id, result: 1.75 }, 403);
    await r("finish", { id: task.id, result: 1.75 });
    await r("finish", { id: task.id, result: 1.75 }, 403);
    const queued = (await m("state")).telegramQueue.map((x) => x.event);
    assert(queued.some((x) => x.startsWith("plan:" + day + ":")));
    assert(queued.includes("task:" + task.id));
    assert.equal(
      +(await m("state")).catalog.find((c) => c.id === stock).stock,
      1.75,
    );
    await m("move", {
      item: stock,
      kind: "Корректировка",
      delta: -0.25,
      reason: "Инвентаризация",
    });
    const created = await m("order", {
      ...order,
      due: new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10),
    });
    await weigh(s, created.lines[0]);
    const { task: done } = await s("cakeDone", {
      line: created.lines[0],
      result: 1.8,
    });
    await r("cakeDone", { line: created.lines[0], result: 1.8 }, 409);
    assert((await s("state")).tasks.find((t) => t.id === done).fin);
    await s("invoice", {
      task: done,
      kg: 1.8,
      lines: [
        { id: stock, qty: 0.2 },
        { name: "Декор", unit: "г", qty: 100 },
      ],
    });
    assert.deepEqual(
      (await s("state")).invoices
        .find((x) => x.task === done)
        .lines.map((x) => x.name),
      ["Буэно", "Декор"],
    );
    assert.equal(
      +(await m("state")).catalog.find((c) => c.id === stock).stock,
      1.5,
    );
  });
  await t.test(
    "Предоплата, видимость цеху и отчёт по внесённым расходам",
    async () => {
      const paid = "2028-02-02",
        due = "2028-02-06";
      const orderWithTransfer = await m("order", {
        ...order,
        due,
        payment: { mode: "transfer", amount: 1400, date: paid },
      });
      const id = orderWithTransfer.id;
      assert(!(await s("state")).calendar.some((o) => o.id === id));
      await m("generate", { day: "2028-02-05" });
      assert(!(await m("state")).tasks.some((t) => t.oid === id));
      await m("pay", {
        id,
        amount: 2100,
        paid,
        event: crypto.randomUUID(),
        method: "Перевод",
      });
      assert((await s("state")).calendar.some((o) => o.id === id));
      const cash = await m("order", {
        ...order,
        due,
        payment: { mode: "cash" },
      });
      assert((await r("state")).calendar.some((o) => o.id === cash.id));
      assert(!(await m("state")).payments.some((p) => p.oid === cash.id));
      await r("profitLoss", { from: paid, to: paid }, 403);
      await r(
        "expense",
        { day: paid, category: "Сырьё", note: "Сливки", amount: 600 },
        403,
      );
      await m("expense", {
        day: paid,
        category: "Сырьё",
        note: "Сливки",
        amount: 600,
      });
      const report = await m("profitLoss", { from: paid, to: paid });
      assert.equal(+report.income.total, 3500);
      assert.equal(+report.total, 600);
      await m("expenseVoid", { id: report.expenses[0].id });
      assert.equal(+(await m("profitLoss", { from: paid, to: paid })).total, 0);
    },
  );
  await t.test(
    "Подтверждённый выпуск исключается из предложения склада",
    async () => {
      const [day, next] = ["2028-04-04", "2028-04-05"];
      const { id } = await catalog("Полуфабрикат", "Крем для теста", 5);
      await m("move", { item: id, delta: 2, kind: "Приход", reason: "Тест" });
      await m("generate", { day });
      assert.equal(
        +(await m("state")).tasks.find(
          (t) => t.stock_item === id && t.date === day,
        ).qty,
        3,
      );
      await m("approve", { day }, 409);
      await m("shift", { day, uid: 2 });
      await m("approve", { day });
      await m("generate", { day: next });
      assert(
        !(await m("state")).tasks.some(
          (t) => t.stock_item === id && t.date === next,
        ),
      );
    },
  );
  await t.test(
    "Архив пробных тортов скрывает заказ у кондитера и сохраняет историю",
    async () => {
      const due = "2029-01-03",
        day = "2029-01-02";
      const { id } = await m("order", { ...order, due });
      await m("pay", {
        id,
        amount: 3500,
        event: crypto.randomUUID(),
        method: "Перевод",
        paid: "2029-01-01",
      });
      await m("generate", { day });
      assert((await m("state")).tasks.some((t) => t.oid === id));
      await s("archive", { id }, 403);
      const worker = await s("state");
      assert(!Object.hasOwn(worker, "cakeRegister"));
      assert(worker.calendar.some((o) => o.id === id));
      await m("archive", { id });
      const archived = await m("state");
      assert(
        archived.cakeRegister.some(
          (o) => o.id === id && o.archived && o.cakes.length === 1,
        ),
      );
      assert(!archived.tasks.some((t) => t.oid === id));
      assert(archived.payments.some((p) => p.oid === id));
      assert(!(await s("state")).calendar.some((o) => o.id === id));
      await m("restoreOrder", { id });
      assert((await s("state")).calendar.some((o) => o.id === id));
      await m("generate", { day });
      assert((await m("state")).tasks.some((t) => t.oid === id));
    },
  );
  await t.test("Excel", async () => {
    let x = new Excel.Workbook(),
      sheet = x.addWorksheet("База");
    sheet.addRows([
      ["Имя", "Номер", "Дата", "Сумма"],
      ["Новый", "79991111111", "", 300],
      ["Ошибка", "1", "", 5],
    ]);
    const data = Buffer.from(await x.xlsx.writeBuffer()).toString("base64");
    const { preview, rows } = await m("preview", { data });
    assert(rows[1].error);
    let payload = { preview, data, confirm: true, choices: ["new", "skip"] };
    await m("import", payload);
    await m("import", payload, 409);
    await x.xlsx.load(await m("export"));
    assert.equal(x.worksheets[0].getCell("D3").value, 300);
  });
  await t.test("Карточка, ручная корректировка и повтор операции", async () => {
    const { id } = await m("guest", {
      name: "Проверка соцсети",
      raw: "+79995112233",
      birth: "2000-02-20",
      social: "@first",
      confirm: true,
    });
    const fields = {
      id,
      name: "Проверка соцсети",
      raw: "+79995112233",
      birth: "2000-02-20",
      social: "@changed",
    };
    await m("guestUpdate", fields);
    assert.equal((await m("guestList", { term: "@changed" })).rows[0].id, id);
    await s("guestList", {}, 403);
    await s("guestUpdate", fields, 403);
    await m("adjust", { id, delta: 80, event: crypto.randomUUID() });
    const minus = { id, delta: -20, event: crypto.randomUUID() };
    await s("adjust", minus, 403);
    await m("adjust", minus);
    await m("adjust", minus);
    await m("adjust", { ...minus, delta: -40 }, 409);
    await m("adjust", { id, delta: -61, event: crypto.randomUUID() }, 409);
    const card = await m("card", { id });
    assert.equal(+card.guest.balance, 60);
    assert.equal(card.ledger.length, 2);
    assert.equal(+card.ledger[0].delta, -20);
    await m("redeem", { id, points: 10 }, 403);
  });
  await t.test(
    "Excel распознаёт переставленные столбцы и ссылку вместо строки",
    async () => {
      const x = new Excel.Workbook(),
        worksheet = x.addWorksheet("Гости");
      worksheet.addRows([
        ["Имя", "Дата рождения", "Номер телефона", "Соц.сеть", "Бонусы", "Имя"],
        [
          { richText: [{ text: "Гость " }, { text: "из Excel" }] },
          "06.12.1990",
          { text: "Позвонить", hyperlink: "tel:+79995552233" },
          { text: "@excel", hyperlink: "https://example.com/excel" },
          "1 500,00",
          "",
        ],
      ]);
      const data = Buffer.from(await x.xlsx.writeBuffer()).toString("base64");
      const preview = await m("preview", { data });
      assert.deepEqual(preview.map, [1, 3, 2, 5, 4]);
      assert.equal(new Set(preview.headers).size, 6);
      assert.deepEqual(
        [
          preview.rows[0].raw,
          preview.rows[0].birth,
          preview.rows[0].social,
          preview.rows[0].amount,
        ],
        ["+79995552233", "1990-12-06", "@excel", 1500],
      );
      await m("import", {
        data,
        map: preview.map,
        preview: preview.preview,
        choices: ["new"],
        confirm: true,
      });
      assert.equal(
        +(await m("guestList", { term: "@excel" })).rows[0].balance,
        1500,
      );
    },
  );
  await t.test(
    "Цех видит фото и статус оплаты без контактов и платёжных документов",
    async () => {
      const { id: product } = await catalog("Продукт", "Буэно", 1.2);
      const incoming = {
        ...order,
        kind: "Продукт",
        item: product,
        qty: 1,
        customer: "Гость Буэно",
        contact: "+79995113455",
        guestMode: "auto",
        socialNetwork: "Instagram",
        socialHandle: "@bueno_client",
        payment: { mode: "transfer", amount: 3500, date: "2027-01-03" },
      };
      const { id } = await m("order", incoming);
      const [guest] = (await m("guestList", { term: "@bueno_client" })).rows;
      assert.equal(+guest.balance, 350);
      await m("order", { ...incoming, contact: "89995113455" }, 409);
      assert.equal(
        (await m("orderGuestMatches", { name: "", raw: "89995113455" }))[0].id,
        guest.id,
      );
      await m(
        "order",
        {
          ...incoming,
          customer: "Пробный откат",
          contact: "+79995224455",
          payment: { mode: "transfer", amount: 4500, date: "2027-01-03" },
        },
        409,
      );
      assert.equal(
        (await m("guestList", { term: "Пробный откат" })).rows.length,
        0,
      );
      const data =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
      await m("catalog", {
        id: product,
        kind: "Продукт",
        name: "Буэно",
        unit: "кг",
        amount: 1.2,
        active: true,
        data,
      });
      const ownerOrder = (await m("state")).orders.find((o) => o.id === id);
      assert.equal(ownerOrder.info.socialHandle, "@bueno_client");
      assert.equal(ownerOrder.guest, guest.id);
      const workerOrder = (await s("state")).calendar.find((o) => o.id === id);
      assert.equal(workerOrder.customer, undefined);
      assert(workerOrder.items[0].photo);
      assert.equal(workerOrder.items[0].photo, ownerOrder.items[0].photo);
      assert.equal(workerOrder.contact, undefined);
      assert.equal(workerOrder.socialHandle, undefined);
      assert.equal(+workerOrder.price, 3500);
      assert.equal(workerOrder.paymentStatus, "Оплачено");
      assert.deepEqual(workerOrder.payments, []);
      assert.deepEqual(
        await s("product-photo", { id: workerOrder.items[0].photo }),
        Buffer.from(data, "base64"),
      );
      await client()("product-photo", { id: workerOrder.items[0].photo }, 401);
      const updates = {
        id,
        revision: ownerOrder.revision,
        customer: incoming.customer,
        contact: incoming.contact,
        socialNetwork: "Telegram",
        socialHandle: "@new_contact",
      };
      await s("orderContact", updates, 403);
      await m("orderContact", updates);
      await m("orderContact", updates, 409);
      const updated = (await m("state")).orders.find((o) => o.id === id);
      assert.equal(updated.info.socialHandle, "@new_contact");
      assert.equal(updated.guest, guest.id);
      assert.equal(+updated.rest, 0);
    },
  );
  await t.test(
    "В графике кондитера видны смены команды без чужой истории явок",
    async () => {
      const date = "2030-07-14";
      await m("shift", { day: date, uid: 3 });
      const worker = await s("state");
      assert(
        worker.schedule.some(
          (shift) => shift.date === date && shift.name === "Регина",
        ),
      );
      assert(worker.shifts.every((shift) => shift.uid === 2));
      assert(worker.attendance.every((record) => record.uid === 2));
      assert(worker.schedule.every((shift) => !Object.hasOwn(shift, "login")));
    },
  );
  await t.test(
    "Незаполненный черновик с фото сохраняется, а при публикации становится заказом",
    async () => {
      const uuid = crypto.randomUUID(),
        token = crypto.randomUUID();
      const image =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
      const data = {
        fields: { customer: "Клиент из черновика", due: "" },
        lines: [
          {
            key: crypto.randomUUID(),
            kind: "Торт",
            title: "",
            item: String(item),
            kg: "",
            qty: "1",
            design: "",
            photos: [token],
            unit_weight: "",
          },
        ],
        mode: "pending",
        delivery: false,
        skipGuest: true,
        price: "",
        manual: null,
      };
      await s("orderDraftPhoto", { id: uuid, token, data: image }, 403);
      await m("orderDraftPhoto", { id: uuid, token, data: image });
      const saved = await m("saveOrderDraft", { id: uuid, revision: 0, data });
      await m("saveOrderDraft", { id: uuid, revision: 0, data }, 409);
      await s("orderDraft", { id: uuid }, 403);
      await s("draft-photo", { id: uuid, token }, 403);
      assert.deepEqual(
        await m("draft-photo", { id: uuid, token }),
        Buffer.from(image, "base64"),
      );
      assert.deepEqual((await m("orderDraft", { id: uuid })).data, data);
      assert(
        !(await m("state")).orders.some(
          (o) => o.info.customer === data.fields.customer,
        ),
      );
      const payload = {
        ...order,
        customer: data.fields.customer,
        draft: saved,
        items: [{ kind: "Торт", item, kg: 1.5, refs: [token] }],
      };
      await m("order", { ...payload, price: 0 }, 400);
      assert((await m("state")).orderDrafts.some((d) => d.id === uuid));
      const created = await m("order", payload);
      assert(!(await m("state")).orderDrafts.some((d) => d.id === uuid));
      await m("order", payload, 409);
      const ref = (await m("state")).media.find(
        (photo) => photo.oid === created.id,
      );
      assert.deepEqual(
        await s("media", { id: ref.id }),
        Buffer.from(image, "base64"),
      );
    },
  );
  await t.test(
    "Новый доступный цеху заказ оповещает кондитеров один раз",
    async () => {
      await m("telegramConfig", {
        chat: "-100123123",
        tasks: false,
        plans: false,
        orders: true,
      });
      const { id } = await m("order", {
        ...order,
        payment: { mode: "pending" },
        customer: "Скрытый клиент",
        contact: "+79991234567",
        socialNetwork: "Telegram",
        socialHandle: "@privateguest",
      });
      assert(!(await s("state")).orderNotices.some((n) => n.id === id));
      const body = {
        id,
        amount: 3500,
        event: crypto.randomUUID(),
        method: "Перевод",
      };
      await m("pay", body);
      await m("pay", body);
      assert.equal(
        (await s("state")).orderNotices.filter((n) => n.id === id).length,
        1,
      );
      await s("readOrderNotices", { id });
      assert(!(await s("state")).orderNotices.some((n) => n.id === id));
      assert((await r("state")).orderNotices.some((n) => n.id === id));
      await db.tx(async (q) => {
        const rows = await q(
          "select message from telegram_outbox where event=$1",
          "order:" + id,
        );
        assert.equal(rows.length, 1);
        assert.match(rows[0].message, new RegExp("заказ №" + id));
        assert(
          !/privateguest|Скрытый клиент|79991234567/.test(rows[0].message),
        );
      });
    },
  );
  await t.test(
    "Заказ без имени или телефона сохраняется без бонусной привязки",
    async () => {
      const { customer, contact, ...noContacts } = order;
      const [before] = await db.tx((q) =>
        q("select count(*)::int as n from guests"),
      );
      const created = await m("order", { ...noContacts, guestMode: "auto" });
      const phoneOnly = await m("order", {
        ...noContacts,
        contact: "+79995113455",
        guestMode: "auto",
      });
      const delivery = await m("order", {
        ...noContacts,
        customer: "Без телефона",
        contact: "  ",
        delivery: true,
        address: "Тестовый адрес",
        time: "15:00",
        guestMode: "auto",
      });
      await m("order", { ...noContacts, delivery: true, time: "15:00" }, 409);
      const admin = await m("state");
      const cards = [created.id, phoneOnly.id, delivery.id].map((id) =>
        admin.orders.find((candidate) => candidate.id === id),
      );
      assert.deepEqual(
        cards.map((card) => [
          card.info.customer,
          card.info.contact,
          card.guest,
        ]),
        [
          ["", "", null],
          ["", "+79995113455", null],
          ["Без телефона", "", null],
        ],
      );
      assert.equal(cards[2].info.address, "Тестовый адрес");
      const worker = await s("state");
      assert(
        cards.every((card) =>
          worker.calendar.some((entry) => entry.id === card.id),
        ),
      );
      const deliveryCard = worker.calendar.find(
        (entry) => entry.id === delivery.id,
      );
      assert.equal(deliveryCard.delivery, true);
      assert.equal(deliveryCard.address, undefined);
      await m("orderContact", {
        id: delivery.id,
        revision: cards[2].revision,
        customer: "",
        contact: "",
      });
      const [after] = await db.tx((q) =>
        q("select count(*)::int as n from guests"),
      );
      assert.equal(after.n, before.n);
    },
  );
  await t.test(
    "Накладная архивного заказа убирается из работы и возвращается вместе с заказом",
    async () => {
      const [{ day: today }] = await db.tx((q) =>
        q("select ((now() at time zone 'Europe/Moscow')::date)::text as day"),
      );
      await m("shift", { day: today, uid: 2 });
      const { id: oid, lines } = await m("order", {
        ...order,
        due: today,
        price: 999,
        payment: { mode: "cash" },
      });
      await weigh(s, lines[0]);
      await s("cakeDone", { line: lines[0], result: 1.5 });
      const task = (await s("state")).tasks.find((row) => row.oid === oid).id;
      await s("invoice", {
        task,
        kg: 1.5,
        lines: [{ name: "Начинка", qty: 1 }],
        draft: true,
      });
      const open = (await m("state")).invoices.find((row) => row.task === task);
      assert.equal(open.order_id, oid);
      assert.equal(open.order_archived, false);
      await m("archive", { id: oid });
      const archived = (await m("state")).invoices.find(
        (row) => row.task === task,
      );
      assert.equal(archived.order_archived, true);
      assert.equal(archived.status, "Черновик");
      assert(!(await s("state")).invoices.some((row) => row.task === task));
      await s(
        "invoice",
        { task, kg: 1.5, lines: [], draft: true, revision: open.revision },
        409,
      );
      await m("restoreOrder", { id: oid });
      const restored = (await s("state")).invoices.find(
        (row) => row.task === task,
      );
      assert.equal(restored.order_archived, false);
      assert.equal(restored.revision, open.revision);
    },
  );
  await t.test(
    "Ознакомление относится к сотруднику и актуальной версии заказа",
    async () => {
      const { id } = await m("order", {
        ...order,
        payment: { mode: "pending" },
        customer: "Подтверждение ознакомления",
      });
      const current = async () =>
        (await m("state")).orders.find((row) => row.id === id);
      const workerOrder = async (client) =>
        (await client("state")).calendar.find((row) => row.id === id);
      const original = await current();
      const confirm = { id, revision: original.revision };
      await s("acknowledgeOrder", confirm, 409);
      await m("acknowledgeOrder", confirm, 403);
      await m("pay", {
        id,
        amount: 3500,
        event: crypto.randomUUID(),
        method: "Перевод",
      });
      assert.equal((await workerOrder(s)).acknowledged_at, null);
      assert.deepEqual((await current()).acknowledgements, []);
      await s("acknowledgeOrder", confirm);
      const seen = (await current()).acknowledgements;
      assert.equal(seen.length, 1);
      assert.equal(seen[0].name, (await s("state")).user.name);
      assert.equal(
        new Date(seen[0].at).getTime(),
        new Date((await workerOrder(s)).acknowledged_at).getTime(),
      );
      assert.equal((await workerOrder(r)).acknowledged_at, null);
      await s("acknowledgeOrder", confirm);
      assert.deepEqual((await current()).acknowledgements, seen);
      await r("acknowledgeOrder", confirm);
      assert.equal((await current()).acknowledgements.length, 2);
      await m("orderContact", {
        ...confirm,
        customer: "Уточнённые контакты",
        contact: "",
      });
      assert.equal((await workerOrder(s)).acknowledged_at, null);
      assert.deepEqual((await current()).acknowledgements, []);
      await s("acknowledgeOrder", confirm, 409);
      await s("acknowledgeOrder", { id, revision: (await current()).revision });
      assert.equal((await current()).acknowledgements.length, 1);
    },
  );
  await t.test(
    "Позиция заказа добавляется в план один раз на этап",
    async () => {
      const { id: product } = await catalog(
        "Продукт",
        "Булочки для плана",
        0.2,
      );
      const { lines } = await m("order", {
        ...order,
        due: "2030-01-05",
        items: [
          { kind: "Продукт", item: product, qty: 3 },
          { kind: "Торт", item, title: "Торт для плана", kg: 1.5 },
        ],
      });
      const task = {
        day: "2030-01-04",
        category: 1,
        line: lines[0],
        priority: 1,
      };
      await m("task", task);
      const saved = (await m("state")).tasks.find(
        (row) => row.line === lines[0],
      );
      assert.equal(saved.description, "Булочки для плана");
      assert.equal(saved.unit, "шт");
      assert.equal(+saved.qty, 3);
      await m("task", { ...task, day: "2030-01-03" }, 409);
      await m("task", { ...task, category: 2 });
      await m("task", { ...task, line: lines[1] });
      await m("generate", { day: task.day });
      assert.equal(
        (await m("state")).tasks.filter(
          (row) => row.line === lines[1] && row.category === 1,
        ).length,
        1,
      );
      await m("cancel", { day: task.day, id: saved.id });
      const attempts = await Promise.allSettled([
        m("task", task),
        m("task", task),
      ]);
      assert.equal(
        attempts.filter((result) => result.status === "fulfilled").length,
        1,
      );
      assert.match(
        attempts.find((result) => result.status === "rejected").reason.message,
        /уже добавлена/,
      );
      assert.equal(
        (await m("state")).tasks.filter(
          (row) => row.line === lines[0] && row.category === 1,
        ).length,
        1,
      );
    },
  );
  await t.test(
    "Торт и изделие можно приготовить из карточки без плана и смены",
    async () => {
      const worker = client();
      const credentials = {
        login: "unplanned-cook",
        password: crypto.randomUUID(),
      };
      await m("staff", { ...credentials, name: "Кондитер без смены" });
      await worker("login", credentials);
      const { id: product } = await catalog(
        "Продукт",
        "Булочки вне плана",
        0.2,
      );
      const { id, lines } = await m("order", {
        ...order,
        due: "2030-01-06",
        items: [
          { kind: "Торт", item, title: "Торт вне плана", kg: 1.5 },
          { kind: "Продукт", item: product, qty: 2 },
        ],
      });
      const before = await worker("state");
      assert(before.calendar.some((entry) => entry.id === id));
      assert.equal(before.shifts.length, 0);
      assert.equal(before.tasks.length, 0);
      await worker("cakeDone", { line: lines[0], result: 1.6 }, 409);
      await weigh(worker, lines[0]);
      await worker("cakeDone", { line: lines[0], result: 1.6 });
      await worker("cakeDone", { line: lines[1] });
      await worker("cakeDone", { line: lines[1] }, 409);
      const after = await worker("state");
      assert.deepEqual(
        after.tasks
          .filter((row) => row.oid === id)
          .map((row) => [row.unit, +row.result, row.uid]),
        [
          ["кг", 1.6, before.user.id],
          ["шт", 2, before.user.id],
        ],
      );
      assert(after.tasks.every((row) => row.fin));
      assert(
        (await r("state")).cakeStatus
          .filter((row) => lines.includes(row.line))
          .every((row) => row.done),
      );
      const cake = after.tasks.find((row) => row.line === lines[0]);
      const productTask = after.tasks.find((row) => row.line === lines[1]);
      const undoCake = { id: cake.id, finishedAt: cake.fin };
      await r("reopenOrderItem", undoCake, 403);
      await worker("reopenOrderItem", undoCake);
      await worker("reopenOrderItem", undoCake, 409);
      assert.equal(
        (await r("state")).cakeStatus.find((row) => row.line === lines[0]).done,
        false,
      );
      await r("cakeDone", { line: lines[0], result: 1.7 }, 403);
      assert.equal(
        (await worker("finish", { id: cake.id, result: 1.7 })).task,
        cake.id,
      );
      await worker("reopenOrderItem", undoCake, 409);
      await worker("reopenOrderItem", {
        id: productTask.id,
        finishedAt: productTask.fin,
      });
      assert.equal(
        (await worker("cakeDone", { line: lines[1] })).task,
        productTask.id,
      );
    },
  );
  await t.test(
    "Снятие готовности сохраняет фото и строки накладной, обновляет отчёт плана",
    async () => {
      const planDay = "2030-01-10";
      await m("telegramConfig", {
        chat: "-100123123",
        tasks: true,
        plans: true,
        orders: false,
      });
      const { lines } = await m("order", { ...order, due: "2030-01-11" });
      await m("task", {
        day: planDay,
        category: 1,
        line: lines[0],
        priority: 1,
      });
      await m("shift", { day: planDay, uid: 2 });
      await m("approve", { day: planDay });
      const task = (await s("state")).tasks.find(
        (row) => row.line === lines[0],
      );
      await s("startOrderItem", { line: lines[0] });
      const photo =
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
      await s("upload", { task: task.id, kind: "Весы", data: photo });
      await s("finish", { id: task.id, result: 1.5 });
      const invoice = {
        task: task.id,
        kg: 1.5,
        lines: [{ name: "Крем", qty: 0.3 }],
      };
      await s("invoice", invoice);
      const done = await s("state");
      const savedInvoice = done.invoices.find((row) => row.task === task.id);
      const media = done.media.find((row) => row.task === task.id);
      const undo = {
        id: task.id,
        finishedAt: done.tasks.find((row) => row.id === task.id).fin,
      };
      const queued = () =>
        db.tx((q) =>
          q(
            "select status from telegram_outbox where event=$1 or event like $2",
            "task:" + task.id,
            "plan:" + planDay + ":%",
          ),
        );
      assert.equal((await queued()).length, 2);
      await s("reopenOrderItem", undo);
      assert.deepEqual(await queued(), []);
      assert.match(
        (await m("reportCopy", { day: planDay })).text,
        /Готово 0 из 1/,
      );
      const draft = (await s("state")).invoices.find(
        (row) => row.id === savedInvoice.id,
      );
      assert.equal(draft.status, "Черновик");
      assert.equal(draft.revision, savedInvoice.revision + 1);
      assert.deepEqual(draft.lines, savedInvoice.lines);
      assert.deepEqual(
        await s("media", { id: media.id }),
        Buffer.from(photo, "base64"),
      );
      await r("media", { id: media.id }, 403);
      await s("invoice", { ...invoice, revision: draft.revision }, 409);
      await s("cakeDone", { line: lines[0], result: 1.6 });
      assert.equal((await queued()).length, 2);
      await s("invoice", { ...invoice, kg: 1.6, revision: draft.revision });
      const review = (await s("state")).invoices.find(
        (row) => row.id === draft.id,
      );
      await m("invoiceReview", {
        id: review.id,
        revision: review.revision,
        status: "Подтверждена",
      });
      const again = (await s("state")).tasks.find((row) => row.id === task.id);
      await s("reopenOrderItem", { id: again.id, finishedAt: again.fin }, 409);
      assert.match(
        (await m("reportCopy", { day: planDay })).text,
        /Готово 1 из 1/,
      );
    },
  );

  await t.test("Цена за штуку, ручная сумма, бартер и история", async () => {
    const product = {
      kind: "Продукт",
      name: "Пара наборов",
      amount: 0.35,
      unit: "шт",
      sale_price: "500.15",
    };
    const { id } = await m("catalog", product);
    const input = {
      ...order,
      kind: "Продукт",
      qty: 2,
      item: id,
      price: undefined,
    };
    await s("catalog", product, 403);
    const get = async ({ id }) =>
      (await m("state")).orders.find((row) => row.id === id);
    const first = await m("order", input);
    const changed = await get(await m("order", { ...input, price: 850 }));
    assert.equal(+changed.price, 850);
    assert.equal(+changed.items[0].qty, 2);
    assert.equal(+changed.items[0].kg, 0.7);
    const barter = await get(
      await m("order", { ...input, payment: { mode: "barter" } }),
    );
    assert.equal(+barter.price, 0);
    assert.equal(+barter.award, 0);
    await m("catalog", { ...product, id, active: true, sale_price: "700" });
    assert.equal(+(await get(first)).price, 1000.3);
    assert.equal(+(await get(await m("order", input))).price, 1400);
    assert.equal(
      (await s("state")).catalog.find((row) => row.id === id).sale_price,
      undefined,
    );
    await m("catalog", { ...product, id, active: true, sale_price: "" });
    assert.equal(
      (await m("state")).catalog.find((row) => row.id === id).sale_price,
      null,
    );
  });
  await t.test(
    "Создание карты только по галочке, поиск без телефона, защита от дубля",
    async () => {
      const request = {
        ...order,
        customer: "Ника",
        contact: "",
        socialNetwork: "Instagram",
        socialHandle: "@nick.23",
        guestMode: "unlinked",
        payment: { mode: "transfer", date: day, amount: 3500 },
      };
      const get = async ({ id }) =>
        (await m("state")).orders.find((row) => row.id === id);
      assert.equal((await get(await m("order", request))).guest, null);
      const checked = {
        ...request,
        guestMode: "create",
        guestBirth: "1999-02-11",
      };
      const first = await m("order", checked);
      await m(
        "order",
        { ...checked, customer: "Другое имя", socialHandle: "NICK.23" },
        409,
      );
      const created = await get(first);
      const { guest, ledger } = await m("card", { id: created.guest });
      assert.equal(guest.phone, null);
      assert.equal(guest.social, "Instagram · @nick.23");
      assert.equal(guest.birthday, "1999-02-11");
      assert.equal(+guest.balance, 350);
      assert.equal(ledger.length, 1);
      const search = { name: "", raw: "", handle: "nick.23" };
      assert.equal((await m("orderGuestMatches", search))[0].id, guest.id);
      await s("orderGuestMatches", search, 403);
      const linked = await get(
        await m("order", { ...request, guest: guest.id }),
      );
      assert.equal(linked.guest, guest.id);
      await m("order", { ...checked, customer: "", socialHandle: "" }, 409);
      const nickOnly = await get(
        await m("order", {
          ...checked,
          customer: "",
          socialHandle: "@just_a_nick",
        }),
      );
      assert.equal(
        (await m("card", { id: nickOnly.guest })).guest.name,
        "@just_a_nick",
      );
      const count = async () =>
        +(await db.tx((q) => q("select count(*) n from guests")))[0].n;
      const before = await count();
      await m(
        "order",
        {
          ...checked,
          customer: "Должна откатиться",
          socialHandle: "other",
          payment: { mode: "transfer", date: day, amount: 4000 },
        },
        409,
      );
      assert.equal(await count(), before);
    },
  );
  await t.test(
    "Импорт без столбца телефона отличает гостей по нику и защищает баланс",
    async () => {
      const workbook = new Excel.Workbook();
      const rows = workbook.addWorksheet("Гости");
      rows.addRows([
        ["ФИО", "Соцсеть", "Баланс"],
        ["Катя", "@home_one", 120],
        ["Анна", "@home_two", 45],
        ["Другой гость", "home_ONE", 1000],
        ["Разное имя", "@nick.23", 150],
      ]);
      const data = Buffer.from(await workbook.xlsx.writeBuffer()).toString(
        "base64",
      );
      const { map, preview, rows: guests } = await m("preview", { data });
      assert.deepEqual(map, [1, 0, 0, 3, 2]);
      assert.deepEqual(
        guests.map((g) => g.duplicate),
        [false, false, true, false],
      );
      assert.equal(guests[3].matches.length, 1);
      await m("import", {
        data,
        preview,
        choices: ["new", "new", "skip", "skip"],
        confirm: true,
      });
      const cards = (await m("guestList", { term: "home_" })).rows;
      assert.deepEqual(
        cards.map((c) => +c.balance).sort((a, b) => a - b),
        [45, 120],
      );
      await m("preview", { data }, 409);
    },
  );
  await t.test("Партии, срок использования и отказ от пополнения", async () => {
    const day = "2032-07-14",
      due = "2032-07-15";
    const { id: prep } = await catalog("Полуфабрикат", "Крем для партий", 1);
    const { id: product } = await catalog("Продукт", "Летний набор", 0.45);
    await m("prepSettings", {
      item: prep,
      days: 2,
      rules: [
        { product, rate: 0.3 },
        { product: item, rate: 0.2 },
      ],
    });
    const { id } = await m("order", {
      ...order,
      due,
      items: [
        { kind: "Торт", title: "Июль", item, kg: 1.5 },
        { kind: "Продукт", item: product, qty: 2 },
      ],
    });
    const deposit = { kind: "Приход", reason: "Проверка срока", item: prep };
    await m("move", { ...deposit, delta: 4, expires: day });
    await m("move", { ...deposit, delta: 0.5, expires: due });
    await m("shift", { day, uid: 2 });
    await m("generate", { day });
    const forecast = async () =>
      (await m("state")).tasks.filter(
        (t) => t.date === day && t.stock_item === prep,
      );
    const [first] = await forecast();
    assert.equal(+first.qty, 1.4);
    await m("generate", { day });
    assert.deepEqual(
      (await forecast()).map((t) => t.id),
      [first.id],
    );
    assert.equal(
      (await m("state")).tasks.filter((t) => t.oid === id).length,
      4,
    );
    await m("approve", { day });
    await s("missTask", { id: first.id, reason: " " }, 409);
    await s("missTask", { id: first.id, reason: "Нет масла" });
    assert.equal((await forecast())[0].miss_reason, "Нет масла");
    await s("finish", { id: first.id, result: 1.4 }, 403);
    const lots = async () =>
      (await m("state")).lots.filter((l) => l.item === prep);
    assert.equal((await lots()).length, 2);
    await s("restoreTask", { id: first.id });
    await s("finish", { id: first.id, result: 1.4 });
    await s("finish", { id: first.id, result: 1.4 }, 403);
    const rows = await lots();
    assert.equal(rows.length, 3);
    const made = rows.find((l) => Number(l.original) === 1.4);
    assert.equal(
      Date.parse(made.expires) - Date.parse(made.made),
      2 * 86400000,
    );
  });
  await t.test(
    "Накладная из двух позиций, одновременная отправка, версия и согласование",
    async () => {
      const product = (await catalog("Продукт", "Набор к выписке", 0.3)).id;
      const { id, lines } = await m("order", {
        ...order,
        due: "2032-08-19",
        items: [
          { kind: "Торт", title: "Пример", item, kg: 1.5 },
          { kind: "Продукт", item: product, qty: 2 },
        ],
      });
      await weigh(s, lines[0]);
      await s("cakeDone", { line: lines[0], result: 1.5 });
      await s("cakeDone", { line: lines[1] });
      const tasks = (await s("state")).tasks.filter((t) => t.oid === id);
      const data = {
        request: crypto.randomUUID(),
        doc: { date: "2032-08-18", time: "11:00" },
        lines: tasks.map((t, i) => ({
          name: t.product,
          task: t.id,
          price: i ? "250.05" : "2999.90",
          qty: i ? "2" : "1",
          unit: "шт",
        })),
      };
      await r("saveDocument", data, 403);
      const [one, two] = await Promise.all([
        s("saveDocument", data),
        s("saveDocument", data),
      ]);
      assert.equal(one.id, two.id);
      await s("saveDocument", { ...data, request: crypto.randomUUID() }, 409);
      const find = async () =>
        (await m("state")).invoices.find((inv) => inv.id === one.id);
      const doc = await find();
      assert.equal(doc.doc.total, 3500);
      assert.equal(doc.doc.fields.warehouseCode, "3");
      assert.equal(doc.task_ids.length, 2);
      const review = {
        id: one.id,
        revision: doc.revision,
        status: "Подтверждена",
      };
      await s("invoiceReview", review, 403);
      await m("invoiceReview", {
        ...review,
        status: "Возвращена",
        note: "Уточнить",
      });
      await s("saveDocument", { ...data, ...review }, 409);
      await s("saveDocument", {
        ...data,
        id: one.id,
        revision: (await find()).revision,
      });
      await m("invoiceReview", {
        ...review,
        revision: (await find()).revision,
      });
      await s(
        "saveDocument",
        { ...data, id: one.id, revision: (await find()).revision },
        409,
      );
      assert.equal((await find()).status, "Подтверждена");
    },
  );
});
