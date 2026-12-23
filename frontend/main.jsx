import "./workshop.css";
import "./night.css";
import "./orders.css";
import * as React from "react";
import * as ReactClient from "react-dom/client";
import {
  ChevronLeft,
  CakeSlice,
  CalendarDays,
  ClipboardList,
  CalendarRange,
  ChartNoAxesCombined,
  Package,
  Files,
  Users,
  ContactRound,
  Wallet,
  ListChecks,
  CheckCheck,
  Sun,
  Ellipsis,
  Bell,
  Settings2,
  Plus,
  LogOut,
  RefreshCw,
  Smartphone,
} from "lucide-react";
import { viewFields } from "./preferences.jsx";
import { Sheet } from "./sheet.jsx";
import { SectionSettings } from "./settings.jsx";
import { remember, savedCookKey, saveCookKey, Shortcut } from "./devices.jsx";
import { today, date, api } from "./shared.jsx";
import { titles, Logo } from "./navigation.jsx";
import { menuPages, Orders, OrderDetail } from "./orders.jsx";
import { Builder } from "./builder.jsx";
import { Workspace, Summary } from "./sections.jsx";
var pageIcons = [
    CakeSlice,
    CalendarDays,
    CalendarRange,
    ClipboardList,
    ChartNoAxesCombined,
    Package,
    Files,
    Users,
    ContactRound,
    CalendarRange,
    Wallet,
    ListChecks,
    CheckCheck,
    Sun,
  ],
  pageName = (e, t) =>
    e === 0 && !t
      ? `Торты и изделия`
      : e === 3 && !t
        ? `Мой план`
        : e === 10
          ? `Денежный отчёт`
          : e === 13
            ? `Сегодня`
            : titles[e],
  initialFilters = () => ({
    range: `today`,
    term: ``,
    type: ``,
    pay: ``,
    status: ``,
    place: ``,
    sort: `first`,
  });
function App({ initial: e }) {
  let [t, n] = React.useState(e),
    [r, i] = React.useState(0),
    [a, o] = React.useState(today),
    [s, c] = React.useState(null),
    [l, u] = React.useState(null),
    [d, f] = React.useState(null),
    [p, m] = React.useState(false),
    [h, g] = React.useState({
      0: {
        ...initialFilters(),
        range: e.views[0]?.range || `today`,
        sort: e.views[0]?.order || `first`,
      },
      12: {
        ...initialFilters(),
        range: `all`,
        ...e.views[12],
        sort: e.views[12]?.order || `first`,
      },
      1: initialFilters(),
    }),
    [_, v] = React.useState(null),
    [y, b] = React.useState(false),
    [ee, x] = React.useState(``),
    te = React.useRef(),
    S = React.useRef(false),
    ne = React.useRef(0),
    re = React.useRef(null),
    ie = React.useRef(0),
    ae = React.useRef(0),
    oe = t.user.admin,
    w = menuPages(oe),
    se = (e) => pageName(e, oe),
    T = r === 13 || (oe && r === 1) ? 0 : r,
    ce = Object.fromEntries(
      Object.entries(viewFields(T, oe)).map(([e, n]) => [
        e,
        t.views?.[T]?.[e] ?? n.initial,
      ]),
    );
  ([0, 2, 3, 6, 9].includes(T) &&
    !t.views?.[T] &&
    (T === 0 && (ce.range = `today`),
    [2, 9].includes(T) && (ce.attendance = false),
    !oe && T === 3 && (ce.finished = false),
    T === 6 && (ce.invoices = oe ? `review` : `work`)),
    p &&
      Object.assign(ce, {
        stock: `low`,
        invoices: `review`,
        finished: false,
      }));
  let le = oe ? `Руководитель` : t.user.name,
    ue = (t.orders || t.calendar).find((e) => e.id === s);
  function fe(e) {
    g((t) => ({
      ...t,
      [r]: {
        ...t[r],
        ...e,
      },
    }));
  }
  function me(e, t = {}) {
    (w.includes(e) || e === 1 || (oe && e === 13)) &&
      (l ||
        (t.summary &&
          (o(today()),
          e === 0 &&
            g((e) => ({
              ...e,
              0: initialFilters(),
            }))),
        t.task || (te.current = null),
        m(!!t.summary),
        i(e),
        c(null),
        f(t.task || null),
        v(null),
        x(``),
        window.scrollTo(0, 0)));
  }
  function he(e) {
    ((ne.current = window.scrollY), c(e), window.scrollTo(0, 0));
  }
  function ge() {
    (c(null),
      requestAnimationFrame(() => {
        (window.scrollTo(0, ne.current),
          document
            .querySelector(`[aria-label^="Открыть заказ №` + s + ` ·"]`)
            ?.focus({
              preventScroll: true,
            }));
      }));
  }
  function D(e) {
    (l || (ae.current = window.scrollY),
      v(null),
      ie.current++,
      u(e),
      window.scrollTo(0, 0));
  }
  let _e = React.useCallback(
      (e, t) => (
        (re.current = t),
        () => {
          re.current = null;
        }
      ),
      [],
    ),
    ve = React.useRef(0);
  async function ye() {
    let t = ++ve.current,
      r = await api(`state`).catch((e) => {
        throw (e.status === 401 && location.reload(), e);
      });
    t === ve.current &&
      (r.user.id !== e.user.id || r.user.admin !== e.user.admin
        ? location.reload()
        : n(r));
  }
  async function be(e) {
    if (S.current) return false;
    (++ve.current, (S.current = true), b(true), x(``));
    try {
      let t = await e();
      return (await ye(), t?.message && x(t.message), t ?? true);
    } catch (e) {
      return (x(e.message), false);
    } finally {
      (b(false), (S.current = false));
    }
  }
  function xe(e, t) {
    return be(async () => {
      let n = await api(e, t);
      return (
        e === `viewPreferences` &&
          h[r] &&
          fe({
            range: t.options.range ?? (r === 12 ? `all` : `today`),
            sort: t.options.order ?? `first`,
          }),
        n
      );
    });
  }
  (React.useEffect(() => {
    let e = () => {
        document.hidden || S.current || l || ye().catch((e) => x(e.message));
      },
      t = setInterval(e, 2e4);
    return (
      window.addEventListener(`focus`, e),
      () => {
        (clearInterval(t), window.removeEventListener(`focus`, e));
      }
    );
  }, [l]),
    React.useEffect(() => {
      if (!ee) return;
      let e = setTimeout(() => x(``), 5500);
      return () => clearTimeout(e);
    }, [ee]));
  let Se = {
      d: t,
      p: r,
      fromHome: p,
      day: a,
      D: o,
      go: me,
      save: xe,
      run: be,
      M: x,
      prefs: ce,
      registerBack: _e,
      invoiceTask: d,
      openInvoice: (e) => {
        (r !== 6 &&
          (te.current = {
            page: r,
            selected: s,
            y: scrollY,
          }),
          me(6, {
            task: e,
          }));
      },
      open: he,
      create: D,
      back: ge,
      f: h[r],
      set: fe,
    },
    we = () => v(null),
    Te = l
      ? l.id
        ? `Изменить №` + l.id
        : `Новый заказ`
      : ue
        ? `Заказ №` + ue.id
        : se(r),
    Ee = r === 0 && !ue && !l,
    O = (e, t) => {
      let n = pageIcons[e];
      return (
        <button
          key={e}
          aria-label={se(e)}
          aria-current={r === e ? `page` : void 0}
          onClick={() => me(e)}
        >
          {React.createElement(n, {})}
          {t || se(e)}
        </button>
      );
    },
    et = [0, 3, 6],
    tt = l
      ? () => re.current?.()
      : ue
        ? ge
        : () => {
            let e = te.current;
            if (r === 6 && re.current) return re.current();
            if (!e) return me(0);
            (me(e.page),
              c(e.selected),
              requestAnimationFrame(() => scrollTo(0, e.y)));
          };
  return (
    <div className={`kitchen ` + (oe ? `admin` : `worker`)}>
      <div className={`rail`} inert={!!l}>
        <button className={`logo`} onClick={() => me(oe ? 13 : 0)}>
          <CakeSlice />
          {`KAVABANGA `}
          <i>{`Kitchen`}</i>
        </button>
        {oe && O(13)}
        {w.map((e) => O(e))}
        <button onClick={() => v(`menu`)}>
          <Ellipsis />
          {`Ещё`}
        </button>
      </div>
      <main className={`canvas`} data-density={ce.compact ? `compact` : void 0}>
        <div className={`mast`}>
          {!Ee && (
            <button
              className={`round`}
              disabled={y}
              aria-label={`Назад`}
              onClick={tt}
            >
              <ChevronLeft />
            </button>
          )}
          <div className={`headtext`}>
            <div className={`accountTitle`}>
              <span>
                {le}
                {` · `}
                {date(today())}
                {` · МСК`}
              </span>
              <h1>{Te}</h1>
            </div>
          </div>
          {!l && !ue && (
            <React.Fragment>
              {[0, 12].includes(r) && (
                <button
                  className={`round`}
                  aria-label={`Календарь заказов`}
                  onClick={() => me(1)}
                >
                  <CalendarDays />
                </button>
              )}
              {Ee && !oe && (
                <button
                  className={`round`}
                  aria-label={`Новые заказы`}
                  onClick={() => v(`news`)}
                >
                  <Bell />
                  {t.orderNotices.length || ``}
                </button>
              )}
              {r !== 13 && (
                <button
                  className={`round`}
                  aria-label={`Настроить раздел`}
                  onClick={() => v(`prefs`)}
                >
                  <Settings2 />
                </button>
              )}
            </React.Fragment>
          )}
        </div>
        <fieldset key={r} disabled={y}>
          {l ? (
            React.createElement(Builder, {
              ...Se,
              key: `edit` + ie.current,
              o: l,
              close: function () {
                (u(null),
                  requestAnimationFrame(() => window.scrollTo(0, ae.current)));
              },
            })
          ) : ue ? (
            <OrderDetail {...Se} o={ue} />
          ) : r === 13 ? (
            <Summary {...Se} />
          ) : h[r] ? (
            <Orders {...Se} />
          ) : (
            React.createElement(Workspace, {
              ...Se,
              key: r + `-` + p + `-` + JSON.stringify(t.views?.[r]),
            })
          )}
        </fieldset>
        {!l && oe && (
          <button className={`deskCreate`} onClick={() => D({})}>
            <Plus />
            {`Новый заказ`}
          </button>
        )}
      </main>
      {!l && (
        <div className={`dock`}>
          {O(0, `Заказы`)}
          {O(3, `План`)}
          {oe && (
            <button
              className={`create`}
              aria-label={`Новый заказ`}
              onClick={() => D({})}
            >
              <Plus />
            </button>
          )}
          {O(6, `Накладные`)}
          <button
            aria-current={et.includes(r) ? void 0 : `page`}
            onClick={() => v(`menu`)}
          >
            <Ellipsis />
            {`Ещё`}
          </button>
        </div>
      )}
      {_ === `prefs` && (
        <SectionSettings
          key={T}
          title={se(T)}
          props={{
            ...Se,
            p: T,
          }}
          msg={ee}
          busy={y}
          close={we}
          jump={(e) => {
            (me(e), v(`prefs`));
          }}
        />
      )}
      {_ === `menu` && (
        <Sheet title={`Ещё`} close={we}>
          <div className={`picker`}>
            {oe && O(13)}
            {w
              .filter((e) => !et.includes(e))
              .sort(
                (e, n) =>
                  Number(t.views[n]?.pinned !== false) -
                  Number(t.views[e]?.pinned !== false),
              )
              .map((e) => O(e))}
            <button
              onClick={async function () {
                if (!S.current) {
                  we();
                  try {
                    (await api(`logout`), saveCookKey(null), location.reload());
                  } catch (e) {
                    x(e.message);
                  }
                }
              }}
            >
              <LogOut />
              {`Выйти · `}
              {t.user.name}
            </button>
            <button
              onClick={() => {
                (we(),
                  be(async () => ({
                    message: `Данные обновлены`,
                  })));
              }}
            >
              <RefreshCw />
              {`Обновить`}
            </button>
            <button onClick={() => v(`shortcut`)}>
              <Smartphone />
              {`На главный экран`}
            </button>
          </div>
        </Sheet>
      )}
      {_ === `shortcut` && <Shortcut close={we} />}
      {_ === `news` && (
        <Sheet title={`Новые заказы`} close={we}>
          {t.orderNotices.length ? (
            <React.Fragment>
              <button
                onClick={() =>
                  xe(`readOrderNotices`, {
                    id: t.orderNotices[0].id,
                  })
                }
              >{`Отметить прочитанными`}</button>
              {t.orderNotices.map((e) => (
                <button
                  key={e.id}
                  className={`light`}
                  onClick={() => {
                    (we(), he(e.id));
                  }}
                >
                  {`№`}
                  {e.id}
                  {` · `}
                  {e.product}
                  {` · `}
                  {date(e.date)}
                </button>
              ))}
            </React.Fragment>
          ) : (
            <p>{`Нет непрочитанных заказов`}</p>
          )}
        </Sheet>
      )}
      {y && <div className={`busy`} role={`status`}>{`Обновляем…`}</div>}
      {ee && !_ && (
        <button className={`toast`} role={`alert`} onClick={() => x(``)}>
          {ee}
          {` ×`}
        </button>
      )}
    </div>
  );
}
ReactClient.createRoot(document.getElementById(`root`)).render(
  React.createElement(function () {
    let [e, t] = React.useState(null),
      [n, r] = React.useState([]),
      [i, a] = React.useState(true),
      [o, s] = React.useState(``),
      [c, l] = React.useState(false),
      u = React.useRef(false);
    return (
      React.useEffect(() => {
        let e = true;
        return (
          location.hash && history.replaceState(null, ``, location.pathname),
          (async function () {
            try {
              let n = await api(`state`);
              e && t(n);
            } catch (n) {
              if (n.status !== 401) throw n;
              let r = await savedCookKey();
              if (!r || !e) return;
              try {
                await api(`resumeCook`, {
                  key: r,
                });
                let n = await api(`state`);
                e && t(n);
              } catch (e) {
                if (e.status === 401) saveCookKey(null);
                else throw e;
              }
            }
          })()
            .catch((t) => {
              e && s(t.message);
            })
            .finally(() => {
              e && (a(false), window.Telegram?.WebApp?.ready?.());
            }),
          () => {
            e = false;
          }
        );
      }, []),
      e ? (
        <App initial={e} />
      ) : (
        <div className={`login`}>
          <section>
            <Logo />
            <h1>{`Вход в Kitchen`}</h1>
            <p>{`Войдите под своей учётной записью.`}</p>
            {o && <p role={`alert`}>{o}</p>}
            <form
              onSubmit={async function (e) {
                if ((e.preventDefault(), u.current || i)) return;
                let n = Object.fromEntries(new FormData(e.currentTarget));
                ((u.current = true), s(``), a(true));
                try {
                  let e = await api(`login`, {
                    ...n,
                    rememberDevice: !!remember(),
                  });
                  if (e.profiles) {
                    r(e.profiles);
                    return;
                  }
                  (e.deviceKey && saveCookKey(e.deviceKey),
                    t(await api(`state`)));
                } catch (e) {
                  s(e.message);
                } finally {
                  ((u.current = false), a(false));
                }
              }}
            >
              <label>
                {`Логин`}
                <input
                  autoComplete={`username`}
                  name={`login`}
                  required={true}
                  onChange={() => r([])}
                />
              </label>
              <label>
                {`Пароль`}
                <input
                  autoComplete={`current-password`}
                  name={`password`}
                  type={`password`}
                  required={true}
                  onChange={() => r([])}
                />
              </label>
              {n.length > 0 && (
                <label>
                  {`Кто сегодня работает?`}
                  <select name={`profile`} defaultValue={``} required={true}>
                    <option value={``}>{`Выберите своё имя`}</option>
                    {n.map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button type={`submit`} disabled={i}>{`Войти`}</button>
            </form>
            <button className={`light shortcutLogin`} onClick={() => l(true)}>
              <Smartphone />
              {` На главный экран`}
            </button>
          </section>
          {c && <Shortcut close={() => l(false)} />}
        </div>
      )
    );
  }, {}),
);
