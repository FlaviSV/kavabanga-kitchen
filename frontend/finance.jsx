import * as React from "react";
import { reportStart } from "./preferences.jsx";
import { today, date, rub, values, Field, Box, api } from "./shared.jsx";
function Finance({ save: e, M: t, prefs: n }) {
  let [r, i] = React.useState(() => ({
    from: reportStart(n.period, today()),
    to: today(),
  }));
  React.useEffect(() => {
    i({
      from: reportStart(n.period, today()),
      to: today(),
    });
  }, [n.period]);
  let [a, o] = React.useState(null);
  React.useEffect(() => {
    let e = true;
    return (
      o(null),
      api(`profitLoss`, r)
        .then((t) => {
          e && o(t);
        })
        .catch((n) => {
          e && t(n.message);
        }),
      () => {
        e = false;
      }
    );
  }, [r]);
  function s(e, t) {
    t &&
      i({
        ...r,
        [e]: t,
      });
  }
  return (
    <React.Fragment>
      <p>{`Поступления по дате оплаты. Расходы учитываются по дате, которую вы укажете.`}</p>
      <div className={`row`}>
        <Field
          l={`С`}
          type={`date`}
          value={r.from}
          onChange={(e) => s(`from`, e.target.value)}
        />
        <Field
          l={`По`}
          type={`date`}
          value={r.to}
          onChange={(e) => s(`to`, e.target.value)}
        />
      </div>
      {a && (
        <div className={`grid financeTotals`}>
          <Box title={`Получено`}>
            <strong>{rub(a.income.total)}</strong>
            <p>
              {`Платежей · `}
              {a.income.count}
            </p>
          </Box>
          <Box title={`Учтённые расходы`}>
            <strong>{rub(a.total)}</strong>
          </Box>
          <Box title={`Результат по внесённым данным`}>
            <strong>{rub(+a.income.total - a.total)}</strong>
          </Box>
        </div>
      )}
      <Box title={`Внести расход`}>
        <form
          className={`grid`}
          onSubmit={async (t) => {
            t.preventDefault();
            let n = t.currentTarget;
            (await e(`expense`, values(t))) &&
              (n.reset(),
              i({
                ...r,
              }));
          }}
        >
          <Field
            l={`Дата`}
            type={`date`}
            name={`day`}
            defaultValue={today()}
            required={true}
          />
          <Field
            l={`Категория`}
            name={`category`}
            placeholder={`Например, сырьё`}
            maxLength={100}
            required={true}
          />
          <Field
            l={`Что оплатили`}
            name={`note`}
            maxLength={500}
            required={true}
          />
          <Field
            l={`Сумма, ₽`}
            name={`amount`}
            type={`number`}
            step={`.01`}
            min={`.01`}
            required={true}
          />
          <button>{`Добавить расход`}</button>
        </form>
      </Box>
      {a && (
        <Box title={`Расходы за период`}>
          {!a.expenses.length && <p>{`Записей пока нет.`}</p>}
          {a.expenses.map((t) => (
            <div key={t.id} className={`line`}>
              <span>
                <small>
                  {date(t.day)}
                  {` · `}
                  {t.category}
                </small>
                <br />
                <span>{t.note}</span>
              </span>
              <b>{rub(t.amount)}</b>
              {!t.barter_invoice && (
                <button
                  className={`light`}
                  onClick={async () => {
                    confirm(`Отменить этот расход?`) &&
                      (await e(`expenseVoid`, {
                        id: t.id,
                      })) &&
                      i({
                        ...r,
                      });
                  }}
                >{`Отменить запись`}</button>
              )}
            </div>
          ))}
        </Box>
      )}
    </React.Fragment>
  );
}
export { Finance };
