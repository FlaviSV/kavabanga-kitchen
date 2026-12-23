import React, { useEffect, useState } from "react";
import {
  broadcastFields,
  broadcastParts,
  broadcastSample,
  defaultBroadcast,
  renderBroadcast,
} from "../cafe-broadcast-template.js";
import { api, Field, stamp, today, values } from "./shared.jsx";
import "./cafe-broadcast.css";

const tabs = [
  "Чаты кофеен",
  "Расписание",
  "Конструктор сообщений",
  "История рассылок",
];
const statuses = {
  queued: "В очереди",
  sending: "Отправляется",
  checked: "Бот может писать",
  sent: "Доставлено",
  failed: "Ошибка",
  unknown: "Доставка не подтверждена",
  skipped: "Пропущено",
};
const types = {
  order: "Заказ",
  update: "Изменение",
  move: "Перенос",
  cancel: "Отмена",
  summary: "Сводка",
  selection: "Выбранные позиции",
  test: "Тест",
  check: "Проверка прав",
};
const nextDate = () =>
  new Date(Date.parse(today()) + 86400000).toISOString().slice(0, 10);

function Toggle({ label, checked, onChange, disabled }) {
  return (
    <label className="broadcastToggle">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {label}
    </label>
  );
}

function CafeChat({ cafe, save, reload }) {
  return (
    <form
      className="broadcastRow"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = values(event);
        if (
          await save("broadcastChat", {
            location: cafe.id,
            chat: form.chat.trim(),
            active: Boolean(form.active),
          })
        )
          reload();
      }}
    >
      <strong>{cafe.name}</strong>
      <Field
        l="ID группы"
        name="chat"
        defaultValue={cafe.chat ?? ""}
        placeholder="-100…"
      />
      <label className="broadcastToggle">
        <input
          name="active"
          type="checkbox"
          defaultChecked={cafe.active === true}
        />{" "}
        Активна
      </label>
      <div className="row">
        <button>Сохранить</button>
        <button
          type="button"
          className="light"
          disabled={!cafe.chat}
          onClick={() => save("broadcastCheck", { location: cafe.id })}
        >
          Проверить права бота
        </button>
      </div>
      {cafe.last_status && <small>{statuses[cafe.last_status]}</small>}
    </form>
  );
}

function History({ cafes, read }) {
  const [filters, setFilters] = useState({
    location: "",
    date: "",
    status: "",
  });
  const [history, setHistory] = useState(null);
  const update = () =>
    read("broadcastHistory", filters).then(
      (data) => data && setHistory(data.history),
    );
  useEffect(() => {
    void update();
  }, [filters]);
  return (
    <>
      <div className="broadcastGrid">
        <Field
          l="Кофейня"
          value={filters.location}
          opts={[["", "Все"], ...cafes.map((cafe) => [cafe.id, cafe.name])]}
          onChange={(event) =>
            setFilters({ ...filters, location: event.target.value })
          }
        />
        <Field
          l="Дата заказов"
          type="date"
          value={filters.date}
          onChange={(event) =>
            setFilters({ ...filters, date: event.target.value })
          }
        />
        <Field
          l="Статус"
          value={filters.status}
          opts={[["", "Все"], ...Object.entries(statuses)]}
          onChange={(event) =>
            setFilters({ ...filters, status: event.target.value })
          }
        />
      </div>
      <button className="light" onClick={update}>
        Обновить журнал
      </button>
      {history?.length === 0 && <p>Записей пока нет.</p>}
      {history?.map((job) => (
        <article className="broadcastRow" key={job.id}>
          <strong>
            {types[job.kind]}
            {job.oid && " №" + job.oid} · {statuses[job.status]}
          </strong>
          <small>
            {stamp(job.created)} ·{" "}
            {cafes.find((cafe) => cafe.id === job.location)?.name ??
              "Тестовый чат"}{" "}
            · {job.chat}
          </small>
          {job.due && (
            <small>
              Выдача {job.due} · версия {job.revision ?? "—"}
            </small>
          )}
          {job.message_id && (
            <small>Сообщение Telegram №{job.message_id}</small>
          )}
          {job.error && <small role="status">{job.error}</small>}
        </article>
      ))}
    </>
  );
}

export function CafeBroadcast({ save, M }) {
  const [tab, setTab] = useState(0);
  const [data, setData] = useState(null);
  const [config, setConfig] = useState(null);
  const [date, setDate] = useState(nextDate);
  const [plan, setPlan] = useState(null);
  const read = async (action, body) => {
    try {
      return await api(action, body);
    } catch (error) {
      M(error.message);
      return null;
    }
  };
  const load = async (reset = false) => {
    const result = await read("broadcastState");
    if (result) {
      setData(result);
      if (reset) setConfig(result.config);
    }
  };
  useEffect(() => {
    void load(true);
  }, []);
  if (!config || !data) return <p>Настройки рассылки загружаются.</p>;
  const set = (key, value) => {
    setConfig({ ...config, [key]: value });
    setPlan(null);
  };
  const persist = async () => {
    if (await save("broadcastSave", { config })) {
      setPlan(null);
      await load();
    }
  };
  const updateField = (index, patch) =>
    set(
      "fields",
      config.fields.map((field, i) =>
        i === index ? { ...field, ...patch } : field,
      ),
    );
  const move = (index, direction) => {
    const fields = [...config.fields];
    [fields[index], fields[index + direction]] = [
      fields[index + direction],
      fields[index],
    ];
    set("fields", fields);
  };
  const preview = broadcastParts(
    renderBroadcast(broadcastSample, config, data.allowPhone),
  );
  return (
    <section className="broadcastPanel">
      <h3>Рассылка заказов</h3>
      {!data.approved && (
        <p className="broadcastNotice">
          Рассылка по расписанию выключена. Отдельные позиции можно отправить из
          карточки заказа.
        </p>
      )}
      <nav className="row" aria-label="Рассылка заказов">
        {tabs.map((title, index) => (
          <button
            key={title}
            className={index === tab ? "" : "light"}
            aria-pressed={index === tab}
            onClick={() => setTab(index)}
          >
            {title}
          </button>
        ))}
      </nav>
      {tab === 0 &&
        data.cafes.map((cafe) => (
          <CafeChat
            key={[cafe.id, cafe.chat, cafe.active].join(":")}
            cafe={cafe}
            save={save}
            reload={load}
          />
        ))}
      {tab === 1 && (
        <>
          <div className="broadcastGrid">
            <Toggle
              label="Рассылать заказы на завтра"
              checked={config.enabled}
              disabled={!data.approved}
              onChange={(value) => set("enabled", value)}
            />
            <Field
              l="Время отправки · МСК"
              type="time"
              value={config.time}
              onChange={(event) => set("time", event.target.value)}
            />
            <Toggle
              label="Отправлять сводку перед заказами"
              checked={config.summary}
              onChange={(value) => set("summary", value)}
            />
          </div>
          <button onClick={persist}>Сохранить настройки рассылки</button>
          <h4>Ручная отправка</h4>
          <Field
            l="Дата выдачи заказов"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setPlan(null);
            }}
          />
          <button
            className="light"
            disabled={!date}
            onClick={async () => setPlan(await read("broadcastPlan", { date }))}
          >
            Предпросмотр по кофейням
          </button>
          {plan && (
            <>
              <p>Заказов к отправке · {plan.total}</p>
              {plan.groups.map((group) => (
                <details key={group.name}>
                  <summary>
                    {group.name} · {group.orders.length}
                  </summary>
                  {group.orders.map((order) => (
                    <pre className="broadcastPreview" key={order.id}>
                      {order.messages.map((part) => part.text).join("\n\n")}
                    </pre>
                  ))}
                </details>
              ))}
              <button
                disabled={!plan.approved || !plan.total}
                onClick={() => {
                  if (
                    confirm(
                      "Отправить показанные заказы в рабочие группы кофеен?",
                    )
                  )
                    void save("broadcastRun", {
                      date,
                      fingerprint: plan.fingerprint,
                      confirm: true,
                    }).then((result) => result && setPlan(null));
                }}
              >
                Отправить {plan.total} заказов
              </button>
            </>
          )}
        </>
      )}
      {tab === 2 && (
        <>
          <div className="row" aria-label="Формат сообщения">
            <button
              type="button"
              className={config.format === "short" ? "" : "light"}
              aria-pressed={config.format === "short"}
              onClick={() => {
                setConfig({ ...config, format: "short", photos: true });
                setPlan(null);
              }}
            >
              Короткий шаблон
            </button>
            <button
              type="button"
              className={config.format !== "short" ? "" : "light"}
              aria-pressed={config.format !== "short"}
              onClick={() => set("format", "custom")}
            >
              Свой шаблон
            </button>
          </div>
          {config.format === "short" ? (
            <>
              <p>Фото при наличии, название, имя клиента и статус оплаты.</p>
              <Field
                l="Как оплатить заказ"
                value={config.paymentInstructions ?? ""}
                maxLength={300}
                onChange={(event) =>
                  set("paymentInstructions", event.target.value)
                }
              />
              <small>
                Текст и остаток к оплате появятся только для неоплаченных
                заказов.
              </small>
            </>
          ) : (
            <>
              <Field
                l="Заголовок"
                value={config.title}
                maxLength={120}
                onChange={(event) => set("title", event.target.value)}
              />
              <label>
                Текст перед заказом
                <textarea
                  maxLength={1000}
                  value={config.intro}
                  onChange={(event) => set("intro", event.target.value)}
                />
              </label>
              <label>
                Текст после заказа
                <textarea
                  maxLength={1000}
                  value={config.outro}
                  onChange={(event) => set("outro", event.target.value)}
                />
              </label>
              <div className="broadcastGrid">
                <Toggle
                  label="Фото позиций"
                  checked={config.photos}
                  onChange={(value) => set("photos", value)}
                />
                <Toggle
                  label="Скрывать пустые строки"
                  checked={config.hideEmpty}
                  onChange={(value) => set("hideEmpty", value)}
                />
                <Toggle
                  label="Выделять подписи жирным"
                  checked={config.boldLabels}
                  onChange={(value) => set("boldLabels", value)}
                />
              </div>
              <div className="broadcastFields">
                {config.fields.map((field, index) => (
                  <div className="broadcastField" key={field.key}>
                    <Toggle
                      label={broadcastFields[field.key]}
                      checked={field.enabled}
                      disabled={field.key === "phone" && !data.allowPhone}
                      onChange={(value) =>
                        updateField(index, { enabled: value })
                      }
                    />
                    <input
                      aria-label={"Подпись поля " + broadcastFields[field.key]}
                      value={field.label}
                      maxLength={45}
                      onChange={(event) =>
                        updateField(index, { label: event.target.value })
                      }
                    />
                    <button
                      className="light"
                      type="button"
                      aria-label={"Выше — " + broadcastFields[field.key]}
                      disabled={!index}
                      onClick={() => move(index, -1)}
                    >
                      ↑
                    </button>
                    <button
                      className="light"
                      type="button"
                      aria-label={"Ниже — " + broadcastFields[field.key]}
                      disabled={index === config.fields.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      ↓
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
          <h4>Предпросмотр</h4>
          <pre className="broadcastPreview">
            {preview.map((part) => part.text).join("\n\n")}
          </pre>
          <Field
            l="ID отдельного тестового чата"
            value={config.testChat}
            onChange={(event) => set("testChat", event.target.value.trim())}
          />
          <div className="row">
            <button onClick={persist}>Сохранить шаблон</button>
            <button
              className="light"
              onClick={() =>
                setConfig({
                  ...config,
                  format: "short",
                  title: defaultBroadcast.title,
                  intro: "",
                  outro: "",
                  photos: true,
                  hideEmpty: true,
                  boldLabels: true,
                  fields: defaultBroadcast.fields,
                })
              }
            >
              Стандартный шаблон
            </button>
            <button
              className="light"
              disabled={
                !data.config.testChat ||
                data.config.testChat !== config.testChat
              }
              onClick={() => {
                if (
                  confirm("Отправить пример только в сохранённый тестовый чат?")
                )
                  void save("broadcastTest", { config });
              }}
            >
              Отправить тест
            </button>
          </div>
        </>
      )}
      {tab === 3 && <History cafes={data.cafes} read={read} />}
    </section>
  );
}
