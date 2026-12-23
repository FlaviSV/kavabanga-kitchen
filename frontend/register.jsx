import * as React from "react";
import { Media } from "./media.jsx";
import { archiveCakeOrder, date, rub, Field, Box } from "./shared.jsx";
function CakeRegister({ d: e, save: t, prefs: n }) {
  let [r, i] = React.useState(``),
    [a, o] = React.useState(n.archive);
  React.useEffect(() => o(n.archive), [n.archive]);
  let [s, c] = React.useState(``),
    [l, u] = React.useState(``),
    d = r.trim().toLowerCase(),
    f = e.cakeRegister.filter(
      (e) =>
        (a === `all` || e.archived === (a === `archive`)) &&
        (!s || e.date >= s) &&
        (!l || e.date <= l) &&
        [e.id, e.customer, ...e.cakes.map((e) => e.title)]
          .join(` `)
          .toLowerCase()
          .includes(d),
    ),
    p = f.reduce((e, t) => e + t.cakes.length, 0),
    m = f.reduce((e, t) => e + Number(t.price), 0);
  return (
    <React.Fragment>
      <Box>
        <div className={`grid`}>
          <Field
            l={`Поиск`}
            value={r}
            onChange={(e) => i(e.target.value)}
            placeholder={`Номер, торт или клиент`}
          />
          <Field
            l={`Показать`}
            value={a}
            onChange={(e) => o(e.target.value)}
            opts={[
              [`active`, `В работе и выполненные`],
              [`archive`, `Архив`],
              [`all`, `Все`],
            ]}
          />
          <Field
            l={`Выдача с`}
            type={`date`}
            value={s}
            onChange={(e) => c(e.target.value)}
          />
          <Field
            l={`Выдача по`}
            type={`date`}
            value={l}
            onChange={(e) => u(e.target.value)}
          />
        </div>
        <p className={`row`}>
          <strong>
            {`Тортов · `}
            {p}
          </strong>
          <span>
            {`Заказов · `}
            {f.length}
          </span>
          <span>
            {`Стоимость заказов · `}
            {rub(m)}
          </span>
        </p>
        <small>{`Для заказа из нескольких позиций указана общая стоимость заказа. Сумма учитывает выбранные фильтры.`}</small>
      </Box>
      {!f.length && <Box>{`Заказы по этим фильтрам не найдены.`}</Box>}
      {f.map((n) => (
        <article key={n.id} className={`compactOrder`}>
          <div className={`line`}>
            <strong>
              {`№`}
              {n.id}
              {` · `}
              {date(n.date)}
              {` `}
              {n.time}
            </strong>
            <span>
              {n.customer || `Без имени`}
              {` · `}
              {rub(n.price)}
            </span>
          </div>
          {n.cakes.map((t) => (
            <div key={t.id} className={`compactItem`}>
              <Media d={e} oid={n.id} line={t.id} limit={1} />
              <span>
                <strong>{t.title}</strong>
                {` · `}
                {+t.kg}
                {` кг`}
              </span>
            </div>
          ))}
          <div className={`row`}>
            {n.archived ? (
              <button
                className={`light`}
                onClick={() =>
                  t(`restoreOrder`, {
                    id: n.id,
                  })
                }
              >{`Восстановить`}</button>
            ) : (
              <button
                className={`light`}
                aria-label={`Убрать в архив заказ №` + n.id}
                onClick={() => archiveCakeOrder(t, n.id)}
              >{`В архив`}</button>
            )}
          </div>
        </article>
      ))}
    </React.Fragment>
  );
}
export { CakeRegister };
