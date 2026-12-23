import React, { useEffect, useState } from "react";
import { Box, F, Media, date, rub } from "./src.jsx";

export async function archiveCakeOrder(save, id) {
  const prompt =
    "Убрать заказ в архив? Неначатые задачи будут сняты с плана. Оплаты, фото и история сохранятся.";
  if (confirm(prompt)) return save("archive", { id });
}

export function CakeRegister({ d, save, prefs }) {
  const [query, search] = useState("");
  const [scope, setScope] = useState(prefs.archive);
  useEffect(() => setScope(prefs.archive), [prefs.archive]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const needle = query.trim().toLowerCase();
  const rows = d.cakeRegister.filter(
    (o) =>
      (scope === "all" || o.archived === (scope === "archive")) &&
      (!from || o.date >= from) &&
      (!to || o.date <= to) &&
      [o.id, o.customer, ...o.cakes.map((c) => c.title)]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
  const count = rows.reduce((total, o) => total + o.cakes.length, 0);
  const amount = rows.reduce((total, o) => total + Number(o.price), 0);
  return (
    <>
      <Box>
        <div className="grid">
          <F
            l="Поиск"
            value={query}
            onChange={(e) => search(e.target.value)}
            placeholder="Номер, торт или клиент"
          />
          <F
            l="Показать"
            value={scope}
            onChange={(e) => setScope(e.target.value)}
            opts={[
              ["active", "В работе и выполненные"],
              ["archive", "Архив"],
              ["all", "Все"],
            ]}
          />
          <F
            l="Выдача с"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <F
            l="Выдача по"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <p className="row">
          <strong>Тортов · {count}</strong>
          <span>Заказов · {rows.length}</span>
          <span>Стоимость заказов · {rub(amount)}</span>
        </p>
        <small>
          Для заказа из нескольких позиций указана общая стоимость заказа. Сумма
          учитывает выбранные фильтры.
        </small>
      </Box>
      {!rows.length && <Box>Заказы по этим фильтрам не найдены.</Box>}
      {rows.map((o) => (
        <article className="compactOrder" key={o.id}>
          <div className="line">
            <strong>
              №{o.id} · {date(o.date)} {o.time}
            </strong>
            <span>
              {o.customer || "Без имени"} · {rub(o.price)}
            </span>
          </div>
          {o.cakes.map((c) => (
            <div className="compactItem" key={c.id}>
              <Media d={d} oid={o.id} line={c.id} limit={1} />
              <span>
                <strong>{c.title}</strong> · {+c.kg} кг
              </span>
            </div>
          ))}
          <div className="row">
            {o.archived ? (
              <button
                className="light"
                onClick={() => save("restoreOrder", { id: o.id })}
              >
                Восстановить
              </button>
            ) : (
              <button
                className="light"
                aria-label={"Убрать в архив заказ №" + o.id}
                onClick={() => archiveCakeOrder(save, o.id)}
              >
                В архив
              </button>
            )}
          </div>
        </article>
      ))}
    </>
  );
}
