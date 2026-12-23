import React, { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Check,
  ChevronRight,
  RotateCcw,
  FileText,
  Trash2,
  ArrowLeft,
} from "lucide-react";
import { Field, values, today, date, stamp, rub } from "./shared.jsx";
import { Gallery, Media } from "./media.jsx";
import {
  requisites,
  lineCents,
  totalCents,
  lineError,
} from "../document-math.js";

const labels = {
  "На проверке": "На согласовании",
  Подтверждена: "Согласовано",
  Возвращена: "На исправлении",
};
const blank = () => ({ name: "", unit: "кг", qty: "", price: "", code: "" });
const editable = (invoice) =>
  !invoice || ["Черновик", "Возвращена"].includes(invoice.status);
const amount = (lines) => rub(totalCents(lines) / 100);
const storageKey = (d) => "kitchen-document-v1-" + d.user.id;
function readLocal(d) {
  try {
    return JSON.parse(sessionStorage.getItem(storageKey(d)));
  } catch {
    return null;
  }
}
function linkedOrder(data, task) {
  return (data.orders || data.calendar).find((o) => o.id === task?.oid);
}
function rowFromTask(data, task) {
  const order = linkedOrder(data, task),
    item = order.items.find((i) => i.id === task.line);
  const count = item.kind === "Торт" ? 1 : Number(item.qty);
  const cents = Math.round(Number(order.price) * 100);
  const price =
    order.items.length === 1 && cents % count === 0
      ? String(cents / count / 100)
      : "";
  return {
    ...blank(),
    task: task.id,
    name: item.title,
    qty: String(count),
    unit: "шт",
    price,
  };
}
function initial(data, tasks, invoice) {
  const order = linkedOrder(data, tasks[0]);
  const lines = invoice
    ? invoice.lines.map((l, i) => ({
        ...blank(),
        ...l,
        qty: String(l.qty ?? ""),
        price: String(l.price ?? ""),
        ...(i === 0 && !invoice.doc ? { task: invoice.task } : {}),
      }))
    : tasks.map((task) => rowFromTask(data, task));
  if (!lines.length && invoice?.task)
    lines.push({ ...blank(), task: invoice.task });
  const kg = tasks.reduce(
    (sum, t) =>
      sum +
      (t.item_kind === "Торт"
        ? Number(t.result)
        : Number(order?.items.find((i) => i.id === t.line)?.kg || 0)),
    0,
  );
  return {
    id: invoice?.id,
    revision: invoice?.revision,
    request: crypto.randomUUID(),
    lines,
    kg: invoice?.kg || (kg ? String(+kg.toFixed(3)) : ""),
    note: invoice?.note ?? (order?.info || order)?.note ?? "",
    doc: invoice?.doc ?? {
      date: today(),
      time: new Date().toLocaleTimeString("ru", {
        timeZone: "Europe/Moscow",
        hour: "2-digit",
        minute: "2-digit",
      }),
      payment:
        order?.paymentStatus ||
        {
          cash: "Наличные при выдаче",
          transfer: "Перевод",
          cashPaid: "Наличные",
          barter: "Бартер",
          pending: "Ожидаем оплату",
        }[order?.info?.paymentMode] ||
        "",
      concept: "",
    },
  };
}
function Status({ status }) {
  return (
    <span className="docState" data-state={status}>
      {labels[status] || status}
    </span>
  );
}
function Photos({ d, ids }) {
  return ids.map((id) => {
    const task = d.tasks.find((t) => t.id === id);
    if (!task) return null;
    const item = linkedOrder(d, task)?.items.find((i) => i.id === task.line);
    const photos = d.media.filter(
      (m) =>
        m.task === id &&
        ["Весы", "Стол"].includes(m.kind) &&
        m.mime.startsWith("image/"),
    );
    return (
      <div key={id} className="docPhoto">
        {photos.length > 0 && <Media d={{ media: photos }} task={id} />}
        <Media
          d={d}
          oid={task.oid}
          line={task.line}
          kinds={["Референс"]}
          limit={1}
        />
        {item?.photo && (
          <Gallery
            entries={[
              { src: "/product-photo/" + item.photo, kind: item.title },
            ]}
          />
        )}
        <span>
          {task.product} · {+task.result} {task.unit}
        </span>
      </div>
    );
  });
}
function OrderSource({ order }) {
  return (
    <details>
      <summary>
        Заказ №{order.id} · {date(order.date)} · {rub(order.price)}
      </summary>
      <p>
        {[
          (order.info || order).time,
          (order.info || order).place,
          (order.info || order).note,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {order.items.map((item) => (
        <p key={item.id}>
          {item.title} ·{" "}
          {item.kind === "Торт"
            ? Number(item.kg) + " кг"
            : Number(item.qty) + " шт."}
        </p>
      ))}
    </details>
  );
}
function Details({ settings }) {
  return (
    <dl className="docFields">
      {Object.entries(requisites)
        .filter(([key]) => settings[key] && !key.endsWith("Code"))
        .map(([key, title]) => (
          <div key={key}>
            <dt>{title}</dt>
            <dd>
              {settings[key]}
              {settings[key + "Code"] && " · " + settings[key + "Code"]}
            </dd>
          </div>
        ))}
    </dl>
  );
}
function SearchRows({ data, add }) {
  const [term, set] = useState("");
  const items = data.catalog.filter(
    (c) =>
      c.active &&
      !["Канал", "Точка"].includes(c.kind) &&
      c.name.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <div className="docSearch">
      <label>
        <Search size={17} />
        <input
          type="search"
          aria-label="Найти позицию"
          value={term}
          placeholder="Найти по названию"
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {term.trim() && (
        <div>
          {items.slice(0, 12).map((c) => (
            <button
              type="button"
              className="light"
              key={c.id}
              onClick={() => {
                add({
                  ...blank(),
                  id: c.id,
                  name: c.name,
                  qty: "1",
                  price: c.sale_price ?? "",
                  unit: c.kind === "Продукт" ? "шт" : c.unit || "кг",
                });
                set("");
              }}
            >
              {c.name} · {c.unit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              add({ ...blank(), name: term.trim() });
              set("");
            }}
          >
            Добавить «{term}»
          </button>
        </div>
      )}
    </div>
  );
}
function Edit({ d, save, start, close, invoice }) {
  const [value, setValue] = useState(start),
    [error, setError] = useState(""),
    [cache, setCache] = useState("");
  const { lines, doc } = value;
  const ids = lines.filter((l) => l.task).map((l) => l.task);
  const order = linkedOrder(
    d,
    d.tasks.find((t) => t.id === ids[0]),
  );
  const barter = (order?.info || order)?.paymentMode === "barter";
  const complete = order?.items.every((item) =>
    d.tasks.some((t) => t.line === item.id && ids.includes(t.id)),
  );
  const remaining =
    complete && lines.every((l) => !lineError(l, barter))
      ? Math.round(order.price * 100) - totalCents(lines)
      : 0;
  function change(patch) {
    const next = { ...value, ...patch };
    setValue(next);
    setError("");
    try {
      sessionStorage.setItem(storageKey(d), JSON.stringify(next));
      setCache("Сохранено в этой вкладке");
    } catch {
      setCache("Сохраните черновик перед выходом");
    }
  }
  const header = (patch) => change({ doc: { ...doc, ...patch } });
  function add(line) {
    change({ lines: [...lines, line] });
  }
  async function send(draft) {
    if (!doc.date || !doc.time)
      return setError("Проверьте дату и время выдачи");
    if (!draft) {
      if (!lines.length) return setError("Добавьте позицию");
      for (const [index, line] of lines.entries()) {
        const reason = lineError(line, barter);
        if (reason) return setError("Строка " + (index + 1) + " · " + reason);
      }
    }
    const response = await save("saveDocument", { ...value, draft });
    if (response) {
      try {
        sessionStorage.removeItem(storageKey(d));
      } catch {}
      close();
    } else
      setError(
        "Проверьте сообщение и подключение. Заполненные поля сохранены в форме.",
      );
  }
  return (
    <div className="docPaper">
      <div className="docHeading">
        <h2>Расходная накладная {invoice && "№" + invoice.id}</h2>
        <Status status={invoice?.status || "Черновик"} />
      </div>
      {invoice?.review_note && <p className="missed">{invoice.review_note}</p>}
      <div className="docPair">
        <Field
          l="Дата выдачи"
          type="date"
          value={doc.date}
          onChange={(e) => header({ date: e.target.value })}
        />
        <Field
          l="Время · МСК"
          type="time"
          value={doc.time}
          onChange={(e) => header({ time: e.target.value })}
        />
      </div>
      <Details settings={doc.fields || d.defaults} />
      <details>
        <summary>Концепция и оплата · {doc.payment || "уточнить"}</summary>
        <div className="docPair">
          <Field
            l="Концепция"
            value={doc.concept}
            onChange={(e) => header({ concept: e.target.value })}
          />
          <Field
            l="Оплата"
            value={doc.payment}
            onChange={(e) => header({ payment: e.target.value })}
          />
        </div>
        {!d.user.admin && (
          <small>Реквизиты задаёт руководитель в настройках накладных.</small>
        )}
      </details>
      {order && (
        <div className="docSource">
          <OrderSource order={order} />
          <Photos d={d} ids={ids} />
        </div>
      )}
      <div className="docHeading">
        <h3>Позиции · {lines.length}</h3>
        <span>{amount(lines)}</span>
      </div>
      {lines.map((line, index) => {
        const update = (patch) =>
          change({
            lines: lines.map((v, i) => (index === i ? { ...v, ...patch } : v)),
          });
        return (
          <div key={index} className="docLine">
            <div className="docName">
              <textarea
                rows={Math.min(
                  5,
                  Math.max(1, Math.ceil(line.name.length / 26)),
                )}
                aria-label={"Название " + (index + 1)}
                value={line.name}
                placeholder="Название позиции"
                onChange={(e) =>
                  update({ name: e.target.value, id: undefined, code: "" })
                }
              />
              {line.task !== invoice?.task || !line.task ? (
                <button
                  type="button"
                  aria-label={"Удалить строку " + (index + 1)}
                  onClick={() =>
                    change({ lines: lines.filter((_, i) => index !== i) })
                  }
                >
                  <Trash2 size={16} />
                </button>
              ) : null}
            </div>
            <Field
              l="Кол-во"
              inputMode="decimal"
              value={line.qty}
              onChange={(e) =>
                update({ qty: e.target.value.replace(",", ".") })
              }
            />
            <Field
              l="Ед."
              value={line.unit}
              opts={["шт", "кг", "г", "л", "мл"]}
              onChange={(e) => update({ unit: e.target.value })}
            />
            <Field
              l="Цена, ₽"
              inputMode="decimal"
              value={line.price}
              placeholder="Цена"
              onChange={(e) =>
                update({ price: e.target.value.replace(",", ".") })
              }
            />
            <b>
              {line.price !== "" && Number.isFinite(lineCents(line))
                ? rub(lineCents(line) / 100)
                : "—"}
            </b>
            {line.code && <small>Код {line.code}</small>}
          </div>
        );
      })}
      <SearchRows data={d} add={add} />
      <div className="row">
        <button className="light" onClick={() => add(blank())}>
          <Plus size={16} /> Строка
        </button>
        <button
          className="light"
          onClick={() =>
            add({
              ...blank(),
              name: "Услуга",
              code: "00516",
              unit: "шт",
              qty: "1",
              price: remaining > 0 ? String(remaining / 100) : "",
            })
          }
        >
          + Услуга {remaining > 0 && rub(remaining / 100)}
        </button>
      </div>
      {order && remaining !== 0 && Number.isFinite(remaining) && (
        <div className="docDiff">
          {remaining > 0 ? "До суммы заказа" : "Сверх суммы заказа"} ·{" "}
          {rub(Math.abs(remaining) / 100)}
        </div>
      )}
      <div className="docPair">
        <Field
          l="Вес, кг"
          type="number"
          step=".001"
          min=".001"
          value={value.kg}
          onChange={(e) => change({ kg: e.target.value })}
        />
        <Field
          l="Комментарий"
          value={value.note}
          onChange={(e) => change({ note: e.target.value })}
        />
      </div>
      <div className="docBottom">
        <div className="docHeading">
          <b>Итого · {amount(lines)}</b>
          <small>{cache}</small>
        </div>
        {error && <div role="alert">{error}</div>}
        <div className="docButtons">
          <button className="light" onClick={() => send(true)}>
            В черновики
          </button>
          <button onClick={() => send(false)}>
            На согласование <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
function Review({ d, save, invoice, close, edit }) {
  const [returning, setReturning] = useState(false),
    [reason, setReason] = useState(""),
    [cost, setCost] = useState("");
  const admin = d.user.admin;
  const { id, revision, status, doc, lines } = invoice;
  const order = (d.orders || d.calendar).find((o) => o.id === invoice.order_id);
  const checking = status === "На проверке";
  const oldBarter = !doc && invoice.payment_mode === "barter";
  async function act(action, patch = {}) {
    if (await save(action, { id, revision, ...patch })) close();
  }
  return (
    <div className="docPaper">
      <div className="docHeading">
        <h2>Расходная накладная №{id}</h2>
        <Status status={status} />
      </div>
      <div>
        {invoice.author} ·{" "}
        {doc ? date(doc.date) + " " + doc.time : stamp(invoice.at)} · версия{" "}
        {revision}
      </div>
      {invoice.order_id && (
        <div className="docSource">
          {order ? (
            <OrderSource order={order} />
          ) : (
            <b>Заказ №{invoice.order_id}</b>
          )}
          <Photos d={d} ids={invoice.task_ids} />
        </div>
      )}
      {doc && (
        <>
          <Details settings={doc.fields} />
          <div>{[doc.concept, doc.payment].filter(Boolean).join(" · ")}</div>
        </>
      )}
      {invoice.kg && <span>Вес · {+invoice.kg} кг</span>}
      {lines.map((l, i) => (
        <div className="reviewRow" key={i}>
          <strong>
            {l.name}
            {l.code && " · " + l.code}
          </strong>
          <span>
            {l.qty} {l.unit}
            {l.price && " × " + rub(l.price)}
          </span>
          <b>{l.price && rub(lineCents(l) / 100)}</b>
        </div>
      ))}
      {doc && (
        <div className="docHeading">
          <b>Итого</b>
          <b>{amount(lines)}</b>
        </div>
      )}
      {invoice.note && <p>{invoice.note}</p>}
      {invoice.reviewer && (
        <small>
          {invoice.reviewer} · {stamp(invoice.reviewed_at)}
        </small>
      )}
      {invoice.review_note && <p className="missed">{invoice.review_note}</p>}
      {admin && (
        <details>
          <summary>История версий</summary>
          {d.invoiceHistory
            .filter((h) => h.invoice === id)
            .map((h) => (
              <p key={h.revision}>
                №{h.revision} · {stamp(h.at)} ·{" "}
                {d.users.find((u) => u.id === h.actor)?.name} · {h.status} ·{" "}
                {h.review_note} {h.note}{" "}
                {h.lines
                  .map((l) => l.name + " " + (l.qty || "") + " " + l.unit)
                  .join(", ")}{" "}
                {h.doc?.total != null && rub(h.doc.total)}
              </p>
            ))}
        </details>
      )}
      {!invoice.order_archived && (
        <>
          {editable(invoice) && (
            <button onClick={edit}>Изменить накладную</button>
          )}
          {checking && invoice.uid === d.user.id && (
            <button className="light" onClick={() => act("withdrawInvoice")}>
              Вернуть в черновик
            </button>
          )}
          {admin &&
            (checking || ["Подтверждена", "Выгружена"].includes(status)) && (
              <>
                {returning ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      act("invoiceReview", {
                        status: "Возвращена",
                        note: reason,
                      });
                    }}
                  >
                    <Field
                      l="Причина возврата"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                      autoFocus
                    />
                    <div className="row">
                      <button disabled={!reason.trim()}>
                        Вернуть на исправление
                      </button>
                      <button
                        type="button"
                        className="light"
                        onClick={() => setReturning(false)}
                      >
                        Отмена
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    {checking && oldBarter && (
                      <Field
                        l="Фактические расходы на рекламу, ₽"
                        value={cost}
                        type="number"
                        step=".01"
                        onChange={(e) => setCost(e.target.value)}
                      />
                    )}
                    <div className="docButtons">
                      <button
                        className="light"
                        onClick={() => setReturning(true)}
                      >
                        <RotateCcw size={16} /> Вернуть
                      </button>
                      {checking && (
                        <button
                          disabled={oldBarter && !(+cost > 0)}
                          onClick={() =>
                            act("invoiceReview", {
                              status: "Подтверждена",
                              barterCost: cost,
                            })
                          }
                        >
                          <Check size={17} /> Подтвердить
                        </button>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
        </>
      )}
    </div>
  );
}
export function InvoiceView({ d, invoiceTask, save, registerBack, prefs }) {
  const admin = d.user.admin;
  const [tab, setTab] = useState(
    prefs.invoices === "all" ? "all" : admin ? "review" : "work",
  );
  const [term, setTerm] = useState("");
  const [screen, setScreen] = useState(null);
  const [cached, setCached] = useState(() => readLocal(d));
  const available = d.tasks.filter(
    (t) =>
      t.category === 1 &&
      t.fin &&
      t.line &&
      linkedOrder(d, t) &&
      !d.invoices.some((i) => i.task_ids.includes(t.id)),
  );
  const groups = new Map();
  for (const t of available) {
    if (!groups.has(t.oid)) groups.set(t.oid, []);
    groups.get(t.oid).push(t);
  }
  function show(next) {
    setScreen(next);
    window.scrollTo(0, 0);
  }
  function close() {
    setCached(readLocal(d));
    show(null);
  }
  function open(tasks = [], invoice) {
    const local = readLocal(d);
    if (local) {
      const same = invoice
        ? local.id === invoice.id && local.revision === invoice.revision
        : !local.id &&
          (tasks.length
            ? tasks.some((t) => local.lines.some((l) => l.task === t.id))
            : !local.lines.some((l) => l.task));
      if (same) return show({ edit: local, id: invoice?.id });
      if (
        !confirm(
          "В этой вкладке есть незавершённая накладная. Заменить её новой?",
        )
      )
        return;
    }
    show({ edit: initial(d, tasks, invoice), id: invoice?.id });
  }
  useEffect(() => {
    if (!invoiceTask) return;
    const existing = d.invoices.find((i) => i.task_ids.includes(invoiceTask));
    if (existing) show({ id: existing.id });
    else {
      const task = available.find((t) => t.id === invoiceTask);
      if (task) open(groups.get(task.oid));
    }
  }, [invoiceTask]);
  useEffect(() => {
    if (screen) return registerBack("Назад к накладным", close);
  }, [!!screen, registerBack]);
  const current = d.invoices.find((i) => i.id === screen?.id);
  if (screen)
    return (
      <div className="documents">
        <button className="docBack" onClick={close}>
          <ArrowLeft size={17} /> К накладным
        </button>
        {screen.edit ? (
          <Edit
            d={d}
            save={save}
            start={screen.edit}
            close={close}
            invoice={current}
          />
        ) : current ? (
          <Review
            d={d}
            save={save}
            invoice={current}
            close={close}
            edit={() =>
              open(
                d.tasks.filter((t) => current.task_ids.includes(t.id)),
                current,
              )
            }
          />
        ) : (
          <p>Обновите список</p>
        )}
      </div>
    );
  const searching = term.trim().toLowerCase();
  const matches = (values) =>
    values.join(" ").toLowerCase().includes(searching);
  const records = d.invoices.filter((i) =>
    tab === "archive" ? i.order_archived : !i.order_archived,
  );
  const filtered = records.filter(
    (i) =>
      (tab !== "review" || i.status === "На проверке") &&
      (tab !== "work" || editable(i)) &&
      matches([
        i.id,
        i.author,
        i.order_id,
        i.note,
        i.status,
        ...i.lines.map((l) => l.name),
      ]),
  );
  const queue = ["work", "all"].includes(tab)
    ? [...groups.entries()].filter(([id, tasks]) =>
        matches([id, ...tasks.map((t) => t.product)]),
      )
    : [];
  const tabs = [
    admin
      ? [
          "review",
          "На согласовании",
          d.invoices.filter(
            (i) => !i.order_archived && i.status === "На проверке",
          ).length,
        ]
      : ["work", "К заполнению", groups.size + records.filter(editable).length],
    ["all", "Все"],
    ...(admin && d.invoices.some((i) => i.order_archived)
      ? [["archive", "Архив"]]
      : []),
  ];
  return (
    <div className="documents">
      <div className="docToolbar">
        <input
          type="search"
          placeholder="Номер, заказ или изделие"
          aria-label="Поиск накладных"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
        <button onClick={() => open()}>
          <Plus size={16} /> Создать
        </button>
      </div>
      <div className="docTabs">
        {tabs.map(([key, title, count]) => (
          <button
            key={key}
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
          >
            {title} {count}
          </button>
        ))}
      </div>
      {cached && (
        <div className="row">
          <button
            className="light"
            onClick={() => show({ edit: cached, id: cached.id })}
          >
            Продолжить ввод
          </button>
          <button
            className="light"
            aria-label="Удалить локальную копию"
            onClick={() => {
              if (confirm("Убрать несохранённые изменения?")) {
                sessionStorage.removeItem(storageKey(d));
                setCached(null);
              }
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      )}
      {queue.map(([id, tasks]) => (
        <button className="docTicket" key={id} onClick={() => open(tasks)}>
          <FileText size={21} />
          <span>
            <strong>
              Заказ №{id} · {date(tasks[0].due)}
            </strong>
            <small>
              {tasks
                .map((t) => t.product + " × " + Number(t.result) + " " + t.unit)
                .join(", ")}
            </small>
          </span>
          <ChevronRight size={17} />
        </button>
      ))}
      {filtered.map((i) => (
        <button
          key={i.id}
          className="docTicket"
          onClick={() => show({ id: i.id })}
        >
          <span>
            <strong>
              №{i.id} {i.order_id && " · Заказ №" + i.order_id}
            </strong>
            <small>
              {i.lines.map((l) => l.name).join(", ") || "Без позиций"}
            </small>
            <small>
              {i.author} · {i.doc ? date(i.doc.date) : stamp(i.at)}
            </small>
          </span>
          <span>
            <Status status={i.status} />
            {i.doc?.total != null && <b>{rub(i.doc.total)}</b>}
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
      {!filtered.length && !queue.length && (
        <div className="blank">
          <FileText />
          {searching
            ? "Совпадений нет"
            : tab === "review"
              ? "Всё проверено"
              : "Здесь пока нет накладных"}
        </div>
      )}
    </div>
  );
}
export function Defaults({ d, save }) {
  return (
    <form
      className="panelFields"
      onSubmit={(event) => {
        event.preventDefault();
        save("documentDefaults", values(event));
      }}
    >
      {Object.entries(requisites).map(([key, title]) => (
        <Field
          key={key}
          name={key}
          l={title}
          defaultValue={d.defaults[key]}
          required={key !== "supplier"}
        />
      ))}
      <small>
        Значения для новых накладных Kitchen. Сопоставление со справочниками
        iiko потребуется при подключении.
      </small>
      <button>Сохранить реквизиты</button>
    </form>
  );
}
