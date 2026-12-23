import React, { useState as S, useEffect as E } from "react";
import {
  F,
  Box,
  Empty,
  today,
  date,
  stamp,
  rub,
  values,
  api,
  file,
  Media,
} from "./src.jsx";
import { CompletionPhotos, UndoOrderReady } from "./completion.jsx";
import { reportStart } from "./interface.js";
import { InvoiceEditor, InvoicePhoto } from "./invoice-ui.jsx";
const categories = [
  "Торты и изделия на завтра",
  "Заготовки для тортов на послезавтра",
  "Пополнение заготовок цеха",
];
const workers = (d) =>
  d.users.filter((x) => x.active && !x.admin).map((x) => [x.id, x.name]);
const who = (d, id) => d.users?.find((x) => x.id === id)?.name || "—";
const name = (d, id) => d.catalog.find((x) => x.id === id)?.name;
const num = (l, name, v) => (
  <F
    l={l}
    name={name}
    defaultValue={v}
    type="number"
    step=".001"
    min=".001"
    required
  />
);
const submit =
  (save, a, b = {}) =>
  (e) => {
    e.preventDefault();
    save(a, { ...values(e), ...b });
  };
function TaskForm({ d, save, day, t = {}, category }) {
  const [stock, choose] = S(t.stock_item || "");
  const [picked, chooseLine] = S(t.line ? String(t.line) : "");
  const used = new Set(
    d.tasks
      .filter((task) => task.category === category && task.id !== t.id)
      .map((task) => task.line),
  );
  const released = new Set(d.released.map((order) => order.id));
  const positions = d.orders
    .filter((order) => released.has(order.id))
    .flatMap((order) =>
      order.items
        .filter((item) => !used.has(item.id))
        .map((item) => ({ ...item, orderId: order.id })),
    );
  const position = positions.find((item) => String(item.id) === picked);
  const linked = t.id ? Boolean(t.line) : Boolean(position);
  const orderValues = linked && !stock;
  const showStock =
    category !== 1 && (!linked || Boolean(t.stock_item && t.id));
  return (
    <form
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        if (
          (await save("task", {
            ...values(event),
            day,
            category,
            id: t.id,
            ...(t.id ? {} : { line: position?.id }),
          })) &&
          !t.id
        ) {
          form.reset();
          chooseLine("");
          choose("");
        }
      }}
    >
      <div className="grid">
        {!t.id && (
          <F
            l="Заказ"
            name="line"
            value={position ? picked : ""}
            onChange={(e) => {
              const next = e.target.value;
              chooseLine(next);
              if (next) choose("");
            }}
            opts={[
              ["", "Своя задача"],
              ...positions.map((item) => [
                item.id,
                "№" + item.orderId + " / " + item.position + " · " + item.title,
              ]),
            ]}
          />
        )}
        {orderValues ? (
          <p>
            <strong>{t.id ? t.description : position.title}</strong>
            {" · "}
            {t.id
              ? t.qty + " " + t.unit
              : position.kind === "Продукт"
                ? position.qty + " шт"
                : position.kg + " кг"}
          </p>
        ) : (
          <>
            <F
              l="Задание"
              name="description"
              defaultValue={t.description}
              required={!stock}
              disabled={!!stock}
            />
            {num("Объём", "qty", t.qty)}
            {!stock && (
              <F
                l="Единица"
                name="unit"
                defaultValue={t.unit || "кг"}
                required
              />
            )}
          </>
        )}
        <F
          l="Приоритет"
          type="number"
          min="1"
          max="99"
          name="priority"
          defaultValue={t.priority || 1}
        />
        {showStock && (
          <F
            l="На склад"
            name="stock_item"
            value={stock}
            onChange={(e) => choose(e.target.value)}
            opts={[
              ["", "Без оприходования"],
              ...d.catalog
                .filter((c) => c.active && c.kind === "Полуфабрикат")
                .map((c) => [c.id, c.name + " · " + c.unit]),
            ]}
          />
        )}
      </div>
      <div className="row">
        <button>{t.id ? "Сохранить задачу" : "Добавить"}</button>
        {t.id && (
          <button
            type="button"
            className="light"
            onClick={() =>
              confirm("Отменить задачу?") && save("cancel", { day, id: t.id })
            }
          >
            Отменить
          </button>
        )}
      </div>
    </form>
  );
}
function Timer({ t }) {
  let [time, T] = S(Date.now());
  E(() => {
    if (t.fin) return;
    let i = setInterval(() => T(Date.now()), 1000);
    return () => clearInterval(i);
  }, [t.fin]);
  let s = Math.max(
    0,
    Math.floor(((t.fin ? Date.parse(t.fin) : time) - Date.parse(t.beg)) / 1000),
  );
  return (
    <b>
      {Math.floor(s / 60)} мин {s % 60} с
    </b>
  );
}
function Task({ d, t, save, run, openInvoice }) {
  const [finished, mark] = S(false);
  const [kind, K] = S("Весы");
  return (
    <>
      <div className="line">
        <strong>
          {t.oid && "№" + t.oid + " · "}
          {t.description}
        </strong>
        <b>
          {t.qty} {t.unit}
        </b>
      </div>
      <p>
        {t.fin
          ? "Готово · " + t.result + " " + t.unit
          : t.beg
            ? "В работе"
            : "Ожидает"}{" "}
        · {t.beg && <Timer t={t} />}{" "}
        {d.user.admin ? who(d, t.uid) : "Версия " + t.version} · Приоритет{" "}
        {t.priority}
      </p>
      {t.fin && (
        <div className="row">
          <p>
            <strong>✓ Выполнено {stamp(t.fin)}</strong> ·{" "}
            {d.user.admin ? who(d, t.uid) : d.user.name}
          </p>
          {t.line &&
            t.category === 1 &&
            !t.stock_item &&
            (d.released ?? d.calendar).some((o) => o.id === t.oid) && (
              <UndoOrderReady save={save} task={t} />
            )}
        </div>
      )}
      {t.note && <p>{t.note}</p>}
      {t.oid && (
        <>
          <small>
            Выдача {date(t.due)} · {t.product}
          </small>
          <Media d={d} oid={t.oid} line={t.line} />
        </>
      )}
      {!d.user.admin && !t.fin && (
        <div className="row">
          {!t.beg && (
            <button
              className="light"
              onClick={() => save("start", { id: t.id })}
            >
              Начать
            </button>
          )}
          <form
            className="row"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await save("finish", { ...values(e), id: t.id })) mark(true);
            }}
          >
            {num("Готово, " + t.unit, "result", t.qty)}
            <button>
              {t.item_kind === "Торт" && t.category === 1
                ? "Торт готов"
                : "✓ Выполнено"}
            </button>
          </form>
        </div>
      )}
      {!d.user.admin && t.fin && t.item_kind === "Торт" && t.category === 1 && (
        <CompletionPhotos
          {...{ d, run, openInvoice }}
          task={t.id}
          auto={finished}
        />
      )}
      {t.oid && (
        <p>
          {["Весы", "Стол", "Instagram"].map(
            (k) =>
              k +
              (d.media.some((m) => m.task === t.id && m.kind === k)
                ? " ✓ "
                : " — "),
          )}{" "}
          Накладная {d.invoices.some((i) => i.task === t.id) ? "✓" : "—"}
        </p>
      )}
      <Media d={d} task={t.id} />
      {!d.user.admin && t.item_kind !== "Торт" && (
        <details>
          <summary>Добавить фото или видео</summary>
          <F
            l="Материал"
            opts={["Весы", "Стол", "Instagram"]}
            value={kind}
            onChange={(e) => K(e.target.value)}
          />
          <input
            type="file"
            accept="image/jpeg,image/png,video/mp4"
            onChange={(e) => {
              let f = e.target.files[0];
              if (f)
                run(async () =>
                  api("upload", { task: t.id, kind, data: await file(f) }),
                );
            }}
          />
        </details>
      )}
    </>
  );
}
function DayPlans({ d, day, D, openDate }) {
  const plans = [...d.plans].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Box>
        <div className="row">
          <F
            l="Дата плана"
            type="date"
            value={day}
            onChange={(e) => D(e.target.value || today())}
          />
          <button onClick={() => openDate(day)}>
            {plans.some((p) => p.date === day)
              ? "Открыть план"
              : "Создать план"}
          </button>
        </div>
      </Box>
      {plans.length === 0 && <Empty />}
      {plans.map((plan) => {
        const list = d.tasks.filter((t) => t.date === plan.date);
        const done = list.filter((t) => t.fin).length;
        return (
          <Box key={plan.date}>
            <div className="line">
              <h3>План на {date(plan.date)}</h3>
              <span>
                {plan.approved ? "Утверждён" : "Черновик"} · {done} из{" "}
                {list.length} выполнено
              </span>
              <button
                className="light"
                onClick={() => openDate(plan.date)}
                aria-label={"Открыть план на " + date(plan.date)}
              >
                Открыть
              </button>
            </div>
          </Box>
        );
      })}
    </>
  );
}
export function Production(props) {
  const { d, p, day, save, prefs } = props,
    admin = d.user.admin,
    shifts = (p === 9 ? d.schedule : d.shifts).filter((s) => s.date === day),
    plan = d.plans?.find((x) => x.date === day),
    tasks = d.tasks.filter((t) => (p === 1 ? t.due : t.date) === day);
  const [detail, showDetail] = S(false);
  const twoDays = new Date(Date.parse(day) + 2 * 86400000)
    .toISOString()
    .slice(0, 10);
  const prep = admin
    ? d.orders
        .filter(
          (o) => o.date === twoDays && d.released.some((r) => r.id === o.id),
        )
        .flatMap((o) =>
          o.items.filter((i) => i.kind === "Торт").map((i) => ({ o, i })),
        )
    : [];
  if (admin && p === 3 && !detail)
    return (
      <DayPlans
        {...props}
        openDate={(value) => {
          props.D(value);
          showDetail(true);
          window.scrollTo(0, 0);
        }}
      />
    );
  return (
    <>
      {admin && p === 3 && (
        <div className="line">
          <button className="light" onClick={() => showDetail(false)}>
            ← К списку планов
          </button>
          <h2>План на {date(day)}</h2>
          <strong>{plan?.approved ? "Утверждён" : "Черновик"}</strong>
        </div>
      )}
      {p !== 1 && (
        <Box title={"Смена · " + date(day)}>
          {!shifts.length && <p>Смена не назначена</p>}
          {shifts.map((s) => (
            <div key={s.id} className="line">
              {admin ? who(d, s.uid) : p === 9 ? s.name : d.user.name}
              {p === 9 && s.uid === d.user.id ? " (вы)" : ""} ·{" "}
              {s.beg.slice(0, 5)} — {s.fin.slice(0, 5)}
              {p === 2 && (
                <button
                  className="light"
                  onClick={() =>
                    confirm("Убрать смену?") && save("unshift", { id: s.id })
                  }
                >
                  Убрать
                </button>
              )}
            </div>
          ))}
          {p === 2 && (
            <form className="row" onSubmit={submit(save, "shift", { day })}>
              <F name="uid" l="Сотрудник" opts={workers(d)} required />
              <strong>07:00–19:00</strong>
              <button>Добавить в график</button>
            </form>
          )}
        </Box>
      )}
      {[2, 9].includes(p) ? (
        prefs.attendance && (
          <Box title="Фактическое время">
            {d.attendance.map((x) => (
              <details key={x.id}>
                <summary>
                  {admin && who(d, x.uid)} {stamp(x.beg)} — {stamp(x.fin)}
                </summary>
                {admin && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      let b = values(e);
                      for (let k of ["beg", "fin"])
                        b[k] = new Date(b[k] + ":00+03:00").toISOString();
                      save("correct", { ...b, id: x.id });
                    }}
                  >
                    {["beg", "fin"].map((k) => (
                      <F
                        key={k}
                        type="datetime-local"
                        l={k === "beg" ? "Начало МСК" : "Конец МСК"}
                        name={k}
                        required
                      />
                    ))}
                    <F name="reason" l="Причина" required />
                    <button>Исправить</button>
                  </form>
                )}
              </details>
            ))}
          </Box>
        )
      ) : (
        <>
          {admin && (
            <div className="row">
              {plan?.approved ? (
                <p>
                  Изменения в неначатых задачах сразу видны сотрудникам смены.
                </p>
              ) : (
                <>
                  <button
                    className="light"
                    onClick={() => save("generate", { day })}
                  >
                    Предложить задачи
                  </button>
                  <button
                    disabled={!shifts.length}
                    onClick={() => {
                      if (confirm("Утвердить план для сотрудников смены?"))
                        save("approve", { day }).then((saved) => {
                          if (saved) showDetail(false);
                        });
                    }}
                  >
                    Утвердить план
                  </button>
                </>
              )}
            </div>
          )}
          {categories.map((l, i) => {
            const group = tasks.filter(
              (t) => t.category === i + 1 && (prefs.finished || !t.fin),
            );
            if (!admin && !group.length) return null;
            return (
              <Box key={i} title={l}>
                {i === 1 &&
                  admin &&
                  !plan?.approved &&
                  prep
                    .filter(
                      ({ i }) =>
                        !tasks.some((t) => t.category === 2 && t.line === i.id),
                    )
                    .map(({ o, i }) => (
                      <details key={i.id}>
                        <summary>
                          №{o.id} · {i.title} · {i.product}
                        </summary>
                        <TaskForm {...props} t={{ line: i.id }} category={2} />
                      </details>
                    ))}

                {group.map((t) => (
                  <article key={t.id}>
                    <Task {...props} t={t} />
                    {admin && !t.beg && (
                      <details>
                        <summary>Изменить задачу</summary>
                        <TaskForm {...props} t={t} category={i + 1} />
                      </details>
                    )}
                  </article>
                ))}
                {admin && (
                  <details>
                    <summary>＋ Добавить задачу</summary>
                    <TaskForm {...props} category={i + 1} />
                  </details>
                )}
              </Box>
            );
          })}
          {!admin && !tasks.some((t) => prefs.finished || !t.fin) && <Empty />}
        </>
      )}
    </>
  );
}
export function Stock({ d, save, prefs }) {
  const items = d.catalog.filter(
    (x) =>
      x.active &&
      ["Сырьё", "Полуфабрикат"].includes(x.kind) &&
      (prefs.stock !== "low" || Number(x.stock) < Number(x.amount)),
  );
  return (
    <>
      {!items.length && <Empty />}
      {items.map((c) => (
        <Box key={c.id}>
          <div className="line">
            <strong>{c.name}</strong>
            <b className={+c.stock < +c.amount ? "warn" : ""}>
              {c.stock} {c.unit} · мин. {c.amount}
            </b>
          </div>
          {d.user.admin && (
            <details>
              <summary>Движения</summary>
              <form
                onSubmit={submit(save, "move", { item: c.id })}
                className="row"
              >
                <F opts={["Приход", "Расход", "Корректировка"]} name="kind" />
                <F
                  name="delta"
                  type="number"
                  step=".001"
                  l={c.unit + " (± для корректировки)"}
                  required
                />
                <F name="reason" l="Основание" required />
                <button>Записать</button>
              </form>
              {d.movements
                .filter((m) => m.item === c.id)
                .map((m) => (
                  <p key={m.id}>
                    {stamp(m.at)} · {m.kind} {m.delta} · {m.reason} ·{" "}
                    {who(d, m.actor)}
                  </p>
                ))}
            </details>
          )}
        </Box>
      ))}
    </>
  );
}
export function Invoices({ d, save, invoiceTask, openInvoice, prefs }) {
  const [archive, showArchive] = S(false);
  const archived =
    d.user.admin && d.invoices.some((invoice) => invoice.order_archived);
  const showingArchive = archive && archived;
  const activeOrders = new Set(
    (d.orders ?? d.calendar).map((order) => order.id),
  );
  const shown = d.invoices.filter((invoice) =>
    showingArchive
      ? invoice.order_archived
      : !invoice.order_archived &&
        (prefs.invoices === "all" ||
          (prefs.invoices === "review"
            ? invoice.status === "На проверке"
            : ["Черновик", "Возвращена"].includes(invoice.status))),
  );
  const tasks = d.tasks.filter(
    (t) =>
      activeOrders.has(t.oid) &&
      t.fin &&
      t.category === 1 &&
      t.item_kind === "Торт" &&
      !d.invoices.some(
        (i) =>
          i.task === t.id && !["Черновик", "Возвращена"].includes(i.status),
      ),
  );
  return (
    <>
      {archived && (
        <div className="row" role="group" aria-label="Накладные">
          <button
            type="button"
            className={archive ? "light" : ""}
            aria-pressed={!archive}
            onClick={() => showArchive(false)}
          >
            Активные накладные
          </button>
          <button
            type="button"
            className={archive ? "" : "light"}
            aria-pressed={archive}
            onClick={() => showArchive(true)}
          >
            Архив накладных
          </button>
        </div>
      )}
      {!d.user.admin && (
        <Box title="Накладные к заполнению">
          {tasks.map((t) => (
            <button
              key={t.id}
              className="light"
              onClick={() => openInvoice(t.id)}
            >
              №{t.oid} · {t.product}
            </button>
          ))}
        </Box>
      )}
      {!d.user.admin && (
        <InvoiceEditor
          key={invoiceTask || "new"}
          {...{ d, save, tasks, invoiceTask }}
        />
      )}
      {shown.map((x) => (
        <Box key={x.id} title={"Заказ №" + x.order_id + " · " + x.kg + " кг"}>
          {stamp(x.at)} {d.user.admin && who(d, x.uid)}
          <InvoicePhoto d={d} taskId={x.task} />
          {x.lines.map((l, i) => (
            <p key={i}>
              {l.name} · {l.qty} {l.unit}
            </p>
          ))}
          {x.note}
          <p>
            {x.order_archived && "Заказ в архиве · "}
            {x.status} · версия {x.revision}{" "}
            {x.review_note && " · " + x.review_note}
          </p>
          {d.user.admin && !x.order_archived && (
            <div className="row">
              {x.status === "На проверке" && (
                <button
                  onClick={() =>
                    save("invoiceReview", {
                      id: x.id,
                      revision: x.revision,
                      status: "Подтверждена",
                    })
                  }
                >
                  Подтвердить
                </button>
              )}
              {["На проверке", "Подтверждена", "Выгружена"].includes(
                x.status,
              ) && (
                <button
                  className="light"
                  onClick={() => {
                    const note = prompt("Причина возврата");
                    if (note?.trim())
                      save("invoiceReview", {
                        id: x.id,
                        revision: x.revision,
                        status: "Возвращена",
                        note,
                      });
                  }}
                >
                  Вернуть на доработку
                </button>
              )}
              {x.status === "Подтверждена" && (
                <button
                  onClick={() => {
                    if (confirm("Подтвердить ручной перенос?"))
                      save("iiko", { id: x.id, revision: x.revision });
                  }}
                >
                  Перенесено в iiko
                </button>
              )}
              {x.status === "Выгружена" && (
                <small>Ручной перенос · {stamp(x.entered)}</small>
              )}
            </div>
          )}
          {d.user.admin && d.invoiceHistory.some((h) => h.invoice === x.id) && (
            <details>
              <summary>История версий</summary>
              {d.invoiceHistory
                .filter((h) => h.invoice === x.id)
                .map((h) => (
                  <details key={h.revision}>
                    <summary>
                      v{h.revision} · {h.status} · {stamp(h.at)} ·{" "}
                      {who(d, h.actor)}
                    </summary>
                    <p>
                      {h.kg} кг · {h.note}
                    </p>
                    {h.lines.map((l, i) => (
                      <p key={i}>
                        {l.name} · {l.qty} {l.unit}
                      </p>
                    ))}
                  </details>
                ))}
            </details>
          )}
        </Box>
      ))}
      {!shown.length && <Empty />}
    </>
  );
}
export function Stats({ d, prefs }) {
  const [from, Fm] = S(() => reportStart(prefs.period, today())),
    [to, T] = S(today()),
    [category, C] = S("");
  E(() => {
    Fm(reportStart(prefs.period, today()));
    T(today());
  }, [prefs.period]);
  const inside = (x) => x >= from && x <= to,
    sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0),
    hours = (x) => (Date.parse(x.fin) - Date.parse(x.beg)) / 36e5;
  return (
    <>
      <div className="row">
        <F
          l="С"
          type="date"
          value={from}
          onChange={(e) => Fm(e.target.value)}
        />
        <F l="По" type="date" value={to} onChange={(e) => T(e.target.value)} />
        <F
          l="Работы"
          opts={[["", "Все"], ...categories.map((x, i) => [i + 1, x])]}
          onChange={(e) => C(e.target.value)}
        />
      </div>
      <Box title="Стоимость заказов по выдаче">
        {rub(
          sum(
            d.orders.filter((o) => inside(o.date)),
            (o) => +o.price,
          ),
        )}
      </Box>
      <div className="grid">
        {d.users
          .filter((u) => !u.admin)
          .map((u) => {
            const own = (x) => x.uid === u.id,
              plan = sum(
                d.shifts.filter((x) => own(x) && inside(x.date)),
                (x) =>
                  hours({
                    beg: "2000-01-01T" + x.beg,
                    fin: "2000-01-01T" + x.fin,
                  }),
              ),
              actual = sum(
                d.attendance.filter(
                  (x) =>
                    own(x) &&
                    x.fin &&
                    inside(
                      new Date(Date.parse(x.beg) + 10800000)
                        .toISOString()
                        .slice(0, 10),
                    ),
                ),
                hours,
              );
            const tasks = d.tasks.filter(
                (x) =>
                  own(x) &&
                  inside(x.date) &&
                  (!category || x.category == category) &&
                  d.plans.some((p) => p.date === x.date && p.approved),
              ),
              done = tasks.filter((t) => t.fin),
              cakes = done.filter(
                (t) =>
                  t.category === 1 &&
                  t.oid &&
                  t.unit === "кг" &&
                  t.item_kind === "Торт",
              ),
              minutes = sum(done, hours) * 60;
            return (
              <Box key={u.id} title={u.name}>
                <p>
                  План / факт · {plan.toFixed(2)} / {actual.toFixed(2)} ч
                </p>
                <h2>
                  {done.length} из {tasks.length} задач
                </h2>
                <p>
                  {cakes.length} тортов ·{" "}
                  {sum(cakes, (t) => +t.result).toFixed(3)} кг
                </p>
                <p>
                  Всего {minutes.toFixed(1)} мин · в среднем{" "}
                  {done.length ? (minutes / done.length).toFixed(1) : "—"}
                </p>
                <p>
                  Задач за час ·{" "}
                  {actual ? (done.length / actual).toFixed(2) : "—"}
                </p>
                {["Весы", "Стол", "Instagram", "Накладная"].map((k) => (
                  <p key={k}>
                    {k} ·{" "}
                    {
                      cakes.filter((t) =>
                        k === "Накладная"
                          ? d.invoices.some((i) => i.task === t.id)
                          : d.media.some(
                              (m) => m.task === t.id && m.kind === k,
                            ),
                      ).length
                    }{" "}
                    / {cakes.length}
                  </p>
                ))}
              </Box>
            );
          })}
      </div>
    </>
  );
}
export function Setup({ d, save }) {
  return (
    <>
      <Box title="Общий вход кондитеров">
        <p>
          После входа сотрудник выбирает своё имя. Любой, кто знает общий
          пароль, может выбрать чужое имя. Смена пароля завершит сеансы
          кондитеров.
        </p>
        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            if (confirm("Сохранить общий вход и завершить сеансы кондитеров?"))
              save("team", values(e));
          }}
        >
          <F
            name="login"
            l="Общий логин"
            defaultValue={d.team || "kitchen"}
            required
          />
          <F
            name="password"
            type="password"
            autoComplete="new-password"
            l="Общий пароль · от 12 символов"
            minLength="12"
            required
          />
          <button>Сохранить общий вход</button>
        </form>
      </Box>
      <Box title="Команда">
        {[...d.users, {}].map((u) => (
          <form
            key={u.id || 0}
            className="row"
            onSubmit={submit(save, "staff", { id: u.id, active: u.active })}
          >
            {u.id ? (
              <strong>
                {u.name} · {u.login}
              </strong>
            ) : (
              <>
                <F name="name" l="Новый кондитер" required />
                <F name="login" l="Логин" required />
              </>
            )}

            {!u.admin && (
              <F
                name="password"
                type="password"
                autoComplete="new-password"
                l="Новый пароль"
                minLength="12"
                required={!u.id}
              />
            )}
            <button>{u.id ? "Сохранить и завершить сеансы" : "Создать"}</button>
            {u.id && !u.admin && (
              <button
                className="light"
                type="button"
                onClick={() =>
                  confirm("Изменить доступ?") &&
                  save("staff", { ...u, active: !u.active })
                }
              >
                {u.active ? "Отключить" : "Включить"}
              </button>
            )}
          </form>
        ))}
      </Box>
      <Box title="Журнал · последние 100 действий">
        {d.audit.map((a) => (
          <details key={a.id}>
            <summary>
              {stamp(a.at)} · {who(d, a.actor)} · {a.action}
            </summary>
            {JSON.stringify(a.details)}
          </details>
        ))}
      </Box>
    </>
  );
}
