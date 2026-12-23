import {
  TaskActions,
  Calculation,
  Lots,
  BatchDates,
  usableToday,
} from "./prep.jsx";
import * as React from "react";
import { Gallery, Media } from "./media.jsx";
import { orderItemPhotos } from "./products.jsx";
import { attendanceDays } from "./attendance.js";
import { undo, CompletionPhotos } from "./completion.jsx";
import { reportStart } from "./preferences.jsx";

import {
  today,
  date,
  stamp,
  rub,
  values,
  Field,
  Box,
  Empty,
  file,
  api,
} from "./shared.jsx";
var taskGroups = [
    `Торты и изделия на завтра`,
    `Заготовки на завтра`,
    `Пополнение заготовок цеха`,
  ],
  workers = (e) =>
    e.users.filter((e) => e.active && !e.admin).map((e) => [e.id, e.name]),
  personName = (e, t) => e.users?.find((e) => e.id === t)?.name || `—`,
  numberField = (e, t, n) => (
    <Field
      l={e}
      name={t}
      defaultValue={n}
      type={`number`}
      step={`.001`}
      min={`.001`}
      required={true}
    />
  ),
  formSubmit =
    (e, t, n = {}) =>
    (r) => {
      (r.preventDefault(),
        e(t, {
          ...values(r),
          ...n,
        }));
    };
function TaskForm({ d: e, save: t, day: n, t: r = {}, category: i }) {
  let [a, o] = React.useState(r.stock_item || ``),
    [s, c] = React.useState(r.line ? String(r.line) : ``),
    l = new Set(
      e.tasks
        .filter((e) => e.category === i && e.id !== r.id)
        .map((e) => e.line),
    ),
    u = new Set(e.released.map((e) => e.id)),
    d = e.orders
      .filter((e) => u.has(e.id))
      .flatMap((e) =>
        e.items
          .filter((e) => !l.has(e.id))
          .map((t) => ({
            ...t,
            orderId: e.id,
          })),
      ),
    f = d.find((e) => String(e.id) === s),
    p = r.id ? !!r.line : !!f,
    m = p && !a,
    h = i !== 1 && (!p || !!(r.stock_item && r.id));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        let a = e.currentTarget;
        (await t(`task`, {
          ...values(e),
          day: n,
          category: i,
          id: r.id,
          ...(r.id
            ? {}
            : {
                line: f?.id,
              }),
        })) &&
          !r.id &&
          (a.reset(), c(``), o(``));
      }}
    >
      <div className={`grid`}>
        {!r.id && (
          <Field
            l={`Заказ`}
            name={`line`}
            value={f ? s : ``}
            onChange={(e) => {
              let t = e.target.value;
              (c(t), t && o(``));
            }}
            opts={[
              [``, `Своя задача`],
              ...d.map((e) => [
                e.id,
                `№` + e.orderId + ` / ` + e.position + ` · ` + e.title,
              ]),
            ]}
          />
        )}
        {m ? (
          <p>
            <strong>{r.id ? r.description : f.title}</strong>
            {` · `}
            {r.id
              ? r.qty + ` ` + r.unit
              : f.kind === `Продукт`
                ? f.qty + ` шт`
                : f.kg + ` кг`}
          </p>
        ) : (
          <React.Fragment>
            <Field
              l={`Задание`}
              name={`description`}
              defaultValue={r.description}
              required={!a}
              disabled={!!a}
            />
            {numberField(`Объём`, `qty`, r.qty)}
            {!a && (
              <Field
                l={`Единица`}
                name={`unit`}
                defaultValue={r.unit || `кг`}
                required={true}
              />
            )}
          </React.Fragment>
        )}
        <Field
          l={`Приоритет`}
          type={`number`}
          min={`1`}
          max={`99`}
          name={`priority`}
          defaultValue={r.priority || 1}
        />
        {h && (
          <Field
            l={`На склад`}
            name={`stock_item`}
            value={a}
            onChange={(e) => o(e.target.value)}
            opts={[
              [``, `Без оприходования`],
              ...e.catalog
                .filter((e) => e.active && e.kind === `Полуфабрикат`)
                .map((e) => [e.id, e.name + ` · ` + e.unit]),
            ]}
          />
        )}
      </div>
      <div className={`row`}>
        <button>{r.id ? `Сохранить задачу` : `Добавить`}</button>
        {r.id && (
          <button
            type={`button`}
            className={`light`}
            onClick={() =>
              confirm(`Отменить задачу?`) &&
              t(`cancel`, {
                day: n,
                id: r.id,
              })
            }
          >{`Отменить`}</button>
        )}
      </div>
    </form>
  );
}
function Timer({ t: e }) {
  let [t, n] = React.useState(Date.now());
  React.useEffect(() => {
    if (e.fin) return;
    let t = setInterval(() => n(Date.now()), 1e3);
    return () => clearInterval(t);
  }, [e.fin]);
  let r = Math.max(
    0,
    Math.floor(((e.fin ? Date.parse(e.fin) : t) - Date.parse(e.beg)) / 1e3),
  );
  return (
    <b>
      {Math.floor(r / 60)}
      {` мин `}
      {r % 60}
      {` с`}
    </b>
  );
}
function Task({ d: e, t, save: n, run: r, openInvoice: i }) {
  let [a, o] = React.useState(false),
    [s, c] = React.useState(`Весы`);
  const order = (e.orders ?? e.calendar).find((order) => order.id === t.oid);
  const item = order?.items.find((item) => item.id === t.line);
  return (
    <React.Fragment>
      <div className={`line`}>
        <strong>
          {t.oid && `№` + t.oid + ` · `}
          {t.description}
        </strong>
        <b>
          {t.qty}
          {` `}
          {t.unit}
        </b>
      </div>
      <p>
        {t.missed_at
          ? "Не выполнено"
          : t.fin
            ? `Готово · ` + t.result + ` ` + t.unit
            : t.beg
              ? `В работе`
              : `Ожидает`}
        {` `}
        {`· `}
        {t.beg && !t.missed_at && <Timer t={t} />}
        {` `}
        {e.user.admin ? personName(e, t.uid) : `Версия ` + t.version}
        {` · Приоритет`}
        {` `}
        {t.priority}
      </p>
      {t.fin && (
        <div className={`row`}>
          <p>
            <strong>
              {`✓ Выполнено `}
              {stamp(t.fin)}
            </strong>
            {` ·`}
            {` `}
            {e.user.admin ? personName(e, t.uid) : e.user.name}
          </p>
          {t.line &&
            t.category === 1 &&
            !t.stock_item &&
            (e.released ?? e.calendar).some((e) => e.id === t.oid) &&
            React.createElement(undo, {
              save: n,
              task: t,
            })}
        </div>
      )}
      {t.note && <p>{t.note}</p>}
      {t.oid && (
        <React.Fragment>
          <small>
            {`Выдача `}
            {date(t.due)}
            {` · `}
            {t.product}
          </small>
          {item && <Gallery entries={orderItemPhotos(e.media, order, item)} />}
        </React.Fragment>
      )}
      <Calculation data={t.calculation} />
      <TaskActions d={e} t={t} save={n} run={r} />
      {!e.user.admin && t.fin && t.line && t.category === 1 && (
        <CompletionPhotos d={e} run={r} openInvoice={i} task={t.id} auto={a} />
      )}
      {t.oid && (
        <p>
          {[`Весы`, `Стол`, `Instagram`].map(
            (n) =>
              n +
              (e.media.some((e) => e.task === t.id && e.kind === n)
                ? ` ✓ `
                : ` — `),
          )}
          {` `}
          {`Накладная `}
          {e.invoices.some((e) => e.task_ids.includes(t.id)) ? `✓` : `—`}
        </p>
      )}
      <Media d={e} task={t.id} />
      {!e.user.admin && t.item_kind !== `Торт` && (
        <details>
          <summary>{`Добавить фото или видео`}</summary>
          <Field
            l={`Материал`}
            opts={[`Весы`, `Стол`, `Instagram`]}
            value={s}
            onChange={(e) => c(e.target.value)}
          />
          <input
            type={`file`}
            accept={`image/jpeg,image/png,video/mp4`}
            onChange={(e) => {
              let n = e.target.files[0];
              n &&
                r(async () =>
                  api(`upload`, {
                    task: t.id,
                    kind: s,
                    data: await file(n),
                  }),
                );
            }}
          />
        </details>
      )}
    </React.Fragment>
  );
}
function DayPlans({ d: e, day: t, D: n, openDate: r }) {
  let i = [...e.plans].sort((e, t) => t.date.localeCompare(e.date));
  return (
    <React.Fragment>
      <Box>
        <div className={`row`}>
          <Field
            l={`Дата плана`}
            type={`date`}
            value={t}
            onChange={(e) => n(e.target.value || today())}
          />
          <button onClick={() => r(t)}>
            {i.some((e) => e.date === t) ? `Открыть план` : `Создать план`}
          </button>
        </div>
      </Box>
      {i.length === 0 && <Empty />}
      {i.map((t) => {
        let n = e.tasks.filter((e) => e.date === t.date),
          i = n.filter((e) => e.fin).length;
        return (
          <Box key={t.date}>
            <div className={`line`}>
              <h3>
                {`План на `}
                {date(t.date)}
              </h3>
              <span>
                {t.approved ? `Утверждён` : `Черновик`}
                {` · `}
                {i}
                {` из`}
                {` `}
                {n.length}
                {` выполнено`}
              </span>
              <button
                className={`light`}
                onClick={() => r(t.date)}
                aria-label={`Открыть план на ` + date(t.date)}
              >{`Открыть`}</button>
            </div>
          </Box>
        );
      })}
    </React.Fragment>
  );
}
function Production(e) {
  let { d: t, p: n, day: r, save: i, prefs: a } = e,
    o = t.user.admin,
    s = (n === 9 ? t.schedule : t.shifts).filter((e) => e.date === r),
    c = t.plans?.find((e) => e.date === r),
    l = t.tasks.filter((e) => (n === 1 ? e.due : e.date) === r),
    [u, d] = React.useState(false),
    f = new Date(Date.parse(r) + 864e5).toISOString().slice(0, 10),
    p = o
      ? t.orders
          .filter((e) => e.date === f && t.released.some((t) => t.id === e.id))
          .flatMap((e) =>
            e.items
              .filter(
                (item) =>
                  !t.tasks.some(
                    (task) =>
                      task.line === item.id && task.category === 1 && task.fin,
                  ),
              )
              .map((t) => ({
                o: e,
                i: t,
              })),
          )
      : [];
  return o && n === 3 && !u ? (
    <DayPlans
      {...e}
      openDate={(t) => {
        (e.D(t), d(true), window.scrollTo(0, 0));
      }}
    />
  ) : (
    <React.Fragment>
      {o && n === 3 && (
        <div className={`line`}>
          <button
            className={`light`}
            onClick={() => d(false)}
          >{`← К списку планов`}</button>
          <h2>
            {`План на `}
            {date(r)}
          </h2>
          <strong>{c?.approved ? `Утверждён` : `Черновик`}</strong>
        </div>
      )}
      {n !== 1 && (
        <Box title={`Смена · ` + date(r)}>
          {!s.length && <p>{`Смена не назначена`}</p>}
          {s.map((e) => (
            <div key={e.id} className={`line`}>
              {o ? personName(t, e.uid) : n === 9 ? e.name : t.user.name}
              {n === 9 && e.uid === t.user.id ? ` (вы)` : ``}
              {` ·`}
              {` `}
              {e.beg.slice(0, 5)}
              {` — `}
              {e.fin.slice(0, 5)}
              {n === 2 && (
                <button
                  className={`light`}
                  onClick={() =>
                    confirm(`Убрать смену?`) &&
                    i(`unshift`, {
                      id: e.id,
                    })
                  }
                >{`Убрать`}</button>
              )}
            </div>
          ))}
          {n === 2 && (
            <form
              className={`row`}
              onSubmit={formSubmit(i, `shift`, {
                day: r,
              })}
            >
              <Field
                name={`uid`}
                l={`Сотрудник`}
                opts={workers(t)}
                required={true}
              />
              <strong>{`07:00–19:00`}</strong>
              <button>{`Добавить в график`}</button>
            </form>
          )}
        </Box>
      )}
      {[2, 9].includes(n) ? (
        a.attendance && (
          <Box title={`Фактическое время`}>
            {attendanceDays(t.attendance).map((attendance) => (
              <details key={attendance.key}>
                <summary>
                  {o && personName(t, attendance.uid)}
                  {` `}
                  {stamp(attendance.beg)}
                  {` — `}
                  {attendance.fin ? stamp(attendance.fin) : "Выход не отмечен"}
                  {attendance.fromIiko && " · iiko"}
                </summary>
                {!o && <p>Первый вход и последний выход за день по Москве.</p>}
                {o &&
                  attendance.entries.map((e) => (
                    <details key={e.id}>
                      <summary>
                        {stamp(e.beg)} —{" "}
                        {e.fin ? stamp(e.fin) : "Выход не отмечен"}
                      </summary>
                      <form
                        onSubmit={(t) => {
                          t.preventDefault();
                          let n = values(t);
                          for (let e of [`beg`, `fin`])
                            n[e] = new Date(n[e] + `:00+03:00`).toISOString();
                          i(`correct`, {
                            ...n,
                            id: e.id,
                          });
                        }}
                      >
                        {[`beg`, `fin`].map((e) => (
                          <Field
                            key={e}
                            type={`datetime-local`}
                            l={e === `beg` ? `Начало МСК` : `Конец МСК`}
                            name={e}
                            required={true}
                          />
                        ))}
                        <Field name={`reason`} l={`Причина`} required={true} />
                        <button>{`Исправить`}</button>
                      </form>
                    </details>
                  ))}
              </details>
            ))}
          </Box>
        )
      ) : (
        <React.Fragment>
          {o && (
            <div className={`row`}>
              {c?.approved ? (
                <p>{`Изменения в неначатых задачах сразу видны сотрудникам смены.`}</p>
              ) : (
                <React.Fragment>
                  <button
                    className={`light`}
                    onClick={() =>
                      i(`generate`, {
                        day: r,
                      })
                    }
                  >{`Предложить задачи`}</button>
                  <button
                    disabled={!s.length}
                    onClick={() => {
                      confirm(`Утвердить план для сотрудников смены?`) &&
                        i(`approve`, {
                          day: r,
                        }).then((e) => {
                          e && d(false);
                        });
                    }}
                  >{`Утвердить план`}</button>
                </React.Fragment>
              )}
            </div>
          )}
          {taskGroups.map((t, n) => {
            let r = l.filter(
              (e) => e.category === n + 1 && (a.finished || !e.fin),
            );
            return !o && !r.length ? null : (
              <Box key={n} title={t}>
                {n === 1 &&
                  o &&
                  !c?.approved &&
                  p
                    .filter(
                      ({ i: e }) =>
                        !l.some((t) => t.category === 2 && t.line === e.id),
                    )
                    .map(({ o: t, i: n }) => (
                      <details key={n.id}>
                        <summary>
                          {`№`}
                          {t.id}
                          {` · `}
                          {n.title}
                          {` · `}
                          {n.product}
                        </summary>
                        <TaskForm
                          {...e}
                          t={{
                            line: n.id,
                          }}
                          category={2}
                        />
                      </details>
                    ))}
                {r.map((t) => (
                  <article key={t.id}>
                    <Task {...e} t={t} />
                    {o && !t.beg && (
                      <details>
                        <summary>{`Изменить задачу`}</summary>
                        <TaskForm {...e} t={t} category={n + 1} />
                      </details>
                    )}
                  </article>
                ))}
                {o && (
                  <details>
                    <summary>{`＋ Добавить задачу`}</summary>
                    <TaskForm {...e} category={n + 1} />
                  </details>
                )}
              </Box>
            );
          })}
          {!o && !l.some((e) => a.finished || !e.fin) && <Empty />}
        </React.Fragment>
      )}
    </React.Fragment>
  );
}
function BatchFields({ item, d }) {
  return (
    <details>
      <summary>Даты прихода или партия списания</summary>
      <BatchDates />
      <Field
        l="Партия для списания"
        name="lot"
        opts={[
          ["", "По ближайшему сроку"],
          ...d.lots
            .filter((l) => l.item === item.id)
            .map((l) => [
              l.id,
              "№" + l.id + " · " + l.remaining + " " + item.unit,
            ]),
        ]}
      />
    </details>
  );
}
function Stock({ d: e, save: t, prefs: n }) {
  const available = (item) =>
    item.kind === "Полуфабрикат" ? usableToday(e, item) : Number(item.stock);
  let r = e.catalog.filter(
    (e) =>
      e.active &&
      [`Сырьё`, `Полуфабрикат`].includes(e.kind) &&
      (n.stock !== `low` || available(e) < Number(e.amount)),
  );
  return (
    <React.Fragment>
      {!r.length && <Empty />}
      {r.map((n) => (
        <Box key={n.id}>
          <div className={`line`}>
            <strong>{n.name}</strong>
            <b className={available(n) < +n.amount ? `warn` : ``}>
              {n.stock}
              {` `}
              {n.unit}
              {` · мин. `}
              {n.amount}
            </b>
          </div>
          {n.kind === "Полуфабрикат" && <Lots d={e} item={n} save={t} />}
          {e.user.admin && (
            <details>
              <summary>Движения</summary>
              <form
                onSubmit={formSubmit(t, `move`, {
                  item: n.id,
                })}
                className={`row`}
              >
                <Field
                  opts={[`Приход`, `Расход`, `Корректировка`]}
                  name={`kind`}
                />
                <Field
                  name={`delta`}
                  type={`number`}
                  step={`.001`}
                  l={n.unit + ` (± для корректировки)`}
                  required={true}
                />
                {n.kind === "Полуфабрикат" && <BatchFields item={n} d={e} />}
                <Field name={`reason`} l={`Основание`} required={true} />
                <button>{`Записать`}</button>
              </form>
              {e.movements
                .filter((e) => e.item === n.id)
                .map((t) => (
                  <p key={t.id}>
                    {stamp(t.at)}
                    {` · `}
                    {t.kind}
                    {` `}
                    {t.delta}
                    {` · `}
                    {t.reason}
                    {` ·`}
                    {` `}
                    {personName(e, t.actor)}
                  </p>
                ))}
            </details>
          )}
        </Box>
      ))}
    </React.Fragment>
  );
}
function Stats({ d: e, prefs: t }) {
  let [n, r] = React.useState(() => reportStart(t.period, today())),
    [i, a] = React.useState(today()),
    [o, s] = React.useState(``);
  React.useEffect(() => {
    (r(reportStart(t.period, today())), a(today()));
  }, [t.period]);
  let c = (e) => e >= n && e <= i,
    l = (e, t) => e.reduce((e, n) => e + t(n), 0),
    u = (e) => (Date.parse(e.fin) - Date.parse(e.beg)) / 36e5;
  return (
    <React.Fragment>
      <div className={`row`}>
        <Field
          l={`С`}
          type={`date`}
          value={n}
          onChange={(e) => r(e.target.value)}
        />
        <Field
          l={`По`}
          type={`date`}
          value={i}
          onChange={(e) => a(e.target.value)}
        />
        <Field
          l={`Работы`}
          opts={[[``, `Все`], ...taskGroups.map((e, t) => [t + 1, e])]}
          onChange={(e) => s(e.target.value)}
        />
      </div>
      <Box title={`Стоимость заказов по выдаче`}>
        {rub(
          l(
            e.orders.filter((e) => c(e.date)),
            (e) => +e.price,
          ),
        )}
      </Box>
      <div className={`grid`}>
        {e.users
          .filter((e) => !e.admin)
          .map((t) => {
            let n = (e) => e.uid === t.id,
              r = l(
                e.shifts.filter((e) => n(e) && c(e.date)),
                (e) =>
                  u({
                    beg: `2000-01-01T` + e.beg,
                    fin: `2000-01-01T` + e.fin,
                  }),
              ),
              i = l(
                attendanceDays(e.attendance).filter(
                  (entry) => n(entry) && entry.fin && c(entry.day),
                ),
                u,
              ),
              a = e.tasks.filter(
                (t) =>
                  n(t) &&
                  c(t.date) &&
                  (!o || t.category == o) &&
                  e.plans.some((e) => e.date === t.date && e.approved),
              ),
              s = a.filter((e) => e.fin),
              d = s.filter(
                (e) =>
                  e.category === 1 &&
                  e.oid &&
                  e.unit === `кг` &&
                  e.item_kind === `Торт`,
              ),
              f = l(s, u) * 60;
            return (
              <Box key={t.id} title={t.name}>
                <p>
                  {`План / факт · `}
                  {r.toFixed(2)}
                  {` / `}
                  {i.toFixed(2)}
                  {` ч`}
                </p>
                <h2>
                  {s.length}
                  {` из `}
                  {a.length}
                  {` задач`}
                </h2>
                <p>
                  {d.length}
                  {` тортов ·`}
                  {` `}
                  {l(d, (e) => +e.result).toFixed(3)}
                  {` кг`}
                </p>
                <p>
                  {`Всего `}
                  {f.toFixed(1)}
                  {` мин · в среднем`}
                  {` `}
                  {s.length ? (f / s.length).toFixed(1) : `—`}
                </p>
                <p>
                  {`Задач за час ·`}
                  {` `}
                  {i ? (s.length / i).toFixed(2) : `—`}
                </p>
                {[`Весы`, `Стол`, `Instagram`, `Накладная`].map((t) => (
                  <p key={t}>
                    {t}
                    {` ·`}
                    {` `}
                    {
                      d.filter((n) =>
                        t === `Накладная`
                          ? e.invoices.some((e) => e.task === n.id)
                          : e.media.some(
                              (e) => e.task === n.id && e.kind === t,
                            ),
                      ).length
                    }
                    {` `}
                    {`/ `}
                    {d.length}
                  </p>
                ))}
              </Box>
            );
          })}
      </div>
    </React.Fragment>
  );
}
function Team({ d: e, save: t }) {
  return (
    <React.Fragment>
      <Box title={`Общий вход кондитеров`}>
        <p>{`После входа сотрудник выбирает своё имя. Любой, кто знает общий пароль, может выбрать чужое имя. Смена пароля завершит сеансы кондитеров.`}</p>
        <form
          className={`row`}
          onSubmit={(e) => {
            (e.preventDefault(),
              confirm(`Сохранить общий вход и завершить сеансы кондитеров?`) &&
                t(`team`, values(e)));
          }}
        >
          <Field
            name={`login`}
            l={`Общий логин`}
            defaultValue={e.team || `kitchen`}
            required={true}
          />
          <Field
            name={`password`}
            type={`password`}
            autoComplete={`new-password`}
            l={`Общий пароль · от 12 символов`}
            minLength={`12`}
            required={true}
          />
          <button>{`Сохранить общий вход`}</button>
        </form>
      </Box>
      <Box title={`Команда`}>
        {[...e.users, {}].map((e) => (
          <form
            key={e.id || 0}
            className={`row`}
            onSubmit={formSubmit(t, `staff`, {
              id: e.id,
              active: e.active,
            })}
          >
            {e.id ? (
              <strong>
                {e.name}
                {` · `}
                {e.login}
              </strong>
            ) : (
              <React.Fragment>
                <Field name={`name`} l={`Новый кондитер`} required={true} />
                <Field name={`login`} l={`Логин`} required={true} />
              </React.Fragment>
            )}
            {!e.admin && (
              <Field
                name={`password`}
                type={`password`}
                autoComplete={`new-password`}
                l={`Новый пароль`}
                minLength={`12`}
                required={!e.id}
              />
            )}
            <button>{e.id ? `Сохранить и завершить сеансы` : `Создать`}</button>
            {e.id && !e.admin && (
              <button
                className={`light`}
                type={`button`}
                onClick={() =>
                  confirm(`Изменить доступ?`) &&
                  t(`staff`, {
                    ...e,
                    active: !e.active,
                  })
                }
              >
                {e.active ? `Отключить` : `Включить`}
              </button>
            )}
          </form>
        ))}
      </Box>
      <Box title={`Журнал · последние 100 действий`}>
        {e.audit.map((t) => (
          <details key={t.id}>
            <summary>
              {stamp(t.at)}
              {` · `}
              {personName(e, t.actor)}
              {` · `}
              {t.action}
            </summary>
            {JSON.stringify(t.details)}
          </details>
        ))}
      </Box>
    </React.Fragment>
  );
}
export { Task, Production, Stock, Stats, Team };
