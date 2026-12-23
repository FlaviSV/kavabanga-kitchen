import * as React from "react";
import { Gallery, Media } from "./media.jsx";
import { stamp, values, Field, file, api } from "./shared.jsx";
function reopen(e, t) {
  return e(`reopenOrderItem`, {
    id: t.id,
    finishedAt: t.fin,
  });
}
function undo({ save: e, task: t }) {
  return (
    <button
      type={`button`}
      className={`light`}
      onClick={() => reopen(e, t)}
    >{`Снять готовность`}</button>
  );
}
function uploadFile({ kind: e, task: t, run: n }) {
  let [r, i] = React.useState(null),
    [a, o] = React.useState(``),
    [s, c] = React.useState(``),
    l = React.useRef(false),
    u = React.useRef(null);
  return (
    React.useEffect(() => {
      if (!r) {
        o(``);
        return;
      }
      let e = URL.createObjectURL(r);
      return (o(e), () => URL.revokeObjectURL(e));
    }, [r]),
    (
      <div>
        <Field
          l={e === `Весы` ? `Фото на весах` : `Контент для Instagram`}
          type={`file`}
          ref={u}
          disabled={l.current}
          accept={
            e === `Весы`
              ? `image/jpeg,image/png`
              : `image/jpeg,image/png,video/mp4`
          }
          onChange={(e) => {
            (i(e.target.files[0] ?? null), c(``));
          }}
        />
        {a && (
          <Gallery
            entries={[
              {
                src: a,
                kind: `Предпросмотр`,
                video: r?.type.startsWith(`video/`),
              },
            ]}
          />
        )}
        {r && (
          <button
            type={`button`}
            className={`light`}
            disabled={l.current}
            onClick={async function () {
              if (r && !l.current) {
                ((l.current = true), c(`Загружаем…`));
                try {
                  (await n(async () =>
                    api(`upload`, {
                      task: t,
                      kind: e,
                      data: await file(r),
                    }),
                  ))
                    ? (i(null),
                      u.current && (u.current.value = ``),
                      c(`Файл загружен`))
                    : c(`Файл не загружен. Повторите попытку.`);
                } finally {
                  l.current = false;
                }
              }
            }}
          >{`Загрузить`}</button>
        )}
        {s && <p role={`status`}>{s}</p>}
      </div>
    )
  );
}
function CompletionPhotos({
  d: e,
  run: t,
  task: n,
  openInvoice: r,
  auto: i,
  showInvoice: a = true,
}) {
  let [o, s] = React.useState(i || false);
  React.useEffect(() => {
    i && s(true);
  }, [i]);
  let c = e.invoices.find((e) => e.task_ids.includes(n));
  return (
    <div className={`completion`}>
      <button
        type={`button`}
        className={`light`}
        aria-expanded={o}
        onClick={() => s(!o)}
      >{`Фото`}</button>
      {a && (
        <button type={`button`} className={`light`} onClick={() => r(n)}>
          {c ? `Накладная · ` + c.status : `Накладная`}
        </button>
      )}
      <Media d={e} task={n} />
      {o && (
        <div className={`grid`}>
          {[`Весы`, `Instagram`].map((e) =>
            React.createElement(uploadFile, {
              kind: e,
              task: n,
              run: t,
              key: e,
            }),
          )}
        </div>
      )}
    </div>
  );
}
function OrderItemReady({
  d: e,
  save: t,
  run: n,
  item: r,
  openInvoice: i,
  compact: a = false,
  auto: o,
  onComplete: s,
}) {
  let [c, l] = React.useState(false),
    [u, d] = React.useState(false),
    [f, p] = React.useState(false),
    m = React.useRef(false),
    h = r.kind === `Торт`,
    g = h ? `Торт готов к выдаче` : `Изделие готово`,
    _ = e.tasks.find((e) => e.line === r.id && e.fin && e.category === 1),
    v = e.tasks.find(
      (t) =>
        t.line === r.id &&
        t.category === 1 &&
        t.beg &&
        !t.fin &&
        t.uid === e.user.id,
    ),
    y = e.cakeStatus.find((e) => e.line === r.id);
  if (a && y?.done)
    return (
      <label className={`productionCheck orderReadyControl`}>
        <input
          type={`checkbox`}
          checked={true}
          disabled={!_}
          onChange={() => _ && reopen(t, _)}
        />
        {g}
        {` · `}
        {stamp(y.finished_at)}
      </label>
    );
  if (_)
    return (
      <React.Fragment>
        <div className={`row`}>
          <span className={`doneBadge`}>
            {`Готово · `}
            {stamp(_.fin)}
          </span>
          {React.createElement(undo, {
            save: t,
            task: _,
          })}
        </div>
        <CompletionPhotos
          d={e}
          run={n}
          openInvoice={i}
          task={_.id}
          auto={u || o}
          showInvoice={true}
        />
      </React.Fragment>
    );
  if (y?.done)
    return (
      <React.Fragment>
        <p className={`doneBadge`}>
          {`Готово · `}
          {stamp(y.finished_at)}
        </p>
        <Media d={e} task={y.task} />
      </React.Fragment>
    );
  if (y?.taken) return a ? null : <p>{`В работе у коллеги`}</p>;
  let b =
    !h || (v && e.media.some((e) => e.task === v.id && e.kind === `Весы`));
  async function ee(e) {
    if (!m.current) {
      ((m.current = true), p(true));
      try {
        (await t(`cakeDone`, {
          line: r.id,
          result: e,
        })) && (l(false), d(true), s?.());
      } finally {
        ((m.current = false), p(false));
      }
    }
  }
  return (
    <React.Fragment>
      {h && !b && !v && (
        <button
          type={`button`}
          className={`light`}
          onClick={() =>
            t(`startOrderItem`, {
              line: r.id,
            })
          }
        >{`Добавить фото торта`}</button>
      )}
      {h && v && (
        <CompletionPhotos
          d={e}
          run={n}
          task={v.id}
          auto={!b}
          showInvoice={false}
        />
      )}
      {h && !b && <p>{`Сначала отправьте фото торта на весах.`}</p>}
      <label className={`productionCheck orderReadyControl`}>
        <input
          type={`checkbox`}
          checked={c}
          disabled={f || !b}
          onChange={(e) => {
            h ? l(e.target.checked) : e.target.checked && ee();
          }}
        />
        {g}
      </label>
      {!a && v && !h && <Media d={e} task={v.id} />}
      {c && (
        <form
          className={`row`}
          onSubmit={(e) => {
            (e.preventDefault(), ee(values(e).weight));
          }}
        >
          <Field
            l={`Фактический вес, кг`}
            name={`weight`}
            type={`number`}
            step={`.001`}
            min={`.001`}
            defaultValue={r.kg}
            required={true}
          />
          <button disabled={f || !b}>{`Подтвердить готовность`}</button>
        </form>
      )}
    </React.Fragment>
  );
}
export { undo, CompletionPhotos, OrderItemReady };
