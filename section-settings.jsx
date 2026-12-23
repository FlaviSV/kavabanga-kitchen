import React, { useState } from "react";
import { F, api, file, values } from "./src.jsx";
import { CatalogPhoto } from "./gallery.jsx";

const units = ["кг", "г", "шт", "л", "мл"];
const amountLabels = {
  Продукт: "Вес одной штуки, кг",
  Полуфабрикат: "Минимальный остаток",
  Сырьё: "Минимальный остаток",
};
const defaults = { Продукт: "шт", Компонент: "шт", Точка: "шт", Канал: "шт" };

function CatalogForm({ kind, item, save, M }) {
  const amountLabel = amountLabels[kind];
  const [picked, pick] = useState(null);
  return (
    <form
      className="panelFields"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const base = item || { kind, unit: defaults[kind] || "кг", amount: 0 };
        const fields = values(event);
        try {
          if (picked) fields.data = await file(picked);
          if (await save("catalog", { ...base, ...fields })) {
            form.reset();
            pick(null);
          }
        } catch (e) {
          M(e.message);
        }
      }}
    >
      <F l="Название" name="name" defaultValue={item?.name} required />
      {!item && !["Канал", "Точка", "Продукт"].includes(kind) && (
        <F
          l="Единица учёта"
          name="unit"
          opts={units}
          defaultValue={defaults[kind] || "кг"}
        />
      )}
      {amountLabel && (
        <F
          l={amountLabel}
          name="amount"
          type="number"
          step=".001"
          min={kind === "Продукт" ? ".001" : "0"}
          defaultValue={item?.amount ?? (kind === "Продукт" ? "" : 0)}
          required
        />
      )}
      {kind === "Продукт" && (
        <div>
          <CatalogPhoto photo={item?.photo} />
          <F
            l={item?.photo ? "Заменить фото изделия" : "Фото изделия"}
            type="file"
            accept="image/jpeg,image/png"
            onChange={(event) => pick(event.target.files[0] ?? null)}
          />
        </div>
      )}
      <div className="row">
        <button>{item ? "Сохранить" : "Добавить"}</button>
        {item && (
          <button
            type="button"
            className="light"
            onClick={() => save("catalog", { ...item, active: !item.active })}
          >
            {item.active ? "В архив" : "Вернуть"}
          </button>
        )}
        {item?.photo && (
          <button
            type="button"
            className="light"
            onClick={() =>
              confirm("Убрать фото изделия из каталога и заказов?") &&
              save("catalog", { ...item, data: null })
            }
          >
            Убрать фото
          </button>
        )}
      </div>
    </form>
  );
}

export function CatalogSettings({ d, save, sections, M }) {
  const [picked, pick] = useState(sections[0][0]);
  const [query, search] = useState("");
  const [archived, showArchived] = useState(false);
  const description = sections.find(([kind]) => kind === picked)[2];
  const rows = d.catalog.filter((item) => item.kind === picked);
  const shown = rows.filter(
    (item) =>
      item.active !== archived &&
      item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <>
      {sections.length > 1 && (
        <div
          className="catalogChoices"
          role="group"
          aria-label="Справочники раздела"
        >
          {sections.map(([kind, label]) => (
            <button
              type="button"
              key={kind}
              aria-pressed={kind === picked}
              className={kind === picked ? "" : "light"}
              onClick={() => {
                pick(kind);
                search("");
                showArchived(false);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <p>{description}</p>
      <details
        className="catalogAdd"
        key={picked}
        open={rows.length === 0 || undefined}
      >
        <summary>Добавить позицию</summary>
        <CatalogForm kind={picked} save={save} M={M} />
      </details>
      <div className="panelFields">
        <F
          l="Найти позицию"
          type="search"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        {rows.some((item) => !item.active) && (
          <label className="viewToggle">
            <span>Показать архив</span>
            <input
              type="checkbox"
              checked={archived}
              onChange={(e) => showArchived(e.target.checked)}
            />
          </label>
        )}
      </div>
      {!shown.length && <p>Позиции не найдены.</p>}
      {shown.map((item) => (
        <details key={item.id}>
          <summary>
            {item.name}
            {item.unit && !["Точка", "Канал"].includes(item.kind)
              ? " · " + item.unit
              : ""}
          </summary>
          <CatalogForm
            key={item.name + item.amount}
            kind={picked}
            item={item}
            save={save}
            M={M}
          />
        </details>
      ))}
    </>
  );
}

export function BonusSettings({ d, save }) {
  return (
    <>
      <p>1 бонус = 1 ₽. Начисление 10% после полной оплаты заказа.</p>
      <form
        className="panelFields"
        onSubmit={(event) => {
          event.preventDefault();
          const data = values(event);
          save("settings", { ...data, days: data.days || null, rate: 1 });
        }}
      >
        <F
          l="Напоминать о дне рождения за, дней"
          name="days"
          type="number"
          defaultValue={d.settings.days ?? ""}
          min={0}
          max={365}
        />
        <F
          l="Лимит для расчёта оплаты бонусами, %"
          name="cap"
          type="number"
          defaultValue={d.settings.cap ?? ""}
          min=".01"
          max="100"
          step=".01"
        />
        <p>
          Лимит используется для расчёта суммы. Оплата заказа бонусами пока
          отключена.
        </p>
        <button>Сохранить правила</button>
      </form>
    </>
  );
}

export function DeliveryPanel({ d, day, save, M, ordersOnly }) {
  const config = d.telegramDelivery;
  return (
    <div>
      <h3>
        {ordersOnly ? "Уведомления о заказах" : "Отчёт и уведомления Telegram"}
      </h3>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          const { chat, tasks, plans, orders } = values(e);
          save("telegramConfig", {
            chat,
            tasks: ordersOnly ? (config?.tasks ?? false) : !!tasks,
            plans: ordersOnly ? (config?.plans ?? true) : !!plans,
            orders: !!orders,
          });
        }}
      >
        <F
          name="chat"
          l="ID рабочего чата или личного диалога с ботом"
          defaultValue={config?.chat}
          inputMode="text"
        />
        {!ordersOnly && (
          <>
            <label className="productionCheck">
              <input
                name="tasks"
                type="checkbox"
                defaultChecked={config?.tasks}
              />
              Каждая задача
            </label>
            <label className="productionCheck">
              <input
                name="plans"
                type="checkbox"
                defaultChecked={config?.plans ?? true}
              />
              Весь план выполнен
            </label>
          </>
        )}
        <label className="productionCheck">
          <input
            name="orders"
            type="checkbox"
            defaultChecked={config?.orders ?? true}
          />
          Новый заказ в цехе
        </label>
        <button>Сохранить настройки</button>
      </form>
      <p>
        {d.telegramRunning
          ? config?.chat
            ? "Бот и рабочий чат настроены"
            : "Укажите ID рабочего чата"
          : config?.chat
            ? "Рабочий чат сохранён. Уведомления ждут подключения токена бота на сервере."
            : "Для отправки укажите ID рабочего чата и подключите токен бота на сервере."}
      </p>
      {!ordersOnly && (
        <div className="row">
          <button
            className="light"
            onClick={async () => {
              try {
                const { text } = await api("reportCopy", { day });
                await navigator.clipboard.writeText(text);
                M("Отчёт скопирован");
              } catch (e) {
                M(e.message);
              }
            }}
          >
            Копировать отчёт
          </button>
          <button
            disabled={!d.telegramRunning || !config?.chat}
            onClick={() => {
              if (confirm("Отправить отчёт за выбранную дату?"))
                save("reportSend", { day });
            }}
          >
            Отправить отчёт
          </button>
        </div>
      )}
      {d.telegramQueue
        .filter((job) => !ordersOnly || job.event.startsWith("order:"))
        .map((j) => (
          <p key={j.event}>
            {j.event.startsWith("plan:")
              ? "План"
              : j.event.startsWith("task:")
                ? "Задача"
                : j.event.startsWith("order:")
                  ? "Новый заказ"
                  : "Отчёт вручную"}{" "}
            ·{" "}
            {
              {
                sent: "Доставлено",
                queued: "В очереди",
                sending: "Отправляется",
                failed: "Не доставлено",
                unknown: "Доставка не подтверждена",
              }[j.status]
            }
            {j.last_error && " · " + j.last_error}
          </p>
        ))}
    </div>
  );
}
