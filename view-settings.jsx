import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { F, values } from "./src.jsx";
import { viewFields } from "./interface.js";
import {
  CatalogSettings,
  DeliveryPanel,
  BonusSettings,
} from "./section-settings.jsx";

const catalogs = {
  0: [
    ["Начинка", "Начинки тортов", "Выбор начинки в конструкторе торта."],
    [
      "Продукт",
      "Изделия на продажу",
      "Например, капкейки или эклеры. Вес одной штуки подставляется в заказ.",
    ],
    ["Точка", "Точки выдачи", "Где гость заберёт заказ."],
    [
      "Канал",
      "Источники заказа",
      "Откуда пришёл заказ. Например, Telegram, звонок или кофейня.",
    ],
  ],
  5: [
    [
      "Полуфабрикат",
      "Заготовки цеха",
      "То, что готовите сами. Минимальный остаток используется для предложений в плане.",
    ],
    [
      "Сырьё",
      "Ингредиенты на складе",
      "То, что закупаете и учитываете по остатку. Например, шоколад или мука.",
    ],
  ],
  6: [
    [
      "Компонент",
      "Дополнительные позиции",
      "Например, подложки или коробки. Эти позиции доступны в накладной.",
    ],
  ],
};

export function SidePanel({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="sidePanel"
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="panelContent">
        <div className="panelHeading">
          <h2>{title}</h2>
          <button
            type="button"
            className="light iconButton"
            aria-label="Закрыть панель"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function ViewSettings({ title, close, jump, busy, msg, props }) {
  const { p, d, save, prefs } = props;
  const [tab, choose] = useState("Вид");
  const sections = d.user.admin ? catalogs[p] : undefined;
  const tabs = ["Вид"];
  if (sections) tabs.push("Справочник");
  if (d.user.admin && [0, 3].includes(p)) tabs.push("Telegram");
  if (d.user.admin && p === 8) tabs.push("Бонусная программа");
  const fields = viewFields(p, d.user.admin);
  return (
    <SidePanel title={"Настройки · " + title} close={close}>
      {tabs.length > 1 && (
        <div className="panelTabs" role="group" aria-label="Настройки раздела">
          {tabs.map((name) => (
            <button
              type="button"
              className={tab === name ? "" : "light"}
              key={name}
              aria-pressed={tab === name}
              onClick={() => choose(name)}
            >
              {name}
            </button>
          ))}
        </div>
      )}
      {msg && (
        <p className="panelNotice" role="status">
          {msg}
        </p>
      )}
      <fieldset disabled={busy}>
        {tab === "Вид" ? (
          <form
            key={JSON.stringify(prefs)}
            onSubmit={(event) => {
              event.preventDefault();
              const picked = values(event);
              const options = Object.fromEntries(
                Object.entries(fields).map(([key, field]) => [
                  key,
                  field.options ? picked[key] : Boolean(picked[key]),
                ]),
              );
              save("viewPreferences", { page: p, options });
            }}
          >
            <p>Ваш вид раздела. Сохраняется для этой учётной записи.</p>
            <div className="panelFields">
              {Object.entries(fields).map(([key, field]) =>
                field.options ? (
                  <F
                    key={key}
                    l={field.label}
                    name={key}
                    opts={field.options}
                    defaultValue={prefs[key]}
                  />
                ) : (
                  <label key={key} className="viewToggle">
                    <span>{field.label}</span>
                    <input
                      type="checkbox"
                      name={key}
                      defaultChecked={prefs[key]}
                    />
                  </label>
                ),
              )}
            </div>
            <div className="row">
              <button type="submit">Сохранить вид</button>
              <button
                type="button"
                className="light"
                onClick={async (event) => {
                  const form = event.currentTarget.form;
                  if (await save("viewPreferences", { page: p, options: {} }))
                    form.reset();
                }}
              >
                Сбросить вид
              </button>
            </div>
          </form>
        ) : tab === "Справочник" ? (
          <>
            <CatalogSettings
              d={d}
              save={save}
              sections={sections}
              M={props.M}
            />
            {p === 6 && (
              <div className="panelLinks">
                <p>
                  Начинки, изделия, заготовки и ингредиенты тоже доступны в
                  накладной.
                </p>
                <button className="light" type="button" onClick={() => jump(0)}>
                  Настроить начинки и изделия
                </button>
                <button className="light" type="button" onClick={() => jump(5)}>
                  Настроить позиции склада
                </button>
              </div>
            )}
          </>
        ) : tab === "Telegram" ? (
          <DeliveryPanel {...props} ordersOnly={p === 0} />
        ) : (
          <BonusSettings {...props} />
        )}
      </fieldset>
    </SidePanel>
  );
}
