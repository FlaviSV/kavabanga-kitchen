import React, { useState, useEffect } from "react";
import { CatalogPhoto, Gallery, Media, Preview } from "./gallery.jsx";
import { OrderItemReady } from "./completion.jsx";
import { ContactCard } from "./order-contact-ui.jsx";
import {
  OrderAcknowledgement,
  OrderFacts,
  paymentLine,
} from "./order-summary.jsx";
import { F, Box, date, today, api, file, useSectionBack } from "./src.jsx";

export function newLine() {
  return {
    key: crypto.randomUUID(),
    kind: "Торт",
    title: "",
    item: "",
    kg: "",
    qty: 1,
    design: "",
    pics: [],
  };
}
export function initialLines(o) {
  return (
    o.items?.map((i) => ({
      ...newLine(),
      ...i,
      line: i.id,
      title: i.title === i.product ? "" : i.title,
      design: i.design || "",
    })) || [newLine()]
  );
}
export function LineEditor({ lines, set, d, o, draftId }) {
  const [expanded, expand] = useState(lines[0]?.key);
  const weight = (l) =>
    l.kind === "Торт"
      ? Number(l.kg)
      : l.qty *
        Number(
          l.item == o.items?.find((i) => i.id === l.line)?.item
            ? l.unit_weight
            : d.catalog.find((c) => c.id == l.item)?.amount || 0,
        );
  return (
    <>
      {lines.map((l, n) => {
        const change = (props) =>
          set(
            lines.map((row) =>
              l.key === row.key ? { ...row, ...props } : row,
            ),
          );
        const cake = l.kind === "Торт";
        const options = d.catalog
          .filter((c) => c.active && c.kind === (cake ? "Начинка" : "Продукт"))
          .map((c) => [c.id, c.name]);
        const orig = o.items?.find((i) => i.id === l.line);
        if (orig && orig.kind === l.kind) {
          const idx = options.findIndex((c) => c[0] === orig.item);
          if (idx < 0) options.push([orig.item, orig.product + " · архив"]);
          else options[idx] = [orig.item, orig.product];
        }
        return (
          <details
            key={l.key}
            open={expanded === l.key}
            onInvalidCapture={() => expand(l.key)}
          >
            <summary
              onClick={(e) => {
                e.preventDefault();
                expand(expanded === l.key ? null : l.key);
              }}
            >
              Позиция {n + 1} ·{" "}
              {l.title || options.find((v) => v[0] == l.item)?.[1] || l.kind} ·{" "}
              {+weight(l).toFixed(3)} кг
            </summary>
            <div className="line">
              {lines.length > 1 && (
                <button
                  type="button"
                  className="light"
                  onClick={() => {
                    if (confirm("Убрать позицию из заказа?"))
                      set(lines.filter((x) => x.key !== l.key));
                  }}
                >
                  Убрать позицию
                </button>
              )}
            </div>
            <div className="grid">
              <F
                l="Тип"
                opts={["Торт", ["Продукт", "Изделие из каталога"]]}
                value={l.kind}
                onChange={(e) => {
                  if (
                    (l.pics.length || l.line) &&
                    !confirm(
                      "Сменить тип? Референсы этой позиции не перейдут в новый тип.",
                    )
                  )
                    return;
                  change({
                    ...newLine(),
                    key: l.key,
                    kind: e.target.value,
                    line: undefined,
                  });
                }}
              />
              {cake && (
                <F
                  l="Название торта"
                  name="title"
                  placeholder="Например, Лесная сказка"
                  maxLength={120}
                  value={l.title}
                  onChange={(e) => change({ title: e.target.value })}
                />
              )}
              <F
                l={cake ? "Начинка" : "Изделие"}
                name="item"
                required
                opts={[["", "Выберите…"], ...options]}
                value={l.item}
                onChange={(e) => change({ item: e.target.value })}
              />
              {cake ? (
                <>
                  <F
                    l="Вес, кг"
                    name="kg"
                    type="number"
                    step=".001"
                    min=".001"
                    required
                    value={l.kg}
                    onChange={(e) => change({ kg: e.target.value })}
                  />
                  <F
                    name="design"
                    l="Пожелания к торту"
                    placeholder="Например, надпись или цвет"
                    value={l.design}
                    maxLength={1500}
                    onChange={(e) => change({ design: e.target.value })}
                  />
                  <F
                    l="Референсы · JPEG, PNG до 8 МБ"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg"
                    onChange={(e) => {
                      change({ pics: [...l.pics, ...e.target.files] });
                      e.target.value = "";
                    }}
                  />
                </>
              ) : (
                <F
                  l={"Штук · " + weight(l).toFixed(3) + " кг"}
                  name="qty"
                  type="number"
                  min="1"
                  required
                  value={l.qty}
                  onChange={(e) => change({ qty: e.target.value })}
                />
              )}
            </div>
            {!cake && (
              <CatalogPhoto
                photo={d.catalog.find((c) => c.id === Number(l.item))?.photo}
              />
            )}
            {l.line && <Media d={d} oid={o.id} line={l.line} />}
            <Gallery
              entries={(l.photos ?? []).map((id) => ({
                src: "/draft-photo/" + draftId + "/" + id,
                kind: "Фото черновика",
              }))}
              remove={(i) =>
                change({ photos: l.photos.filter((_, n) => n !== i) })
              }
            />
            <Preview
              files={l.pics}
              remove={(i) => change({ pics: l.pics.filter((_, k) => i !== k) })}
            />
          </details>
        );
      })}
      <div className="line">
        <button
          type="button"
          className="light"
          onClick={() => {
            const line = newLine();
            set([...lines, line]);
            expand(line.key);
          }}
        >
          ＋ Добавить позицию
        </button>
        <b>Всего {+lines.reduce((s, l) => s + weight(l), 0).toFixed(3)} кг</b>
      </div>
      <small>
        Название, декор, фото и комментарий для цеха видны кондитерам. Не
        указывайте в них цены и контакты.
      </small>
    </>
  );
}

export function ItemDetails({ d, o, i, run, onOpen, status, openLabel }) {
  const cake = i.kind === "Торт";
  const completed = d.user.admin
    ? d.tasks.find((t) => t.line === i.id && t.fin && t.category === 1)?.id
    : onOpen && d.cakeStatus.find((t) => t.line === i.id)?.task;
  return (
    <article
      className={"itemDetail cakeCard" + (onOpen ? " orderOverviewItem" : "")}
    >
      <div className="orderItemText">
        <div className="line">
          {onOpen ? (
            <button
              type="button"
              className="orderTitleButton"
              onClick={onOpen}
              aria-label={
                openLabel ?? "Открыть заказ №" + o.id + " · " + i.title
              }
            >
              <strong>{i.title}</strong>
            </button>
          ) : (
            <strong>{i.title}</strong>
          )}
          <b>
            {+i.kg} кг{!cake && " · " + i.qty + " шт."}
          </b>
        </div>
        {status && <small className="orderItemStatus">{status}</small>}
        {cake && (
          <p className="fillingLabel">
            <small>Начинка</small> {i.product}
          </p>
        )}
        {i.design && <p className="orderComment">{i.design}</p>}
      </div>
      <div className="orderItemMedia">
        <CatalogPhoto photo={i.photo} />
        <Media d={d} oid={o.id} line={i.id} limit={onOpen ? 1 : undefined} />
        {completed && (
          <Media
            d={d}
            task={completed}
            kinds={d.user.admin ? undefined : ["Весы"]}
            limit={onOpen ? 1 : undefined}
          />
        )}
      </div>
      {run && cake && (
        <F
          l="Добавить референсы"
          type="file"
          multiple
          accept="image/png,image/jpeg"
          onChange={(e) => {
            const pics = [...e.target.files];
            e.target.value = "";
            run(async () => {
              for (const f of pics)
                await api("upload", {
                  oid: o.id,
                  line: i.id,
                  data: await file(f),
                });
            });
          }}
        />
      )}
    </article>
  );
}

function WorkshopPaymentHistory({ payments }) {
  if (!payments.length) return null;
  return (
    <div className="orderOverviewTrail">
      {payments.map((payment) => (
        <span key={payment.id}>{paymentLine(payment)}</span>
      ))}
    </div>
  );
}

export function KitchenOrders({
  d,
  day,
  D,
  p,
  go,
  save,
  run,
  openInvoice,
  prefs,
  registerBack,
}) {
  const [query, search] = useState(""),
    [kind, K] = useState(""),
    [place, P] = useState("");
  const list = p === 0;
  const [period, choose] = useState(prefs.range ?? "soon");
  useEffect(() => choose(prefs.range ?? "soon"), [prefs.range]);
  const [selected, open] = useState(null),
    [scroll, remember] = useState(0);
  const [showReadyPhotos, showPhotos] = useState(false);
  const openPosition = (line, photos = false) => {
    remember(window.scrollY);
    showPhotos(photos);
    open(line);
    window.scrollTo(0, 0);
  };
  const shiftDate = today(),
    nextDates = [1, 2].map((n) =>
      new Date(Date.parse(shiftDate) + n * 86400000).toISOString().slice(0, 10),
    );
  const rows = d.calendar
    .filter(
      (o) =>
        (list
          ? period === "all" ||
            (period === "today"
              ? o.date === shiftDate
              : nextDates.includes(o.date))
          : o.date === day) &&
        (!place || o.place === place),
    )
    .map((o) => ({
      ...o,
      items: o.items.filter(
        (i) =>
          (!kind || i.kind === kind) &&
          [o.id, i.title, i.product, o.place, i.design, o.customer]
            .join(" ")
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((o) => o.items.length)
    .sort(
      (a, b) =>
        (prefs.order === "last"
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date)) ||
        (a.time || "99:99").localeCompare(b.time || "99:99") ||
        a.id - b.id,
    );
  const focused = d.calendar.find((o) =>
    o.items.some((i) => i.id === selected),
  );
  const item = focused?.items.find((i) => i.id === selected);
  function workStatus(line) {
    const completion = d.cakeStatus.find((row) => row.line === line);
    if (completion?.done) return "Готово";
    if (
      completion?.taken ||
      d.tasks.some(
        (task) =>
          task.line === line && task.category === 1 && task.beg && !task.fin,
      )
    )
      return "В работе";
    return "Ожидает";
  }
  useSectionBack(registerBack, Boolean(item), "Назад к выдачам", () => {
    open(null);
    requestAnimationFrame(() => window.scrollTo(0, scroll));
  });
  if (item) {
    const order = { ...focused, info: focused };
    const task = d.tasks.find(
      (t) => t.line === item.id && !t.fin && t.category === 1,
    );
    return (
      <Box>
        <OrderFacts order={order} heading="h2" />
        <OrderAcknowledgement order={focused} save={save} />
        <div className="orderWithContacts orderOverviewBody">
          <div>
            <ItemDetails
              d={d}
              o={focused}
              i={item}
              status={workStatus(item.id)}
            />
            {task && !task.beg && (
              <button
                className="light"
                onClick={() => save("start", { id: task.id })}
              >
                Взять задачу
              </button>
            )}
            <OrderItemReady
              {...{ d, save, run, openInvoice }}
              item={item}
              auto={showReadyPhotos}
            />
          </div>
          <ContactCard order={order} readOnly />
        </div>
        <WorkshopPaymentHistory payments={focused.payments} />
      </Box>
    );
  }
  const next = d.calendar.find((o) => o.date > day);
  return (
    <>
      {list && (
        <div className="row">
          {[
            ["soon", "Завтра и послезавтра"],
            ["today", "Сегодня"],
            ["all", "Все даты"],
          ].map(([value, label]) => (
            <button
              type="button"
              className={period === value ? "" : "light"}
              key={value}
              onClick={() => choose(value)}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {list ? (
        <div className="row">
          <input
            type="search"
            aria-label="Поиск по заказам"
            placeholder="Торт, начинка, клиент или № заказа"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <F
            opts={[
              ["", "Все позиции"],
              ["Торт", "Только торты"],
              ["Продукт", "Изделия"],
            ]}
            value={kind}
            onChange={(e) => K(e.target.value)}
          />
          <F
            opts={[
              ["", "Все точки"],
              ...new Set(d.calendar.map((o) => o.place)),
            ]}
            value={place}
            onChange={(e) => P(e.target.value)}
          />
        </div>
      ) : (
        <h2>Выдача · {date(day)}</h2>
      )}
      {!rows.length && (
        <Box>{list ? "Заказов не найдено" : "На этот день заказов нет."}</Box>
      )}
      {rows.map((o) => (
        <article
          className="orderOverview"
          key={o.id}
          aria-label={"Заказ №" + o.id}
        >
          <OrderFacts order={{ ...o, info: o }} />
          <OrderAcknowledgement order={o} save={save} />
          <div className="orderWithContacts orderOverviewBody">
            <div>
              {o.items.map((i) => (
                <div key={i.id}>
                  <ItemDetails
                    d={d}
                    o={o}
                    i={i}
                    status={workStatus(i.id)}
                    openLabel={
                      (i.kind === "Торт"
                        ? "Открыть торт · "
                        : "Открыть изделие · ") + i.title
                    }
                    onOpen={() => openPosition(i.id)}
                  />
                  <OrderItemReady
                    {...{ d, save, run, openInvoice }}
                    compact
                    item={i}
                    onComplete={() => openPosition(i.id, true)}
                  />
                </div>
              ))}
            </div>
            <ContactCard order={{ ...o, info: o }} readOnly />
          </div>
          <WorkshopPaymentHistory payments={o.payments} />
          {list && (
            <button
              className="light"
              onClick={() => {
                D(o.date);
                go(1);
              }}
            >
              Показать в календаре
            </button>
          )}
        </article>
      ))}
      {!list && next && (
        <button className="light" onClick={() => D(next.date)}>
          Следующая выдача · {date(next.date)}
        </button>
      )}
      <p>
        Все заказы цеха по дате выдачи. Назначенные работы — в разделе «Мой
        план».
      </p>
    </>
  );
}
