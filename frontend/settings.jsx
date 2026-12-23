import { Defaults } from "./invoice-editor.jsx";
import { CafeBroadcast } from "./cafe-broadcast.jsx";
import * as React from "react";
import { compressImage, Gallery, CatalogPhoto } from "./media.jsx";
import { viewFields } from "./preferences.jsx";
import { Sheet } from "./sheet.jsx";
import { rub, values, Field, api } from "./shared.jsx";
var units = [`кг`, `г`, `шт`, `л`, `мл`],
  catalogLabels = {
    Продукт: `Вес одной штуки, кг`,
    Полуфабрикат: `Минимальный остаток`,
    Сырьё: `Минимальный остаток`,
  },
  catalogUnits = {
    Продукт: `шт`,
    Компонент: `шт`,
    Точка: `шт`,
    Канал: `шт`,
  };
function CatalogForm({ kind: kind, item: item, save: save, M: showMessage }) {
  let amountLabel = catalogLabels[kind],
    [photo, setPhoto] = React.useState(null),
    [preview, setPreview] = React.useState(null),
    [saving, setSaving] = React.useState(false);
  return (
    React.useEffect(() => {
      if (!photo) {
        setPreview(null);
        return;
      }
      let e = URL.createObjectURL(photo);
      return (setPreview(e), () => URL.revokeObjectURL(e));
    }, [photo]),
    (
      <form
        className={`panelFields`}
        onSubmit={async (i) => {
          if ((i.preventDefault(), saving)) return;
          setSaving(true);
          let s = i.currentTarget,
            c = item || {
              kind: kind,
              unit: catalogUnits[kind] || `кг`,
              amount: 0,
            },
            d = values(i);
          try {
            (photo && (d.data = await compressImage(photo)),
              (await save(`catalog`, {
                ...c,
                ...d,
              })) && (s.reset(), setPhoto(null)));
          } catch (e) {
            showMessage(e.message);
          } finally {
            setSaving(false);
          }
        }}
      >
        <Field
          l={`Название`}
          name={`name`}
          defaultValue={item?.name}
          required={true}
        />
        {!item && ![`Канал`, `Точка`, `Продукт`].includes(kind) && (
          <Field
            l={`Единица учёта`}
            name={`unit`}
            opts={units}
            defaultValue={catalogUnits[kind] || `кг`}
          />
        )}
        {amountLabel && (
          <Field
            l={amountLabel}
            name={`amount`}
            type={`number`}
            step={`.001`}
            min={kind === `Продукт` ? `.001` : `0`}
            defaultValue={item?.amount ?? (kind === `Продукт` ? `` : 0)}
            required={true}
          />
        )}
        {kind === `Продукт` && (
          <div>
            <Field
              l="Цена за штуку, ₽"
              name="sale_price"
              type="number"
              step="0.01"
              min="0.01"
              max="10000000"
              placeholder="Указывать при заказе"
              defaultValue={item?.sale_price ?? ""}
            />
            {preview ? (
              <Gallery
                entries={[
                  {
                    src: preview,
                    kind: `Новое фото изделия`,
                  },
                ]}
              />
            ) : (
              <CatalogPhoto photo={item?.photo} />
            )}
            <Field
              l={item?.photo ? `Заменить фото изделия` : `Фото изделия`}
              type={`file`}
              accept={`image/*`}
              disabled={saving}
              onChange={(e) => setPhoto(e.target.files[0] ?? null)}
            />
          </div>
        )}
        <div className={`row`}>
          <button disabled={saving}>
            {saving ? `Сохраняем…` : item ? `Сохранить` : `Добавить`}
          </button>
          {item && (
            <button
              type={`button`}
              className={`light`}
              onClick={() =>
                save(`catalog`, {
                  ...item,
                  active: !item.active,
                })
              }
            >
              {item.active ? `В архив` : `Вернуть`}
            </button>
          )}
          {item?.photo && (
            <button
              type={`button`}
              className={`light`}
              onClick={() =>
                confirm(`Убрать фото изделия из каталога и заказов?`) &&
                save(`catalog`, {
                  ...item,
                  data: null,
                })
              }
            >{`Убрать фото`}</button>
          )}
        </div>
      </form>
    )
  );
}
function CatalogSettings({
  d: data,
  save: save,
  sections: sections,
  M: showMessage,
}) {
  let [kind, setKind] = React.useState(sections[0][0]),
    [search, setSearch] = React.useState(``),
    [archived, setArchived] = React.useState(false),
    description = sections.find(([e]) => e === kind)[2],
    entries = data.catalog.filter((e) => e.kind === kind),
    filtered = entries.filter(
      (e) =>
        e.active !== archived &&
        e.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
  return (
    <React.Fragment>
      {sections.length > 1 && (
        <div
          className={`catalogChoices`}
          role={`group`}
          aria-label={`Справочники раздела`}
        >
          {sections.map(([e, t]) => (
            <button
              key={e}
              type={`button`}
              aria-pressed={e === kind}
              className={e === kind ? `` : `light`}
              onClick={() => {
                (setKind(e), setSearch(``), setArchived(false));
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <p>{description}</p>
      <details
        key={kind}
        className={`catalogAdd`}
        open={entries.length === 0 || void 0}
      >
        <summary>{`Добавить позицию`}</summary>
        <CatalogForm kind={kind} save={save} M={showMessage} />
      </details>
      <div className={`panelFields`}>
        <Field
          l={`Найти позицию`}
          type={`search`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {entries.some((e) => !e.active) && (
          <label className={`viewToggle`}>
            <span>{`Показать архив`}</span>
            <input
              type={`checkbox`}
              checked={archived}
              onChange={(e) => setArchived(e.target.checked)}
            />
          </label>
        )}
      </div>
      {!filtered.length && <p>{`Позиции не найдены.`}</p>}
      {filtered.map((e) => (
        <details key={e.id}>
          <summary>
            {e.name}
            {e.sale_price != null && " · " + rub(e.sale_price)}
            {e.unit && ![`Точка`, `Канал`].includes(e.kind)
              ? ` · ` + e.unit
              : ``}
          </summary>
          <CatalogForm
            key={JSON.stringify([e.name, e.amount, e.sale_price])}
            kind={kind}
            item={e}
            save={save}
            M={showMessage}
          />
        </details>
      ))}
    </React.Fragment>
  );
}
function BonusSettings({ d: e, save: t }) {
  return (
    <React.Fragment>
      <p>{`1 бонус = 1 ₽. Начисление 10% после полной оплаты заказа.`}</p>
      <form
        className={`panelFields`}
        onSubmit={(e) => {
          e.preventDefault();
          let n = values(e);
          t(`settings`, {
            ...n,
            days: n.days || null,
            rate: 1,
          });
        }}
      >
        <Field
          l={`Напоминать о дне рождения за, дней`}
          name={`days`}
          type={`number`}
          defaultValue={e.settings.days ?? ``}
          min={0}
          max={365}
        />
        <Field
          l={`Лимит для расчёта оплаты бонусами, %`}
          name={`cap`}
          type={`number`}
          defaultValue={e.settings.cap ?? ``}
          min={`.01`}
          max={`100`}
          step={`.01`}
        />
        <p>{`Лимит используется для расчёта суммы. Оплата заказа бонусами пока отключена.`}</p>
        <button>{`Сохранить правила`}</button>
      </form>
    </React.Fragment>
  );
}
function TelegramSettings({ d: e, day: t, save: n, M: r, ordersOnly: i }) {
  let a = e.telegramDelivery;
  return (
    <div>
      <h3>{i ? `Уведомления о заказах` : `Отчёт и уведомления Telegram`}</h3>
      <form
        className={`row`}
        onSubmit={(e) => {
          e.preventDefault();
          let { chat: t, tasks: r, plans: o, orders: s } = values(e);
          n(`telegramConfig`, {
            chat: t,
            tasks: i ? (a?.tasks ?? false) : !!r,
            plans: i ? (a?.plans ?? true) : !!o,
            orders: !!s,
          });
        }}
      >
        <Field
          name={`chat`}
          l={`ID рабочего чата или личного диалога с ботом`}
          defaultValue={a?.chat}
          inputMode={`text`}
        />
        {!i && (
          <React.Fragment>
            <label className={`productionCheck`}>
              <input
                name={`tasks`}
                type={`checkbox`}
                defaultChecked={a?.tasks}
              />
              {`Каждая задача`}
            </label>
            <label className={`productionCheck`}>
              <input
                name={`plans`}
                type={`checkbox`}
                defaultChecked={a?.plans ?? true}
              />
              {`Весь план выполнен`}
            </label>
          </React.Fragment>
        )}
        <label className={`productionCheck`}>
          <input
            name={`orders`}
            type={`checkbox`}
            defaultChecked={a?.orders ?? true}
          />
          {`Новый заказ в цехе`}
        </label>
        <button>{`Сохранить настройки`}</button>
      </form>
      <p>
        {e.telegramRunning
          ? a?.chat
            ? `Бот и рабочий чат настроены`
            : `Укажите ID рабочего чата`
          : a?.chat
            ? `Рабочий чат сохранён. Уведомления ждут подключения токена бота на сервере.`
            : `Для отправки укажите ID рабочего чата и подключите токен бота на сервере.`}
      </p>
      {!i && (
        <div className={`row`}>
          <button
            className={`light`}
            onClick={async () => {
              try {
                let { text: e } = await api(`reportCopy`, {
                  day: t,
                });
                (await navigator.clipboard.writeText(e), r(`Отчёт скопирован`));
              } catch (e) {
                r(e.message);
              }
            }}
          >{`Копировать отчёт`}</button>
          <button
            disabled={!e.telegramRunning || !a?.chat}
            onClick={() => {
              confirm(`Отправить отчёт за выбранную дату?`) &&
                n(`reportSend`, {
                  day: t,
                });
            }}
          >{`Отправить отчёт`}</button>
        </div>
      )}
      {e.telegramQueue
        .filter((e) => !i || e.event.startsWith(`order:`))
        .map((e) => (
          <p key={e.event}>
            {e.event.startsWith(`plan:`)
              ? `План`
              : e.event.startsWith(`task:`)
                ? `Задача`
                : e.event.startsWith(`order:`)
                  ? `Новый заказ`
                  : `Отчёт вручную`}
            {` `}
            {`·`}
            {` `}
            {
              {
                sent: `Доставлено`,
                queued: `В очереди`,
                sending: `Отправляется`,
                failed: `Не доставлено`,
                unknown: `Доставка не подтверждена`,
              }[e.status]
            }
            {e.last_error && ` · ` + e.last_error}
          </p>
        ))}
    </div>
  );
}
var sectionCatalogs = {
  0: [
    [`Начинка`, `Начинки тортов`, `Выбор начинки в конструкторе торта.`],
    [
      `Продукт`,
      `Изделия на продажу`,
      `Например, капкейки или эклеры. Вес одной штуки подставляется в заказ.`,
    ],
    [`Точка`, `Точки выдачи`, `Где гость заберёт заказ.`],
    [
      `Канал`,
      `Источники заказа`,
      `Откуда пришёл заказ. Например, Telegram, звонок или кофейня.`,
    ],
  ],
  5: [
    [
      `Полуфабрикат`,
      `Заготовки цеха`,
      `То, что готовите сами. Минимальный остаток используется для предложений в плане.`,
    ],
    [
      `Сырьё`,
      `Ингредиенты на складе`,
      `То, что закупаете и учитываете по остатку. Например, шоколад или мука.`,
    ],
  ],
  6: [
    [
      `Компонент`,
      `Дополнительные позиции`,
      `Например, подложки или коробки. Эти позиции доступны в накладной.`,
    ],
  ],
};
function SectionSettings({
  title: e,
  close: t,
  jump: n,
  busy: r,
  msg: i,
  props: a,
}) {
  let { p: o, d: s, save: c, prefs: l } = a,
    [u, d] = React.useState(`Вид`),
    f = s.user.admin ? sectionCatalogs[o] : void 0,
    p = [`Вид`];
  (s.user.admin && o === 6 && p.push("Реквизиты"),
    f && p.push(`Справочник`),
    s.user.admin && [0, 3].includes(o) && p.push(`Telegram`),
    s.user.admin && o === 8 && p.push(`Бонусная программа`));
  let m = viewFields(o, s.user.admin);
  return (
    <Sheet title={`Настройки · ` + e} close={t}>
      {p.length > 1 && (
        <div
          className={`panelTabs`}
          role={`group`}
          aria-label={`Настройки раздела`}
        >
          {p.map((e) => (
            <button
              key={e}
              type={`button`}
              className={u === e ? `` : `light`}
              aria-pressed={u === e}
              onClick={() => d(e)}
            >
              {e}
            </button>
          ))}
        </div>
      )}
      {i && (
        <p className={`panelNotice`} role={`status`}>
          {i}
        </p>
      )}
      <fieldset disabled={r}>
        {u === `Вид` ? (
          <form
            key={JSON.stringify(l)}
            onSubmit={(e) => {
              e.preventDefault();
              let t = values(e),
                n = Object.fromEntries(
                  Object.entries(m).map(([e, n]) => [
                    e,
                    n.options ? t[e] : !!t[e],
                  ]),
                );
              c(`viewPreferences`, {
                page: o,
                options: n,
              });
            }}
          >
            <p>{`Ваш вид раздела. Сохраняется для этой учётной записи.`}</p>
            <div className={`panelFields`}>
              {Object.entries(m).map(([e, t]) =>
                t.options ? (
                  <Field
                    key={e}
                    l={t.label}
                    name={e}
                    opts={t.options}
                    defaultValue={l[e]}
                  />
                ) : (
                  <label key={e} className={`viewToggle`}>
                    <span>{t.label}</span>
                    <input type={`checkbox`} name={e} defaultChecked={l[e]} />
                  </label>
                ),
              )}
            </div>
            <div className={`row`}>
              <button type={`submit`}>{`Сохранить вид`}</button>
              <button
                type={`button`}
                className={`light`}
                onClick={async (e) => {
                  let t = e.currentTarget.form;
                  (await c(`viewPreferences`, {
                    page: o,
                    options: {},
                  })) && t.reset();
                }}
              >{`Сбросить вид`}</button>
            </div>
          </form>
        ) : u === "Реквизиты" ? (
          <Defaults d={s} save={c} />
        ) : u === `Справочник` ? (
          <React.Fragment>
            <CatalogSettings d={s} save={c} sections={f} M={a.M} />
            {o === 6 && (
              <div className={`panelLinks`}>
                <p>{`Начинки, изделия, заготовки и ингредиенты тоже доступны в накладной.`}</p>
                <button
                  className={`light`}
                  type={`button`}
                  onClick={() => n(0)}
                >{`Настроить начинки и изделия`}</button>
                <button
                  className={`light`}
                  type={`button`}
                  onClick={() => n(5)}
                >{`Настроить позиции склада`}</button>
              </div>
            )}
          </React.Fragment>
        ) : u === `Telegram` ? (
          <>
            <TelegramSettings {...a} ordersOnly={o === 0} />
            {o === 0 && <CafeBroadcast {...a} />}
          </>
        ) : (
          <BonusSettings {...a} />
        )}
      </fieldset>
    </Sheet>
  );
}
export { SectionSettings };
