import { usableToday } from "./prep.jsx";
import { InvoiceView } from "./invoice-editor.jsx";
import * as React from "react";
import {
  ChevronRight,
  CakeSlice,
  Clock3,
  ArrowRight,
  ClipboardList,
  FileCheckCorner,
  PackageOpen,
  CalendarRange,
} from "lucide-react";
import { orderReady, today, date } from "./shared.jsx";
import { CakeRegister } from "./register.jsx";
import { Guests } from "./guests.jsx";
import { Task, Production, Stock, Stats, Team } from "./production.jsx";
import { Finance } from "./finance.jsx";
import { Calendar } from "./navigation.jsx";
function Tabs({ items: e, value: t, change: n }) {
  return (
    <div className={`tabs`}>
      {e.map(([e, r]) => (
        <button key={e} aria-pressed={e === t} onClick={() => n(e)}>
          {r}
        </button>
      ))}
    </div>
  );
}
function ScheduleView(e) {
  let { D: t, day: n } = e;
  return (
    <div className={`datebar`}>
      <input
        aria-label={`Рабочий день`}
        type={`date`}
        value={n}
        onChange={(e) => t(e.target.value || today())}
      />
      <button
        className={`light`}
        onClick={() => t(today())}
      >{`Сегодня`}</button>
    </div>
  );
}
function Schedule(e) {
  let { d: t } = e,
    [n, r] = React.useState(+(t.views?.[e.p]?.attendance === true));
  return (
    <React.Fragment>
      <ScheduleView {...e} />
      <Tabs
        items={[
          [0, `Календарь`],
          [1, `Явки`],
        ]}
        value={n}
        change={r}
      />
      {n === 0 && <Calendar {...e} />}
      <Production
        {...e}
        prefs={{
          ...e.prefs,
          attendance: n === 1,
        }}
      />
      {n === 1 && !t.attendance.length && (
        <p
          className={`note`}
        >{`Фактические часы пока не отмечены. Время графика в явки не засчитывается.`}</p>
      )}
    </React.Fragment>
  );
}
function Plan(e) {
  let { day: t, d: n, go: r, open: i, prefs: a } = e,
    o = n.user.admin,
    [s, c] = React.useState(n.views?.[3]?.finished === true ? `all` : `work`),
    l = n.tasks.filter((e) => e.date === t),
    u = l.filter((e) => e.fin).length,
    missed = l.filter((task) => task.missed_at).length,
    d = n.shifts.find((e) => e.date === t),
    f = [`Торты и изделия на завтра`, `Заготовки на завтра`, `Полуфабрикаты`];
  return o ? (
    <React.Fragment>
      <div className={`insight`}>
        <ClipboardList />
        <div>
          <strong>
            {`План · `}
            {date(t)}
          </strong>
          <span>
            {`Выполнено `}
            {u}
            {` из `}
            {l.length}
            {` · в работе`}
            {` `}
            {l.filter((e) => e.beg && !e.fin && !e.missed_at).length}
            {missed > 0 && " · Не выполнено " + missed}
          </span>
        </div>
      </div>
      <Production {...e} />
    </React.Fragment>
  ) : (
    <React.Fragment>
      <ScheduleView {...e} />
      <button className={`insight`} onClick={() => r(9)}>
        <Clock3 />
        <div>
          <strong>
            {d
              ? `Смена ` + d.beg.slice(0, 5) + `–` + d.fin.slice(0, 5)
              : `Смена не назначена`}
          </strong>
          <span>
            {u}
            {` из `}
            {l.length}
            {` выполнено · график`}
          </span>
        </div>
        <ChevronRight />
      </button>
      <Tabs
        items={[
          [`work`, `К работе · ` + (l.length - u - missed)],
          [`done`, `Готово · ` + u],
          ...(missed ? [["missed", "× " + missed]] : []),
          [`all`, `Все`],
        ]}
        value={s}
        change={c}
      />
      {f.map((t, n) => {
        let r = l.filter(
          (e) =>
            e.category === n + 1 &&
            (s === "all" ||
              (s === "missed"
                ? e.missed_at
                : s === "done"
                  ? e.fin
                  : !e.fin && !e.missed_at)),
        );
        return r.length ? (
          <section key={t}>
            <h3>{t}</h3>
            {r.map((t) => (
              <article key={t.id}>
                {t.oid && (
                  <button className="light" onClick={() => i(t.oid)}>
                    Открыть заказ №{t.oid} ›
                  </button>
                )}
                <Task {...e} t={t} />
              </article>
            ))}
          </section>
        ) : null;
      })}
      {!(s === `all`
        ? l.length
        : s === "work"
          ? l.length - u - missed
          : s === "missed"
            ? missed
            : u) && (
        <div className={`blank`}>
          <ClipboardList />
          {s === `work` ? `Нет открытых задач` : `Нет завершённых задач`}
        </div>
      )}
    </React.Fragment>
  );
}
function StockView(e) {
  let { d: t, prefs: n } = e,
    [r, i] = React.useState(``),
    [a, o] = React.useState(n.stock),
    s = t.catalog.filter(
      (e) => e.active && [`Сырьё`, `Полуфабрикат`].includes(e.kind),
    ),
    c = s.filter(
      (item) =>
        (item.kind === "Полуфабрикат" ? usableToday(t, item) : +item.stock) <
        +item.amount,
    );
  return (
    <React.Fragment>
      <input
        type={`search`}
        aria-label={`Поиск по складу`}
        placeholder={`Название или заготовка`}
        value={r}
        onChange={(e) => i(e.target.value)}
      />
      <Tabs
        items={[
          [`all`, `Все · ` + s.length],
          [`low`, `Ниже минимума · ` + c.length],
        ]}
        value={a}
        change={o}
      />
      <Stock
        {...e}
        prefs={{
          ...n,
          stock: a,
        }}
        d={{
          ...t,
          catalog: t.catalog.filter((e) =>
            e.name.toLowerCase().includes(r.toLowerCase()),
          ),
        }}
      />
    </React.Fragment>
  );
}
function Workspace(e) {
  let { p: t, d: n, go: r, prefs: i } = e,
    [a, o] = React.useState(0),
    [s, c] = React.useState(i.period),
    l = {
      2: Schedule,
      9: Schedule,
      3: Plan,
      5: StockView,
      6: InvoiceView,
      7: Team,
      8: Guests,
      11: CakeRegister,
      4: Stats,
      10: Finance,
    }[t];
  return (
    <div className={`workspace area` + t + ` part` + a}>
      {t === 11 && (
        <div className={`caption`}>{`Все позиции · с историей выдачи`}</div>
      )}
      {t === 8 && (
        <div
          className={`caption`}
        >{`Гостевая база Kitchen · списание выключено`}</div>
      )}
      {t === 7 && (
        <React.Fragment>
          <Tabs
            value={a}
            change={o}
            items={[
              [0, `Люди`],
              [1, `Общий вход`],
              [2, `Журнал`],
            ]}
          />
        </React.Fragment>
      )}
      {[4, 10].includes(t) && (
        <Tabs
          value={s}
          change={c}
          items={[
            [`today`, `Сегодня`],
            [`week`, `7 дней`],
            [`month`, `Месяц`],
          ]}
        />
      )}
      {t === 10 && (
        <Tabs
          value={a}
          change={o}
          items={[
            [0, `Сводка`],
            [1, `Новый расход`],
          ]}
        />
      )}
      {React.createElement(l, {
        ...e,
        prefs: {
          ...i,
          period: s,
        },
      })}
    </div>
  );
}
function Summary({ d: e, go: t, create: n }) {
  let r = today(),
    i = e.orders.filter((t) => t.date === r && !orderReady(t, e)),
    a = e.tasks.filter((e) => e.date === r),
    o = e.shifts
      .filter((e) => e.date === r)
      .map((t) => e.users.find((e) => e.id === t.uid)?.name)
      .join(`, `),
    s = e.catalog.filter(
      (e) =>
        e.active &&
        [`Сырьё`, `Полуфабрикат`].includes(e.kind) &&
        +e.stock < +e.amount,
    ),
    c = e.invoices.filter((e) => e.status === `На проверке`),
    l = [
      [0, `Активные выдачи`, i.length, CakeSlice],
      [
        3,
        `Осталось задач`,
        a.filter((e) => !e.fin && !e.missed_at).length,
        ClipboardList,
      ],
      [6, `На проверке`, c.length, FileCheckCorner],
      [5, `Ниже минимума`, s.length, PackageOpen],
      [2, `В смене`, o || `Никого`, CalendarRange],
    ];
  return (
    <div className={`summary`}>
      {l.map(([e, n, r, i]) => (
        <button
          key={e}
          className={`insight`}
          onClick={() =>
            t(e, {
              summary: true,
            })
          }
        >
          {React.createElement(i, {})}
          <div>
            <span>{n}</span>
            <strong>{r}</strong>
          </div>
          <ChevronRight />
        </button>
      ))}
      <button onClick={() => n({})}>{`Создать заказ`}</button>
    </div>
  );
}
export { Workspace, Summary };
