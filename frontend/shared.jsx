import * as React from "react";
function orderReady(e, t) {
  return (
    e.items.length > 0 &&
    e.items.every((e) =>
      t.user.admin
        ? t.tasks.some((t) => t.line === e.id && t.category === 1 && t.fin)
        : t.cakeStatus.some((t) => t.line === e.id && t.done),
    )
  );
}
async function archiveCakeOrder(e, t) {
  if (
    confirm(
      `Убрать заказ в архив? Неначатые задачи будут сняты с плана. Оплаты, фото и история сохранятся.`,
    )
  )
    return e(`archive`, {
      id: t,
    });
}
function birthday(e, t) {
  if (!e || t == null) return ``;
  let n = Date.parse(today());
  for (let r = 0; r <= t; r++)
    if (new Date(n + r * 864e5).toISOString().slice(5, 10) === e.slice(5))
      return `🎂 День рождения ` + date(e).slice(0, 5);
  return ``;
}
var today = () =>
    new Intl.DateTimeFormat(`sv-SE`, {
      timeZone: `Europe/Moscow`,
    }).format(new Date()),
  date = (e) => (e ? e.split(`-`).reverse().join(`.`) : `—`),
  stamp = (e) =>
    e
      ? new Date(e).toLocaleString(`ru`, {
          timeZone: `Europe/Moscow`,
          day: `numeric`,
          month: `short`,
          hour: `2-digit`,
          minute: `2-digit`,
        })
      : `—`,
  rub = (e) => Number(e).toLocaleString(`ru`) + ` ₽`,
  values = (e) => Object.fromEntries(new FormData(e.currentTarget));
function Field({ l: e, opts: t, children: n, ...r }) {
  return (
    <label>
      {e}
      {t ? (
        <select {...r}>
          {t.map((e) =>
            Array.isArray(e) ? (
              <option key={e[0]} value={e[0]}>
                {e[1]}
              </option>
            ) : (
              <option key={e}>{e}</option>
            ),
          )}
        </select>
      ) : (
        n || <input {...r} />
      )}
    </label>
  );
}
function Box({ title: e, children: t }) {
  return (
    <section>
      {e && <h3>{e}</h3>}
      {t}
    </section>
  );
}
function Empty() {
  return <p className={`empty`}>{`Здесь пока нет записей`}</p>;
}
async function file(e) {
  if (!e || e.size > 8388608) throw Error(`Файл до 8 МБ`);
  return new Promise((t, n) => {
    let r = new FileReader();
    ((r.onload = () => t(r.result.split(`,`)[1])),
      (r.onerror = n),
      r.readAsDataURL(e));
  });
}
async function api(e, t = {}) {
  let n = await fetch(`/api/` + e, {
    method: `POST`,
    headers: {
      "Content-Type": `application/json`,
      "X-Kitchen": `1`,
    },
    body: JSON.stringify(t),
  });
  if (
    (n.status === 401 &&
      ![`state`, `resumeCook`].includes(e) &&
      location.reload(),
    !n.ok)
  )
    throw Object.assign(Error((await n.json()).error), {
      status: n.status,
    });
  return e === `export` ? n.blob() : n.json();
}
export {
  orderReady,
  archiveCakeOrder,
  birthday,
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
};
