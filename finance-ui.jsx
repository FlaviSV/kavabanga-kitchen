import React, { useEffect, useState } from "react";
import { Box, F, api, date, rub, today, values } from "./src.jsx";
import { reportStart } from "./interface.js";

export function ProfitLoss({ save, M, prefs }) {
  const [period, choose] = useState(() => ({
    from: reportStart(prefs.period, today()),
    to: today(),
  }));
  useEffect(() => {
    choose({ from: reportStart(prefs.period, today()), to: today() });
  }, [prefs.period]);
  const [report, load] = useState(null);
  useEffect(() => {
    let active = true;
    load(null);
    api("profitLoss", period)
      .then((r) => {
        if (active) load(r);
      })
      .catch((e) => {
        if (active) M(e.message);
      });
    return () => {
      active = false;
    };
  }, [period]);
  function set(key, value) {
    if (value) choose({ ...period, [key]: value });
  }
  return (
    <>
      <p>
        Поступления по дате оплаты. Расходы учитываются по дате, которую вы
        укажете.
      </p>
      <div className="row">
        <F
          l="С"
          type="date"
          value={period.from}
          onChange={(e) => set("from", e.target.value)}
        />
        <F
          l="По"
          type="date"
          value={period.to}
          onChange={(e) => set("to", e.target.value)}
        />
      </div>
      {report && (
        <div className="grid financeTotals">
          <Box title="Получено">
            <strong>{rub(report.income.total)}</strong>
            <p>Платежей · {report.income.count}</p>
          </Box>
          <Box title="Учтённые расходы">
            <strong>{rub(report.total)}</strong>
          </Box>
          <Box title="Результат по внесённым данным">
            <strong>{rub(+report.income.total - +report.total)}</strong>
          </Box>
        </div>
      )}
      <Box title="Внести расход">
        <form
          className="grid"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (await save("expense", values(e))) {
              form.reset();
              choose({ ...period });
            }
          }}
        >
          <F l="Дата" type="date" name="day" defaultValue={today()} required />
          <F
            l="Категория"
            name="category"
            placeholder="Например, сырьё"
            maxLength={100}
            required
          />
          <F l="Что оплатили" name="note" maxLength={500} required />
          <F
            l="Сумма, ₽"
            name="amount"
            type="number"
            step=".01"
            min=".01"
            required
          />
          <button>Добавить расход</button>
        </form>
      </Box>
      {report && (
        <Box title="Расходы за период">
          {!report.expenses.length && <p>Записей пока нет.</p>}
          {report.expenses.map((x) => (
            <div className="line" key={x.id}>
              <span>
                <small>
                  {date(x.day)} · {x.category}
                </small>
                <br />
                <span>{x.note}</span>
              </span>
              <b>{rub(x.amount)}</b>
              <button
                className="light"
                onClick={async () => {
                  if (
                    confirm("Отменить этот расход?") &&
                    (await save("expenseVoid", { id: x.id }))
                  )
                    choose({ ...period });
                }}
              >
                Отменить запись
              </button>
            </div>
          ))}
        </Box>
      )}
    </>
  );
}
