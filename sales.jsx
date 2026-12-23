import React, { useState as S, useEffect as E, useRef } from "react";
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
  Calendar,
  useSectionBack,
} from "./src.jsx";
const input = (l, name, type = "text", extra = {}) => (
  <F key={name} l={l} name={name} type={type} {...extra} />
);
import { LineEditor, initialLines, ItemDetails } from "./order-ui.jsx";
import { archiveCakeOrder } from "./cake-register.jsx";
import {
  ContactCard,
  ContactFields,
  orderContact,
} from "./order-contact-ui.jsx";
import { socialFromSource } from "./order-contacts.js";
import { useOrderDraft } from "./draft-ui.jsx";
import {
  OrderAcknowledgements,
  OrderFacts,
  paymentLine,
} from "./order-summary.jsx";
function birthday(x, days) {
  if (!x || days == null) return "";
  let start = Date.parse(today());
  for (let i = 0; i <= days; i++)
    if (
      new Date(start + i * 86400000).toISOString().slice(5, 10) === x.slice(5)
    )
      return "🎂 День рождения " + date(x).slice(0, 5);
  return "";
}
function Picker({
  d,
  M,
  initial,
  selected,
  onPick,
  recipient,
  setRecipient,
  skip,
  setSkip,
  children,
}) {
  const [matches, show] = S([]);
  const { customer, contact } = recipient;
  E(() => {
    let active = true;
    if (initial)
      api("card", { id: initial })
        .then(({ guest }) => {
          if (active && guest) onPick(guest, false);
        })
        .catch((e) => {
          if (active) M(e.message);
        });
    return () => {
      active = false;
    };
  }, [initial]);
  E(() => {
    if (
      selected ||
      skip ||
      (customer.trim().length < 2 && contact.replace(/\D/g, "").length < 5)
    )
      return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const rows = await api("orderGuestMatches", {
          name: customer,
          raw: contact,
        });
        if (active) show(rows);
      } catch (e) {
        if (active) M(e.message);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customer, contact, selected, skip]);
  return (
    <Box title="Клиент">
      {children}
      <ContactFields
        recipient={recipient}
        change={(next) => {
          if (next.customer !== customer || next.contact !== contact) {
            show([]);
            if (selected) onPick(null);
          }
          setRecipient(next);
        }}
      />
      {selected ? (
        <div className="row">
          <span>
            {selected.name || customer}
            {selected.balance != null && " · " + selected.balance + " б."}
          </span>
          <button type="button" className="light" onClick={() => onPick(null)}>
            Снять выбор
          </button>
        </div>
      ) : (
        <>
          {!skip &&
            matches.map((guest) => (
              <div className="line" key={guest.id}>
                <span>
                  {guest.name} · {guest.raw} · {guest.balance} б.{" "}
                  {birthday(guest.birth, d.settings.days)}
                </span>
                <button
                  type="button"
                  className="light"
                  onClick={() => onPick(guest)}
                >
                  Выбрать гостя
                </button>
              </div>
            ))}
          {!skip && (
            <p>
              {customer.trim() && contact.trim()
                ? "Новый гость появится в бонусной базе при сохранении заказа."
                : "Имя и телефон можно оставить пустыми. Заказ сохранится без бонусной привязки."}
            </p>
          )}
          <label className="productionCheck">
            <input
              type="checkbox"
              checked={skip}
              onChange={(e) => setSkip(e.target.checked)}
            />
            Без бонусной привязки
          </label>
        </>
      )}
    </Box>
  );
}

function invoiceLine(invoice) {
  return (
    "Накладная №" +
    invoice.id +
    " · " +
    (invoice.status || "На проверке") +
    " · " +
    invoice.kg +
    " кг"
  );
}

function OrderPreview({ order, d, open }) {
  const tasks = d.tasks.filter((task) => task.oid === order.id);
  const invoices = d.invoices.filter((invoice) =>
    tasks.some((task) => task.id === invoice.task),
  );
  const payments = d.payments.filter((payment) => payment.oid === order.id);
  const released = d.released.some((row) => row.id === order.id);
  return (
    <article className="orderOverview" aria-label={"Заказ №" + order.id}>
      <OrderFacts order={order} />
      <OrderAcknowledgements acknowledgements={order.acknowledgements} />
      <div className="orderWithContacts orderOverviewBody">
        <div>
          {order.items.map((item) => {
            const work = tasks.filter(
              (task) => task.line === item.id && task.category === 1,
            );
            const status = work.some((task) => task.fin)
              ? "Готово"
              : !released
                ? "Ожидает оплаты"
                : work.some((task) => task.beg)
                  ? "В работе"
                  : "В очереди";
            return (
              <ItemDetails
                key={item.id}
                d={d}
                o={order}
                i={item}
                status={status}
                onOpen={() => open(order.id)}
              />
            );
          })}
        </div>
        <ContactCard order={order} readOnly />
      </div>
      {(payments.length > 0 || invoices.length > 0) && (
        <div className="orderOverviewTrail">
          {payments.map((payment) => (
            <span key={payment.id}>{paymentLine(payment)}</span>
          ))}
          {invoices.map((invoice) => (
            <span key={invoice.id}>{invoiceLine(invoice)}</span>
          ))}
        </div>
      )}
    </article>
  );
}

export function Orders(props) {
  const { d, day, save, prefs } = props;
  const [edit, X] = S(null),
    [draftsOpen, showDrafts] = S(false),
    [selected, select] = S(null),
    [calendar, showCalendar] = S(false),
    [range, setRange] = S(prefs.range ?? "soon"),
    [scroll, setScroll] = S(0),
    [filter, Q] = S(""),
    [kind, K] = S(""),
    [place, P] = S("");
  E(() => setRange(prefs.range ?? "soon"), [prefs.range]);
  const tomorrow = new Date(Date.parse(today()) + 86400000)
    .toISOString()
    .slice(0, 10);
  const rows = d.orders.filter(
    (o) =>
      (!kind || o.items.some((i) => i.kind === kind)) &&
      (!place || o.info.place === place) &&
      (range === "all" ||
        (range === "date"
          ? o.date === day
          : range === "today"
            ? o.date === today()
            : [today(), tomorrow].includes(o.date))) &&
      [
        o.id,
        o.product,
        o.info.customer,
        o.info.contact,
        o.info.socialHandle,
        ...o.items.map((i) => i.product),
      ]
        .join(" ")
        .toLowerCase()
        .includes(filter.toLowerCase()),
  );
  rows.sort(
    (a, b) =>
      (prefs.order === "last"
        ? b.date.localeCompare(a.date)
        : a.date.localeCompare(b.date)) ||
      (a.info.time || "99:99").localeCompare(b.info.time || "99:99") ||
      a.id - b.id,
  );
  const current = d.orders.find((o) => o.id === selected);
  const close = () => {
    select(null);
    requestAnimationFrame(() => window.scrollTo(0, scroll));
  };
  const open = (id) => {
    setScroll(window.scrollY);
    select(id);
    window.scrollTo(0, 0);
  };
  useSectionBack(
    props.registerBack,
    Boolean(current && !edit),
    "Назад к заказам",
    close,
  );
  if (edit) return <Editor {...props} o={edit} close={() => X(null)} />;
  return (
    <>
      {!current ? (
        <div>
          <div className="row">
            <button onClick={() => X({})}>＋ Новый заказ</button>
            <button
              type="button"
              className="light"
              onClick={() => showDrafts(!draftsOpen)}
              aria-expanded={draftsOpen}
            >
              Черновики {d.orderDrafts.length || ""}
            </button>
            <button
              className="light"
              onClick={() => showCalendar(!calendar)}
              aria-label="Календарь заказов"
            >
              ▦ Календарь
            </button>
            <F
              l="Период"
              value={range}
              onChange={(e) => setRange(e.target.value)}
              opts={[
                ["soon", "Сегодня и завтра"],
                ["today", "Сегодня"],
                ["date", "Выбранный день"],
                ["all", "Все даты"],
              ]}
            />
            <F
              l="Тип"
              value={kind}
              onChange={(e) => K(e.target.value)}
              opts={[["", "Все типы"], "Торт", ["Продукт", "Изделие"]]}
            />
            <F
              l="Точка выдачи"
              value={place}
              onChange={(e) => P(e.target.value)}
              opts={[
                ["", "Все точки"],
                ...new Set(d.orders.map((x) => x.info.place)),
              ]}
            />
            <input
              placeholder="Номер, клиент, изделие"
              value={filter}
              onChange={(e) => Q(e.target.value)}
            />
          </div>
          {draftsOpen && (
            <Box title="Черновики заказов">
              {!d.orderDrafts.length && <p>Пока нет черновиков.</p>}
              {d.orderDrafts.map((draft) => (
                <div className="line" key={draft.id}>
                  <span>
                    {draft.customer ||
                      (draft.source
                        ? "Заказ №" + draft.source
                        : "Новый заказ")}{" "}
                    · {stamp(draft.updated_at)}
                  </span>
                  <button
                    type="button"
                    className="light"
                    onClick={async () => {
                      const saved = await props.run(() =>
                        api("orderDraft", { id: draft.id }),
                      );
                      if (!saved) return;
                      const source =
                        saved.data.source &&
                        d.orders.find(
                          (order) => order.id === saved.data.source,
                        );
                      if (saved.data.source && !source) {
                        props.M(
                          "Исходный заказ недоступен. Черновик сохранён.",
                        );
                        return;
                      }
                      X({ ...source, draft: saved });
                    }}
                  >
                    Продолжить
                  </button>
                </div>
              ))}
            </Box>
          )}
          {calendar && (
            <>
              <F
                l="Дата выдачи"
                type="date"
                value={day}
                onChange={(e) => {
                  props.D(e.target.value || today());
                  setRange("date");
                }}
              />
              <Calendar
                {...props}
                p={1}
                D={(value) => {
                  props.D(value);
                  setRange("date");
                }}
              />
            </>
          )}
          {(range === "soon"
            ? [today(), tomorrow]
            : range === "date"
              ? [day]
              : [...new Set(rows.map((o) => o.date))]
          ).map((iso) => (
            <div key={iso} className="orderGroup">
              <h2>
                {iso === today()
                  ? "Сегодня"
                  : iso === tomorrow
                    ? "Завтра"
                    : date(iso)}
              </h2>
              {!rows.some((o) => o.date === iso) && (
                <p>На эту дату заказов нет.</p>
              )}
              {rows
                .filter((o) => o.date === iso)
                .map((o) => (
                  <OrderPreview key={o.id} order={o} d={d} open={open} />
                ))}
            </div>
          ))}
          {!rows.length && range === "all" && <Empty />}
        </div>
      ) : (
        <section>
          {[current].map((o) => (
            <div key={o.id}>
              <OrderFacts order={o} heading="h2" />
              <OrderAcknowledgements acknowledgements={o.acknowledgements} />
              <div className="orderWithContacts">
                <div>
                  {o.items.map((i) => (
                    <ItemDetails key={i.id} d={d} o={o} i={i} run={props.run} />
                  ))}
                </div>
                <ContactCard order={o} save={save} />
              </div>
              {d.tasks
                .filter((t) => t.oid === o.id)
                .map((t) => (
                  <p key={t.id}>
                    {date(t.date)} · {t.description} ·{" "}
                    {t.fin ? "Готово" : "В плане"}
                  </p>
                ))}
              {d.invoices
                .filter((x) =>
                  d.tasks.some((t) => t.id === x.task && t.oid === o.id),
                )
                .map((x) => (
                  <p key={x.id}>{invoiceLine(x)}</p>
                ))}
              <p>Фактическая себестоимость · Нет данных iiko</p>
              {d.payments
                .filter((v) => v.oid === o.id)
                .map((v) => (
                  <p key={v.id}>{paymentLine(v)}</p>
                ))}
              {+o.rest > 0 && (
                <form
                  className="row"
                  key={o.rest}
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (confirm("Подтвердить поступление денег?"))
                      save("pay", {
                        ...values(e),
                        id: o.id,
                        rest: o.rest,
                        event: crypto.randomUUID(),
                      });
                  }}
                >
                  {input("Сумма ₽", "amount", "number", {
                    step: 0.01,
                    min: 0.01,
                    max: o.rest,
                    defaultValue: o.rest,
                    required: true,
                  })}
                  <F
                    l="Способ"
                    name="method"
                    defaultValue={
                      o.info.paymentMode === "transfer" ? "Перевод" : "Наличные"
                    }
                    opts={["Наличные", "Перевод"]}
                  />
                  {input("Дата оплаты", "paid", "date", {
                    defaultValue:
                      o.info.paymentMode === "cash" ? o.date : today(),
                  })}
                  <button>Принять оплату</button>
                </form>
              )}
              <div className="row">
                <button className="light" onClick={() => X(o)}>
                  Изменить
                </button>
                <button
                  className="light"
                  onClick={async () => {
                    if (await archiveCakeOrder(save, o.id)) close();
                  }}
                >
                  В архив
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
    </>
  );
}
function Editor(props) {
  const { o, d, close, run } = props,
    i = o.info || {},
    initial = o.draft?.data,
    savedFields = initial?.fields;
  const formRef = useRef(null);
  const [recipient, setRecipient] = S(() => orderContact(savedFields ?? i));
  const [channel, setChannel] = S(savedFields?.channel ?? i.channel ?? "");
  const [skipGuest, setSkipGuest] = S(
    initial?.skipGuest ?? Boolean(o.id && !o.guest),
  );
  const initialGuest = initial ? initial.guest : o.guest;
  const [lines, setLines] = S(() =>
      initial
        ? initial.lines.map((line) => ({ ...line, pics: [] }))
        : initialLines(o),
    ),
    [delivery, V] = S(initial?.delivery ?? !!i.delivery),
    [price, P] = S(initial?.price ?? (o.price || "")),
    [mode, setMode] = S(
      initial?.mode ?? (o.info?.paymentMode || (o.id ? "legacy" : "pending")),
    ),
    [due, setDue] = S(savedFields?.due ?? o.date ?? props.day),
    [manual, A] = S(initial ? initial.manual : o.reason ? o.award : null),
    [g, G] = S(initialGuest ? { id: initialGuest } : null),
    [spend, R] = S(0);
  const sourceRevision = initial?.sourceRevision ?? o.revision;
  const draft = useOrderDraft(o.draft, () => ({
    form: formRef.current,
    lines,
    source: o.id,
    sourceRevision,
    guest: g?.id,
    mode,
    delivery,
    skipGuest,
    price: String(price),
    manual: manual == null ? null : String(manual),
  }));
  async function keepDraft() {
    if (draft.dirty) {
      if (!(await run(() => draft.flush()))) return;
    }
    draft.done();
    close();
  }
  useSectionBack(props.registerBack, true, "Назад из конструктора", keepDraft);
  const auto = Math.round(Math.round(price * 100) / 1000);
  const options = (k) => [
    ["", "Выберите…"],
    ...d.catalog
      .filter((c) => c.kind === k && c.active)
      .map((c) => [c.id, c.name]),
  ];
  return (
    <>
      <div className="line">
        <h2>{o.id ? "Заказ №" + o.id : "Новый заказ"}</h2>
        <button className="light" onClick={keepDraft}>
          Закрыть
        </button>
      </div>
      <form
        ref={formRef}
        onChange={draft.changed}
        onSubmit={async (e) => {
          e.preventDefault();
          const b = {
            ...values(e),
            payment:
              mode === "legacy"
                ? undefined
                : {
                    mode,
                    amount: values(e).paymentAmount || price,
                    date: values(e).paymentDate,
                  },
            delivery,
            guest: g?.id,
            guestMode: g || skipGuest ? "unlinked" : "auto",
            award: manual,
            id: o.id,
            revision: sourceRevision,
          };
          if (o.guest && !g && !confirm("Убрать связь с гостем?")) return;
          const r = await run(async () => {
            const saved = await draft.flush();
            return api("order", {
              ...b,
              draft: { id: saved.id, revision: saved.revision },
              items: saved.data.lines.map(({ photos, ...line }) => ({
                ...line,
                refs: photos,
              })),
            });
          });
          if (r) {
            draft.done();
            close();
          }
        }}
      >
        <div className="orderWithContacts">
          <div>
            <LineEditor
              lines={lines}
              set={(next) => {
                setLines(next);
                draft.changed();
              }}
              d={d}
              o={o}
              draftId={draft.id}
            />
          </div>
          <Picker
            {...props}
            initial={initialGuest}
            selected={g}
            recipient={recipient}
            setRecipient={setRecipient}
            skip={skipGuest}
            setSkip={setSkipGuest}
            onPick={(v, fill = true) => {
              if (!fill) {
                G((current) => (current?.id === v.id ? v : current));
                return;
              }
              G(v);
              draft.changed();
              if (v)
                setRecipient((current) => ({
                  ...current,
                  customer: v.name,
                  contact: v.raw,
                }));
              R(0);
            }}
          >
            <F
              l="Откуда пришёл заказ"
              name="channel"
              opts={options("Канал")}
              value={channel}
              onChange={(e) => {
                const id = e.target.value;
                setChannel(id);
                const social = socialFromSource(
                  d.catalog.find((option) => option.id === Number(id))?.name,
                );
                if (social && social !== recipient.socialNetwork)
                  setRecipient({
                    ...recipient,
                    socialNetwork: social,
                    socialHandle: recipient.socialNetwork
                      ? ""
                      : recipient.socialHandle,
                  });
              }}
              required
            />
          </Picker>
        </div>
        <Box title="Получение">
          <div className="grid">
            {input("Выдача", "due", "date", {
              required: true,
              value: due,
              onChange: (e) => setDue(e.target.value),
            })}
            {input("Время", "time", "time", {
              defaultValue: savedFields?.time ?? i.time,
            })}
            <F
              l="Точка выдачи"
              name="location"
              opts={options("Точка")}
              defaultValue={savedFields?.location ?? i.location}
              required
            />
            <F
              l="Получение"
              opts={["Самовывоз", "Доставка"]}
              value={delivery ? "Доставка" : "Самовывоз"}
              onChange={() => V(!delivery)}
            />
            {delivery && (
              <>
                {input("Адрес", "address", "text", {
                  defaultValue: savedFields?.address ?? i.address,
                  required: true,
                })}
                {input("Получатель и контакт", "recipient", "text", {
                  defaultValue: savedFields?.recipient ?? i.recipient,
                })}
              </>
            )}
            {input("Для цеха · без контактов и цен", "note", "text", {
              defaultValue: savedFields?.note ?? i.note,
            })}
            {input("Личная заметка", "private", "text", {
              defaultValue: savedFields?.private ?? i.private,
            })}
          </div>
        </Box>
        <Box title="Оплата">
          <div className="grid">
            <F
              l="Стоимость всего заказа, ₽"
              name="price"
              type="number"
              min=".01"
              step=".01"
              required
              value={price}
              onChange={(e) => P(e.target.value)}
            />
            <F
              l="Как оплачен заказ"
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              opts={[
                ...(mode === "legacy" ? [["legacy", "Оставить как есть"]] : []),
                ["pending", "Ожидаем оплату"],
                ["transfer", "Перевод получен"],
                ["cash", "Наличные при выдаче"],
                ["cashPaid", "Наличные получены"],
              ]}
            />
            {["transfer", "cashPaid"].includes(mode) && (
              <>
                <F
                  key={mode}
                  l="Дата оплаты"
                  type="date"
                  name="paymentDate"
                  defaultValue={
                    savedFields?.paymentDate ??
                    (mode === "cashPaid" ? due : today())
                  }
                  required
                />
                <F
                  l="Получено, ₽"
                  name="paymentAmount"
                  type="number"
                  min=".01"
                  max={price || undefined}
                  step=".01"
                  placeholder={price || "Вся сумма"}
                  defaultValue={savedFields?.paymentAmount}
                />
              </>
            )}
            {mode === "cash" && <p>Оплата при выдаче · {date(due)}</p>}
            {g?.balance != null && (
              <>
                <F
                  l="Бонусы к начислению"
                  type="number"
                  required
                  min={0}
                  value={manual ?? auto}
                  onChange={(e) => A(e.target.value)}
                />
                <button type="button" className="light" onClick={() => A(null)}>
                  Вернуть 10% · {auto}
                </button>
                {manual != null &&
                  input("Причина изменения", "reason", "text", {
                    required: true,
                    defaultValue: savedFields?.reason ?? o.reason,
                  })}
                <F
                  l="Списать бонусы · только расчёт"
                  type="number"
                  min={0}
                  max={Math.min(
                    +g.balance,
                    +price,
                    d.settings.cap ? (price * d.settings.cap) / 100 : Infinity,
                  )}
                  value={spend}
                  onChange={(e) => R(e.target.value)}
                />
                <button
                  type="button"
                  className="light"
                  onClick={() =>
                    props.save("quote", { id: g.id, points: spend, price })
                  }
                >
                  Проверить лимит
                </button>
                <p>
                  После возможного списания {rub(price - spend)}. Списание
                  отключено.
                </p>
              </>
            )}
          </div>
        </Box>
        <div className="row">
          <button>Сохранить заказ · {rub(price)}</button>
          <button
            type="button"
            className="light"
            onClick={async () => {
              if (await run(() => draft.flush())) {
                draft.done();
                close();
              }
            }}
          >
            В черновики
          </button>
          {draft.status && <small role="status">{draft.status}</small>}
        </div>
      </form>
    </>
  );
}
