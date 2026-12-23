import assert from "node:assert/strict";
import test from "node:test";
import { connect } from "./db.js";
import {
  broadcastCommand,
  deliverCafeJob,
  scheduleBroadcast,
} from "./cafe-broadcast.js";
import {
  broadcastParts,
  broadcastSample,
  defaultBroadcast,
  renderBroadcast,
} from "./cafe-broadcast-template.js";

test("template previews preserve positions, skip phone and split long Unicode messages", () => {
  const config = structuredClone(defaultBroadcast);
  config.format = "custom";
  config.fields.find((field) => field.key === "phone").enabled = true;
  config.intro = "🎂".repeat(2200);
  const result = broadcastParts(
    renderBroadcast(
      { ...broadcastSample, info: { contact: "+70000000000" } },
      config,
    ),
  );
  assert.ok(
    result.length >= 2 &&
      result.every((message) => message.text.length <= 3900),
  );
  assert.ok(result.every((message) => !/[\uD800-\uDBFF]$/.test(message.text)));
  const text = result.map((message) => message.text).join("\n");
  assert.match(text, /Торт/);
  assert.match(text, /Набор Буэно/);
  assert.doesNotMatch(text, /70000000000/);
});

test("short cafe message shows the item label, name and binary payment status", () => {
  const sample = {
    ...broadcastSample,
    items: [
      { ...broadcastSample.items[0], title: "Торт с именем" },
      { ...broadcastSample.items[1], title: "Буэно" },
    ],
  };
  assert.equal(
    broadcastParts(renderBroadcast(sample, defaultBroadcast))[0].text,
    "Торт\nБуэно\nКлиент: Тестовый клиент\nНе оплачено",
  );
  assert.match(
    broadcastParts(
      renderBroadcast({ ...sample, paid: 4500 }, defaultBroadcast),
    )[0].text,
    /\nОплачено$/,
  );
});

test("short cafe message requests only the unpaid balance and skips payment instructions for barter", () => {
  const config = {
    ...defaultBroadcast,
    paymentInstructions: "Наличными или переводом",
  };
  const message = (order) =>
    broadcastParts(renderBroadcast(order, config))[0]
      .text.replaceAll("\u00a0", " ")
      .replaceAll("\u202f", " ");
  assert.match(
    message(broadcastSample),
    /Не оплачено\nК оплате: 2 500 ₽\nНаличными или переводом$/,
  );
  assert.doesNotMatch(
    message({ ...broadcastSample, paid: 4500 }),
    /К оплате|переводом/,
  );
  assert.doesNotMatch(
    message({ ...broadcastSample, info: { paymentMode: "barter" } }),
    /К оплате|переводом/,
  );
});

test("Telegram photo jobs send their own position file and preserve text on rejection", async () => {
  const db = await connect("memory");
  try {
    const old = process.env.KITCHEN_CAFE_BROADCAST_APPROVED;
    process.env.KITCHEN_CAFE_BROADCAST_APPROVED = "1";
    try {
      await db.tx(async (q) => {
        const [place] = await q("select id from catalog where name='Саки'");
        const [order] = await q(
          "insert into orders(due,price,info,product,kg,qty) values('2030-07-14',2500,$1,'торт',1,1) returning id",
          JSON.stringify({ location: place.id }),
        );
        const [line] = await q(
          "insert into order_items(oid,position,kind,title,item,product,kg,qty) values($1,1,'Торт','Торт',$2,'Тест',1,1) returning id",
          order.id,
          place.id,
        );
        const [media] = await q(
          "insert into media(oid,line,kind,mime,data) values($1,$2,'Референс','image/png',$3) returning id",
          order.id,
          line.id,
          Buffer.from([1, 2, 3]),
        );
        await q(
          "insert into cafe_broadcast_chats values($1,'-10030',true)",
          place.id,
        );
        await q(
          "insert into cafe_broadcast_jobs(event,location,chat,oid,due,kind,body) values('test-photo',$1,'-10030',$2,'2030-07-14','order',$3)",
          place.id,
          order.id,
          JSON.stringify({
            text: "Подпись заказа",
            entities: [],
            photo: { media: media.id, line: line.id },
          }),
        );
      });
      const calls = [];
      await deliverCafeJob(db, "test", async (url, input) => {
        const method = url.split("/").at(-1);
        calls.push(method);
        if (method === "sendPhoto") {
          assert.ok(input.body instanceof FormData);
          assert.equal(input.body.get("chat_id"), "-10030");
          assert.equal(input.body.get("caption"), "Подпись заказа");
          assert.deepEqual(
            [...new Uint8Array(await input.body.get("photo").arrayBuffer())],
            [1, 2, 3],
          );
          return new Response('{"ok":false,"error_code":400}', { status: 400 });
        }
        assert.equal(JSON.parse(input.body).text, "Подпись заказа");
        return new Response('{"ok":true,"result":{"message_id":88}}', {
          status: 200,
        });
      });
      assert.deepEqual(calls, ["sendPhoto", "sendMessage"]);
      const [job] = await db.tx((q) =>
        q("select status,message_id from cafe_broadcast_jobs"),
      );
      assert.equal(job.status, "sent");
      assert.equal(Number(job.message_id), 88);
    } finally {
      if (old === undefined) delete process.env.KITCHEN_CAFE_BROADCAST_APPROVED;
      else process.env.KITCHEN_CAFE_BROADCAST_APPROVED = old;
    }
  } finally {
    await db.close();
  }
});

test("the order card queues only selected lines without allowing a duplicate or an automatic run", async (t) => {
  const db = await connect("memory");
  t.after(() => db.close());
  for (const [key, value] of Object.entries({
    KITCHEN_CAFE_BROADCAST_APPROVED: "",
    TELEGRAM_BOT_TOKEN: "123:" + "x".repeat(35),
  })) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() =>
      old === undefined ? delete process.env[key] : (process.env[key] = old),
    );
  }
  const { order, first, second } = await db.tx(async (q) => {
    const [place] = await q("select id from catalog where name='Саки'");
    const [order] = await q(
      "insert into orders(due,price,info,product,kg,qty) values('2030-07-14',2500,$1,'торт',2,2) returning id,revision",
      JSON.stringify({ location: place.id }),
    );
    const [first, second] = await q(
      `insert into order_items(oid,position,kind,title,item,product,kg,qty)
      values($1,1,'Торт','Торт',$2,'Тест',1,1),($1,2,'Продукт','Буэно',$2,'Буэно',1,1) returning id`,
      order.id,
      place.id,
    );
    for (let i = 0; i < 2; i++)
      await q(
        "insert into media(oid,line,kind,mime,data) values($1,$2,'Референс','image/png',$3)",
        order.id,
        first.id,
        Buffer.from([i, 1, 2]),
      );
    await q(
      "insert into cafe_broadcast_chats values($1,'-10030',true)",
      place.id,
    );
    return { order, first, second };
  });
  const pick = (line) =>
    db.tx((q) =>
      broadcastCommand(q, "broadcastPick", { ...order, lines: [line.id] }),
    );
  await pick(second);
  await assert.rejects(() => pick(second), /уже отправили/);
  await pick(first);
  const payloads = [];
  const fetcher = async (_url, input) => {
    payloads.push(
      input.body instanceof FormData
        ? input.body.get("caption")
        : JSON.parse(input.body).text,
    );
    return new Response('{"ok":true,"result":{"message_id":88}}', {
      status: 200,
    });
  };
  for (let i = 0; i < 3; i++)
    await deliverCafeJob(db, process.env.TELEGRAM_BOT_TOKEN, fetcher);
  assert.deepEqual(payloads, ["Буэно\nНе оплачено", "Торт\nНе оплачено"]);
});

test("six isolated routes, approval gate, corrections, canceled orders and safe Telegram retry", async (t) => {
  const db = await connect("memory");
  t.after(() => db.close());
  for (const [key, value] of Object.entries({
    KITCHEN_CAFE_BROADCAST_APPROVED: "",
    KITCHEN_CAFE_BROADCAST_PHONE: "",
    TELEGRAM_BOT_TOKEN: "123:" + "x".repeat(35),
  })) {
    const old = process.env[key];
    process.env[key] = value;
    t.after(() =>
      old === undefined ? delete process.env[key] : (process.env[key] = old),
    );
  }
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const command = (action, body = {}) =>
    db.tx((q) => broadcastCommand(q, action, body));
  const rows = await command("broadcastState");
  assert.equal(rows.cafes.length, 6);
  const date = "2030-07-14";
  for (const [index, cafe] of rows.cafes.entries()) {
    await command("broadcastChat", {
      location: cafe.id,
      chat: "-100" + (150 + index),
      active: true,
    });
    await db.tx(async (q) => {
      const [order] = await q(
        "insert into orders(due,price,info,product,kg,qty) values($1,2500,$2,$3,1,1) returning id",
        date,
        JSON.stringify({
          location: cafe.id,
          time: "12:00",
          contact: "+70000000000",
        }),
        "торт-" + index,
      );
      await q(
        "insert into order_items(oid,position,kind,title,item,product,kg,qty) values($1,1,'Торт',$2,$3,'Тест',1,1)",
        order.id,
        "ТОРТ_" + index,
        cafe.id,
      );
    });
  }
  await assert.rejects(() =>
    command("broadcastChat", {
      location: rows.cafes[1].id,
      chat: "-100150",
      active: true,
    }),
  );
  await assert.rejects(() =>
    command("broadcastChat", {
      location: rows.cafes[1].id,
      chat: "123",
      active: true,
    }),
  );
  await assert.rejects(() =>
    command("broadcastSave", {
      config: { ...defaultBroadcast, enabled: true },
    }),
  );
  await assert.rejects(() =>
    command("broadcastSave", {
      config: { ...defaultBroadcast, testChat: "-100150" },
    }),
  );
  await command("broadcastSave", {
    config: { ...defaultBroadcast, testChat: "555" },
  });
  const plan = await command("broadcastPlan", { date });
  assert.equal(plan.groups.length, 6);
  assert.equal(plan.total, 6);
  await assert.rejects(() =>
    command("broadcastRun", {
      date,
      confirm: true,
      fingerprint: plan.fingerprint,
    }),
  );

  const calls = [];
  let nextResponse;
  const fakeTelegram = async (url, input) => {
    const method = url.split("/").at(-1);
    const payload = JSON.parse(input.body);
    calls.push({ method, payload });
    const result = nextResponse ?? {
      ok: true,
      result: { message_id: calls.length },
    };
    nextResponse = undefined;
    return new Response(JSON.stringify(result), {
      status: result.ok ? 200 : result.error_code,
    });
  };
  await command("broadcastTest", { config: defaultBroadcast });
  await deliverCafeJob(db, token, fakeTelegram);
  assert.equal(calls[0].payload.chat_id, "555");
  assert.doesNotMatch(calls[0].payload.text, /ТОРТ_/);
  await command("broadcastCheck", { location: rows.cafes[0].id });
  nextResponse = { ok: false, error_code: 403 };
  await deliverCafeJob(db, token, fakeTelegram);
  assert.equal(calls.at(-1).method, "getChat");
  assert.equal(
    (await command("broadcastHistory", { status: "failed" })).history.length,
    1,
  );
  process.env.KITCHEN_CAFE_BROADCAST_APPROVED = "1";
  await command("broadcastSave", {
    config: {
      ...defaultBroadcast,
      enabled: true,
      time: "21:09",
      summary: true,
      format: "custom",
    },
  });
  const jobs = () =>
    db.tx((q) =>
      q(
        "select * from cafe_broadcast_jobs where kind not in ('test','check') order by id",
      ),
    );
  const tick = (time) =>
    db.tx((q) =>
      scheduleBroadcast(q, new Date("2030-07-13T" + time + ":00+03:00")),
    );
  await tick("21:08");
  assert.equal((await jobs()).length, 0);
  await tick("21:09");
  await tick("21:10");
  assert.equal((await jobs()).length, 12);
  for (const [index] of rows.cafes.entries()) {
    const own = (await jobs()).filter(
      (job) => job.chat === "-100" + (150 + index) && job.kind === "order",
    );
    assert.equal(own.length, 1);
    assert.match(own[0].body.text, new RegExp("ТОРТ_" + index));
    assert.doesNotMatch(own[0].body.text, /70000000000/);
  }
  nextResponse = { ok: false, error_code: 429, parameters: { retry_after: 7 } };
  await deliverCafeJob(db, token, fakeTelegram);
  assert.equal((await jobs())[0].status, "queued");
  assert.equal((await jobs())[0].attempts, 1);
  for (let i = 0; i < 12; i++) await deliverCafeJob(db, token, fakeTelegram);
  await db.tx((q) => q("update orders set revision=revision+1 where id=1"));
  await tick("21:11");
  assert.equal((await jobs()).length, 12, "technical change should be ignored");
  await db.tx((q) =>
    q(
      "update orders set info=jsonb_set(info,'{location}',to_jsonb($1::int)),revision=revision+1 where id=1",
      rows.cafes[1].id,
    ),
  );
  await tick("21:12");
  assert.ok(
    (await jobs()).some(
      (job) => job.kind === "move" && job.oid === 1 && job.chat === "-100150",
    ),
  );
  assert.ok(
    (await jobs()).some(
      (job) => job.kind === "update" && job.oid === 1 && job.chat === "-100151",
    ),
  );
  await deliverCafeJob(db, token, fakeTelegram);
  await deliverCafeJob(db, token, fakeTelegram);
  await db.tx((q) =>
    q("update orders set archived=true,revision=revision+1 where id=1"),
  );
  await tick("21:13");
  assert.ok(
    (await jobs()).some(
      (job) => job.kind === "cancel" && job.oid === 1 && job.chat === "-100151",
    ),
  );
  assert.ok(
    !(await jobs()).some(
      (job) =>
        job.kind === "update" && job.oid === 1 && job.status === "queued",
    ),
  );
});
