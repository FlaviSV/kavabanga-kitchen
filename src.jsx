import React, {
  useState as S,
  useEffect as E,
  useCallback,
  useRef,
} from "react";
import { createRoot } from "react-dom/client";
import {
  CakeSlice,
  CalendarDays,
  CalendarClock,
  ListChecks,
  ChartColumn,
  Boxes,
  ReceiptText,
  Settings,
  Users,
  LogOut,
  RefreshCw,
  Plus,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Ellipsis,
  Smartphone,
  Bell,
} from "lucide-react";
import "./style.css";
import { Orders } from "./sales.jsx";
import { Guests } from "./guest-ui.jsx";
import { Production, Stock, Invoices, Stats, Setup } from "./work.jsx";
import { SidePanel, ViewSettings } from "./view-settings.jsx";
import { menuPages, viewSettings } from "./interface.js";
import {
  HomeShortcut,
  hasDeviceStorage,
  savedCookKey,
  storeCookKey,
} from "./mini-app.jsx";
export const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow" }).format(
    new Date(),
  );
export const date = (x) => (x ? x.split("-").reverse().join(".") : "—"),
  stamp = (x) =>
    x
      ? new Date(x).toLocaleString("ru", {
          timeZone: "Europe/Moscow",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "—";
export const rub = (x) => Number(x).toLocaleString("ru") + " ₽",
  values = (e) => Object.fromEntries(new FormData(e.currentTarget));
export function useSectionBack(register, active, label, action) {
  const latest = useRef(action);
  latest.current = action;
  E(
    () => (active ? register(label, () => latest.current()) : undefined),
    [register, active, label],
  );
}
export function F({ l, opts, children, ...p }) {
  return (
    <label>
      {l}
      {opts ? (
        <select {...p}>
          {opts.map((o) =>
            Array.isArray(o) ? (
              <option key={o[0]} value={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
      ) : (
        children || <input {...p} />
      )}
    </label>
  );
}
export function Box({ title, children }) {
  return (
    <section>
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}
export function Empty() {
  return <p className="empty">Здесь пока нет записей</p>;
}
export async function file(f) {
  if (!f || f.size > 8388608) throw Error("Файл до 8 МБ");
  return new Promise((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.split(",")[1]);
    r.onerror = no;
    r.readAsDataURL(f);
  });
}
export { Media } from "./gallery.jsx";
import { KitchenOrders } from "./order-ui.jsx";
export async function api(a, b = {}) {
  const res = await fetch("/api/" + a, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Kitchen": "1" },
    body: JSON.stringify(b),
  });
  if (res.status === 401 && !["state", "resumeCook"].includes(a))
    location.reload();
  if (!res.ok)
    throw Object.assign(Error((await res.json()).error), {
      status: res.status,
    });
  return a === "export" ? res.blob() : res.json();
}
import { ProfitLoss } from "./finance-ui.jsx";
import { CakeRegister } from "./cake-register.jsx";
const pages = [
  "Заказы",
  "Календарь",
  "График",
  "План",
  "Аналитика",
  "Склад",
  "Накладные",
  "Команда и доступ",
  "Гости и бонусы",
  "Мой график",
  "Отчёт о прибылях и убытках",
  "Реестр тортов",
];
const icons = [
  CakeSlice,
  CalendarDays,
  CalendarClock,
  ListChecks,
  ChartColumn,
  Boxes,
  ReceiptText,
  Settings,
  Users,
  Clock3,
  ChartColumn,
  CakeSlice,
];
function App() {
  const [invoiceTask, openInvoice] = S(null);
  const [profiles, Profiles] = S([]);
  const [settings, showSettings] = S(false);
  const [menuPanel, showMenu] = S("");
  const [sectionBack, setSectionBack] = S(null);
  const [shortcut, showShortcut] = S(false);
  const [notices, showNotices] = S(false);
  const [d, set] = S(),
    [p, go] = S(0),
    [day, D] = S(today()),
    [msg, M] = S(""),
    [busy, B] = S(false),
    [checked, C] = S(false);
  async function refresh() {
    let data = await api("state");
    set(data);
    if (!d) go(0);
  }
  async function run(fn) {
    if (busy) return;
    B(true);
    M("");
    try {
      let r = await fn();
      if (r?.profiles) {
        Profiles(r.profiles);
        return;
      }
      await refresh();
      if (r?.message) M(r.message);
      return r ?? true;
    } catch (e) {
      M(e.message);
      return false;
    } finally {
      B(false);
    }
  }
  E(() => {
    (async () => {
      try {
        if (location.hash) history.replaceState(null, "", location.pathname);
        await refresh();
      } catch (error) {
        if (error.status === 401) {
          const key = await savedCookKey();
          if (key) {
            try {
              await api("resumeCook", { key });
              await refresh();
            } catch (resumeError) {
              if (resumeError.status === 401) storeCookKey(null);
              else M(resumeError.message);
            }
          }
        } else M(error.message);
      } finally {
        C(true);
        window.Telegram?.WebApp?.ready?.();
      }
    })();
  }, []);
  E(() => {
    if (
      !d ||
      busy ||
      !(d.user.admin ? [0, 3, 6, 11] : [0, 1, 3, 5, 6, 9]).includes(p)
    )
      return;
    let active = true;
    const update = async () => {
      if (document.hidden) return;
      try {
        const next = await api("state");
        if (active) set(next);
      } catch (e) {
        if (active && e.status === 401) {
          set(undefined);
          go(0);
          showSettings(false);
          showMenu("");
        } else if (active) M("Не удалось обновить данные");
      }
    };
    update();
    const timer = setInterval(update, 20000);
    window.addEventListener("focus", update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", update);
    };
  }, [p, d?.user.id, busy]);
  const save = (a, b) => run(() => api(a, b));
  const registerBack = useCallback(
    (label, action) => {
      const step = { page: p, label, action };
      setSectionBack(step);
      return () =>
        setSectionBack((current) => (current === step ? null : current));
    },
    [p],
  );
  const back = sectionBack?.page === p ? sectionBack : null;
  const prefs = viewSettings(p, d?.user.admin, d?.views?.[p]);
  const props = {
    d,
    p,
    go,
    day,
    D,
    save,
    run,
    M,
    prefs,
    registerBack,
    invoiceTask,
    openInvoice: (task) => {
      openInvoice(task);
      go(6);
    },
  };
  const title = (i) =>
    i === 0 && !d?.user.admin
      ? "Торты и изделия"
      : i === 3 && !d?.user.admin
        ? "Мой план"
        : pages[i];
  const menu = d ? menuPages(d.user.admin) : [];
  const pinned = menu.filter((i) => d.views?.[i]?.pinned !== false);
  const unpinned = menu.filter((i) => !pinned.includes(i));
  const selectPage = (i, configure = false) => {
    go(i);
    M("");
    showMenu("");
    showSettings(configure);
  };
  const pageButton = (i) => {
    const Icon = icons[i];
    return (
      <button
        key={i}
        className={p === i ? "active" : ""}
        aria-current={p === i ? "page" : undefined}
        onClick={() => selectPage(i)}
      >
        <Icon /> {title(i)}
      </button>
    );
  };
  return (
    <>
      {msg && !settings && (
        <button className="toast" onClick={() => M("")}>
          {msg} ×
        </button>
      )}
      {busy && <div className="loading">Сохраняем…</div>}
      {!d ? (
        <div className="login">
          <section>
            <Brand />
            <h1>Вход в Kitchen</h1>
            <p>Вход по логину и паролю с любого устройства</p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const credentials = values(e);
                run(async () => {
                  const result = await api("login", {
                    ...credentials,
                    rememberDevice: hasDeviceStorage(),
                  });
                  if (result.deviceKey) storeCookKey(result.deviceKey);
                  return result;
                });
              }}
            >
              <F
                l="Логин"
                name="login"
                autoComplete="username"
                required
                onChange={() => Profiles([])}
              />
              <F
                l="Пароль"
                name="password"
                autoComplete="current-password"
                type="password"
                required
                onChange={() => Profiles([])}
              />
              {profiles.length > 0 && (
                <F
                  l="Кто сегодня работает?"
                  name="profile"
                  opts={[
                    ["", "Выберите своё имя"],
                    ...profiles.map((u) => [u.id, u.name]),
                  ]}
                  required
                />
              )}
              <button disabled={!checked || busy}>Войти</button>
            </form>
            <button
              type="button"
              className="light shortcutLogin"
              onClick={() => showShortcut(true)}
            >
              <Smartphone /> На главный экран
            </button>
          </section>
        </div>
      ) : (
        <>
          <aside>
            <Brand />
            <nav>
              {pinned.map(pageButton)}
              {unpinned.length > 0 && (
                <button
                  className={unpinned.includes(p) ? "active" : ""}
                  aria-haspopup="dialog"
                  onClick={() => showMenu("more")}
                >
                  <Ellipsis /> Ещё
                </button>
              )}
            </nav>
            <button
              onClick={async () => {
                await api("logout");
                storeCookKey(null);
                location.reload();
              }}
            >
              <LogOut />
              {d.user.name} · Выйти
            </button>
          </aside>
          <main data-density={prefs.compact ? "compact" : undefined}>
            <header className={back ? "pageHeaderNested" : undefined}>
              <div className="pageHeading">
                <button
                  type="button"
                  className="light iconButton"
                  aria-label={back?.label ?? "В меню"}
                  title={back?.label ?? "В меню"}
                  aria-haspopup={back ? undefined : "dialog"}
                  disabled={Boolean(back && busy)}
                  onClick={back ? back.action : () => showMenu("main")}
                >
                  <ChevronLeft />
                </button>
                <div>
                  <small>
                    {d.user.name} / {date(today())} · МСК
                  </small>
                  <h1>{title(p)}</h1>
                </div>
              </div>
              <div className="headerActions">
                {!d.user.admin && (
                  <button
                    type="button"
                    className="light iconButton orderBell"
                    aria-label={
                      "Новые заказы" +
                      (d.orderNotices.length
                        ? " · " + d.orderNotices[0].count
                        : "")
                    }
                    title="Новые заказы"
                    onClick={() => showNotices(true)}
                  >
                    <Bell />
                    {d.orderNotices.length > 0 && (
                      <span>{d.orderNotices[0].count}</span>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="light iconButton"
                  aria-label="На главный экран"
                  title="На главный экран"
                  onClick={() => showShortcut(true)}
                >
                  <Smartphone />
                </button>
                <button
                  className="light iconButton"
                  onClick={() => run(async () => {})}
                  aria-label="Обновить"
                  title="Обновить"
                >
                  <RefreshCw />
                </button>
                <button
                  className="light iconButton"
                  onClick={() => {
                    M("");
                    showSettings(true);
                  }}
                  aria-haspopup="dialog"
                  aria-label="Настроить раздел"
                  title="Настроить раздел"
                >
                  <Settings />
                </button>
              </div>
            </header>
            <fieldset disabled={busy} key={p}>
              {[1, 2, 3, 9].includes(p) && !(d.user.admin && p === 3) && (
                <div className="row">
                  <input
                    type="date"
                    value={day}
                    onChange={(e) => D(e.target.value || today())}
                  />
                  <button className="light" onClick={() => D(today())}>
                    Сегодня
                  </button>
                </div>
              )}
              {[1, 2, 9].includes(p) && <Calendar {...props} />}
              {[0, 1].includes(p) && !d.user.admin ? (
                <KitchenOrders {...props} />
              ) : [0, 1].includes(p) ? (
                <Orders {...props} />
              ) : p === 8 ? (
                <Guests {...props} />
              ) : p === 5 ? (
                <Stock {...props} />
              ) : p === 6 ? (
                <Invoices {...props} />
              ) : p === 10 ? (
                <ProfitLoss {...props} />
              ) : p === 11 && d.user.admin ? (
                <CakeRegister {...props} />
              ) : p === 4 ? (
                <Stats {...props} />
              ) : p === 7 ? (
                <Setup {...props} />
              ) : (
                <Production {...props} />
              )}
            </fieldset>
          </main>
          {settings && (
            <ViewSettings
              key={p}
              title={title(p)}
              props={props}
              msg={msg}
              busy={busy}
              jump={(i) => selectPage(i, true)}
              close={() => {
                showSettings(false);
                M("");
              }}
            />
          )}
          {menuPanel && (
            <SidePanel
              title={menuPanel === "main" ? "Меню Kitchen" : "Другие разделы"}
              close={() => showMenu("")}
            >
              <div className="morePages">
                {(menuPanel === "main" ? menu : unpinned).map(pageButton)}
              </div>
            </SidePanel>
          )}
          {notices && !d.user.admin && (
            <SidePanel title="Новые заказы" close={() => showNotices(false)}>
              {d.orderNotices.length ? (
                <>
                  <button
                    type="button"
                    className="light"
                    onClick={() =>
                      save("readOrderNotices", { id: d.orderNotices[0].id })
                    }
                  >
                    Отметить прочитанными
                  </button>
                  {d.orderNotices.map((order) => (
                    <article key={order.id} className="compactOrder">
                      <strong>
                        №{order.id} · {order.product}
                      </strong>
                      <p>
                        {date(order.date)} · {order.place}
                      </p>
                      <button
                        type="button"
                        className="light"
                        onClick={() => {
                          D(order.date);
                          selectPage(1);
                          showNotices(false);
                        }}
                      >
                        К выдаче за этот день
                      </button>
                    </article>
                  ))}
                </>
              ) : (
                <p>Новых заказов нет.</p>
              )}
            </SidePanel>
          )}
        </>
      )}
      {shortcut && <HomeShortcut close={() => showShortcut(false)} />}
    </>
  );
}
function Brand() {
  return (
    <div className="brand">
      <CakeSlice />
      KAVABANGA <em>Kitchen</em>
    </div>
  );
}
export function Calendar({ d, p, day, D, prefs }) {
  const [y, m] = day.split("-").map(Number),
    first = new Date(y, m - 1, 1);
  function change(n) {
    const dt = new Date(y, m - 1 + n, 1);
    D(dt.toLocaleDateString("sv-SE"));
  }
  return (
    <Box>
      <div className="row">
        <button className="light" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <b>
          {first.toLocaleDateString("ru", { month: "long", year: "numeric" })}
        </b>
        <button className="light" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
      <div className="calendar">
        {"Пн Вт Ср Чт Пт Сб Вс".split(" ").map((x) => (
          <small key={x}>{x}</small>
        ))}
        {Array.from({ length: (first.getDay() + 6) % 7 }, (_, i) => (
          <span key={"e" + i} />
        ))}
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
          const x = day.slice(0, 8) + String(i + 1).padStart(2, "0"),
            rows = (
              p === 2
                ? d.shifts
                : p === 9
                  ? d.schedule
                  : d.orders || d.calendar || []
            ).filter((r) => r.date === x),
            color =
              p === 9
                ? rows.some((shift) => shift.uid === d.user.id)
                  ? "green"
                  : ""
                : p !== 2
                  ? ""
                  : rows.length > 1
                    ? "purple"
                    : rows.length
                      ? /^Сергей( |$)/i.test(
                          d.users.find((u) => u.id === rows[0].uid)?.name,
                        )
                        ? "blue"
                        : /^Регина( |$)/i.test(
                              d.users.find((u) => u.id === rows[0].uid)?.name,
                            )
                          ? "pink"
                          : "green"
                      : "";
          return (
            <button
              className={color + (x === day ? " chosen" : "")}
              key={i}
              aria-current={x === day ? "date" : undefined}
              aria-label={
                p === 9 && rows.length
                  ? date(x) +
                    " · сотрудников " +
                    rows.length +
                    (rows.some((shift) => shift.uid === d.user.id)
                      ? " · ваша смена"
                      : "")
                  : date(x)
              }
              onClick={() => D(x)}
            >
              {i + 1}
              {rows.length > 0 && (
                <b>
                  {p === 2 || p === 9
                    ? rows.length
                    : rows.reduce((n, o) => n + o.items.length, 0)}
                </b>
              )}
              {p === 1 && prefs?.captions !== false && rows.length > 0 && (
                <span className="dayCaption">
                  {rows.flatMap((o) => o.items.map((i) => i.title)).join(" · ")}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {p === 2 && <p>🔵 Сергей　🩷 Регина　🟣 Вместе</p>}
      {p === 9 && <p>Зелёным отмечены ваши смены.</p>}
    </Box>
  );
}
createRoot(document.getElementById("root")).render(<App />);
