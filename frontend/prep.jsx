import React, { useState } from "react";
import { Check, X, RotateCcw } from "lucide-react";
import { Field, values, today, date, stamp, api, file } from "./shared.jsx";

export function TaskActions({ t, d, save, run }) {
  const [mode, setMode] = useState("");
  const cake = t.category === 1 && t.item_kind === "Торт";
  const needPhoto =
    cake && !d.media.some((m) => m.task === t.id && m.kind === "Весы");
  if (t.missed_at)
    return (
      <div className="missed">
        <b>× Не выполнено · {stamp(t.missed_at)}</b>
        <p>{t.miss_reason}</p>
        <button
          className="light"
          onClick={() => save("restoreTask", { id: t.id })}
        >
          <RotateCcw size={15} /> Вернуть в работу
        </button>
      </div>
    );
  if (d.user.admin || t.fin) return null;
  async function finish(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (mode === "miss") {
      await save("missTask", { id: t.id, reason: form.elements.reason.value });
      return;
    }
    const result = form.elements.result.value;
    if (needPhoto) {
      const data = await file(form.elements.scale.files[0]);
      await run(async () => {
        const { task } = await api("startOrderItem", { line: t.line });
        await api("upload", { task, kind: "Весы", data });
        return api("finish", { id: t.id, result });
      });
    } else await save("finish", { id: t.id, result });
  }
  return (
    <div className="taskDecide">
      <div className="row">
        <button
          aria-pressed={mode === "done"}
          onClick={() => setMode(mode === "done" ? "" : "done")}
        >
          <Check size={18} /> Выполнено
        </button>
        <button
          className="light"
          aria-pressed={mode === "miss"}
          onClick={() => setMode(mode === "miss" ? "" : "miss")}
        >
          <X size={18} /> Не выполнено
        </button>
        {!t.beg && (
          <button className="light" onClick={() => save("start", { id: t.id })}>
            Начать
          </button>
        )}
      </div>
      {mode && (
        <form key={mode} onSubmit={finish}>
          {mode === "miss" ? (
            <Field
              l="Причина невыполнения"
              name="reason"
              autoFocus
              required
              maxLength={1500}
              pattern={".*\\S.*"}
            />
          ) : (
            <>
              <Field
                l={"Готово, " + t.unit}
                name="result"
                type="number"
                defaultValue={t.qty}
                min={t.unit === "шт" ? 1 : 0.001}
                step={t.unit === "шт" ? 1 : 0.001}
                required
              />
              {needPhoto && (
                <Field
                  l="Фото на весах"
                  type="file"
                  name="scale"
                  accept="image/jpeg,image/png"
                  required
                />
              )}
            </>
          )}
          <button>
            {mode === "miss" ? "Сохранить причину" : "Подтвердить готовность"}
          </button>
        </form>
      )}
    </div>
  );
}

export function PrepSettings({ item, d, save }) {
  const [rules, setRules] = useState(() =>
    d.rules.filter((r) => r.prep === item.id),
  );
  const options = d.catalog.filter((c) =>
    ["Продукт", "Начинка"].includes(c.kind),
  );
  return (
    <details className="prepSettings">
      <summary>
        Срок годности и нормы ·{" "}
        {item.shelf_days ? item.shelf_days + " дн." : "уточнить"}
      </summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save("prepSettings", {
            item: item.id,
            days: e.currentTarget.elements.days.value,
            rules,
          });
        }}
      >
        <Field
          l="Срок хранения, суток с даты изготовления"
          name="days"
          type="number"
          min="1"
          max="3650"
          defaultValue={item.shelf_days || ""}
        />
        {rules.map((r, index) => {
          const selected = options.find((c) => c.id === Number(r.product));
          function change(patch) {
            setRules(
              rules.map((v, i) => (i === index ? { ...v, ...patch } : v)),
            );
          }
          return (
            <div className="recipe" key={index}>
              <Field
                l="Изделие или начинка"
                opts={[
                  ["", "Выберите"],
                  ...options.map((c) => [c.id, c.name + " · " + c.kind]),
                ]}
                value={r.product}
                required
                onChange={(e) => change({ product: e.target.value })}
              />
              <Field
                l={
                  item.unit +
                  " на 1 " +
                  (selected?.kind === "Начинка" ? "кг торта" : "шт.")
                }
                type="number"
                min=".001"
                step=".001"
                value={r.rate}
                required
                onChange={(e) => change({ rate: e.target.value })}
              />
              <button
                className="light"
                type="button"
                aria-label="Убрать норму"
                onClick={() => setRules(rules.filter((v) => v !== r))}
              >
                ×
              </button>
            </div>
          );
        })}
        <div className="row">
          <button
            type="button"
            className="light"
            onClick={() => setRules([...rules, { product: "", rate: "" }])}
          >
            + Норма
          </button>
          <button>Сохранить настройки</button>
        </div>
      </form>
    </details>
  );
}

export function usableToday(d, item) {
  const now = today();
  return +d.lots
    .filter(
      (l) =>
        l.item === item.id && (l.expires ? l.expires >= now : !item.shelf_days),
    )
    .reduce((n, l) => n + Number(l.remaining), 0)
    .toFixed(3);
}
export function Lots({ item, d, save }) {
  const lots = d.lots.filter((l) => l.item === item.id);
  const tomorrow = new Date(Date.parse(today()) + 86400000)
    .toISOString()
    .slice(0, 10);
  return (
    <div className="lotPanel">
      {d.user.admin && <PrepSettings item={item} d={d} save={save} />}
      {lots.length > 0 && (
        <b>
          Доступно сегодня · {usableToday(d, item)} {item.unit}
        </b>
      )}
      {lots.map((l) => (
        <div key={l.id} className="lot">
          <div>
            <b>
              Партия №{l.id} · {+l.remaining} {item.unit}
            </b>
            <small>
              {l.made ? "Изготовлено " + date(l.made) : "Дата неизвестна"}
            </small>
          </div>
          <strong className={!l.expires || l.expires <= tomorrow ? "risk" : ""}>
            {!l.expires
              ? "Уточнить срок"
              : (l.expires < today() ? "Истёк " : "Годен до ") +
                date(l.expires)}
          </strong>
          {!l.expires && d.user.admin && (
            <details>
              <summary>Уточнить даты</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save("dateLot", { lot: l.id, ...values(e) });
                }}
              >
                <BatchDates required />
                <button>Записать даты</button>
              </form>
            </details>
          )}
        </div>
      ))}
    </div>
  );
}
export function BatchDates({ required = false }) {
  return (
    <>
      <Field
        l="Изготовлено"
        name="made"
        type="date"
        max={today()}
        defaultValue={today()}
        required={required}
      />
      <Field l="Годен до" type="date" name="expires" required={required} />
    </>
  );
}
export function Calculation({ data }) {
  if (!data) return null;
  return (
    <div className="forecast">
      На {date(data.use_day)} · потребность {data.need} + минимум {+data.amount}{" "}
      − в наличии {+data.usable} − запланировано {+data.incoming} {data.unit}
      {+data.expired > 0 && (
        <div>
          Истечёт к выдаче или просрочено · {+data.expired} {data.unit}
        </div>
      )}
      {+data.unknown > 0 && (
        <div>
          Уточните срок · {+data.unknown} {data.unit}
        </div>
      )}
    </div>
  );
}
