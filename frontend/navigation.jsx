import * as React from "react";
import { ChevronLeft, ChevronRight, CakeSlice } from "lucide-react";
import { date, Box } from "./shared.jsx";
var titles = [
  `Заказы`,
  `Календарь`,
  `График`,
  `План`,
  `Аналитика`,
  `Склад`,
  `Накладные`,
  `Команда и доступ`,
  `Гости и бонусы`,
  `Мой график`,
  `Отчёт о прибылях и убытках`,
  `Реестр тортов`,
  `Приготовленные заказы`,
];
function Logo() {
  return (
    <div className={`brand`}>
      <CakeSlice />
      {`KAVABANGA `}
      <em>{`Kitchen`}</em>
    </div>
  );
}
function Calendar({ d: e, p: t, day: n, D: r, prefs: i }) {
  let [a, o] = n.split(`-`).map(Number),
    s = new Date(a, o - 1, 1);
  function c(e) {
    r(new Date(a, o - 1 + e, 1).toLocaleDateString(`sv-SE`));
  }
  return (
    <Box>
      <div className={`row`}>
        <button
          className={`light`}
          aria-label={`Предыдущий месяц`}
          onClick={() => c(-1)}
        >
          <ChevronLeft />
        </button>
        <b>
          {s.toLocaleDateString(`ru`, {
            month: `long`,
            year: `numeric`,
          })}
        </b>
        <button
          className={`light`}
          aria-label={`Следующий месяц`}
          onClick={() => c(1)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className={`calendar`}>
        {`Пн Вт Ср Чт Пт Сб Вс`.split(` `).map((e) => (
          <small key={e}>{e}</small>
        ))}
        {Array.from(
          {
            length: (s.getDay() + 6) % 7,
          },
          (e, t) => (
            <span key={`e` + t} />
          ),
        )}
        {Array.from(
          {
            length: new Date(a, o, 0).getDate(),
          },
          (a, o) => {
            let s = n.slice(0, 8) + String(o + 1).padStart(2, `0`),
              c = (
                t === 2
                  ? e.shifts
                  : t === 9
                    ? e.schedule
                    : e.orders || e.calendar || []
              ).filter((e) => e.date === s),
              l =
                t === 9
                  ? c.some((t) => t.uid === e.user.id)
                    ? `green`
                    : ``
                  : t === 2
                    ? c.length > 1
                      ? `purple`
                      : c.length
                        ? /^Сергей( |$)/i.test(
                            e.users.find((e) => e.id === c[0].uid)?.name,
                          )
                          ? `blue`
                          : /^Регина( |$)/i.test(
                                e.users.find((e) => e.id === c[0].uid)?.name,
                              )
                            ? `pink`
                            : `green`
                        : ``
                    : ``;
            return (
              <button
                key={o}
                className={l + (s === n ? ` chosen` : ``)}
                aria-current={s === n ? `date` : void 0}
                aria-label={
                  t === 9 && c.length
                    ? date(s) +
                      ` · сотрудников ` +
                      c.length +
                      (c.some((t) => t.uid === e.user.id)
                        ? ` · ваша смена`
                        : ``)
                    : date(s)
                }
                onClick={() => r(s)}
              >
                {o + 1}
                {c.length > 0 && (
                  <b>
                    {t === 2 || t === 9
                      ? c.length
                      : c.reduce((e, t) => e + t.items.length, 0)}
                  </b>
                )}
                {t === 1 && i?.captions !== false && c.length > 0 && (
                  <span className={`dayCaption`}>
                    {c.flatMap((e) => e.items.map((e) => e.title)).join(` · `)}
                  </span>
                )}
              </button>
            );
          },
        )}
      </div>
      {t === 2 && (
        <p>{`Сергей · синий　 Регина · розовый　 Вместе · фиолетовый`}</p>
      )}
      {t === 9 && <p>{`Зелёным отмечены ваши смены.`}</p>}
    </Box>
  );
}
((e, t) => ({
  label: e,
  initial: t[0][0],
  options: t,
}))(`Период при открытии`, [
  [`month`, `С начала месяца`],
  [`week`, `Последние 7 дней`],
  [`today`, `Сегодня`],
]);
export { titles, Logo, Calendar };
