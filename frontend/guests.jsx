import * as React from "react";
import { date, stamp, rub, values, Field, Box, file, api } from "./shared.jsx";
function GuestForm({ guest: guest, save: save, done: done }) {
  let [separate, setSeparate] = React.useState(false);
  return (
    <form
      className={`guestForm`}
      onSubmit={async (i) => {
        i.preventDefault();
        let { name: a, raw: o, birth: s, social: c } = values(i);
        (await save(guest ? `guestUpdate` : `guest`, {
          id: guest?.id,
          name: a.trim() || c.trim(),
          raw: o,
          birth: s || null,
          social: c,
          confirm: true,
          separate: separate,
        })) && done();
      }}
    >
      <div className={`grid`}>
        <Field
          l={`ФИО`}
          name={`name`}
          defaultValue={guest?.name}
          placeholder="Имя или ник в соцсети"
        />
        <Field
          l={`Дата рождения`}
          name={`birth`}
          type={`date`}
          defaultValue={guest?.birth}
        />
        <Field
          l={`Номер телефона`}
          name={`raw`}
          type={`tel`}
          defaultValue={guest?.raw ?? ""}
        />
        <Field
          l={`Соцсеть`}
          name={`social`}
          defaultValue={guest?.social || ``}
          placeholder={`@имя или ссылка`}
          maxLength={250}
        />
      </div>
      <details>
        <summary>{`Если есть совпадение`}</summary>
        <label className={`viewToggle`}>
          <span>{`Я проверил совпадение. Это другой гость.`}</span>
          <input
            type={`checkbox`}
            checked={separate}
            onChange={(e) => setSeparate(e.target.checked)}
          />
        </label>
      </details>
      <button>{guest ? `Сохранить гостя` : `Добавить гостя`}</button>
    </form>
  );
}
function GuestRow({ guest: e, d: t, save: n, M: r, reload: i }) {
  let [a, o] = React.useState(``),
    [s, c] = React.useState(null),
    l = React.useRef(null);
  return (
    <article className={`guestCard`}>
      <div className={`guestRow`}>
        <div className={`guestIdentity`}>
          <strong>{e.name}</strong>
          <p>
            {e.raw && (
              <a href={`tel:` + e.raw.replace(/[^+\d]/g, ``)}>{e.raw}</a>
            )}
            {e.birth && (
              <span>
                {`День рождения · `}
                {date(e.birth)}
              </span>
            )}
            {e.social && <span>{e.social}</span>}
          </p>
        </div>
        <div className={`guestBalance`}>
          <small>{`Баланс`}</small>
          <strong>
            {Number(e.balance).toLocaleString(`ru`)}
            {` б.`}
          </strong>
        </div>
        <form
          className={`guestAdjust`}
          onSubmit={async (t) => {
            t.preventDefault();
            let o = t.currentTarget,
              s =
                Number(values(t).amount) *
                Number(t.nativeEvent.submitter?.value ?? 1);
            confirm(`Изменить баланс гостя на ` + s + ` бонусов?`) &&
              (l.current?.delta !== s &&
                (l.current = {
                  delta: s,
                  event: crypto.randomUUID(),
                }),
              (await n(`adjust`, {
                id: e.id,
                ...l.current,
              })) &&
                (o.reset(),
                (l.current = null),
                i(),
                a === `history` &&
                  c(
                    await api(`card`, {
                      id: e.id,
                    }).catch((e) => (r(e.message), null)),
                  )));
          }}
        >
          <Field
            l={`Сумма`}
            name={`amount`}
            type={`number`}
            step={`.001`}
            min={`.001`}
            max={`10000000`}
            inputMode={`decimal`}
            placeholder={`0`}
            required={true}
          />
          <button
            type={`submit`}
            value={`1`}
            aria-label={`Начислить бонусы`}
          >{`+`}</button>
          <button
            type={`submit`}
            className={`light`}
            value={`-1`}
            aria-label={`Уменьшить баланс`}
            disabled={Number(e.balance) <= 0}
          >{`−`}</button>
        </form>
      </div>
      <div className={`row guestActions`}>
        <button
          type={`button`}
          className={`light`}
          aria-expanded={a === `edit`}
          onClick={() => o(a === `edit` ? `` : `edit`)}
        >{`Изменить`}</button>
        <button
          type={`button`}
          className={`light`}
          aria-expanded={a === `history`}
          onClick={async () => {
            if (a === `history`) return o(``);
            (o(`history`), c(null));
            try {
              c(
                await api(`card`, {
                  id: e.id,
                }),
              );
            } catch (e) {
              (o(``), r(e.message));
            }
          }}
        >{`История`}</button>
      </div>
      {a === `edit` && (
        <GuestForm
          guest={e}
          save={n}
          done={() => {
            (o(``), i());
          }}
        />
      )}
      {a === `history` && (
        <div className={`guestHistory`}>
          {s ? (
            <React.Fragment>
              <h3>{`Операции с бонусами`}</h3>
              {!s.ledger.length && <p>{`Операций пока нет.`}</p>}
              {s.ledger.map((e) => (
                <p key={e.id}>
                  {stamp(e.at)}
                  {` · `}
                  {e.reason}
                  {` ·`}
                  {` `}
                  {e.before}
                  {` → `}
                  {e.after}
                  {e.actor
                    ? ` · ` +
                      (t.users.find((t) => t.id === e.actor)?.name || `—`)
                    : ``}
                </p>
              ))}
              {s.orders.length > 0 && <h3>{`Заказы`}</h3>}
              {s.orders.map((e) => (
                <p key={e.id}>
                  {`№`}
                  {e.id}
                  {` · `}
                  {date(e.due)}
                  {` · `}
                  {rub(e.price)}
                </p>
              ))}
            </React.Fragment>
          ) : (
            <p>{`Загружаем историю…`}</p>
          )}
        </div>
      )}
    </article>
  );
}
function Guests({ d: e, save: t, run: n, M: r }) {
  let [i, a] = React.useState(``),
    [o, s] = React.useState(0),
    [c, l] = React.useState(false),
    [u, d] = React.useState(null),
    [f, p] = React.useState(false),
    [m, h] = React.useState(``),
    [g, _] = React.useState(0),
    v = () => _((e) => e + 1);
  return (
    React.useEffect(() => {
      let e = true,
        t = setTimeout(async () => {
          try {
            let t = await api(`guestList`, {
              term: i,
              page: o,
              birthday: c,
            });
            e && d(t);
          } catch (t) {
            e && r(t.message);
          } finally {
            e && p(true);
          }
        }, 180);
      return () => {
        ((e = false), clearTimeout(t));
      };
    }, [i, o, c, g]),
    (
      <React.Fragment>
        <div className={`guestToolbar`}>
          <Field
            l={`Найти гостя`}
            value={i}
            type={`search`}
            maxLength={250}
            placeholder={`ФИО, телефон или соцсеть`}
            onChange={(e) => {
              (a(e.target.value), s(0));
            }}
          />
          <div className={`row`}>
            <button
              type={`button`}
              onClick={() => h(m === `add` ? `` : `add`)}
              aria-expanded={m === `add`}
            >{`＋ Новый гость`}</button>
            <button
              type={`button`}
              className={`light`}
              aria-pressed={c}
              onClick={() => {
                (l(!c), s(0));
              }}
            >{`Дни рождения`}</button>
            <button
              type={`button`}
              className={`light`}
              aria-expanded={m === `excel`}
              onClick={() => h(m === `excel` ? `` : `excel`)}
            >{`Excel`}</button>
          </div>
        </div>
        {m === `add` && (
          <Box title={`Новый гость`}>
            <GuestForm
              save={t}
              done={() => {
                (h(``), v());
              }}
            />
          </Box>
        )}
        {m === `excel` && <GuestExcel run={n} save={t} M={r} reload={v} />}
        {f ? (
          u?.rows.length === 0 && <p>{`Гости не найдены.`}</p>
        ) : (
          <p>{`Загружаем гостей…`}</p>
        )}
        {u?.rows.map((n) => (
          <GuestRow key={n.id} guest={n} d={e} save={t} M={r} reload={v} />
        ))}
        {(o > 0 || u?.more) && (
          <div className={`row`}>
            <button
              type={`button`}
              className={`light`}
              disabled={o === 0}
              onClick={() => s(o - 1)}
            >{`Назад`}</button>
            <span>
              {`Страница `}
              {o + 1}
            </span>
            <button
              type={`button`}
              className={`light`}
              disabled={!u?.more}
              onClick={() => s(o + 1)}
            >{`Дальше`}</button>
          </div>
        )}
      </React.Fragment>
    )
  );
}
function GuestExcel({ run: e, save: t, M: n, reload: r }) {
  let [i, a] = React.useState(``),
    [o, s] = React.useState(null),
    [c, l] = React.useState({});
  async function u(t, n) {
    let r = await e(() =>
      api(`preview`, {
        data: t,
        map: n,
      }),
    );
    r &&
      (a(t),
      s(r),
      l(
        Object.fromEntries(
          r.rows.map((e, t) => [
            t,
            !e.error && !e.duplicate && !e.matches.length ? `new` : `skip`,
          ]),
        ),
      ));
  }
  let d = o?.rows.filter((e, t) => c[t] === `new`) ?? [];
  return (
    <Box title={`Гости и операции в Excel`}>
      <div className={`row`}>
        {[`Скачать гостей`, `Скачать операции`].map((t, n) => (
          <button
            key={t}
            type={`button`}
            className={`light`}
            onClick={() =>
              e(async () => {
                let e = document.createElement(`a`);
                ((e.download = (n ? `Операции` : `Гости`) + `.xlsx`),
                  (e.href = URL.createObjectURL(
                    await api(`export`, {
                      log: !!n,
                    }),
                  )),
                  e.click(),
                  setTimeout(() => URL.revokeObjectURL(e.href), 5e3));
              })
            }
          >
            {t}
          </button>
        ))}
      </div>
      <Field
        l={`Загрузить файл XLSX`}
        type={`file`}
        accept={`.xlsx`}
        onChange={async (e) => {
          let t = e.currentTarget,
            r = t.files[0];
          if (r) {
            (s(null), (t.value = ``));
            try {
              await u(await file(r));
            } catch (e) {
              n(e.message);
            }
          }
        }}
      />
      {o && (
        <React.Fragment>
          <details>
            <summary>{`Проверить соответствие колонок`}</summary>
            <div className={`grid`}>
              {[`ФИО`, `Телефон`, `Дата рождения`, `Баланс`, `Соцсеть`].map(
                (e, t) => (
                  <Field
                    key={e}
                    l={e}
                    value={o.map[t]}
                    opts={[
                      ...([1, 2, 4].includes(t)
                        ? [[0, `Пропустить поле`]]
                        : []),
                      ...o.headers.map((e, t) => [t + 1, e]),
                    ]}
                    onChange={(e) => {
                      let n = [...o.map],
                        r = Number(e.target.value),
                        a = r ? n.indexOf(r) : -1;
                      (a >= 0 && (n[a] = n[t]), (n[t] = r), u(i, n));
                    }}
                  />
                ),
              )}
            </div>
          </details>
          <p>
            {`Новых гостей `}
            {d.length}
            {` · ошибок`}
            {` `}
            {o.rows.filter((e) => e.error).length}
            {` · начисление`}
            {` `}
            {d.reduce((e, t) => e + t.amount, 0)}
            {` б.`}
          </p>
          <div className={`excelRows`}>
            {o.rows.map((e, t) => (
              <div key={e.row} className={`line`}>
                <span>
                  {e.row}
                  {`. `}
                  {[e.name, e.raw, e.social].filter(Boolean).join(" · ")}
                  {` `}
                  {e.amount != null && `· ` + e.amount + ` б.`}
                </span>
                {e.error ||
                  (e.duplicate ? (
                    `Повтор данных гостя`
                  ) : (
                    <Field
                      l={`Действие`}
                      value={c[t]}
                      opts={[
                        [`skip`, `Пропустить`],
                        ...(e.matches.length
                          ? e.matches.map((e) => [
                              e.id,
                              `Обновить ` +
                                e.name +
                                ` ` +
                                (e.raw || e.social || "") +
                                ` без изменения баланса`,
                            ])
                          : [[`new`, `Создать и начислить`]]),
                      ]}
                      onChange={(e) =>
                        l({
                          ...c,
                          [t]: e.target.value,
                        })
                      }
                    />
                  ))}
              </div>
            ))}
          </div>
          <button
            disabled={!Object.values(c).some((e) => e !== `skip`)}
            onClick={async () => {
              confirm(`Импортировать выбранные строки?`) &&
                (await t(`import`, {
                  data: i,
                  map: o.map,
                  choices: c,
                  preview: o.preview,
                  confirm: true,
                })) &&
                (s(null), r());
            }}
          >{`Импортировать`}</button>
        </React.Fragment>
      )}
    </Box>
  );
}
export { Guests };
