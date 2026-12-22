import * as React from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";
import "./styles.css";

import {
  ae,
  oe,
  ce,
  ue,
  fe,
  me,
  ge,
  ve,
  be,
  A,
  Se,
  we,
  j,
  et,
  nt,
  it,
  ot,
  ct,
  ut,
  ft,
  mt,
} from "./icons.js";

function yt({ entries: e, start: t, close: n }) {
  let r = React.useRef(null),
    i = React.useRef(null),
    [a, o] = React.useState(t),
    [s, c] = React.useState(!1),
    l = e[a];
  function u(t) {
    (c(!1), o((a + t + e.length) % e.length));
  }
  return (
    React.useEffect(() => {
      let e = r.current,
        t = document.body.style.overflow;
      return (
        (document.body.style.overflow = `hidden`),
        e.showModal(),
        () => {
          (e.close(), (document.body.style.overflow = t));
        }
      );
    }, []),
    l
      ? createPortal(
          jsxRuntime.jsxs(`dialog`, {
            className: `viewer`,
            ref: r,
            "aria-label": `Просмотр вложения`,
            onCancel: n,
            onKeyDown: (e) => {
              (e.key === `ArrowLeft` && u(-1), e.key === `ArrowRight` && u(1));
            },
            children: [
              jsxRuntime.jsxs(`div`, {
                className: `tools`,
                children: [
                  jsxRuntime.jsxs(`strong`, {
                    children: [l.kind, ` · `, a + 1, ` из `, e.length],
                  }),
                  !l.video &&
                    jsxRuntime.jsx(`button`, {
                      type: `button`,
                      "aria-label": s ? `Уменьшить` : `Увеличить`,
                      onClick: () => c(!s),
                      children: s
                        ? jsxRuntime.jsx(mt, {})
                        : jsxRuntime.jsx(ft, {}),
                    }),
                  jsxRuntime.jsx(`button`, {
                    type: `button`,
                    "aria-label": `Закрыть фото`,
                    onClick: n,
                    children: jsxRuntime.jsx(ut, {}),
                  }),
                ],
              }),
              jsxRuntime.jsx(
                `div`,
                {
                  className: `stage` + (s ? ` enlarged` : ``),
                  onTouchStart: (e) => {
                    i.current = e.touches.length === 1 ? e.touches[0] : null;
                  },
                  onTouchEnd: (e) => {
                    let t = i.current,
                      n = e.changedTouches[0];
                    !t ||
                      s ||
                      l.video ||
                      (Math.abs(n.clientX - t.clientX) > 65 &&
                        Math.abs(n.clientY - t.clientY) < 60 &&
                        u(n.clientX < t.clientX ? 1 : -1));
                  },
                  children: l.video
                    ? jsxRuntime.jsx(`video`, {
                        src: l.src,
                        controls: !0,
                        playsInline: !0,
                      })
                    : jsxRuntime.jsx(`img`, {
                        src: l.src,
                        alt: l.kind,
                        onClick: () => c(!s),
                      }),
                },
                a,
              ),
              e.length > 1 &&
                jsxRuntime.jsxs(`div`, {
                  className: `tools`,
                  children: [
                    jsxRuntime.jsxs(`button`, {
                      type: `button`,
                      onClick: () => u(-1),
                      children: [jsxRuntime.jsx(ge, {}), `Назад`],
                    }),
                    jsxRuntime.jsxs(`button`, {
                      type: `button`,
                      onClick: () => u(1),
                      children: [`Далее`, jsxRuntime.jsx(ve, {})],
                    }),
                  ],
                }),
            ],
          }),
          document.body,
        )
      : null
  );
}
function bt({ entries: e, remove: t, limit: n }) {
  let [r, i] = React.useState(null);
  return e.length
    ? jsxRuntime.jsxs(`div`, {
        className: `gallery`,
        children: [
          e.slice(0, n ?? e.length).map((e, n) =>
            jsxRuntime.jsxs(
              `div`,
              {
                children: [
                  jsxRuntime.jsx(`button`, {
                    type: `button`,
                    className: `thumb`,
                    "aria-label": `Открыть ` + e.kind + ` ` + (n + 1),
                    onClick: () => i(n),
                    children: e.video
                      ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
                          children: [jsxRuntime.jsx(j, {}), e.kind],
                        })
                      : jsxRuntime.jsx(`img`, {
                          src: e.src,
                          alt: e.kind,
                          loading: `lazy`,
                        }),
                  }),
                  t &&
                    jsxRuntime.jsx(`button`, {
                      type: `button`,
                      className: `discard`,
                      onClick: () => t(n),
                      children: `Убрать`,
                    }),
                ],
              },
              e.src,
            ),
          ),
          r !== null &&
            jsxRuntime.jsx(yt, { entries: e, start: r, close: () => i(null) }),
        ],
      })
    : null;
}
function xt({ d: e, task: t, oid: n, line: r, limit: i, kinds: a }) {
  let o = e.media
    .filter((e) => !a || a.includes(e.kind))
    .filter((e) => (t ? e.task === t : e.oid === n && (!r || e.line === r)))
    .map((e) => ({
      src: `/media/` + e.id,
      kind: e.kind,
      video: e.mime.startsWith(`video`),
    }));
  return jsxRuntime.jsx(bt, { entries: o, limit: i });
}
function St({ files: e, remove: t }) {
  let [n, r] = React.useState([]);
  return (
    React.useEffect(() => {
      let t = e.map((e) => ({ src: URL.createObjectURL(e), kind: `Референс` }));
      return (r(t), () => t.forEach((e) => URL.revokeObjectURL(e.src)));
    }, [e]),
    jsxRuntime.jsx(bt, { entries: n, remove: t })
  );
}
function Ct({ photo: e }) {
  return e
    ? jsxRuntime.jsx(bt, {
        entries: [{ src: `/product-photo/` + e, kind: `Фото изделия` }],
      })
    : null;
}
function wt(e, t) {
  return e(`reopenOrderItem`, { id: t.id, finishedAt: t.fin });
}
function Tt({ save: e, task: t }) {
  return jsxRuntime.jsx(`button`, {
    type: `button`,
    className: `light`,
    onClick: () => wt(e, t),
    children: `Снять готовность`,
  });
}
function Et({
  d: e,
  run: t,
  task: n,
  openInvoice: r,
  auto: i,
  showInvoice: a = !0,
}) {
  let [o, s] = React.useState(i || !1);
  React.useEffect(() => {
    i && s(!0);
  }, [i]);
  let c = e.invoices.find((e) => e.task === n);
  return jsxRuntime.jsxs(`div`, {
    className: `completion`,
    children: [
      jsxRuntime.jsxs(`label`, {
        className: `productionCheck`,
        children: [
          jsxRuntime.jsx(`input`, {
            type: `checkbox`,
            checked:
              o || e.media.some((e) => e.task === n && e.kind === `Весы`),
            onClick: () => s(!o),
            readOnly: !0,
          }),
          `Фото и видео`,
        ],
      }),
      a &&
        jsxRuntime.jsxs(`label`, {
          className: `productionCheck`,
          children: [
            jsxRuntime.jsx(`input`, {
              type: `checkbox`,
              checked: !!c,
              onClick: () => r(n),
              readOnly: !0,
            }),
            `Накладная`,
          ],
        }),
      jsxRuntime.jsx(xt, { d: e, task: n }),
      o &&
        jsxRuntime.jsx(`div`, {
          className: `grid`,
          children: [`Весы`, `Instagram`].map((e) =>
            jsxRuntime.jsx(
              I,
              {
                l: e === `Весы` ? `Фото на весах` : `Контент для Instagram`,
                type: `file`,
                accept:
                  e === `Весы`
                    ? `image/jpeg,image/png`
                    : `image/jpeg,image/png,video/mp4`,
                onChange: (r) => {
                  let i = r.target.files[0];
                  ((r.target.value = ``),
                    i &&
                      t(async () =>
                        R(`upload`, { task: n, kind: e, data: await Ci(i) }),
                      ));
                },
              },
              e,
            ),
          ),
        }),
    ],
  });
}
function en({
  d: e,
  save: t,
  run: n,
  item: r,
  openInvoice: i,
  compact: a = !1,
  auto: o,
  onComplete: s,
}) {
  let [c, l] = React.useState(!1),
    [u, d] = React.useState(!1),
    f = r.kind === `Торт`,
    p = f ? `Торт готов` : `Изделие готово`,
    m = e.tasks.find((e) => e.line === r.id && e.fin && e.category === 1),
    h = e.tasks.find(
      (t) =>
        t.line === r.id &&
        t.category === 1 &&
        t.beg &&
        !t.fin &&
        t.uid === e.user.id,
    ),
    g = e.cakeStatus.find((e) => e.line === r.id);
  if (a && g?.done)
    return jsxRuntime.jsxs(`label`, {
      className: `productionCheck orderReadyControl`,
      children: [
        jsxRuntime.jsx(`input`, {
          type: `checkbox`,
          checked: !0,
          disabled: !m,
          onChange: () => m && wt(t, m),
        }),
        p,
        ` · `,
        yi(g.finished_at),
      ],
    });
  if (m)
    return jsxRuntime.jsxs(jsxRuntime.Fragment, {
      children: [
        jsxRuntime.jsxs(`div`, {
          className: `row`,
          children: [
            jsxRuntime.jsxs(`span`, {
              className: `doneBadge`,
              children: [`Готово · `, yi(m.fin)],
            }),
            jsxRuntime.jsx(Tt, { save: t, task: m }),
          ],
        }),
        jsxRuntime.jsx(Et, {
          d: e,
          run: n,
          openInvoice: i,
          task: m.id,
          auto: u || o,
          showInvoice: f,
        }),
      ],
    });
  if (g?.done)
    return jsxRuntime.jsxs(jsxRuntime.Fragment, {
      children: [
        jsxRuntime.jsxs(`p`, {
          className: `doneBadge`,
          children: [`Готово · `, yi(g.finished_at)],
        }),
        jsxRuntime.jsx(xt, { d: e, task: g.task }),
      ],
    });
  if (g?.taken)
    return a ? null : jsxRuntime.jsx(`p`, { children: `В работе у коллеги` });
  async function _(e) {
    (await t(`cakeDone`, { line: r.id, result: e })) && (l(!1), d(!0), s?.());
  }
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(`label`, {
        className: `productionCheck orderReadyControl`,
        children: [
          jsxRuntime.jsx(`input`, {
            type: `checkbox`,
            checked: c,
            onChange: (e) => {
              f ? l(e.target.checked) : e.target.checked && _();
            },
          }),
          p,
        ],
      }),
      !a && h && jsxRuntime.jsx(xt, { d: e, task: h.id }),
      c &&
        jsxRuntime.jsxs(`form`, {
          className: `row`,
          onSubmit: (e) => {
            (e.preventDefault(), _(F(e).weight));
          },
          children: [
            jsxRuntime.jsx(I, {
              l: `Фактический вес, кг`,
              name: `weight`,
              type: `number`,
              step: `.001`,
              min: `.001`,
              defaultValue: r.kg,
              required: !0,
            }),
            jsxRuntime.jsx(`button`, { children: `Подтвердить готовность` }),
          ],
        }),
    ],
  });
}
var tn = [`Instagram`, `Telegram`, `ВКонтакте`, `WhatsApp`, `Другая`];
function nn(e) {
  let t = (e ?? ``).toLowerCase().trim();
  return [`instagram`, `инстаграм`, `инста`].includes(t)
    ? `Instagram`
    : [`telegram`, `телеграм`, `тг`].includes(t)
      ? `Telegram`
      : [`вконтакте`, `vk`, `вк`].includes(t)
        ? `ВКонтакте`
        : [`whatsapp`, `ватсап`].includes(t)
          ? `WhatsApp`
          : ``;
}
function rn(e = {}) {
  return {
    customer: e.customer ?? ``,
    contact: e.contact ?? ``,
    socialNetwork: e.socialNetwork ?? nn(e.origin),
    socialHandle: e.socialHandle ?? ``,
  };
}
function an({ recipient: e, change: t }) {
  let n = (n, r) => t({ ...e, [n]: r });
  return jsxRuntime.jsxs(`div`, {
    className: `contactFields`,
    children: [
      jsxRuntime.jsx(I, {
        l: `Имя клиента`,
        name: `customer`,
        value: e.customer,
        maxLength: 1500,
        onChange: (e) => n(`customer`, e.target.value),
      }),
      jsxRuntime.jsx(I, {
        l: `Номер телефона`,
        name: `contact`,
        type: `tel`,
        value: e.contact,
        maxLength: 1500,
        onChange: (e) => n(`contact`, e.target.value),
      }),
      jsxRuntime.jsx(I, {
        l: `Соцсеть`,
        name: `socialNetwork`,
        value: e.socialNetwork,
        opts: [[``, `Не указана`], ...tn],
        onChange: (e) => n(`socialNetwork`, e.target.value),
      }),
      jsxRuntime.jsx(I, {
        l: `Ник или ID`,
        name: `socialHandle`,
        value: e.socialHandle,
        maxLength: 150,
        placeholder: `@имя или ID`,
        onChange: (e) => n(`socialHandle`, e.target.value),
      }),
    ],
  });
}
function on({ order: e, save: t, readOnly: n = !1 }) {
  let [r, i] = React.useState(!1),
    [a, o] = React.useState(() => rn(e.info)),
    { customer: s, contact: c, socialNetwork: l, socialHandle: u } = rn(e.info),
    d = c.replace(/[^+\d]/g, ``);
  return jsxRuntime.jsxs(`section`, {
    className: `orderContacts` + (n ? ` orderContactsPreview` : ``),
    "aria-label": `Контакты клиента`,
    children: [
      jsxRuntime.jsx(`h3`, { children: `Контакты клиента` }),
      r
        ? jsxRuntime.jsxs(`form`, {
            onSubmit: async (n) => {
              (n.preventDefault(),
                (await t(`orderContact`, {
                  ...F(n),
                  id: e.id,
                  revision: e.revision,
                })) && i(!1));
            },
            children: [
              jsxRuntime.jsx(an, { recipient: a, change: o }),
              jsxRuntime.jsxs(`div`, {
                className: `row`,
                children: [
                  jsxRuntime.jsx(`button`, {
                    type: `submit`,
                    children: `Сохранить контакты`,
                  }),
                  jsxRuntime.jsx(`button`, {
                    type: `button`,
                    className: `light`,
                    onClick: () => i(!1),
                    children: `Отмена`,
                  }),
                ],
              }),
            ],
          })
        : jsxRuntime.jsxs(jsxRuntime.Fragment, {
            children: [
              n &&
                !s &&
                !c &&
                !l &&
                !u &&
                jsxRuntime.jsx(`p`, { children: `Контакты не указаны` }),
              jsxRuntime.jsxs(`dl`, {
                children: [
                  (!n || s) &&
                    jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(`dt`, { children: `Имя` }),
                        jsxRuntime.jsx(`dd`, { children: s || `—` }),
                      ],
                    }),
                  (!n || c) &&
                    jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(`dt`, { children: `Номер телефона` }),
                        jsxRuntime.jsx(`dd`, {
                          children:
                            d.length >= 10
                              ? jsxRuntime.jsx(`a`, {
                                  href: `tel:` + d,
                                  children: c,
                                })
                              : c || `—`,
                        }),
                      ],
                    }),
                  l &&
                    jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(`dt`, { children: `Соцсеть` }),
                        jsxRuntime.jsx(`dd`, { children: l }),
                      ],
                    }),
                  u &&
                    jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(`dt`, { children: `Ник или ID` }),
                        jsxRuntime.jsx(`dd`, { children: u }),
                      ],
                    }),
                ],
              }),
              !n &&
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  className: `light`,
                  onClick: () => {
                    (o(rn(e.info)), i(!0));
                  },
                  children: `Изменить контакты`,
                }),
            ],
          }),
    ],
  });
}
function sn({ order: e, save: t }) {
  let n = !!e.acknowledged_at;
  return jsxRuntime.jsxs(`label`, {
    className: `productionCheck orderAcknowledgement`,
    children: [
      jsxRuntime.jsx(`input`, {
        type: `checkbox`,
        checked: n,
        disabled: n,
        onChange: () =>
          t(`acknowledgeOrder`, { id: e.id, revision: e.revision }),
      }),
      jsxRuntime.jsxs(`span`, {
        children: [
          `Ознакомился с заказом`,
          n && jsxRuntime.jsx(`small`, { children: yi(e.acknowledged_at) }),
        ],
      }),
    ],
  });
}
function cn({ acknowledgements: e }) {
  return jsxRuntime.jsxs(`div`, {
    className: `orderAcknowledgements`,
    children: [
      jsxRuntime.jsx(`small`, { children: `Ознакомились с заказом` }),
      e.length
        ? jsxRuntime.jsx(`ul`, {
            children: e.map(({ uid: e, name: t, at: n }) =>
              jsxRuntime.jsxs(
                `li`,
                {
                  children: [
                    jsxRuntime.jsx(`strong`, { children: t }),
                    ` · `,
                    yi(n),
                  ],
                },
                e,
              ),
            ),
          })
        : jsxRuntime.jsx(`p`, { children: `Пока нет подтверждений` }),
    ],
  });
}
function ln({ order: e, heading: t = `h3` }) {
  let { id: n, info: r, date: i, rest: a, price: o } = e,
    s =
      +a == 0
        ? `Оплачено`
        : +a < +o
          ? `Частично · осталось ` + bi(a)
          : `Не оплачено`;
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `orderFacts`,
        children: [
          jsxRuntime.jsxs(`div`, {
            children: [
              jsxRuntime.jsxs(t, {
                className: `orderNumber`,
                children: [`Заказ №`, n],
              }),
              jsxRuntime.jsxs(`p`, {
                className: `orderDate`,
                children: [
                  jsxRuntime.jsxs(`time`, {
                    dateTime: r.time ? i + `T` + r.time : i,
                    children: [vi(i), r.time && ` ` + r.time],
                  }),
                  r.place && ` · ` + r.place,
                ],
              }),
            ],
          }),
          jsxRuntime.jsxs(`div`, {
            className: `orderPayment`,
            children: [
              jsxRuntime.jsx(`strong`, { children: bi(o) }),
              jsxRuntime.jsx(`span`, {
                className: +a == 0 ? `paymentPaid` : ``,
                children: s,
              }),
            ],
          }),
        ],
      }),
      jsxRuntime.jsx(`p`, {
        className: `orderFulfilment`,
        children: [
          r.origin,
          r.delivery ? `Доставка` : `Самовывоз`,
          r.delivery && r.address,
          r.delivery && r.recipient,
        ]
          .filter(Boolean)
          .join(` · `),
      }),
      (r.note || r.private) &&
        jsxRuntime.jsxs(`div`, {
          className: `orderNotes`,
          children: [
            r.note &&
              jsxRuntime.jsxs(`p`, {
                className: `orderComment`,
                children: [
                  jsxRuntime.jsx(`small`, { children: `Для цеха` }),
                  r.note,
                ],
              }),
            r.private &&
              jsxRuntime.jsxs(`p`, {
                className: `orderComment`,
                children: [
                  jsxRuntime.jsx(`small`, { children: `Личная заметка` }),
                  r.private,
                ],
              }),
          ],
        }),
      e.guest &&
        jsxRuntime.jsxs(`p`, {
          children: [
            `Гость №`,
            e.guest,
            ` · `,
            e.award,
            ` бонусов`,
            e.reason && ` · ` + e.reason,
          ],
        }),
    ],
  });
}
function un(e) {
  return e.method + ` · ` + vi(e.date) + ` · ` + bi(e.amount);
}
function dn() {
  return {
    key: crypto.randomUUID(),
    kind: `Торт`,
    title: ``,
    item: ``,
    kg: ``,
    qty: 1,
    design: ``,
    pics: [],
  };
}
function fn({ lines: e, set: t, d: n, o: r, draftId: i }) {
  let [a, o] = React.useState(e[0]?.key),
    s = (e) =>
      e.kind === `Торт`
        ? Number(e.kg)
        : e.qty *
          Number(
            e.item == r.items?.find((t) => t.id === e.line)?.item
              ? e.unit_weight
              : n.catalog.find((t) => t.id == e.item)?.amount || 0,
          );
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      e.map((c, l) => {
        let u = (n) => t(e.map((e) => (c.key === e.key ? { ...e, ...n } : e))),
          d = c.kind === `Торт`,
          f = n.catalog
            .filter((e) => e.active && e.kind === (d ? `Начинка` : `Продукт`))
            .map((e) => [e.id, e.name]),
          p = r.items?.find((e) => e.id === c.line);
        if (p && p.kind === c.kind) {
          let e = f.findIndex((e) => e[0] === p.item);
          e < 0
            ? f.push([p.item, p.product + ` · архив`])
            : (f[e] = [p.item, p.product]);
        }
        return jsxRuntime.jsxs(
          `details`,
          {
            open: a === c.key,
            onInvalidCapture: () => o(c.key),
            children: [
              jsxRuntime.jsxs(`summary`, {
                onClick: (e) => {
                  (e.preventDefault(), o(a === c.key ? null : c.key));
                },
                children: [
                  `Позиция `,
                  l + 1,
                  ` ·`,
                  ` `,
                  c.title || f.find((e) => e[0] == c.item)?.[1] || c.kind,
                  ` ·`,
                  ` `,
                  +s(c).toFixed(3),
                  ` кг`,
                ],
              }),
              jsxRuntime.jsx(`div`, {
                className: `line`,
                children:
                  e.length > 1 &&
                  jsxRuntime.jsx(`button`, {
                    type: `button`,
                    className: `light`,
                    onClick: () => {
                      confirm(`Убрать позицию из заказа?`) &&
                        t(e.filter((e) => e.key !== c.key));
                    },
                    children: `Убрать позицию`,
                  }),
              }),
              jsxRuntime.jsxs(`div`, {
                className: `grid`,
                children: [
                  jsxRuntime.jsx(I, {
                    l: `Тип`,
                    opts: [`Торт`, [`Продукт`, `Изделие из каталога`]],
                    value: c.kind,
                    onChange: (e) => {
                      ((!c.pics.length && !c.line) ||
                        confirm(
                          `Сменить тип? Референсы этой позиции не перейдут в новый тип.`,
                        )) &&
                        u({
                          ...dn(),
                          key: c.key,
                          kind: e.target.value,
                          line: void 0,
                        });
                    },
                  }),
                  d &&
                    jsxRuntime.jsx(I, {
                      l: `Название торта`,
                      name: `title`,
                      placeholder: `Например, Лесная сказка`,
                      maxLength: 120,
                      value: c.title,
                      onChange: (e) => u({ title: e.target.value }),
                    }),
                  jsxRuntime.jsx(I, {
                    l: d ? `Начинка` : `Изделие`,
                    name: `item`,
                    required: !0,
                    opts: [[``, `Выберите…`], ...f],
                    value: c.item,
                    onChange: (e) => u({ item: e.target.value }),
                  }),
                  d
                    ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
                        children: [
                          jsxRuntime.jsx(I, {
                            l: `Вес, кг`,
                            name: `kg`,
                            type: `number`,
                            step: `.001`,
                            min: `.001`,
                            required: !0,
                            value: c.kg,
                            onChange: (e) => u({ kg: e.target.value }),
                          }),
                          jsxRuntime.jsx(I, {
                            name: `design`,
                            l: `Пожелания к торту`,
                            placeholder: `Например, надпись или цвет`,
                            value: c.design,
                            maxLength: 1500,
                            onChange: (e) => u({ design: e.target.value }),
                          }),
                          jsxRuntime.jsx(I, {
                            l: `Референсы · JPEG, PNG до 8 МБ`,
                            type: `file`,
                            multiple: !0,
                            accept: `image/png,image/jpeg`,
                            onChange: (e) => {
                              (u({ pics: [...c.pics, ...e.target.files] }),
                                (e.target.value = ``));
                            },
                          }),
                        ],
                      })
                    : jsxRuntime.jsx(I, {
                        l: `Штук · ` + s(c).toFixed(3) + ` кг`,
                        name: `qty`,
                        type: `number`,
                        min: `1`,
                        required: !0,
                        value: c.qty,
                        onChange: (e) => u({ qty: e.target.value }),
                      }),
                ],
              }),
              !d &&
                jsxRuntime.jsx(Ct, {
                  photo: n.catalog.find((e) => e.id === Number(c.item))?.photo,
                }),
              c.line && jsxRuntime.jsx(xt, { d: n, oid: r.id, line: c.line }),
              jsxRuntime.jsx(bt, {
                entries: (c.photos ?? []).map((e) => ({
                  src: `/draft-photo/` + i + `/` + e,
                  kind: `Фото черновика`,
                })),
                remove: (e) =>
                  u({ photos: c.photos.filter((t, n) => n !== e) }),
              }),
              jsxRuntime.jsx(St, {
                files: c.pics,
                remove: (e) => u({ pics: c.pics.filter((t, n) => e !== n) }),
              }),
            ],
          },
          c.key,
        );
      }),
      jsxRuntime.jsxs(`div`, {
        className: `line`,
        children: [
          jsxRuntime.jsx(`button`, {
            type: `button`,
            className: `light`,
            onClick: () => {
              let n = dn();
              (t([...e, n]), o(n.key));
            },
            children: `＋ Добавить позицию`,
          }),
          jsxRuntime.jsxs(`b`, {
            children: [
              `Всего `,
              +e.reduce((e, t) => e + s(t), 0).toFixed(3),
              ` кг`,
            ],
          }),
        ],
      }),
      jsxRuntime.jsx(`small`, {
        children: `Название, декор, фото и комментарий для цеха видны кондитерам. Не указывайте в них цены и контакты.`,
      }),
    ],
  });
}
function pn({ d: e, o: t, i: n, run: r, onOpen: i, status: a, openLabel: o }) {
  let s = n.kind === `Торт`,
    c = e.user.admin
      ? e.tasks.find((e) => e.line === n.id && e.fin && e.category === 1)?.id
      : i && e.cakeStatus.find((e) => e.line === n.id)?.task;
  return jsxRuntime.jsxs(`article`, {
    className: `itemDetail cakeCard` + (i ? ` orderOverviewItem` : ``),
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `orderItemText`,
        children: [
          jsxRuntime.jsxs(`div`, {
            className: `line`,
            children: [
              i
                ? jsxRuntime.jsx(`button`, {
                    type: `button`,
                    className: `orderTitleButton`,
                    onClick: i,
                    "aria-label":
                      o ?? `Открыть заказ №` + t.id + ` · ` + n.title,
                    children: jsxRuntime.jsx(`strong`, { children: n.title }),
                  })
                : jsxRuntime.jsx(`strong`, { children: n.title }),
              jsxRuntime.jsxs(`b`, {
                children: [+n.kg, ` кг`, !s && ` · ` + n.qty + ` шт.`],
              }),
            ],
          }),
          a &&
            jsxRuntime.jsx(`small`, {
              className: `orderItemStatus`,
              children: a,
            }),
          s &&
            jsxRuntime.jsxs(`p`, {
              className: `fillingLabel`,
              children: [
                jsxRuntime.jsx(`small`, { children: `Начинка` }),
                ` `,
                n.product,
              ],
            }),
          n.design &&
            jsxRuntime.jsx(`p`, {
              className: `orderComment`,
              children: n.design,
            }),
        ],
      }),
      jsxRuntime.jsxs(`div`, {
        className: `orderItemMedia`,
        children: [
          jsxRuntime.jsx(Ct, { photo: n.photo }),
          jsxRuntime.jsx(xt, {
            d: e,
            oid: t.id,
            line: n.id,
            limit: i ? 1 : void 0,
          }),
          c &&
            jsxRuntime.jsx(xt, {
              d: e,
              task: c,
              kinds: e.user.admin ? void 0 : [`Весы`],
              limit: i ? 1 : void 0,
            }),
        ],
      }),
      r &&
        s &&
        jsxRuntime.jsx(I, {
          l: `Добавить референсы`,
          type: `file`,
          multiple: !0,
          accept: `image/png,image/jpeg`,
          onChange: (e) => {
            let i = [...e.target.files];
            ((e.target.value = ``),
              r(async () => {
                for (let e of i)
                  await R(`upload`, {
                    oid: t.id,
                    line: n.id,
                    data: await Ci(e),
                  });
              }));
          },
        }),
    ],
  });
}
function mn({ payments: e }) {
  return e.length
    ? jsxRuntime.jsx(`div`, {
        className: `orderOverviewTrail`,
        children: e.map((e) =>
          jsxRuntime.jsx(`span`, { children: un(e) }, e.id),
        ),
      })
    : null;
}
function hn({
  d: e,
  day: t,
  D: n,
  p: r,
  go: i,
  save: a,
  run: o,
  openInvoice: s,
  prefs: c,
  registerBack: l,
}) {
  let [u, d] = React.useState(``),
    [f, p] = React.useState(``),
    [m, h] = React.useState(``),
    g = r === 0,
    [_, v] = React.useState(c.range ?? `soon`);
  React.useEffect(() => v(c.range ?? `soon`), [c.range]);
  let [y, b] = React.useState(null),
    [x, S] = React.useState(0),
    [ee, C] = React.useState(!1),
    te = (e, t = !1) => {
      (S(window.scrollY), C(t), b(e), window.scrollTo(0, 0));
    },
    w = P(),
    ne = [1, 2].map((e) =>
      new Date(Date.parse(w) + e * 864e5).toISOString().slice(0, 10),
    ),
    E = e.calendar
      .filter(
        (e) =>
          (g
            ? _ === `all` ||
              (_ === `today` ? e.date === w : ne.includes(e.date))
            : e.date === t) &&
          (!m || e.place === m),
      )
      .map((e) => ({
        ...e,
        items: e.items.filter(
          (t) =>
            (!f || t.kind === f) &&
            [e.id, t.title, t.product, e.place, t.design, e.customer]
              .join(` `)
              .toLowerCase()
              .includes(u.trim().toLowerCase()),
        ),
      }))
      .filter((e) => e.items.length)
      .sort(
        (e, t) =>
          (c.order === `last`
            ? t.date.localeCompare(e.date)
            : e.date.localeCompare(t.date)) ||
          (e.time || `99:99`).localeCompare(t.time || `99:99`) ||
          e.id - t.id,
      ),
    re = e.calendar.find((e) => e.items.some((e) => e.id === y)),
    D = re?.items.find((e) => e.id === y);
  function ie(t) {
    let n = e.cakeStatus.find((e) => e.line === t);
    return n?.done
      ? `Готово`
      : n?.taken ||
          e.tasks.some(
            (e) => e.line === t && e.category === 1 && e.beg && !e.fin,
          )
        ? `В работе`
        : `Ожидает`;
  }
  if (
    (xi(l, !!D, `Назад к выдачам`, () => {
      (b(null), requestAnimationFrame(() => window.scrollTo(0, x)));
    }),
    D)
  ) {
    let t = { ...re, info: re },
      n = e.tasks.find((e) => e.line === D.id && !e.fin && e.category === 1);
    return jsxRuntime.jsxs(L, {
      children: [
        jsxRuntime.jsx(ln, { order: t, heading: `h2` }),
        jsxRuntime.jsx(sn, { order: re, save: a }),
        jsxRuntime.jsxs(`div`, {
          className: `orderWithContacts orderOverviewBody`,
          children: [
            jsxRuntime.jsxs(`div`, {
              children: [
                jsxRuntime.jsx(pn, { d: e, o: re, i: D, status: ie(D.id) }),
                n &&
                  !n.beg &&
                  jsxRuntime.jsx(`button`, {
                    className: `light`,
                    onClick: () => a(`start`, { id: n.id }),
                    children: `Взять задачу`,
                  }),
                jsxRuntime.jsx(en, {
                  d: e,
                  save: a,
                  run: o,
                  openInvoice: s,
                  item: D,
                  auto: ee,
                }),
              ],
            }),
            jsxRuntime.jsx(on, { order: t, readOnly: !0 }),
          ],
        }),
        jsxRuntime.jsx(mn, { payments: re.payments }),
      ],
    });
  }
  let ae = e.calendar.find((e) => e.date > t);
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      g &&
        jsxRuntime.jsx(`div`, {
          className: `row`,
          children: [
            [`soon`, `Завтра и послезавтра`],
            [`today`, `Сегодня`],
            [`all`, `Все даты`],
          ].map(([e, t]) =>
            jsxRuntime.jsx(
              `button`,
              {
                type: `button`,
                className: _ === e ? `` : `light`,
                onClick: () => v(e),
                children: t,
              },
              e,
            ),
          ),
        }),
      g
        ? jsxRuntime.jsxs(`div`, {
            className: `row`,
            children: [
              jsxRuntime.jsx(`input`, {
                type: `search`,
                "aria-label": `Поиск по заказам`,
                placeholder: `Торт, начинка, клиент или № заказа`,
                value: u,
                onChange: (e) => d(e.target.value),
              }),
              jsxRuntime.jsx(I, {
                opts: [
                  [``, `Все позиции`],
                  [`Торт`, `Только торты`],
                  [`Продукт`, `Изделия`],
                ],
                value: f,
                onChange: (e) => p(e.target.value),
              }),
              jsxRuntime.jsx(I, {
                opts: [
                  [``, `Все точки`],
                  ...new Set(e.calendar.map((e) => e.place)),
                ],
                value: m,
                onChange: (e) => h(e.target.value),
              }),
            ],
          })
        : jsxRuntime.jsxs(`h2`, { children: [`Выдача · `, vi(t)] }),
      !E.length &&
        jsxRuntime.jsx(L, {
          children: g ? `Заказов не найдено` : `На этот день заказов нет.`,
        }),
      E.map((t) =>
        jsxRuntime.jsxs(
          `article`,
          {
            className: `orderOverview`,
            "aria-label": `Заказ №` + t.id,
            children: [
              jsxRuntime.jsx(ln, { order: { ...t, info: t } }),
              jsxRuntime.jsx(sn, { order: t, save: a }),
              jsxRuntime.jsxs(`div`, {
                className: `orderWithContacts orderOverviewBody`,
                children: [
                  jsxRuntime.jsx(`div`, {
                    children: t.items.map((n) =>
                      jsxRuntime.jsxs(
                        `div`,
                        {
                          children: [
                            jsxRuntime.jsx(pn, {
                              d: e,
                              o: t,
                              i: n,
                              status: ie(n.id),
                              openLabel:
                                (n.kind === `Торт`
                                  ? `Открыть торт · `
                                  : `Открыть изделие · `) + n.title,
                              onOpen: () => te(n.id),
                            }),
                            jsxRuntime.jsx(en, {
                              d: e,
                              save: a,
                              run: o,
                              openInvoice: s,
                              compact: !0,
                              item: n,
                              onComplete: () => te(n.id, !0),
                            }),
                          ],
                        },
                        n.id,
                      ),
                    ),
                  }),
                  jsxRuntime.jsx(on, {
                    order: { ...t, info: t },
                    readOnly: !0,
                  }),
                ],
              }),
              jsxRuntime.jsx(mn, { payments: t.payments }),
              g &&
                jsxRuntime.jsx(`button`, {
                  className: `light`,
                  onClick: () => {
                    (n(t.date), i(1));
                  },
                  children: `Показать в календаре`,
                }),
            ],
          },
          t.id,
        ),
      ),
      !g &&
        ae &&
        jsxRuntime.jsxs(`button`, {
          className: `light`,
          onClick: () => n(ae.date),
          children: [`Следующая выдача · `, vi(ae.date)],
        }),
      jsxRuntime.jsx(`p`, {
        children: `Все заказы цеха по дате выдачи. Назначенные работы — в разделе «Мой план».`,
      }),
    ],
  });
}
async function gn(e, t) {
  if (
    confirm(
      `Убрать заказ в архив? Неначатые задачи будут сняты с плана. Оплаты, фото и история сохранятся.`,
    )
  )
    return e(`archive`, { id: t });
}
function _n({ d: e, save: t, prefs: n }) {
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
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(L, {
        children: [
          jsxRuntime.jsxs(`div`, {
            className: `grid`,
            children: [
              jsxRuntime.jsx(I, {
                l: `Поиск`,
                value: r,
                onChange: (e) => i(e.target.value),
                placeholder: `Номер, торт или клиент`,
              }),
              jsxRuntime.jsx(I, {
                l: `Показать`,
                value: a,
                onChange: (e) => o(e.target.value),
                opts: [
                  [`active`, `В работе и выполненные`],
                  [`archive`, `Архив`],
                  [`all`, `Все`],
                ],
              }),
              jsxRuntime.jsx(I, {
                l: `Выдача с`,
                type: `date`,
                value: s,
                onChange: (e) => c(e.target.value),
              }),
              jsxRuntime.jsx(I, {
                l: `Выдача по`,
                type: `date`,
                value: l,
                onChange: (e) => u(e.target.value),
              }),
            ],
          }),
          jsxRuntime.jsxs(`p`, {
            className: `row`,
            children: [
              jsxRuntime.jsxs(`strong`, { children: [`Тортов · `, p] }),
              jsxRuntime.jsxs(`span`, { children: [`Заказов · `, f.length] }),
              jsxRuntime.jsxs(`span`, {
                children: [`Стоимость заказов · `, bi(m)],
              }),
            ],
          }),
          jsxRuntime.jsx(`small`, {
            children: `Для заказа из нескольких позиций указана общая стоимость заказа. Сумма учитывает выбранные фильтры.`,
          }),
        ],
      }),
      !f.length &&
        jsxRuntime.jsx(L, { children: `Заказы по этим фильтрам не найдены.` }),
      f.map((n) =>
        jsxRuntime.jsxs(
          `article`,
          {
            className: `compactOrder`,
            children: [
              jsxRuntime.jsxs(`div`, {
                className: `line`,
                children: [
                  jsxRuntime.jsxs(`strong`, {
                    children: [`№`, n.id, ` · `, vi(n.date), ` `, n.time],
                  }),
                  jsxRuntime.jsxs(`span`, {
                    children: [n.customer || `Без имени`, ` · `, bi(n.price)],
                  }),
                ],
              }),
              n.cakes.map((t) =>
                jsxRuntime.jsxs(
                  `div`,
                  {
                    className: `compactItem`,
                    children: [
                      jsxRuntime.jsx(xt, {
                        d: e,
                        oid: n.id,
                        line: t.id,
                        limit: 1,
                      }),
                      jsxRuntime.jsxs(`span`, {
                        children: [
                          jsxRuntime.jsx(`strong`, { children: t.title }),
                          ` · `,
                          +t.kg,
                          ` кг`,
                        ],
                      }),
                    ],
                  },
                  t.id,
                ),
              ),
              jsxRuntime.jsx(`div`, {
                className: `row`,
                children: n.archived
                  ? jsxRuntime.jsx(`button`, {
                      className: `light`,
                      onClick: () => t(`restoreOrder`, { id: n.id }),
                      children: `Восстановить`,
                    })
                  : jsxRuntime.jsx(`button`, {
                      className: `light`,
                      "aria-label": `Убрать в архив заказ №` + n.id,
                      onClick: () => gn(t, n.id),
                      children: `В архив`,
                    }),
              }),
            ],
          },
          n.id,
        ),
      ),
    ],
  });
}
var vn = [
    `customer`,
    `contact`,
    `socialNetwork`,
    `socialHandle`,
    `channel`,
    `due`,
    `time`,
    `location`,
    `address`,
    `recipient`,
    `note`,
    `private`,
    `paymentAmount`,
    `paymentDate`,
    `reason`,
  ],
  yn = (e) => String(e ?? ``);
function bn(e, t) {
  let [n] = React.useState(() => e?.id ?? crypto.randomUUID()),
    [r, i] = React.useState(0),
    [a, o] = React.useState(e ? `Черновик сохранён` : ``),
    s = React.useRef({
      revision: e?.revision ?? 0,
      signature: ``,
      chain: Promise.resolve(),
      tokens: new WeakMap(),
      uploaded: new Set(),
      pending: null,
      finished: !1,
    }),
    c = React.useRef(t);
  c.current = t;
  function l() {
    let { form: e, lines: t, ...n } = c.current();
    if (!e) return null;
    let r = new FormData(e);
    n.fields = Object.fromEntries(
      vn.filter((e) => r.has(e)).map((e) => [e, r.get(e)]),
    );
    let i = new Map();
    return (
      (n.lines = t.map((e) => ({
        key: e.key,
        line: e.line,
        kind: e.kind,
        title: yn(e.title),
        item: yn(e.item),
        kg: yn(e.kg),
        qty: yn(e.qty),
        design: yn(e.design),
        unit_weight: yn(e.unit_weight),
        photos: [
          ...(e.photos ?? []),
          ...e.pics.map((e) => {
            s.current.tokens.has(e) ||
              s.current.tokens.set(e, crypto.randomUUID());
            let t = s.current.tokens.get(e);
            return (i.set(t, e), t);
          }),
        ],
      }))),
      { data: n, photos: i, signature: JSON.stringify(n) }
    );
  }
  function u(e) {
    let t = s.current,
      r = t.chain
        .catch(() => {})
        .then(async () => {
          if (!t.finished && e) {
            if (t.signature !== e.signature || !t.revision) {
              for (let [r, i] of e.photos)
                t.uploaded.has(r) ||
                  (await R(`orderDraftPhoto`, {
                    id: n,
                    token: r,
                    data: await Ci(i),
                  }),
                  t.uploaded.add(r));
              let r = await R(`saveOrderDraft`, {
                id: n,
                revision: t.revision,
                data: e.data,
              });
              ((t.revision = r.revision), (t.signature = e.signature));
              let i = new Set(e.data.lines.flatMap((e) => e.photos));
              t.uploaded = new Set([...t.uploaded].filter((e) => i.has(e)));
            }
            return { id: n, revision: t.revision, data: e.data };
          }
        });
    return ((t.chain = r), r);
  }
  return (
    React.useEffect(() => {
      if (!r) return;
      let e = l();
      ((s.current.pending = e), o(`Сохраняем черновик…`));
      let t = !0,
        n = setTimeout(() => {
          u(e)
            .then(() => {
              t && o(`Черновик сохранён`);
            })
            .catch((e) => {
              t && o(e.message);
            });
        }, 750);
      return () => {
        ((t = !1), clearTimeout(n));
      };
    }, [r]),
    React.useEffect(() => {
      let e = s.current,
        t = (t) => {
          !e.finished &&
            e.pending &&
            e.pending.signature !== e.signature &&
            (t.preventDefault(), (t.returnValue = ``));
        };
      return (
        window.addEventListener(`beforeunload`, t),
        () => {
          (window.removeEventListener(`beforeunload`, t),
            !e.finished && e.pending && u(e.pending).catch(() => {}));
        }
      );
    }, []),
    {
      id: n,
      status: a,
      changed: () => i((e) => e + 1),
      dirty: r > 0,
      flush: async () => {
        let e = l();
        return ((s.current.pending = e), u(e));
      },
      done: () => {
        s.current.finished = !0;
      },
    }
  );
}
var xn = (e, t, n = `text`, r = {}) =>
  jsxRuntime.jsx(I, { l: e, name: t, type: n, ...r }, t);
function Sn(e, t) {
  if (!e || t == null) return ``;
  let n = Date.parse(P());
  for (let r = 0; r <= t; r++)
    if (new Date(n + r * 864e5).toISOString().slice(5, 10) === e.slice(5))
      return `🎂 День рождения ` + vi(e).slice(0, 5);
  return ``;
}
function Cn({
  d: e,
  M: t,
  initial: n,
  selected: r,
  onPick: i,
  recipient: a,
  setRecipient: o,
  skip: s,
  setSkip: c,
  children: l,
}) {
  let [u, d] = React.useState([]),
    { customer: f, contact: p } = a;
  return (
    React.useEffect(() => {
      let e = !0;
      return (
        n &&
          R(`card`, { id: n })
            .then(({ guest: t }) => {
              e && t && i(t, !1);
            })
            .catch((n) => {
              e && t(n.message);
            }),
        () => {
          e = !1;
        }
      );
    }, [n]),
    React.useEffect(() => {
      if (r || s || (f.trim().length < 2 && p.replace(/\D/g, ``).length < 5))
        return;
      let e = !0,
        n = setTimeout(async () => {
          try {
            let t = await R(`orderGuestMatches`, { name: f, raw: p });
            e && d(t);
          } catch (n) {
            e && t(n.message);
          }
        }, 250);
      return () => {
        ((e = !1), clearTimeout(n));
      };
    }, [f, p, r, s]),
    jsxRuntime.jsxs(L, {
      title: `Клиент`,
      children: [
        l,
        jsxRuntime.jsx(an, {
          recipient: a,
          change: (e) => {
            ((e.customer !== f || e.contact !== p) && (d([]), r && i(null)),
              o(e));
          },
        }),
        r
          ? jsxRuntime.jsxs(`div`, {
              className: `row`,
              children: [
                jsxRuntime.jsxs(`span`, {
                  children: [
                    r.name || f,
                    r.balance != null && ` · ` + r.balance + ` б.`,
                  ],
                }),
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  className: `light`,
                  onClick: () => i(null),
                  children: `Снять выбор`,
                }),
              ],
            })
          : jsxRuntime.jsxs(jsxRuntime.Fragment, {
              children: [
                !s &&
                  u.map((t) =>
                    jsxRuntime.jsxs(
                      `div`,
                      {
                        className: `line`,
                        children: [
                          jsxRuntime.jsxs(`span`, {
                            children: [
                              t.name,
                              ` · `,
                              t.raw,
                              ` · `,
                              t.balance,
                              ` б.`,
                              ` `,
                              Sn(t.birth, e.settings.days),
                            ],
                          }),
                          jsxRuntime.jsx(`button`, {
                            type: `button`,
                            className: `light`,
                            onClick: () => i(t),
                            children: `Выбрать гостя`,
                          }),
                        ],
                      },
                      t.id,
                    ),
                  ),
                !s &&
                  jsxRuntime.jsx(`p`, {
                    children:
                      f.trim() && p.trim()
                        ? `Новый гость появится в бонусной базе при сохранении заказа.`
                        : `Имя и телефон можно оставить пустыми. Заказ сохранится без бонусной привязки.`,
                  }),
                jsxRuntime.jsxs(`label`, {
                  className: `productionCheck`,
                  children: [
                    jsxRuntime.jsx(`input`, {
                      type: `checkbox`,
                      checked: s,
                      onChange: (e) => c(e.target.checked),
                    }),
                    `Без бонусной привязки`,
                  ],
                }),
              ],
            }),
      ],
    })
  );
}
function wn(e) {
  return (
    `Накладная №` +
    e.id +
    ` · ` +
    (e.status || `На проверке`) +
    ` · ` +
    e.kg +
    ` кг`
  );
}
function Tn({ order: e, d: t, open: n }) {
  let r = t.tasks.filter((t) => t.oid === e.id),
    i = t.invoices.filter((e) => r.some((t) => t.id === e.task)),
    a = t.payments.filter((t) => t.oid === e.id),
    o = t.released.some((t) => t.id === e.id);
  return jsxRuntime.jsxs(`article`, {
    className: `orderOverview`,
    "aria-label": `Заказ №` + e.id,
    children: [
      jsxRuntime.jsx(ln, { order: e }),
      jsxRuntime.jsx(cn, { acknowledgements: e.acknowledgements }),
      jsxRuntime.jsxs(`div`, {
        className: `orderWithContacts orderOverviewBody`,
        children: [
          jsxRuntime.jsx(`div`, {
            children: e.items.map((i) => {
              let a = r.filter((e) => e.line === i.id && e.category === 1),
                s = a.some((e) => e.fin)
                  ? `Готово`
                  : o
                    ? a.some((e) => e.beg)
                      ? `В работе`
                      : `В очереди`
                    : `Ожидает оплаты`;
              return jsxRuntime.jsx(
                pn,
                { d: t, o: e, i, status: s, onOpen: () => n(e.id) },
                i.id,
              );
            }),
          }),
          jsxRuntime.jsx(on, { order: e, readOnly: !0 }),
        ],
      }),
      (a.length > 0 || i.length > 0) &&
        jsxRuntime.jsxs(`div`, {
          className: `orderOverviewTrail`,
          children: [
            a.map((e) => jsxRuntime.jsx(`span`, { children: un(e) }, e.id)),
            i.map((e) => jsxRuntime.jsx(`span`, { children: wn(e) }, e.id)),
          ],
        }),
    ],
  });
}
function En(e) {
  let { d: t, day: n, save: r, prefs: i } = e,
    [a, o] = React.useState(null),
    [s, c] = React.useState(!1),
    [l, u] = React.useState(null),
    [d, f] = React.useState(!1),
    [p, m] = React.useState(i.range ?? `soon`),
    [h, g] = React.useState(0),
    [_, v] = React.useState(``),
    [y, b] = React.useState(``),
    [x, S] = React.useState(``);
  React.useEffect(() => m(i.range ?? `soon`), [i.range]);
  let ee = new Date(Date.parse(P()) + 864e5).toISOString().slice(0, 10),
    C = t.orders.filter(
      (e) =>
        (!y || e.items.some((e) => e.kind === y)) &&
        (!x || e.info.place === x) &&
        (p === `all` ||
          (p === `date`
            ? e.date === n
            : p === `today`
              ? e.date === P()
              : [P(), ee].includes(e.date))) &&
        [
          e.id,
          e.product,
          e.info.customer,
          e.info.contact,
          e.info.socialHandle,
          ...e.items.map((e) => e.product),
        ]
          .join(` `)
          .toLowerCase()
          .includes(_.toLowerCase()),
    );
  C.sort(
    (e, t) =>
      (i.order === `last`
        ? t.date.localeCompare(e.date)
        : e.date.localeCompare(t.date)) ||
      (e.info.time || `99:99`).localeCompare(t.info.time || `99:99`) ||
      e.id - t.id,
  );
  let te = t.orders.find((e) => e.id === l),
    w = () => {
      (u(null), requestAnimationFrame(() => window.scrollTo(0, h)));
    },
    ne = (e) => {
      (g(window.scrollY), u(e), window.scrollTo(0, 0));
    };
  return (
    xi(e.registerBack, !(!te || a), `Назад к заказам`, w),
    a
      ? jsxRuntime.jsx(er, { ...e, o: a, close: () => o(null) })
      : jsxRuntime.jsx(jsxRuntime.Fragment, {
          children: te
            ? jsxRuntime.jsx(`section`, {
                children: [te].map((n) =>
                  jsxRuntime.jsxs(
                    `div`,
                    {
                      children: [
                        jsxRuntime.jsx(ln, { order: n, heading: `h2` }),
                        jsxRuntime.jsx(cn, {
                          acknowledgements: n.acknowledgements,
                        }),
                        jsxRuntime.jsxs(`div`, {
                          className: `orderWithContacts`,
                          children: [
                            jsxRuntime.jsx(`div`, {
                              children: n.items.map((r) =>
                                jsxRuntime.jsx(
                                  pn,
                                  { d: t, o: n, i: r, run: e.run },
                                  r.id,
                                ),
                              ),
                            }),
                            jsxRuntime.jsx(on, { order: n, save: r }),
                          ],
                        }),
                        t.tasks
                          .filter((e) => e.oid === n.id)
                          .map((e) =>
                            jsxRuntime.jsxs(
                              `p`,
                              {
                                children: [
                                  vi(e.date),
                                  ` · `,
                                  e.description,
                                  ` ·`,
                                  ` `,
                                  e.fin ? `Готово` : `В плане`,
                                ],
                              },
                              e.id,
                            ),
                          ),
                        t.invoices
                          .filter((e) =>
                            t.tasks.some(
                              (t) => t.id === e.task && t.oid === n.id,
                            ),
                          )
                          .map((e) =>
                            jsxRuntime.jsx(`p`, { children: wn(e) }, e.id),
                          ),
                        jsxRuntime.jsx(`p`, {
                          children: `Фактическая себестоимость · Нет данных iiko`,
                        }),
                        t.payments
                          .filter((e) => e.oid === n.id)
                          .map((e) =>
                            jsxRuntime.jsx(`p`, { children: un(e) }, e.id),
                          ),
                        +n.rest > 0 &&
                          jsxRuntime.jsxs(
                            `form`,
                            {
                              className: `row`,
                              onSubmit: (e) => {
                                (e.preventDefault(),
                                  confirm(`Подтвердить поступление денег?`) &&
                                    r(`pay`, {
                                      ...F(e),
                                      id: n.id,
                                      rest: n.rest,
                                      event: crypto.randomUUID(),
                                    }));
                              },
                              children: [
                                xn(`Сумма ₽`, `amount`, `number`, {
                                  step: 0.01,
                                  min: 0.01,
                                  max: n.rest,
                                  defaultValue: n.rest,
                                  required: !0,
                                }),
                                jsxRuntime.jsx(I, {
                                  l: `Способ`,
                                  name: `method`,
                                  defaultValue:
                                    n.info.paymentMode === `transfer`
                                      ? `Перевод`
                                      : `Наличные`,
                                  opts: [`Наличные`, `Перевод`],
                                }),
                                xn(`Дата оплаты`, `paid`, `date`, {
                                  defaultValue:
                                    n.info.paymentMode === `cash`
                                      ? n.date
                                      : P(),
                                }),
                                jsxRuntime.jsx(`button`, {
                                  children: `Принять оплату`,
                                }),
                              ],
                            },
                            n.rest,
                          ),
                        jsxRuntime.jsxs(`div`, {
                          className: `row`,
                          children: [
                            jsxRuntime.jsx(`button`, {
                              className: `light`,
                              onClick: () => o(n),
                              children: `Изменить`,
                            }),
                            jsxRuntime.jsx(`button`, {
                              className: `light`,
                              onClick: async () => {
                                (await gn(r, n.id)) && w();
                              },
                              children: `В архив`,
                            }),
                          ],
                        }),
                      ],
                    },
                    n.id,
                  ),
                ),
              })
            : jsxRuntime.jsxs(`div`, {
                children: [
                  jsxRuntime.jsxs(`div`, {
                    className: `row`,
                    children: [
                      jsxRuntime.jsx(`button`, {
                        onClick: () => o({}),
                        children: `＋ Новый заказ`,
                      }),
                      jsxRuntime.jsxs(`button`, {
                        type: `button`,
                        className: `light`,
                        onClick: () => c(!s),
                        "aria-expanded": s,
                        children: [`Черновики `, t.orderDrafts.length || ``],
                      }),
                      jsxRuntime.jsx(`button`, {
                        className: `light`,
                        onClick: () => f(!d),
                        "aria-label": `Календарь заказов`,
                        children: `▦ Календарь`,
                      }),
                      jsxRuntime.jsx(I, {
                        l: `Период`,
                        value: p,
                        onChange: (e) => m(e.target.value),
                        opts: [
                          [`soon`, `Сегодня и завтра`],
                          [`today`, `Сегодня`],
                          [`date`, `Выбранный день`],
                          [`all`, `Все даты`],
                        ],
                      }),
                      jsxRuntime.jsx(I, {
                        l: `Тип`,
                        value: y,
                        onChange: (e) => b(e.target.value),
                        opts: [
                          [``, `Все типы`],
                          `Торт`,
                          [`Продукт`, `Изделие`],
                        ],
                      }),
                      jsxRuntime.jsx(I, {
                        l: `Точка выдачи`,
                        value: x,
                        onChange: (e) => S(e.target.value),
                        opts: [
                          [``, `Все точки`],
                          ...new Set(t.orders.map((e) => e.info.place)),
                        ],
                      }),
                      jsxRuntime.jsx(`input`, {
                        placeholder: `Номер, клиент, изделие`,
                        value: _,
                        onChange: (e) => v(e.target.value),
                      }),
                    ],
                  }),
                  s &&
                    jsxRuntime.jsxs(L, {
                      title: `Черновики заказов`,
                      children: [
                        !t.orderDrafts.length &&
                          jsxRuntime.jsx(`p`, {
                            children: `Пока нет черновиков.`,
                          }),
                        t.orderDrafts.map((n) =>
                          jsxRuntime.jsxs(
                            `div`,
                            {
                              className: `line`,
                              children: [
                                jsxRuntime.jsxs(`span`, {
                                  children: [
                                    n.customer ||
                                      (n.source
                                        ? `Заказ №` + n.source
                                        : `Новый заказ`),
                                    ` `,
                                    `· `,
                                    yi(n.updated_at),
                                  ],
                                }),
                                jsxRuntime.jsx(`button`, {
                                  type: `button`,
                                  className: `light`,
                                  onClick: async () => {
                                    let r = await e.run(() =>
                                      R(`orderDraft`, { id: n.id }),
                                    );
                                    if (!r) return;
                                    let i =
                                      r.data.source &&
                                      t.orders.find(
                                        (e) => e.id === r.data.source,
                                      );
                                    r.data.source && !i
                                      ? e.M(
                                          `Исходный заказ недоступен. Черновик сохранён.`,
                                        )
                                      : o({ ...i, draft: r });
                                  },
                                  children: `Продолжить`,
                                }),
                              ],
                            },
                            n.id,
                          ),
                        ),
                      ],
                    }),
                  d &&
                    jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(I, {
                          l: `Дата выдачи`,
                          type: `date`,
                          value: n,
                          onChange: (t) => {
                            (e.D(t.target.value || P()), m(`date`));
                          },
                        }),
                        jsxRuntime.jsx(ea, {
                          ...e,
                          p: 1,
                          D: (t) => {
                            (e.D(t), m(`date`));
                          },
                        }),
                      ],
                    }),
                  (p === `soon`
                    ? [P(), ee]
                    : p === `date`
                      ? [n]
                      : [...new Set(C.map((e) => e.date))]
                  ).map((e) =>
                    jsxRuntime.jsxs(
                      `div`,
                      {
                        className: `orderGroup`,
                        children: [
                          jsxRuntime.jsx(`h2`, {
                            children:
                              e === P()
                                ? `Сегодня`
                                : e === ee
                                  ? `Завтра`
                                  : vi(e),
                          }),
                          !C.some((t) => t.date === e) &&
                            jsxRuntime.jsx(`p`, {
                              children: `На эту дату заказов нет.`,
                            }),
                          C.filter((t) => t.date === e).map((e) =>
                            jsxRuntime.jsx(
                              Tn,
                              { order: e, d: t, open: ne },
                              e.id,
                            ),
                          ),
                        ],
                      },
                      e,
                    ),
                  ),
                  !C.length && p === `all` && jsxRuntime.jsx(Si, {}),
                ],
              }),
        })
  );
}
function er(e) {
  let { o: t, d: n, close: r, run: i } = e,
    a = t.info || {},
    o = t.draft?.data,
    s = o?.fields,
    c = React.useRef(null),
    [l, u] = React.useState(() => rn(s ?? a)),
    [d, f] = React.useState(s?.channel ?? a.channel ?? ``),
    [p, m] = React.useState(o?.skipGuest ?? !(!t.id || t.guest)),
    h = o ? o.guest : t.guest,
    [g, _] = React.useState(() =>
      o
        ? o.lines.map((e) => ({ ...e, pics: [] }))
        : (function (e) {
            return (
              e.items?.map((e) => ({
                ...dn(),
                ...e,
                line: e.id,
                title: e.title === e.product ? `` : e.title,
                design: e.design || ``,
              })) || [dn()]
            );
          })(t),
    ),
    [v, y] = React.useState(o?.delivery ?? !!a.delivery),
    [b, x] = React.useState(o?.price ?? (t.price || ``)),
    [S, ee] = React.useState(
      o?.mode ?? (t.info?.paymentMode || (t.id ? `legacy` : `pending`)),
    ),
    [C, te] = React.useState(s?.due ?? t.date ?? e.day),
    [w, ne] = React.useState(o ? o.manual : t.reason ? t.award : null),
    [E, re] = React.useState(h ? { id: h } : null),
    [D, ie] = React.useState(0),
    ae = o?.sourceRevision ?? t.revision,
    O = bn(t.draft, () => ({
      form: c.current,
      lines: g,
      source: t.id,
      sourceRevision: ae,
      guest: E?.id,
      mode: S,
      delivery: v,
      skipGuest: p,
      price: String(b),
      manual: w == null ? null : String(w),
    }));
  async function oe() {
    (!O.dirty || (await i(() => O.flush()))) && (O.done(), r());
  }
  xi(e.registerBack, !0, `Назад из конструктора`, oe);
  let se = Math.round(Math.round(b * 100) / 1e3),
    ce = (e) => [
      [``, `Выберите…`],
      ...n.catalog
        .filter((t) => t.kind === e && t.active)
        .map((e) => [e.id, e.name]),
    ];
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `line`,
        children: [
          jsxRuntime.jsx(`h2`, {
            children: t.id ? `Заказ №` + t.id : `Новый заказ`,
          }),
          jsxRuntime.jsx(`button`, {
            className: `light`,
            onClick: oe,
            children: `Закрыть`,
          }),
        ],
      }),
      jsxRuntime.jsxs(`form`, {
        ref: c,
        onChange: O.changed,
        onSubmit: async (e) => {
          e.preventDefault();
          let n = {
            ...F(e),
            payment:
              S === `legacy`
                ? void 0
                : {
                    mode: S,
                    amount: F(e).paymentAmount || b,
                    date: F(e).paymentDate,
                  },
            delivery: v,
            guest: E?.id,
            guestMode: E || p ? `unlinked` : `auto`,
            award: w,
            id: t.id,
            revision: ae,
          };
          (!t.guest || E || confirm(`Убрать связь с гостем?`)) &&
            (await i(async () => {
              let e = await O.flush();
              return R(`order`, {
                ...n,
                draft: { id: e.id, revision: e.revision },
                items: e.data.lines.map(({ photos: e, ...t }) => ({
                  ...t,
                  refs: e,
                })),
              });
            })) &&
            (O.done(), r());
        },
        children: [
          jsxRuntime.jsxs(`div`, {
            className: `orderWithContacts`,
            children: [
              jsxRuntime.jsx(`div`, {
                children: jsxRuntime.jsx(fn, {
                  lines: g,
                  set: (e) => {
                    (_(e), O.changed());
                  },
                  d: n,
                  o: t,
                  draftId: O.id,
                }),
              }),
              jsxRuntime.jsx(Cn, {
                ...e,
                initial: h,
                selected: E,
                recipient: l,
                setRecipient: u,
                skip: p,
                setSkip: m,
                onPick: (e, t = !0) => {
                  t
                    ? (re(e),
                      O.changed(),
                      e &&
                        u((t) => ({ ...t, customer: e.name, contact: e.raw })),
                      ie(0))
                    : re((t) => (t?.id === e.id ? e : t));
                },
                children: jsxRuntime.jsx(I, {
                  l: `Откуда пришёл заказ`,
                  name: `channel`,
                  opts: ce(`Канал`),
                  value: d,
                  onChange: (e) => {
                    let t = e.target.value;
                    f(t);
                    let r = nn(n.catalog.find((e) => e.id === Number(t))?.name);
                    r &&
                      r !== l.socialNetwork &&
                      u({
                        ...l,
                        socialNetwork: r,
                        socialHandle: l.socialNetwork ? `` : l.socialHandle,
                      });
                  },
                  required: !0,
                }),
              }),
            ],
          }),
          jsxRuntime.jsx(L, {
            title: `Получение`,
            children: jsxRuntime.jsxs(`div`, {
              className: `grid`,
              children: [
                xn(`Выдача`, `due`, `date`, {
                  required: !0,
                  value: C,
                  onChange: (e) => te(e.target.value),
                }),
                xn(`Время`, `time`, `time`, {
                  defaultValue: s?.time ?? a.time,
                }),
                jsxRuntime.jsx(I, {
                  l: `Точка выдачи`,
                  name: `location`,
                  opts: ce(`Точка`),
                  defaultValue: s?.location ?? a.location,
                  required: !0,
                }),
                jsxRuntime.jsx(I, {
                  l: `Получение`,
                  opts: [`Самовывоз`, `Доставка`],
                  value: v ? `Доставка` : `Самовывоз`,
                  onChange: () => y(!v),
                }),
                v &&
                  jsxRuntime.jsxs(jsxRuntime.Fragment, {
                    children: [
                      xn(`Адрес`, `address`, `text`, {
                        defaultValue: s?.address ?? a.address,
                        required: !0,
                      }),
                      xn(`Получатель и контакт`, `recipient`, `text`, {
                        defaultValue: s?.recipient ?? a.recipient,
                      }),
                    ],
                  }),
                xn(`Для цеха · без контактов и цен`, `note`, `text`, {
                  defaultValue: s?.note ?? a.note,
                }),
                xn(`Личная заметка`, `private`, `text`, {
                  defaultValue: s?.private ?? a.private,
                }),
              ],
            }),
          }),
          jsxRuntime.jsx(L, {
            title: `Оплата`,
            children: jsxRuntime.jsxs(`div`, {
              className: `grid`,
              children: [
                jsxRuntime.jsx(I, {
                  l: `Стоимость всего заказа, ₽`,
                  name: `price`,
                  type: `number`,
                  min: `.01`,
                  step: `.01`,
                  required: !0,
                  value: b,
                  onChange: (e) => x(e.target.value),
                }),
                jsxRuntime.jsx(I, {
                  l: `Как оплачен заказ`,
                  value: S,
                  onChange: (e) => ee(e.target.value),
                  opts: [
                    ...(S === `legacy`
                      ? [[`legacy`, `Оставить как есть`]]
                      : []),
                    [`pending`, `Ожидаем оплату`],
                    [`transfer`, `Перевод получен`],
                    [`cash`, `Наличные при выдаче`],
                    [`cashPaid`, `Наличные получены`],
                  ],
                }),
                [`transfer`, `cashPaid`].includes(S) &&
                  jsxRuntime.jsxs(jsxRuntime.Fragment, {
                    children: [
                      jsxRuntime.jsx(
                        I,
                        {
                          l: `Дата оплаты`,
                          type: `date`,
                          name: `paymentDate`,
                          defaultValue:
                            s?.paymentDate ?? (S === `cashPaid` ? C : P()),
                          required: !0,
                        },
                        S,
                      ),
                      jsxRuntime.jsx(I, {
                        l: `Получено, ₽`,
                        name: `paymentAmount`,
                        type: `number`,
                        min: `.01`,
                        max: b || void 0,
                        step: `.01`,
                        placeholder: b || `Вся сумма`,
                        defaultValue: s?.paymentAmount,
                      }),
                    ],
                  }),
                S === `cash` &&
                  jsxRuntime.jsxs(`p`, {
                    children: [`Оплата при выдаче · `, vi(C)],
                  }),
                E?.balance != null &&
                  jsxRuntime.jsxs(jsxRuntime.Fragment, {
                    children: [
                      jsxRuntime.jsx(I, {
                        l: `Бонусы к начислению`,
                        type: `number`,
                        required: !0,
                        min: 0,
                        value: w ?? se,
                        onChange: (e) => ne(e.target.value),
                      }),
                      jsxRuntime.jsxs(`button`, {
                        type: `button`,
                        className: `light`,
                        onClick: () => ne(null),
                        children: [`Вернуть 10% · `, se],
                      }),
                      w != null &&
                        xn(`Причина изменения`, `reason`, `text`, {
                          required: !0,
                          defaultValue: s?.reason ?? t.reason,
                        }),
                      jsxRuntime.jsx(I, {
                        l: `Списать бонусы · только расчёт`,
                        type: `number`,
                        min: 0,
                        max: Math.min(
                          +E.balance,
                          +b,
                          n.settings.cap ? (b * n.settings.cap) / 100 : 1 / 0,
                        ),
                        value: D,
                        onChange: (e) => ie(e.target.value),
                      }),
                      jsxRuntime.jsx(`button`, {
                        type: `button`,
                        className: `light`,
                        onClick: () =>
                          e.save(`quote`, { id: E.id, points: D, price: b }),
                        children: `Проверить лимит`,
                      }),
                      jsxRuntime.jsxs(`p`, {
                        children: [
                          `После возможного списания `,
                          bi(b - D),
                          `. Списание отключено.`,
                        ],
                      }),
                    ],
                  }),
              ],
            }),
          }),
          jsxRuntime.jsxs(`div`, {
            className: `row`,
            children: [
              jsxRuntime.jsxs(`button`, {
                children: [`Сохранить заказ · `, bi(b)],
              }),
              jsxRuntime.jsx(`button`, {
                type: `button`,
                className: `light`,
                onClick: async () => {
                  (await i(() => O.flush())) && (O.done(), r());
                },
                children: `В черновики`,
              }),
              O.status &&
                jsxRuntime.jsx(`small`, { role: `status`, children: O.status }),
            ],
          }),
        ],
      }),
    ],
  });
}
function tr({ guest: e, save: t, done: n }) {
  let [r, i] = React.useState(!1);
  return jsxRuntime.jsxs(`form`, {
    className: `guestForm`,
    onSubmit: async (i) => {
      i.preventDefault();
      let { name: a, raw: o, birth: s, social: c } = F(i);
      (await t(e ? `guestUpdate` : `guest`, {
        id: e?.id,
        name: a,
        raw: o,
        birth: s || null,
        social: c,
        confirm: !0,
        separate: r,
      })) && n();
    },
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `grid`,
        children: [
          jsxRuntime.jsx(I, {
            l: `ФИО`,
            name: `name`,
            defaultValue: e?.name,
            required: !0,
          }),
          jsxRuntime.jsx(I, {
            l: `Дата рождения`,
            name: `birth`,
            type: `date`,
            defaultValue: e?.birth,
          }),
          jsxRuntime.jsx(I, {
            l: `Номер телефона`,
            name: `raw`,
            type: `tel`,
            defaultValue: e?.raw,
            required: !0,
          }),
          jsxRuntime.jsx(I, {
            l: `Соцсеть`,
            name: `social`,
            defaultValue: e?.social || ``,
            placeholder: `@имя или ссылка`,
            maxLength: 250,
          }),
        ],
      }),
      jsxRuntime.jsxs(`details`, {
        children: [
          jsxRuntime.jsx(`summary`, { children: `Если есть совпадение` }),
          jsxRuntime.jsxs(`label`, {
            className: `viewToggle`,
            children: [
              jsxRuntime.jsx(`span`, {
                children: `Я проверил совпадение. Это другой гость.`,
              }),
              jsxRuntime.jsx(`input`, {
                type: `checkbox`,
                checked: r,
                onChange: (e) => i(e.target.checked),
              }),
            ],
          }),
        ],
      }),
      jsxRuntime.jsx(`button`, {
        children: e ? `Сохранить гостя` : `Добавить гостя`,
      }),
    ],
  });
}
function nr({ guest: e, d: t, save: n, M: r, reload: i }) {
  let [a, o] = React.useState(``),
    [s, c] = React.useState(null),
    l = React.useRef(null);
  return jsxRuntime.jsxs(`article`, {
    className: `guestCard`,
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `guestRow`,
        children: [
          jsxRuntime.jsxs(`div`, {
            className: `guestIdentity`,
            children: [
              jsxRuntime.jsx(`strong`, { children: e.name }),
              jsxRuntime.jsxs(`p`, {
                children: [
                  jsxRuntime.jsx(`a`, {
                    href: `tel:` + e.raw.replace(/[^+\d]/g, ``),
                    children: e.raw,
                  }),
                  e.birth &&
                    jsxRuntime.jsxs(`span`, {
                      children: [`День рождения · `, vi(e.birth)],
                    }),
                  e.social && jsxRuntime.jsx(`span`, { children: e.social }),
                ],
              }),
            ],
          }),
          jsxRuntime.jsxs(`div`, {
            className: `guestBalance`,
            children: [
              jsxRuntime.jsx(`small`, { children: `Баланс` }),
              jsxRuntime.jsxs(`strong`, {
                children: [Number(e.balance).toLocaleString(`ru`), ` б.`],
              }),
            ],
          }),
          jsxRuntime.jsxs(`form`, {
            className: `guestAdjust`,
            onSubmit: async (t) => {
              t.preventDefault();
              let o = t.currentTarget,
                s =
                  Number(F(t).amount) *
                  Number(t.nativeEvent.submitter?.value ?? 1);
              (l.current?.delta !== s &&
                (l.current = { delta: s, event: crypto.randomUUID() }),
                (await n(`adjust`, { id: e.id, ...l.current })) &&
                  (o.reset(),
                  (l.current = null),
                  i(),
                  a === `history` &&
                    c(
                      await R(`card`, { id: e.id }).catch(
                        (e) => (r(e.message), null),
                      ),
                    )));
            },
            children: [
              jsxRuntime.jsx(I, {
                l: `Сумма`,
                name: `amount`,
                type: `number`,
                step: `.001`,
                min: `.001`,
                max: `10000000`,
                inputMode: `decimal`,
                placeholder: `0`,
                required: !0,
              }),
              jsxRuntime.jsx(`button`, {
                type: `submit`,
                value: `1`,
                "aria-label": `Начислить бонусы`,
                children: `+`,
              }),
              jsxRuntime.jsx(`button`, {
                type: `submit`,
                className: `light`,
                value: `-1`,
                "aria-label": `Уменьшить баланс`,
                disabled: Number(e.balance) <= 0,
                children: `−`,
              }),
            ],
          }),
        ],
      }),
      jsxRuntime.jsxs(`div`, {
        className: `row guestActions`,
        children: [
          jsxRuntime.jsx(`button`, {
            type: `button`,
            className: `light`,
            "aria-expanded": a === `edit`,
            onClick: () => o(a === `edit` ? `` : `edit`),
            children: `Изменить`,
          }),
          jsxRuntime.jsx(`button`, {
            type: `button`,
            className: `light`,
            "aria-expanded": a === `history`,
            onClick: async () => {
              if (a === `history`) return o(``);
              (o(`history`), c(null));
              try {
                c(await R(`card`, { id: e.id }));
              } catch (e) {
                (o(``), r(e.message));
              }
            },
            children: `История`,
          }),
        ],
      }),
      a === `edit` &&
        jsxRuntime.jsx(tr, {
          guest: e,
          save: n,
          done: () => {
            (o(``), i());
          },
        }),
      a === `history` &&
        jsxRuntime.jsx(`div`, {
          className: `guestHistory`,
          children: s
            ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
                children: [
                  jsxRuntime.jsx(`h3`, { children: `Операции с бонусами` }),
                  !s.ledger.length &&
                    jsxRuntime.jsx(`p`, { children: `Операций пока нет.` }),
                  s.ledger.map((e) =>
                    jsxRuntime.jsxs(
                      `p`,
                      {
                        children: [
                          yi(e.at),
                          ` · `,
                          e.reason,
                          ` ·`,
                          ` `,
                          e.before,
                          ` → `,
                          e.after,
                          e.actor
                            ? ` · ` +
                              (t.users.find((t) => t.id === e.actor)?.name ||
                                `—`)
                            : ``,
                        ],
                      },
                      e.id,
                    ),
                  ),
                  s.orders.length > 0 &&
                    jsxRuntime.jsx(`h3`, { children: `Заказы` }),
                  s.orders.map((e) =>
                    jsxRuntime.jsxs(
                      `p`,
                      {
                        children: [
                          `№`,
                          e.id,
                          ` · `,
                          vi(e.due),
                          ` · `,
                          bi(e.price),
                        ],
                      },
                      e.id,
                    ),
                  ),
                ],
              })
            : jsxRuntime.jsx(`p`, { children: `Загружаем историю…` }),
        }),
    ],
  });
}
function rr({ d: e, save: t, run: n, M: r }) {
  let [i, a] = React.useState(``),
    [o, s] = React.useState(0),
    [c, l] = React.useState(!1),
    [u, d] = React.useState(null),
    [f, p] = React.useState(!1),
    [m, h] = React.useState(``),
    [g, _] = React.useState(0),
    v = () => _((e) => e + 1);
  return (
    React.useEffect(() => {
      let e = !0,
        t = setTimeout(async () => {
          try {
            let t = await R(`guestList`, { term: i, page: o, birthday: c });
            e && d(t);
          } catch (t) {
            e && r(t.message);
          } finally {
            e && p(!0);
          }
        }, 180);
      return () => {
        ((e = !1), clearTimeout(t));
      };
    }, [i, o, c, g]),
    jsxRuntime.jsxs(jsxRuntime.Fragment, {
      children: [
        jsxRuntime.jsxs(`div`, {
          className: `guestToolbar`,
          children: [
            jsxRuntime.jsx(I, {
              l: `Найти гостя`,
              value: i,
              type: `search`,
              maxLength: 250,
              placeholder: `ФИО, телефон или соцсеть`,
              onChange: (e) => {
                (a(e.target.value), s(0));
              },
            }),
            jsxRuntime.jsxs(`div`, {
              className: `row`,
              children: [
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  onClick: () => h(m === `add` ? `` : `add`),
                  "aria-expanded": m === `add`,
                  children: `＋ Новый гость`,
                }),
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  className: `light`,
                  "aria-pressed": c,
                  onClick: () => {
                    (l(!c), s(0));
                  },
                  children: `Дни рождения`,
                }),
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  className: `light`,
                  "aria-expanded": m === `excel`,
                  onClick: () => h(m === `excel` ? `` : `excel`),
                  children: `Excel`,
                }),
              ],
            }),
          ],
        }),
        m === `add` &&
          jsxRuntime.jsx(L, {
            title: `Новый гость`,
            children: jsxRuntime.jsx(tr, {
              save: t,
              done: () => {
                (h(``), v());
              },
            }),
          }),
        m === `excel` &&
          jsxRuntime.jsx(ir, { run: n, save: t, M: r, reload: v }),
        f
          ? u?.rows.length === 0 &&
            jsxRuntime.jsx(`p`, { children: `Гости не найдены.` })
          : jsxRuntime.jsx(`p`, { children: `Загружаем гостей…` }),
        u?.rows.map((n) =>
          jsxRuntime.jsx(
            nr,
            { guest: n, d: e, save: t, M: r, reload: v },
            n.id,
          ),
        ),
        (o > 0 || u?.more) &&
          jsxRuntime.jsxs(`div`, {
            className: `row`,
            children: [
              jsxRuntime.jsx(`button`, {
                type: `button`,
                className: `light`,
                disabled: o === 0,
                onClick: () => s(o - 1),
                children: `Назад`,
              }),
              jsxRuntime.jsxs(`span`, { children: [`Страница `, o + 1] }),
              jsxRuntime.jsx(`button`, {
                type: `button`,
                className: `light`,
                disabled: !u?.more,
                onClick: () => s(o + 1),
                children: `Дальше`,
              }),
            ],
          }),
      ],
    })
  );
}
function ir({ run: e, save: t, M: n, reload: r }) {
  let [i, a] = React.useState(``),
    [o, s] = React.useState(null),
    [c, l] = React.useState({});
  async function u(t, n) {
    let r = await e(() => R(`preview`, { data: t, map: n }));
    r &&
      (a(t),
      s(r),
      l(
        Object.fromEntries(
          r.rows.map((e, t) => [
            t,
            !e.error && !e.duplicate && !e.matches.length ? `new` : `skip`,
          ]),
        ),
      ));
  }
  let d = o?.rows.filter((e, t) => c[t] === `new`) ?? [];
  return jsxRuntime.jsxs(L, {
    title: `Гости и операции в Excel`,
    children: [
      jsxRuntime.jsx(`div`, {
        className: `row`,
        children: [`Скачать гостей`, `Скачать операции`].map((t, n) =>
          jsxRuntime.jsx(
            `button`,
            {
              type: `button`,
              className: `light`,
              onClick: () =>
                e(async () => {
                  let e = document.createElement(`a`);
                  ((e.download = (n ? `Операции` : `Гости`) + `.xlsx`),
                    (e.href = URL.createObjectURL(
                      await R(`export`, { log: !!n }),
                    )),
                    e.click(),
                    setTimeout(() => URL.revokeObjectURL(e.href), 5e3));
                }),
              children: t,
            },
            t,
          ),
        ),
      }),
      jsxRuntime.jsx(I, {
        l: `Загрузить файл XLSX`,
        type: `file`,
        accept: `.xlsx`,
        onChange: async (e) => {
          let t = e.currentTarget,
            r = t.files[0];
          if (r) {
            (s(null), (t.value = ``));
            try {
              await u(await Ci(r));
            } catch (e) {
              n(e.message);
            }
          }
        },
      }),
      o &&
        jsxRuntime.jsxs(jsxRuntime.Fragment, {
          children: [
            jsxRuntime.jsxs(`details`, {
              children: [
                jsxRuntime.jsx(`summary`, {
                  children: `Проверить соответствие колонок`,
                }),
                jsxRuntime.jsx(`div`, {
                  className: `grid`,
                  children: [
                    `ФИО`,
                    `Телефон`,
                    `Дата рождения`,
                    `Баланс`,
                    `Соцсеть`,
                  ].map((e, t) =>
                    jsxRuntime.jsx(
                      I,
                      {
                        l: e,
                        value: o.map[t],
                        opts: [
                          ...([2, 4].includes(t)
                            ? [[0, `Пропустить поле`]]
                            : []),
                          ...o.headers.map((e, t) => [t + 1, e]),
                        ],
                        onChange: (e) => {
                          let n = [...o.map],
                            r = Number(e.target.value),
                            a = r ? n.indexOf(r) : -1;
                          (a >= 0 && (n[a] = n[t]), (n[t] = r), u(i, n));
                        },
                      },
                      e,
                    ),
                  ),
                }),
              ],
            }),
            jsxRuntime.jsxs(`p`, {
              children: [
                `Новых гостей `,
                d.length,
                ` · ошибок`,
                ` `,
                o.rows.filter((e) => e.error).length,
                ` · начисление`,
                ` `,
                d.reduce((e, t) => e + t.amount, 0),
                ` б.`,
              ],
            }),
            jsxRuntime.jsx(`div`, {
              className: `excelRows`,
              children: o.rows.map((e, t) =>
                jsxRuntime.jsxs(
                  `div`,
                  {
                    className: `line`,
                    children: [
                      jsxRuntime.jsxs(`span`, {
                        children: [
                          e.row,
                          `. `,
                          e.name,
                          ` · `,
                          e.raw,
                          ` `,
                          e.amount != null && `· ` + e.amount + ` б.`,
                        ],
                      }),
                      e.error ||
                        (e.duplicate
                          ? `Повтор телефона`
                          : jsxRuntime.jsx(I, {
                              l: `Действие`,
                              value: c[t],
                              opts: [
                                [`skip`, `Пропустить`],
                                ...(e.matches.length
                                  ? e.matches.map((e) => [
                                      e.id,
                                      `Обновить ` +
                                        e.name +
                                        ` ` +
                                        e.raw +
                                        ` без изменения баланса`,
                                    ])
                                  : [[`new`, `Создать и начислить`]]),
                              ],
                              onChange: (e) => l({ ...c, [t]: e.target.value }),
                            })),
                    ],
                  },
                  e.row,
                ),
              ),
            }),
            jsxRuntime.jsx(`button`, {
              disabled: !Object.values(c).some((e) => e !== `skip`),
              onClick: async () => {
                confirm(`Импортировать выбранные строки?`) &&
                  (await t(`import`, {
                    data: i,
                    map: o.map,
                    choices: c,
                    preview: o.preview,
                    confirm: !0,
                  })) &&
                  (s(null), r());
              },
              children: `Импортировать`,
            }),
          ],
        }),
    ],
  });
}
var ar = (e, t) => ({ label: e, initial: t }),
  or = (e, t) => ({ label: e, initial: t[0][0], options: t }),
  sr = or(`Период при открытии`, [
    [`month`, `С начала месяца`],
    [`week`, `Последние 7 дней`],
    [`today`, `Сегодня`],
  ]),
  cr = (e) => (e ? [0, 2, 3, 11, 8, 4, 10, 5, 6, 7] : [0, 1, 3, 5, 6, 9]);
function lr(e, t) {
  let n = {
    compact: ar(`Компактный список`, !1),
    ...(e === 0 ? {} : { pinned: ar(`Показывать в основном меню`, !0) }),
  };
  switch (e) {
    case 0:
      ((n.range = or(`Заказы при открытии`, [
        [`soon`, t ? `Сегодня и завтра` : `Завтра и послезавтра`],
        [`today`, `Сегодня`],
        [`all`, `Все даты`],
      ])),
        (n.order = or(`Порядок выдачи`, [
          [`first`, `Ближайшие сначала`],
          [`last`, `Поздние сначала`],
        ])));
      break;
    case 1:
      n.captions = ar(`Названия тортов в календаре`, !0);
      break;
    case 2:
    case 9:
      n.attendance = ar(`Показывать историю явок`, !0);
      break;
    case 3:
      n.finished = ar(`Показывать выполненные задачи`, !0);
      break;
    case 4:
    case 10:
      n.period = sr;
      break;
    case 5:
      n.stock = or(`Позиции на складе`, [
        [`all`, `Все`],
        [`low`, `Ниже минимального остатка`],
      ]);
      break;
    case 6:
      n.invoices = or(`Список накладных`, [
        [`all`, `Все`],
        [t ? `review` : `work`, t ? `На проверке` : `Требуют заполнения`],
      ]);
      break;
    case 11:
      n.archive = or(`Записи при открытии`, [
        [`active`, `Рабочие и выполненные`],
        [`all`, `Все, включая архив`],
        [`archive`, `Архив`],
      ]);
  }
  return n;
}
function ur(e, t) {
  return e === `today`
    ? t
    : e === `week`
      ? new Date(Date.parse(t) - 5184e5).toISOString().slice(0, 10)
      : t.slice(0, 8) + `01`;
}
var dr = () => ({
  key: crypto.randomUUID(),
  id: ``,
  name: ``,
  qty: ``,
  unit: `кг`,
});
function fr({ d: e, taskId: t }) {
  let n = e.media.filter(
    (e) =>
      e.task === t &&
      [`Весы`, `Стол`].includes(e.kind) &&
      e.mime.startsWith(`image/`),
  );
  return jsxRuntime.jsxs(`div`, {
    children: [
      jsxRuntime.jsx(`small`, { children: `Фото готового торта` }),
      n.length
        ? jsxRuntime.jsx(xt, { d: { media: n }, task: t })
        : jsxRuntime.jsx(`p`, { children: `Фото ещё не добавлено.` }),
    ],
  });
}
function pr({ d: e, save: t, tasks: n, invoiceTask: r }) {
  let [i, a] = React.useState(r),
    o = n.find((e) => e.id === Number(i)) || n[0];
  if (!o)
    return jsxRuntime.jsx(L, {
      children: `Все готовые торты сданы на проверку.`,
    });
  let s = e.invoices.find((e) => e.task === o.id),
    c = (e.calendar || e.orders).find((e) => e.id === o.oid);
  return jsxRuntime.jsxs(L, {
    title: s ? s.status + ` · версия ` + s.revision : `Не заполнена`,
    children: [
      jsxRuntime.jsx(I, {
        l: `Торт`,
        value: o.id,
        opts: n.map((e) => [e.id, `№` + e.oid + ` · ` + e.product]),
        onChange: (e) => a(e.target.value),
      }),
      jsxRuntime.jsxs(`div`, {
        className: `orderFocus`,
        children: [
          jsxRuntime.jsxs(`div`, {
            children: [
              jsxRuntime.jsxs(`strong`, {
                children: [`Заказ №`, o.oid, ` · `, o.product],
              }),
              jsxRuntime.jsxs(`p`, {
                children: [`Выдача `, vi(o.due), ` · Готово `, yi(o.fin)],
              }),
              c?.note && jsxRuntime.jsx(`p`, { children: c.note }),
              s?.review_note &&
                jsxRuntime.jsx(`p`, { children: s.review_note }),
            ],
          }),
          e.media.some((e) => e.oid === o.oid && e.line === o.line) &&
            jsxRuntime.jsxs(`div`, {
              children: [
                jsxRuntime.jsx(`small`, { children: `Референс` }),
                jsxRuntime.jsx(xt, { d: e, oid: o.oid, line: o.line }),
              ],
            }),
          jsxRuntime.jsx(fr, { d: e, taskId: o.id }),
        ],
      }),
      jsxRuntime.jsx(
        mr,
        { d: e, save: t, task: o, invoice: s },
        o.id + `-` + (s?.revision || 0),
      ),
    ],
  });
}
function mr({ d: e, save: t, task: n, invoice: r }) {
  let i = e.catalog.filter(
      (e) =>
        e.active &&
        [`Компонент`, `Начинка`, `Продукт`, `Сырьё`, `Полуфабрикат`].includes(
          e.kind,
        ),
    ),
    [a, o] = React.useState(``),
    [s, c] = React.useState(() =>
      r?.lines.length
        ? r.lines.map((e) => ({
            ...dr(),
            ...e,
            id: i.some((t) => t.id === e.id) ? e.id : ``,
            qty: e.qty ?? ``,
          }))
        : [dr()],
    ),
    l = (e, t) => c(s.map((n) => (n.key === e ? { ...n, ...t } : n)));
  return jsxRuntime.jsxs(`form`, {
    onSubmit: async (e) => {
      e.preventDefault();
      let i = e.nativeEvent.submitter?.value === `draft`,
        { kg: a, note: o } = F(e);
      await t(`invoice`, {
        task: n.id,
        revision: r?.revision,
        kg: a || n.result,
        note: o,
        draft: i,
        lines: s.map((e) =>
          e.id
            ? { id: e.id, qty: e.qty || void 0 }
            : { name: e.name || void 0, unit: e.unit, qty: e.qty || void 0 },
        ),
      });
    },
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(I, {
            l: `Вес торта, кг`,
            name: `kg`,
            type: `number`,
            step: `.001`,
            min: `.001`,
            defaultValue: r?.kg || n.result,
            required: !0,
          }),
          jsxRuntime.jsx(I, {
            l: `Поиск по справочнику`,
            value: a,
            onChange: (e) => o(e.target.value),
          }),
        ],
      }),
      jsxRuntime.jsx(`div`, {
        className: `invoiceGrid`,
        children: s.map((e) =>
          jsxRuntime.jsxs(
            `div`,
            {
              className: `invoiceLine`,
              children: [
                jsxRuntime.jsxs(`div`, {
                  children: [
                    jsxRuntime.jsx(I, {
                      l: `Продукт`,
                      value: e.id,
                      opts: [
                        [``, `Вписать вручную`],
                        ...i
                          .filter(
                            (t) =>
                              t.id == e.id ||
                              t.name.toLowerCase().includes(a.toLowerCase()),
                          )
                          .map((e) => [
                            e.id,
                            e.name + ` · ` + (e.unit || `кг`),
                          ]),
                      ],
                      onChange: (t) => {
                        let n = i.find((e) => e.id == t.target.value);
                        l(e.key, { id: t.target.value, unit: n?.unit || `кг` });
                      },
                    }),
                    !e.id &&
                      jsxRuntime.jsx(I, {
                        l: `Название продукта`,
                        value: e.name,
                        onChange: (t) => l(e.key, { name: t.target.value }),
                        required: !0,
                      }),
                  ],
                }),
                jsxRuntime.jsx(I, {
                  l: [`кг`, `г`].includes(e.unit) ? `Вес` : `Количество`,
                  type: `number`,
                  value: e.qty,
                  step: `.001`,
                  min: `.001`,
                  required: !0,
                  onChange: (t) => l(e.key, { qty: t.target.value }),
                }),
                jsxRuntime.jsx(I, {
                  l: `Ед.`,
                  value: e.unit,
                  disabled: !!e.id,
                  opts: [`кг`, `г`, `шт`, `л`, `мл`],
                  onChange: (t) => l(e.key, { unit: t.target.value }),
                }),
                jsxRuntime.jsx(`button`, {
                  type: `button`,
                  className: `light`,
                  onClick: () => c(s.filter((t) => t.key !== e.key)),
                  disabled: s.length === 1,
                  "aria-label": `Убрать строку`,
                  children: `×`,
                }),
              ],
            },
            e.key,
          ),
        ),
      }),
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(`button`, {
            type: `button`,
            className: `light`,
            onClick: () => c([...s, dr()]),
            children: `＋ Строка`,
          }),
          jsxRuntime.jsx(I, {
            l: `Комментарий`,
            name: `note`,
            defaultValue: r?.note,
          }),
          jsxRuntime.jsx(`button`, {
            className: `light`,
            value: `draft`,
            formNoValidate: !0,
            children: `Сохранить черновик`,
          }),
          jsxRuntime.jsx(`button`, {
            value: `submit`,
            children: `Отправить на проверку`,
          }),
        ],
      }),
    ],
  });
}
var hr = [
    `Торты и изделия на завтра`,
    `Заготовки для тортов на послезавтра`,
    `Пополнение заготовок цеха`,
  ],
  gr = (e) =>
    e.users.filter((e) => e.active && !e.admin).map((e) => [e.id, e.name]),
  _r = (e, t) => e.users?.find((e) => e.id === t)?.name || `—`,
  vr = (e, t, n) =>
    jsxRuntime.jsx(I, {
      l: e,
      name: t,
      defaultValue: n,
      type: `number`,
      step: `.001`,
      min: `.001`,
      required: !0,
    }),
  yr =
    (e, t, n = {}) =>
    (r) => {
      (r.preventDefault(), e(t, { ...F(r), ...n }));
    };
function br({ d: e, save: t, day: n, t: r = {}, category: i }) {
  let [a, o] = React.useState(r.stock_item || ``),
    [s, c] = React.useState(r.line ? String(r.line) : ``),
    l = new Set(
      e.tasks
        .filter((e) => e.category === i && e.id !== r.id)
        .map((e) => e.line),
    ),
    u = new Set(e.released.map((e) => e.id)),
    d = e.orders
      .filter((e) => u.has(e.id))
      .flatMap((e) =>
        e.items
          .filter((e) => !l.has(e.id))
          .map((t) => ({ ...t, orderId: e.id })),
      ),
    f = d.find((e) => String(e.id) === s),
    p = r.id ? !!r.line : !!f,
    m = p && !a,
    h = i !== 1 && (!p || !!(r.stock_item && r.id));
  return jsxRuntime.jsxs(`form`, {
    onSubmit: async (e) => {
      e.preventDefault();
      let a = e.currentTarget;
      (await t(`task`, {
        ...F(e),
        day: n,
        category: i,
        id: r.id,
        ...(r.id ? {} : { line: f?.id }),
      })) &&
        !r.id &&
        (a.reset(), c(``), o(``));
    },
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `grid`,
        children: [
          !r.id &&
            jsxRuntime.jsx(I, {
              l: `Заказ`,
              name: `line`,
              value: f ? s : ``,
              onChange: (e) => {
                let t = e.target.value;
                (c(t), t && o(``));
              },
              opts: [
                [``, `Своя задача`],
                ...d.map((e) => [
                  e.id,
                  `№` + e.orderId + ` / ` + e.position + ` · ` + e.title,
                ]),
              ],
            }),
          m
            ? jsxRuntime.jsxs(`p`, {
                children: [
                  jsxRuntime.jsx(`strong`, {
                    children: r.id ? r.description : f.title,
                  }),
                  ` · `,
                  r.id
                    ? r.qty + ` ` + r.unit
                    : f.kind === `Продукт`
                      ? f.qty + ` шт`
                      : f.kg + ` кг`,
                ],
              })
            : jsxRuntime.jsxs(jsxRuntime.Fragment, {
                children: [
                  jsxRuntime.jsx(I, {
                    l: `Задание`,
                    name: `description`,
                    defaultValue: r.description,
                    required: !a,
                    disabled: !!a,
                  }),
                  vr(`Объём`, `qty`, r.qty),
                  !a &&
                    jsxRuntime.jsx(I, {
                      l: `Единица`,
                      name: `unit`,
                      defaultValue: r.unit || `кг`,
                      required: !0,
                    }),
                ],
              }),
          jsxRuntime.jsx(I, {
            l: `Приоритет`,
            type: `number`,
            min: `1`,
            max: `99`,
            name: `priority`,
            defaultValue: r.priority || 1,
          }),
          h &&
            jsxRuntime.jsx(I, {
              l: `На склад`,
              name: `stock_item`,
              value: a,
              onChange: (e) => o(e.target.value),
              opts: [
                [``, `Без оприходования`],
                ...e.catalog
                  .filter((e) => e.active && e.kind === `Полуфабрикат`)
                  .map((e) => [e.id, e.name + ` · ` + e.unit]),
              ],
            }),
        ],
      }),
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(`button`, {
            children: r.id ? `Сохранить задачу` : `Добавить`,
          }),
          r.id &&
            jsxRuntime.jsx(`button`, {
              type: `button`,
              className: `light`,
              onClick: () =>
                confirm(`Отменить задачу?`) &&
                t(`cancel`, { day: n, id: r.id }),
              children: `Отменить`,
            }),
        ],
      }),
    ],
  });
}
function xr({ t: e }) {
  let [t, n] = React.useState(Date.now());
  React.useEffect(() => {
    if (e.fin) return;
    let t = setInterval(() => n(Date.now()), 1e3);
    return () => clearInterval(t);
  }, [e.fin]);
  let r = Math.max(
    0,
    Math.floor(((e.fin ? Date.parse(e.fin) : t) - Date.parse(e.beg)) / 1e3),
  );
  return jsxRuntime.jsxs(`b`, {
    children: [Math.floor(r / 60), ` мин `, r % 60, ` с`],
  });
}
function Sr({ d: e, t, save: n, run: r, openInvoice: i }) {
  let [a, o] = React.useState(!1),
    [s, c] = React.useState(`Весы`);
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `line`,
        children: [
          jsxRuntime.jsxs(`strong`, {
            children: [t.oid && `№` + t.oid + ` · `, t.description],
          }),
          jsxRuntime.jsxs(`b`, { children: [t.qty, ` `, t.unit] }),
        ],
      }),
      jsxRuntime.jsxs(`p`, {
        children: [
          t.fin
            ? `Готово · ` + t.result + ` ` + t.unit
            : t.beg
              ? `В работе`
              : `Ожидает`,
          ` `,
          `· `,
          t.beg && jsxRuntime.jsx(xr, { t }),
          ` `,
          e.user.admin ? _r(e, t.uid) : `Версия ` + t.version,
          ` · Приоритет`,
          ` `,
          t.priority,
        ],
      }),
      t.fin &&
        jsxRuntime.jsxs(`div`, {
          className: `row`,
          children: [
            jsxRuntime.jsxs(`p`, {
              children: [
                jsxRuntime.jsxs(`strong`, {
                  children: [`✓ Выполнено `, yi(t.fin)],
                }),
                ` ·`,
                ` `,
                e.user.admin ? _r(e, t.uid) : e.user.name,
              ],
            }),
            t.line &&
              t.category === 1 &&
              !t.stock_item &&
              (e.released ?? e.calendar).some((e) => e.id === t.oid) &&
              jsxRuntime.jsx(Tt, { save: n, task: t }),
          ],
        }),
      t.note && jsxRuntime.jsx(`p`, { children: t.note }),
      t.oid &&
        jsxRuntime.jsxs(jsxRuntime.Fragment, {
          children: [
            jsxRuntime.jsxs(`small`, {
              children: [`Выдача `, vi(t.due), ` · `, t.product],
            }),
            jsxRuntime.jsx(xt, { d: e, oid: t.oid, line: t.line }),
          ],
        }),
      !e.user.admin &&
        !t.fin &&
        jsxRuntime.jsxs(`div`, {
          className: `row`,
          children: [
            !t.beg &&
              jsxRuntime.jsx(`button`, {
                className: `light`,
                onClick: () => n(`start`, { id: t.id }),
                children: `Начать`,
              }),
            jsxRuntime.jsxs(`form`, {
              className: `row`,
              onSubmit: async (e) => {
                (e.preventDefault(),
                  (await n(`finish`, { ...F(e), id: t.id })) && o(!0));
              },
              children: [
                vr(`Готово, ` + t.unit, `result`, t.qty),
                jsxRuntime.jsx(`button`, {
                  children:
                    t.item_kind === `Торт` && t.category === 1
                      ? `Торт готов`
                      : `✓ Выполнено`,
                }),
              ],
            }),
          ],
        }),
      !e.user.admin &&
        t.fin &&
        t.item_kind === `Торт` &&
        t.category === 1 &&
        jsxRuntime.jsx(Et, {
          d: e,
          run: r,
          openInvoice: i,
          task: t.id,
          auto: a,
        }),
      t.oid &&
        jsxRuntime.jsxs(`p`, {
          children: [
            [`Весы`, `Стол`, `Instagram`].map(
              (n) =>
                n +
                (e.media.some((e) => e.task === t.id && e.kind === n)
                  ? ` ✓ `
                  : ` — `),
            ),
            ` `,
            `Накладная `,
            e.invoices.some((e) => e.task === t.id) ? `✓` : `—`,
          ],
        }),
      jsxRuntime.jsx(xt, { d: e, task: t.id }),
      !e.user.admin &&
        t.item_kind !== `Торт` &&
        jsxRuntime.jsxs(`details`, {
          children: [
            jsxRuntime.jsx(`summary`, { children: `Добавить фото или видео` }),
            jsxRuntime.jsx(I, {
              l: `Материал`,
              opts: [`Весы`, `Стол`, `Instagram`],
              value: s,
              onChange: (e) => c(e.target.value),
            }),
            jsxRuntime.jsx(`input`, {
              type: `file`,
              accept: `image/jpeg,image/png,video/mp4`,
              onChange: (e) => {
                let n = e.target.files[0];
                n &&
                  r(async () =>
                    R(`upload`, { task: t.id, kind: s, data: await Ci(n) }),
                  );
              },
            }),
          ],
        }),
    ],
  });
}
function Cr({ d: e, day: t, D: n, openDate: r }) {
  let i = [...e.plans].sort((e, t) => t.date.localeCompare(e.date));
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsx(L, {
        children: jsxRuntime.jsxs(`div`, {
          className: `row`,
          children: [
            jsxRuntime.jsx(I, {
              l: `Дата плана`,
              type: `date`,
              value: t,
              onChange: (e) => n(e.target.value || P()),
            }),
            jsxRuntime.jsx(`button`, {
              onClick: () => r(t),
              children: i.some((e) => e.date === t)
                ? `Открыть план`
                : `Создать план`,
            }),
          ],
        }),
      }),
      i.length === 0 && jsxRuntime.jsx(Si, {}),
      i.map((t) => {
        let n = e.tasks.filter((e) => e.date === t.date),
          i = n.filter((e) => e.fin).length;
        return jsxRuntime.jsx(
          L,
          {
            children: jsxRuntime.jsxs(`div`, {
              className: `line`,
              children: [
                jsxRuntime.jsxs(`h3`, { children: [`План на `, vi(t.date)] }),
                jsxRuntime.jsxs(`span`, {
                  children: [
                    t.approved ? `Утверждён` : `Черновик`,
                    ` · `,
                    i,
                    ` из`,
                    ` `,
                    n.length,
                    ` выполнено`,
                  ],
                }),
                jsxRuntime.jsx(`button`, {
                  className: `light`,
                  onClick: () => r(t.date),
                  "aria-label": `Открыть план на ` + vi(t.date),
                  children: `Открыть`,
                }),
              ],
            }),
          },
          t.date,
        );
      }),
    ],
  });
}
function N(e) {
  let { d: t, p: n, day: r, save: i, prefs: a } = e,
    o = t.user.admin,
    s = (n === 9 ? t.schedule : t.shifts).filter((e) => e.date === r),
    c = t.plans?.find((e) => e.date === r),
    l = t.tasks.filter((e) => (n === 1 ? e.due : e.date) === r),
    [u, d] = React.useState(!1),
    f = new Date(Date.parse(r) + 1728e5).toISOString().slice(0, 10),
    p = o
      ? t.orders
          .filter((e) => e.date === f && t.released.some((t) => t.id === e.id))
          .flatMap((e) =>
            e.items
              .filter((e) => e.kind === `Торт`)
              .map((t) => ({ o: e, i: t })),
          )
      : [];
  return o && n === 3 && !u
    ? jsxRuntime.jsx(Cr, {
        ...e,
        openDate: (t) => {
          (e.D(t), d(!0), window.scrollTo(0, 0));
        },
      })
    : jsxRuntime.jsxs(jsxRuntime.Fragment, {
        children: [
          o &&
            n === 3 &&
            jsxRuntime.jsxs(`div`, {
              className: `line`,
              children: [
                jsxRuntime.jsx(`button`, {
                  className: `light`,
                  onClick: () => d(!1),
                  children: `← К списку планов`,
                }),
                jsxRuntime.jsxs(`h2`, { children: [`План на `, vi(r)] }),
                jsxRuntime.jsx(`strong`, {
                  children: c?.approved ? `Утверждён` : `Черновик`,
                }),
              ],
            }),
          n !== 1 &&
            jsxRuntime.jsxs(L, {
              title: `Смена · ` + vi(r),
              children: [
                !s.length &&
                  jsxRuntime.jsx(`p`, { children: `Смена не назначена` }),
                s.map((e) =>
                  jsxRuntime.jsxs(
                    `div`,
                    {
                      className: `line`,
                      children: [
                        o ? _r(t, e.uid) : n === 9 ? e.name : t.user.name,
                        n === 9 && e.uid === t.user.id ? ` (вы)` : ``,
                        ` ·`,
                        ` `,
                        e.beg.slice(0, 5),
                        ` — `,
                        e.fin.slice(0, 5),
                        n === 2 &&
                          jsxRuntime.jsx(`button`, {
                            className: `light`,
                            onClick: () =>
                              confirm(`Убрать смену?`) &&
                              i(`unshift`, { id: e.id }),
                            children: `Убрать`,
                          }),
                      ],
                    },
                    e.id,
                  ),
                ),
                n === 2 &&
                  jsxRuntime.jsxs(`form`, {
                    className: `row`,
                    onSubmit: yr(i, `shift`, { day: r }),
                    children: [
                      jsxRuntime.jsx(I, {
                        name: `uid`,
                        l: `Сотрудник`,
                        opts: gr(t),
                        required: !0,
                      }),
                      jsxRuntime.jsx(`strong`, { children: `07:00–19:00` }),
                      jsxRuntime.jsx(`button`, {
                        children: `Добавить в график`,
                      }),
                    ],
                  }),
              ],
            }),
          [2, 9].includes(n)
            ? a.attendance &&
              jsxRuntime.jsx(L, {
                title: `Фактическое время`,
                children: t.attendance.map((e) =>
                  jsxRuntime.jsxs(
                    `details`,
                    {
                      children: [
                        jsxRuntime.jsxs(`summary`, {
                          children: [
                            o && _r(t, e.uid),
                            ` `,
                            yi(e.beg),
                            ` — `,
                            yi(e.fin),
                          ],
                        }),
                        o &&
                          jsxRuntime.jsxs(`form`, {
                            onSubmit: (t) => {
                              t.preventDefault();
                              let n = F(t);
                              for (let e of [`beg`, `fin`])
                                n[e] = new Date(
                                  n[e] + `:00+03:00`,
                                ).toISOString();
                              i(`correct`, { ...n, id: e.id });
                            },
                            children: [
                              [`beg`, `fin`].map((e) =>
                                jsxRuntime.jsx(
                                  I,
                                  {
                                    type: `datetime-local`,
                                    l: e === `beg` ? `Начало МСК` : `Конец МСК`,
                                    name: e,
                                    required: !0,
                                  },
                                  e,
                                ),
                              ),
                              jsxRuntime.jsx(I, {
                                name: `reason`,
                                l: `Причина`,
                                required: !0,
                              }),
                              jsxRuntime.jsx(`button`, {
                                children: `Исправить`,
                              }),
                            ],
                          }),
                      ],
                    },
                    e.id,
                  ),
                ),
              })
            : jsxRuntime.jsxs(jsxRuntime.Fragment, {
                children: [
                  o &&
                    jsxRuntime.jsx(`div`, {
                      className: `row`,
                      children: c?.approved
                        ? jsxRuntime.jsx(`p`, {
                            children: `Изменения в неначатых задачах сразу видны сотрудникам смены.`,
                          })
                        : jsxRuntime.jsxs(jsxRuntime.Fragment, {
                            children: [
                              jsxRuntime.jsx(`button`, {
                                className: `light`,
                                onClick: () => i(`generate`, { day: r }),
                                children: `Предложить задачи`,
                              }),
                              jsxRuntime.jsx(`button`, {
                                disabled: !s.length,
                                onClick: () => {
                                  confirm(
                                    `Утвердить план для сотрудников смены?`,
                                  ) &&
                                    i(`approve`, { day: r }).then((e) => {
                                      e && d(!1);
                                    });
                                },
                                children: `Утвердить план`,
                              }),
                            ],
                          }),
                    }),
                  hr.map((t, n) => {
                    let r = l.filter(
                      (e) => e.category === n + 1 && (a.finished || !e.fin),
                    );
                    return !o && !r.length
                      ? null
                      : jsxRuntime.jsxs(
                          L,
                          {
                            title: t,
                            children: [
                              n === 1 &&
                                o &&
                                !c?.approved &&
                                p
                                  .filter(
                                    ({ i: e }) =>
                                      !l.some(
                                        (t) =>
                                          t.category === 2 && t.line === e.id,
                                      ),
                                  )
                                  .map(({ o: t, i: n }) =>
                                    jsxRuntime.jsxs(
                                      `details`,
                                      {
                                        children: [
                                          jsxRuntime.jsxs(`summary`, {
                                            children: [
                                              `№`,
                                              t.id,
                                              ` · `,
                                              n.title,
                                              ` · `,
                                              n.product,
                                            ],
                                          }),
                                          jsxRuntime.jsx(br, {
                                            ...e,
                                            t: { line: n.id },
                                            category: 2,
                                          }),
                                        ],
                                      },
                                      n.id,
                                    ),
                                  ),
                              r.map((t) =>
                                jsxRuntime.jsxs(
                                  `article`,
                                  {
                                    children: [
                                      jsxRuntime.jsx(Sr, { ...e, t }),
                                      o &&
                                        !t.beg &&
                                        jsxRuntime.jsxs(`details`, {
                                          children: [
                                            jsxRuntime.jsx(`summary`, {
                                              children: `Изменить задачу`,
                                            }),
                                            jsxRuntime.jsx(br, {
                                              ...e,
                                              t,
                                              category: n + 1,
                                            }),
                                          ],
                                        }),
                                    ],
                                  },
                                  t.id,
                                ),
                              ),
                              o &&
                                jsxRuntime.jsxs(`details`, {
                                  children: [
                                    jsxRuntime.jsx(`summary`, {
                                      children: `＋ Добавить задачу`,
                                    }),
                                    jsxRuntime.jsx(br, {
                                      ...e,
                                      category: n + 1,
                                    }),
                                  ],
                                }),
                            ],
                          },
                          n,
                        );
                  }),
                  !o &&
                    !l.some((e) => a.finished || !e.fin) &&
                    jsxRuntime.jsx(Si, {}),
                ],
              }),
        ],
      });
}
function wr({ d: e, save: t, prefs: n }) {
  let r = e.catalog.filter(
    (e) =>
      e.active &&
      [`Сырьё`, `Полуфабрикат`].includes(e.kind) &&
      (n.stock !== `low` || Number(e.stock) < Number(e.amount)),
  );
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      !r.length && jsxRuntime.jsx(Si, {}),
      r.map((n) =>
        jsxRuntime.jsxs(
          L,
          {
            children: [
              jsxRuntime.jsxs(`div`, {
                className: `line`,
                children: [
                  jsxRuntime.jsx(`strong`, { children: n.name }),
                  jsxRuntime.jsxs(`b`, {
                    className: +n.stock < +n.amount ? `warn` : ``,
                    children: [n.stock, ` `, n.unit, ` · мин. `, n.amount],
                  }),
                ],
              }),
              e.user.admin &&
                jsxRuntime.jsxs(`details`, {
                  children: [
                    jsxRuntime.jsx(`summary`, { children: `Движения` }),
                    jsxRuntime.jsxs(`form`, {
                      onSubmit: yr(t, `move`, { item: n.id }),
                      className: `row`,
                      children: [
                        jsxRuntime.jsx(I, {
                          opts: [`Приход`, `Расход`, `Корректировка`],
                          name: `kind`,
                        }),
                        jsxRuntime.jsx(I, {
                          name: `delta`,
                          type: `number`,
                          step: `.001`,
                          l: n.unit + ` (± для корректировки)`,
                          required: !0,
                        }),
                        jsxRuntime.jsx(I, {
                          name: `reason`,
                          l: `Основание`,
                          required: !0,
                        }),
                        jsxRuntime.jsx(`button`, { children: `Записать` }),
                      ],
                    }),
                    e.movements
                      .filter((e) => e.item === n.id)
                      .map((t) =>
                        jsxRuntime.jsxs(
                          `p`,
                          {
                            children: [
                              yi(t.at),
                              ` · `,
                              t.kind,
                              ` `,
                              t.delta,
                              ` · `,
                              t.reason,
                              ` ·`,
                              ` `,
                              _r(e, t.actor),
                            ],
                          },
                          t.id,
                        ),
                      ),
                  ],
                }),
            ],
          },
          n.id,
        ),
      ),
    ],
  });
}
function Tr({ d: e, save: t, invoiceTask: n, openInvoice: r, prefs: i }) {
  let [a, o] = React.useState(!1),
    s = e.user.admin && e.invoices.some((e) => e.order_archived),
    c = a && s,
    l = new Set((e.orders ?? e.calendar).map((e) => e.id)),
    u = e.invoices.filter((e) =>
      c
        ? e.order_archived
        : !e.order_archived &&
          (i.invoices === `all` ||
            (i.invoices === `review`
              ? e.status === `На проверке`
              : [`Черновик`, `Возвращена`].includes(e.status))),
    ),
    d = e.tasks.filter(
      (t) =>
        l.has(t.oid) &&
        t.fin &&
        t.category === 1 &&
        t.item_kind === `Торт` &&
        !e.invoices.some(
          (e) =>
            e.task === t.id && ![`Черновик`, `Возвращена`].includes(e.status),
        ),
    );
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      s &&
        jsxRuntime.jsxs(`div`, {
          className: `row`,
          role: `group`,
          "aria-label": `Накладные`,
          children: [
            jsxRuntime.jsx(`button`, {
              type: `button`,
              className: a ? `light` : ``,
              "aria-pressed": !a,
              onClick: () => o(!1),
              children: `Активные накладные`,
            }),
            jsxRuntime.jsx(`button`, {
              type: `button`,
              className: a ? `` : `light`,
              "aria-pressed": a,
              onClick: () => o(!0),
              children: `Архив накладных`,
            }),
          ],
        }),
      !e.user.admin &&
        jsxRuntime.jsx(L, {
          title: `Накладные к заполнению`,
          children: d.map((e) =>
            jsxRuntime.jsxs(
              `button`,
              {
                className: `light`,
                onClick: () => r(e.id),
                children: [`№`, e.oid, ` · `, e.product],
              },
              e.id,
            ),
          ),
        }),
      !e.user.admin &&
        jsxRuntime.jsx(
          pr,
          { d: e, save: t, tasks: d, invoiceTask: n },
          n || `new`,
        ),
      u.map((n) =>
        jsxRuntime.jsxs(
          L,
          {
            title: `Заказ №` + n.order_id + ` · ` + n.kg + ` кг`,
            children: [
              yi(n.at),
              ` `,
              e.user.admin && _r(e, n.uid),
              jsxRuntime.jsx(fr, { d: e, taskId: n.task }),
              n.lines.map((e, t) =>
                jsxRuntime.jsxs(
                  `p`,
                  { children: [e.name, ` · `, e.qty, ` `, e.unit] },
                  t,
                ),
              ),
              n.note,
              jsxRuntime.jsxs(`p`, {
                children: [
                  n.order_archived && `Заказ в архиве · `,
                  n.status,
                  ` · версия `,
                  n.revision,
                  ` `,
                  n.review_note && ` · ` + n.review_note,
                ],
              }),
              e.user.admin &&
                !n.order_archived &&
                jsxRuntime.jsxs(`div`, {
                  className: `row`,
                  children: [
                    n.status === `На проверке` &&
                      jsxRuntime.jsx(`button`, {
                        onClick: () =>
                          t(`invoiceReview`, {
                            id: n.id,
                            revision: n.revision,
                            status: `Подтверждена`,
                          }),
                        children: `Подтвердить`,
                      }),
                    [`На проверке`, `Подтверждена`, `Выгружена`].includes(
                      n.status,
                    ) &&
                      jsxRuntime.jsx(`button`, {
                        className: `light`,
                        onClick: () => {
                          let e = prompt(`Причина возврата`);
                          e?.trim() &&
                            t(`invoiceReview`, {
                              id: n.id,
                              revision: n.revision,
                              status: `Возвращена`,
                              note: e,
                            });
                        },
                        children: `Вернуть на доработку`,
                      }),
                    n.status === `Подтверждена` &&
                      jsxRuntime.jsx(`button`, {
                        onClick: () => {
                          confirm(`Подтвердить ручной перенос?`) &&
                            t(`iiko`, { id: n.id, revision: n.revision });
                        },
                        children: `Перенесено в iiko`,
                      }),
                    n.status === `Выгружена` &&
                      jsxRuntime.jsxs(`small`, {
                        children: [`Ручной перенос · `, yi(n.entered)],
                      }),
                  ],
                }),
              e.user.admin &&
                e.invoiceHistory.some((e) => e.invoice === n.id) &&
                jsxRuntime.jsxs(`details`, {
                  children: [
                    jsxRuntime.jsx(`summary`, { children: `История версий` }),
                    e.invoiceHistory
                      .filter((e) => e.invoice === n.id)
                      .map((t) =>
                        jsxRuntime.jsxs(
                          `details`,
                          {
                            children: [
                              jsxRuntime.jsxs(`summary`, {
                                children: [
                                  `v`,
                                  t.revision,
                                  ` · `,
                                  t.status,
                                  ` · `,
                                  yi(t.at),
                                  ` ·`,
                                  ` `,
                                  _r(e, t.actor),
                                ],
                              }),
                              jsxRuntime.jsxs(`p`, {
                                children: [t.kg, ` кг · `, t.note],
                              }),
                              t.lines.map((e, t) =>
                                jsxRuntime.jsxs(
                                  `p`,
                                  {
                                    children: [
                                      e.name,
                                      ` · `,
                                      e.qty,
                                      ` `,
                                      e.unit,
                                    ],
                                  },
                                  t,
                                ),
                              ),
                            ],
                          },
                          t.revision,
                        ),
                      ),
                  ],
                }),
            ],
          },
          n.id,
        ),
      ),
      !u.length && jsxRuntime.jsx(Si, {}),
    ],
  });
}
function Er({ d: e, prefs: t }) {
  let [n, r] = React.useState(() => ur(t.period, P())),
    [i, a] = React.useState(P()),
    [o, s] = React.useState(``);
  React.useEffect(() => {
    (r(ur(t.period, P())), a(P()));
  }, [t.period]);
  let c = (e) => e >= n && e <= i,
    l = (e, t) => e.reduce((e, n) => e + t(n), 0),
    u = (e) => (Date.parse(e.fin) - Date.parse(e.beg)) / 36e5;
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(I, {
            l: `С`,
            type: `date`,
            value: n,
            onChange: (e) => r(e.target.value),
          }),
          jsxRuntime.jsx(I, {
            l: `По`,
            type: `date`,
            value: i,
            onChange: (e) => a(e.target.value),
          }),
          jsxRuntime.jsx(I, {
            l: `Работы`,
            opts: [[``, `Все`], ...hr.map((e, t) => [t + 1, e])],
            onChange: (e) => s(e.target.value),
          }),
        ],
      }),
      jsxRuntime.jsx(L, {
        title: `Стоимость заказов по выдаче`,
        children: bi(
          l(
            e.orders.filter((e) => c(e.date)),
            (e) => +e.price,
          ),
        ),
      }),
      jsxRuntime.jsx(`div`, {
        className: `grid`,
        children: e.users
          .filter((e) => !e.admin)
          .map((t) => {
            let n = (e) => e.uid === t.id,
              r = l(
                e.shifts.filter((e) => n(e) && c(e.date)),
                (e) =>
                  u({ beg: `2000-01-01T` + e.beg, fin: `2000-01-01T` + e.fin }),
              ),
              i = l(
                e.attendance.filter(
                  (e) =>
                    n(e) &&
                    e.fin &&
                    c(
                      new Date(Date.parse(e.beg) + 108e5)
                        .toISOString()
                        .slice(0, 10),
                    ),
                ),
                u,
              ),
              a = e.tasks.filter(
                (t) =>
                  n(t) &&
                  c(t.date) &&
                  (!o || t.category == o) &&
                  e.plans.some((e) => e.date === t.date && e.approved),
              ),
              s = a.filter((e) => e.fin),
              d = s.filter(
                (e) =>
                  e.category === 1 &&
                  e.oid &&
                  e.unit === `кг` &&
                  e.item_kind === `Торт`,
              ),
              f = l(s, u) * 60;
            return jsxRuntime.jsxs(
              L,
              {
                title: t.name,
                children: [
                  jsxRuntime.jsxs(`p`, {
                    children: [
                      `План / факт · `,
                      r.toFixed(2),
                      ` / `,
                      i.toFixed(2),
                      ` ч`,
                    ],
                  }),
                  jsxRuntime.jsxs(`h2`, {
                    children: [s.length, ` из `, a.length, ` задач`],
                  }),
                  jsxRuntime.jsxs(`p`, {
                    children: [
                      d.length,
                      ` тортов ·`,
                      ` `,
                      l(d, (e) => +e.result).toFixed(3),
                      ` кг`,
                    ],
                  }),
                  jsxRuntime.jsxs(`p`, {
                    children: [
                      `Всего `,
                      f.toFixed(1),
                      ` мин · в среднем`,
                      ` `,
                      s.length ? (f / s.length).toFixed(1) : `—`,
                    ],
                  }),
                  jsxRuntime.jsxs(`p`, {
                    children: [
                      `Задач за час ·`,
                      ` `,
                      i ? (s.length / i).toFixed(2) : `—`,
                    ],
                  }),
                  [`Весы`, `Стол`, `Instagram`, `Накладная`].map((t) =>
                    jsxRuntime.jsxs(
                      `p`,
                      {
                        children: [
                          t,
                          ` ·`,
                          ` `,
                          d.filter((n) =>
                            t === `Накладная`
                              ? e.invoices.some((e) => e.task === n.id)
                              : e.media.some(
                                  (e) => e.task === n.id && e.kind === t,
                                ),
                          ).length,
                          ` `,
                          `/ `,
                          d.length,
                        ],
                      },
                      t,
                    ),
                  ),
                ],
              },
              t.id,
            );
          }),
      }),
    ],
  });
}
function ei({ d: e, save: t }) {
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsxs(L, {
        title: `Общий вход кондитеров`,
        children: [
          jsxRuntime.jsx(`p`, {
            children: `После входа сотрудник выбирает своё имя. Любой, кто знает общий пароль, может выбрать чужое имя. Смена пароля завершит сеансы кондитеров.`,
          }),
          jsxRuntime.jsxs(`form`, {
            className: `row`,
            onSubmit: (e) => {
              (e.preventDefault(),
                confirm(
                  `Сохранить общий вход и завершить сеансы кондитеров?`,
                ) && t(`team`, F(e)));
            },
            children: [
              jsxRuntime.jsx(I, {
                name: `login`,
                l: `Общий логин`,
                defaultValue: e.team || `kitchen`,
                required: !0,
              }),
              jsxRuntime.jsx(I, {
                name: `password`,
                type: `password`,
                autoComplete: `new-password`,
                l: `Общий пароль · от 12 символов`,
                minLength: `12`,
                required: !0,
              }),
              jsxRuntime.jsx(`button`, { children: `Сохранить общий вход` }),
            ],
          }),
        ],
      }),
      jsxRuntime.jsx(L, {
        title: `Команда`,
        children: [...e.users, {}].map((e) =>
          jsxRuntime.jsxs(
            `form`,
            {
              className: `row`,
              onSubmit: yr(t, `staff`, { id: e.id, active: e.active }),
              children: [
                e.id
                  ? jsxRuntime.jsxs(`strong`, {
                      children: [e.name, ` · `, e.login],
                    })
                  : jsxRuntime.jsxs(jsxRuntime.Fragment, {
                      children: [
                        jsxRuntime.jsx(I, {
                          name: `name`,
                          l: `Новый кондитер`,
                          required: !0,
                        }),
                        jsxRuntime.jsx(I, {
                          name: `login`,
                          l: `Логин`,
                          required: !0,
                        }),
                      ],
                    }),
                !e.admin &&
                  jsxRuntime.jsx(I, {
                    name: `password`,
                    type: `password`,
                    autoComplete: `new-password`,
                    l: `Новый пароль`,
                    minLength: `12`,
                    required: !e.id,
                  }),
                jsxRuntime.jsx(`button`, {
                  children: e.id ? `Сохранить и завершить сеансы` : `Создать`,
                }),
                e.id &&
                  !e.admin &&
                  jsxRuntime.jsx(`button`, {
                    className: `light`,
                    type: `button`,
                    onClick: () =>
                      confirm(`Изменить доступ?`) &&
                      t(`staff`, { ...e, active: !e.active }),
                    children: e.active ? `Отключить` : `Включить`,
                  }),
              ],
            },
            e.id || 0,
          ),
        ),
      }),
      jsxRuntime.jsx(L, {
        title: `Журнал · последние 100 действий`,
        children: e.audit.map((t) =>
          jsxRuntime.jsxs(
            `details`,
            {
              children: [
                jsxRuntime.jsxs(`summary`, {
                  children: [yi(t.at), ` · `, _r(e, t.actor), ` · `, t.action],
                }),
                JSON.stringify(t.details),
              ],
            },
            t.id,
          ),
        ),
      }),
    ],
  });
}
var ti = [`кг`, `г`, `шт`, `л`, `мл`],
  ni = {
    Продукт: `Вес одной штуки, кг`,
    Полуфабрикат: `Минимальный остаток`,
    Сырьё: `Минимальный остаток`,
  },
  ri = { Продукт: `шт`, Компонент: `шт`, Точка: `шт`, Канал: `шт` };
function ii({ kind: e, item: t, save: n, M: r }) {
  let i = ni[e],
    [a, o] = React.useState(null);
  return jsxRuntime.jsxs(`form`, {
    className: `panelFields`,
    onSubmit: async (i) => {
      i.preventDefault();
      let s = i.currentTarget,
        c = t || { kind: e, unit: ri[e] || `кг`, amount: 0 },
        l = F(i);
      try {
        (a && (l.data = await Ci(a)),
          (await n(`catalog`, { ...c, ...l })) && (s.reset(), o(null)));
      } catch (e) {
        r(e.message);
      }
    },
    children: [
      jsxRuntime.jsx(I, {
        l: `Название`,
        name: `name`,
        defaultValue: t?.name,
        required: !0,
      }),
      !t &&
        ![`Канал`, `Точка`, `Продукт`].includes(e) &&
        jsxRuntime.jsx(I, {
          l: `Единица учёта`,
          name: `unit`,
          opts: ti,
          defaultValue: ri[e] || `кг`,
        }),
      i &&
        jsxRuntime.jsx(I, {
          l: i,
          name: `amount`,
          type: `number`,
          step: `.001`,
          min: e === `Продукт` ? `.001` : `0`,
          defaultValue: t?.amount ?? (e === `Продукт` ? `` : 0),
          required: !0,
        }),
      e === `Продукт` &&
        jsxRuntime.jsxs(`div`, {
          children: [
            jsxRuntime.jsx(Ct, { photo: t?.photo }),
            jsxRuntime.jsx(I, {
              l: t?.photo ? `Заменить фото изделия` : `Фото изделия`,
              type: `file`,
              accept: `image/jpeg,image/png`,
              onChange: (e) => o(e.target.files[0] ?? null),
            }),
          ],
        }),
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(`button`, { children: t ? `Сохранить` : `Добавить` }),
          t &&
            jsxRuntime.jsx(`button`, {
              type: `button`,
              className: `light`,
              onClick: () => n(`catalog`, { ...t, active: !t.active }),
              children: t.active ? `В архив` : `Вернуть`,
            }),
          t?.photo &&
            jsxRuntime.jsx(`button`, {
              type: `button`,
              className: `light`,
              onClick: () =>
                confirm(`Убрать фото изделия из каталога и заказов?`) &&
                n(`catalog`, { ...t, data: null }),
              children: `Убрать фото`,
            }),
        ],
      }),
    ],
  });
}
function ai({ d: e, save: t, sections: n, M: r }) {
  let [i, a] = React.useState(n[0][0]),
    [o, s] = React.useState(``),
    [c, l] = React.useState(!1),
    u = n.find(([e]) => e === i)[2],
    d = e.catalog.filter((e) => e.kind === i),
    f = d.filter(
      (e) =>
        e.active !== c && e.name.toLowerCase().includes(o.trim().toLowerCase()),
    );
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      n.length > 1 &&
        jsxRuntime.jsx(`div`, {
          className: `catalogChoices`,
          role: `group`,
          "aria-label": `Справочники раздела`,
          children: n.map(([e, t]) =>
            jsxRuntime.jsx(
              `button`,
              {
                type: `button`,
                "aria-pressed": e === i,
                className: e === i ? `` : `light`,
                onClick: () => {
                  (a(e), s(``), l(!1));
                },
                children: t,
              },
              e,
            ),
          ),
        }),
      jsxRuntime.jsx(`p`, { children: u }),
      jsxRuntime.jsxs(
        `details`,
        {
          className: `catalogAdd`,
          open: d.length === 0 || void 0,
          children: [
            jsxRuntime.jsx(`summary`, { children: `Добавить позицию` }),
            jsxRuntime.jsx(ii, { kind: i, save: t, M: r }),
          ],
        },
        i,
      ),
      jsxRuntime.jsxs(`div`, {
        className: `panelFields`,
        children: [
          jsxRuntime.jsx(I, {
            l: `Найти позицию`,
            type: `search`,
            value: o,
            onChange: (e) => s(e.target.value),
          }),
          d.some((e) => !e.active) &&
            jsxRuntime.jsxs(`label`, {
              className: `viewToggle`,
              children: [
                jsxRuntime.jsx(`span`, { children: `Показать архив` }),
                jsxRuntime.jsx(`input`, {
                  type: `checkbox`,
                  checked: c,
                  onChange: (e) => l(e.target.checked),
                }),
              ],
            }),
        ],
      }),
      !f.length && jsxRuntime.jsx(`p`, { children: `Позиции не найдены.` }),
      f.map((e) =>
        jsxRuntime.jsxs(
          `details`,
          {
            children: [
              jsxRuntime.jsxs(`summary`, {
                children: [
                  e.name,
                  e.unit && ![`Точка`, `Канал`].includes(e.kind)
                    ? ` · ` + e.unit
                    : ``,
                ],
              }),
              jsxRuntime.jsx(
                ii,
                { kind: i, item: e, save: t, M: r },
                e.name + e.amount,
              ),
            ],
          },
          e.id,
        ),
      ),
    ],
  });
}
function oi({ d: e, save: t }) {
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsx(`p`, {
        children: `1 бонус = 1 ₽. Начисление 10% после полной оплаты заказа.`,
      }),
      jsxRuntime.jsxs(`form`, {
        className: `panelFields`,
        onSubmit: (e) => {
          e.preventDefault();
          let n = F(e);
          t(`settings`, { ...n, days: n.days || null, rate: 1 });
        },
        children: [
          jsxRuntime.jsx(I, {
            l: `Напоминать о дне рождения за, дней`,
            name: `days`,
            type: `number`,
            defaultValue: e.settings.days ?? ``,
            min: 0,
            max: 365,
          }),
          jsxRuntime.jsx(I, {
            l: `Лимит для расчёта оплаты бонусами, %`,
            name: `cap`,
            type: `number`,
            defaultValue: e.settings.cap ?? ``,
            min: `.01`,
            max: `100`,
            step: `.01`,
          }),
          jsxRuntime.jsx(`p`, {
            children: `Лимит используется для расчёта суммы. Оплата заказа бонусами пока отключена.`,
          }),
          jsxRuntime.jsx(`button`, { children: `Сохранить правила` }),
        ],
      }),
    ],
  });
}
function si({ d: e, day: t, save: n, M: r, ordersOnly: i }) {
  let a = e.telegramDelivery;
  return jsxRuntime.jsxs(`div`, {
    children: [
      jsxRuntime.jsx(`h3`, {
        children: i ? `Уведомления о заказах` : `Отчёт и уведомления Telegram`,
      }),
      jsxRuntime.jsxs(`form`, {
        className: `row`,
        onSubmit: (e) => {
          e.preventDefault();
          let { chat: t, tasks: r, plans: o, orders: s } = F(e);
          n(`telegramConfig`, {
            chat: t,
            tasks: i ? (a?.tasks ?? !1) : !!r,
            plans: i ? (a?.plans ?? !0) : !!o,
            orders: !!s,
          });
        },
        children: [
          jsxRuntime.jsx(I, {
            name: `chat`,
            l: `ID рабочего чата или личного диалога с ботом`,
            defaultValue: a?.chat,
            inputMode: `text`,
          }),
          !i &&
            jsxRuntime.jsxs(jsxRuntime.Fragment, {
              children: [
                jsxRuntime.jsxs(`label`, {
                  className: `productionCheck`,
                  children: [
                    jsxRuntime.jsx(`input`, {
                      name: `tasks`,
                      type: `checkbox`,
                      defaultChecked: a?.tasks,
                    }),
                    `Каждая задача`,
                  ],
                }),
                jsxRuntime.jsxs(`label`, {
                  className: `productionCheck`,
                  children: [
                    jsxRuntime.jsx(`input`, {
                      name: `plans`,
                      type: `checkbox`,
                      defaultChecked: a?.plans ?? !0,
                    }),
                    `Весь план выполнен`,
                  ],
                }),
              ],
            }),
          jsxRuntime.jsxs(`label`, {
            className: `productionCheck`,
            children: [
              jsxRuntime.jsx(`input`, {
                name: `orders`,
                type: `checkbox`,
                defaultChecked: a?.orders ?? !0,
              }),
              `Новый заказ в цехе`,
            ],
          }),
          jsxRuntime.jsx(`button`, { children: `Сохранить настройки` }),
        ],
      }),
      jsxRuntime.jsx(`p`, {
        children: e.telegramRunning
          ? a?.chat
            ? `Бот и рабочий чат настроены`
            : `Укажите ID рабочего чата`
          : a?.chat
            ? `Рабочий чат сохранён. Уведомления ждут подключения токена бота на сервере.`
            : `Для отправки укажите ID рабочего чата и подключите токен бота на сервере.`,
      }),
      !i &&
        jsxRuntime.jsxs(`div`, {
          className: `row`,
          children: [
            jsxRuntime.jsx(`button`, {
              className: `light`,
              onClick: async () => {
                try {
                  let { text: e } = await R(`reportCopy`, { day: t });
                  (await navigator.clipboard.writeText(e),
                    r(`Отчёт скопирован`));
                } catch (e) {
                  r(e.message);
                }
              },
              children: `Копировать отчёт`,
            }),
            jsxRuntime.jsx(`button`, {
              disabled: !e.telegramRunning || !a?.chat,
              onClick: () => {
                confirm(`Отправить отчёт за выбранную дату?`) &&
                  n(`reportSend`, { day: t });
              },
              children: `Отправить отчёт`,
            }),
          ],
        }),
      e.telegramQueue
        .filter((e) => !i || e.event.startsWith(`order:`))
        .map((e) =>
          jsxRuntime.jsxs(
            `p`,
            {
              children: [
                e.event.startsWith(`plan:`)
                  ? `План`
                  : e.event.startsWith(`task:`)
                    ? `Задача`
                    : e.event.startsWith(`order:`)
                      ? `Новый заказ`
                      : `Отчёт вручную`,
                ` `,
                `·`,
                ` `,
                {
                  sent: `Доставлено`,
                  queued: `В очереди`,
                  sending: `Отправляется`,
                  failed: `Не доставлено`,
                  unknown: `Доставка не подтверждена`,
                }[e.status],
                e.last_error && ` · ` + e.last_error,
              ],
            },
            e.event,
          ),
        ),
    ],
  });
}
var ci = {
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
function li({ title: e, close: t, children: n }) {
  let r = React.useRef(null);
  return (
    React.useEffect(() => {
      let e = r.current;
      return (e.showModal(), () => e.close());
    }, []),
    jsxRuntime.jsx(`dialog`, {
      className: `sidePanel`,
      ref: r,
      "aria-label": e,
      onCancel: (e) => {
        (e.preventDefault(), t());
      },
      onClick: (e) => {
        e.target === e.currentTarget && t();
      },
      children: jsxRuntime.jsxs(`div`, {
        className: `panelContent`,
        children: [
          jsxRuntime.jsxs(`div`, {
            className: `panelHeading`,
            children: [
              jsxRuntime.jsx(`h2`, { children: e }),
              jsxRuntime.jsx(`button`, {
                type: `button`,
                className: `light iconButton`,
                "aria-label": `Закрыть панель`,
                onClick: t,
                children: jsxRuntime.jsx(ut, {}),
              }),
            ],
          }),
          n,
        ],
      }),
    })
  );
}
function ui({ title: e, close: t, jump: n, busy: r, msg: i, props: a }) {
  let { p: o, d: s, save: c, prefs: l } = a,
    [u, d] = React.useState(`Вид`),
    f = s.user.admin ? ci[o] : void 0,
    p = [`Вид`];
  (f && p.push(`Справочник`),
    s.user.admin && [0, 3].includes(o) && p.push(`Telegram`),
    s.user.admin && o === 8 && p.push(`Бонусная программа`));
  let m = lr(o, s.user.admin);
  return jsxRuntime.jsxs(li, {
    title: `Настройки · ` + e,
    close: t,
    children: [
      p.length > 1 &&
        jsxRuntime.jsx(`div`, {
          className: `panelTabs`,
          role: `group`,
          "aria-label": `Настройки раздела`,
          children: p.map((e) =>
            jsxRuntime.jsx(
              `button`,
              {
                type: `button`,
                className: u === e ? `` : `light`,
                "aria-pressed": u === e,
                onClick: () => d(e),
                children: e,
              },
              e,
            ),
          ),
        }),
      i &&
        jsxRuntime.jsx(`p`, {
          className: `panelNotice`,
          role: `status`,
          children: i,
        }),
      jsxRuntime.jsx(`fieldset`, {
        disabled: r,
        children:
          u === `Вид`
            ? jsxRuntime.jsxs(
                `form`,
                {
                  onSubmit: (e) => {
                    e.preventDefault();
                    let t = F(e),
                      n = Object.fromEntries(
                        Object.entries(m).map(([e, n]) => [
                          e,
                          n.options ? t[e] : !!t[e],
                        ]),
                      );
                    c(`viewPreferences`, { page: o, options: n });
                  },
                  children: [
                    jsxRuntime.jsx(`p`, {
                      children: `Ваш вид раздела. Сохраняется для этой учётной записи.`,
                    }),
                    jsxRuntime.jsx(`div`, {
                      className: `panelFields`,
                      children: Object.entries(m).map(([e, t]) =>
                        t.options
                          ? jsxRuntime.jsx(
                              I,
                              {
                                l: t.label,
                                name: e,
                                opts: t.options,
                                defaultValue: l[e],
                              },
                              e,
                            )
                          : jsxRuntime.jsxs(
                              `label`,
                              {
                                className: `viewToggle`,
                                children: [
                                  jsxRuntime.jsx(`span`, { children: t.label }),
                                  jsxRuntime.jsx(`input`, {
                                    type: `checkbox`,
                                    name: e,
                                    defaultChecked: l[e],
                                  }),
                                ],
                              },
                              e,
                            ),
                      ),
                    }),
                    jsxRuntime.jsxs(`div`, {
                      className: `row`,
                      children: [
                        jsxRuntime.jsx(`button`, {
                          type: `submit`,
                          children: `Сохранить вид`,
                        }),
                        jsxRuntime.jsx(`button`, {
                          type: `button`,
                          className: `light`,
                          onClick: async (e) => {
                            let t = e.currentTarget.form;
                            (await c(`viewPreferences`, {
                              page: o,
                              options: {},
                            })) && t.reset();
                          },
                          children: `Сбросить вид`,
                        }),
                      ],
                    }),
                  ],
                },
                JSON.stringify(l),
              )
            : u === `Справочник`
              ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
                  children: [
                    jsxRuntime.jsx(ai, { d: s, save: c, sections: f, M: a.M }),
                    o === 6 &&
                      jsxRuntime.jsxs(`div`, {
                        className: `panelLinks`,
                        children: [
                          jsxRuntime.jsx(`p`, {
                            children: `Начинки, изделия, заготовки и ингредиенты тоже доступны в накладной.`,
                          }),
                          jsxRuntime.jsx(`button`, {
                            className: `light`,
                            type: `button`,
                            onClick: () => n(0),
                            children: `Настроить начинки и изделия`,
                          }),
                          jsxRuntime.jsx(`button`, {
                            className: `light`,
                            type: `button`,
                            onClick: () => n(5),
                            children: `Настроить позиции склада`,
                          }),
                        ],
                      }),
                  ],
                })
              : u === `Telegram`
                ? jsxRuntime.jsx(si, { ...a, ordersOnly: o === 0 })
                : jsxRuntime.jsx(oi, { ...a }),
      }),
    ],
  });
}
var di = `kitchen_cook_session_` + location.host.replace(/[^A-Za-z0-9_]/g, `_`),
  fi = () => {
    let e = window.Telegram?.WebApp;
    return e?.platform && e.platform !== `unknown` ? e : null;
  },
  pi = () => {
    let e = fi();
    return e?.isVersionAtLeast(`9.0`) ? e.SecureStorage : null;
  };
async function mi() {
  let e = pi();
  return e
    ? new Promise((t) => {
        let n = setTimeout(() => t(null), 1500);
        try {
          e.getItem(di, (e, r) => {
            (clearTimeout(n), t(e ? null : r));
          });
        } catch {
          (clearTimeout(n), t(null));
        }
      })
    : null;
}
function hi(e) {
  let t = pi();
  if (t)
    try {
      e ? t.setItem(di, e) : t.removeItem(di);
    } catch {}
}
function gi({ close: e }) {
  let t = fi(),
    [n, r] = React.useState(
      t?.isVersionAtLeast(`8.0`) ? `unknown` : `unsupported`,
    );
  return (
    React.useEffect(() => {
      if (!t?.isVersionAtLeast(`8.0`)) return;
      let e = !0,
        n = () => r(`added`);
      t.onEvent(`homeScreenAdded`, n);
      try {
        t.checkHomeScreenStatus((t) => {
          e && r(t);
        });
      } catch {
        r(`unsupported`);
      }
      return () => {
        ((e = !1), t.offEvent(`homeScreenAdded`, n));
      };
    }, [t]),
    jsxRuntime.jsxs(li, {
      title: `Kitchen на главном экране`,
      close: e,
      children: [
        n === `added` &&
          jsxRuntime.jsx(`p`, { children: `Ярлык Kitchen уже добавлен.` }),
        n !== `added` &&
          n !== `unsupported` &&
          jsxRuntime.jsx(`button`, {
            type: `button`,
            onClick: () => {
              try {
                t.addToHomeScreen();
              } catch {
                r(`unsupported`);
              }
            },
            children: `Добавить ярлык Telegram`,
          }),
        jsxRuntime.jsx(`h3`, { children: `Через Safari на iPhone` }),
        t &&
          jsxRuntime.jsx(`button`, {
            className: `light`,
            type: `button`,
            onClick: () => t.openLink(location.origin),
            children: `Открыть сайт в браузере`,
          }),
        jsxRuntime.jsxs(`ol`, {
          children: [
            jsxRuntime.jsx(`li`, { children: `Откройте Kitchen в Safari.` }),
            jsxRuntime.jsx(`li`, {
              children: `Нажмите «Поделиться» → «На экран „Домой“».`,
            }),
            jsxRuntime.jsx(`li`, {
              children: `Если есть пункт «Открывать как веб-приложение», включите его и нажмите «Добавить».`,
            }),
          ],
        }),
      ],
    })
  );
}
function _i({ save: e, M: t, prefs: n }) {
  let [r, i] = React.useState(() => ({ from: ur(n.period, P()), to: P() }));
  React.useEffect(() => {
    i({ from: ur(n.period, P()), to: P() });
  }, [n.period]);
  let [a, o] = React.useState(null);
  React.useEffect(() => {
    let e = !0;
    return (
      o(null),
      R(`profitLoss`, r)
        .then((t) => {
          e && o(t);
        })
        .catch((n) => {
          e && t(n.message);
        }),
      () => {
        e = !1;
      }
    );
  }, [r]);
  function s(e, t) {
    t && i({ ...r, [e]: t });
  }
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      jsxRuntime.jsx(`p`, {
        children: `Поступления по дате оплаты. Расходы учитываются по дате, которую вы укажете.`,
      }),
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(I, {
            l: `С`,
            type: `date`,
            value: r.from,
            onChange: (e) => s(`from`, e.target.value),
          }),
          jsxRuntime.jsx(I, {
            l: `По`,
            type: `date`,
            value: r.to,
            onChange: (e) => s(`to`, e.target.value),
          }),
        ],
      }),
      a &&
        jsxRuntime.jsxs(`div`, {
          className: `grid financeTotals`,
          children: [
            jsxRuntime.jsxs(L, {
              title: `Получено`,
              children: [
                jsxRuntime.jsx(`strong`, { children: bi(a.income.total) }),
                jsxRuntime.jsxs(`p`, {
                  children: [`Платежей · `, a.income.count],
                }),
              ],
            }),
            jsxRuntime.jsx(L, {
              title: `Учтённые расходы`,
              children: jsxRuntime.jsx(`strong`, { children: bi(a.total) }),
            }),
            jsxRuntime.jsx(L, {
              title: `Результат по внесённым данным`,
              children: jsxRuntime.jsx(`strong`, {
                children: bi(+a.income.total - a.total),
              }),
            }),
          ],
        }),
      jsxRuntime.jsx(L, {
        title: `Внести расход`,
        children: jsxRuntime.jsxs(`form`, {
          className: `grid`,
          onSubmit: async (t) => {
            t.preventDefault();
            let n = t.currentTarget;
            (await e(`expense`, F(t))) && (n.reset(), i({ ...r }));
          },
          children: [
            jsxRuntime.jsx(I, {
              l: `Дата`,
              type: `date`,
              name: `day`,
              defaultValue: P(),
              required: !0,
            }),
            jsxRuntime.jsx(I, {
              l: `Категория`,
              name: `category`,
              placeholder: `Например, сырьё`,
              maxLength: 100,
              required: !0,
            }),
            jsxRuntime.jsx(I, {
              l: `Что оплатили`,
              name: `note`,
              maxLength: 500,
              required: !0,
            }),
            jsxRuntime.jsx(I, {
              l: `Сумма, ₽`,
              name: `amount`,
              type: `number`,
              step: `.01`,
              min: `.01`,
              required: !0,
            }),
            jsxRuntime.jsx(`button`, { children: `Добавить расход` }),
          ],
        }),
      }),
      a &&
        jsxRuntime.jsxs(L, {
          title: `Расходы за период`,
          children: [
            !a.expenses.length &&
              jsxRuntime.jsx(`p`, { children: `Записей пока нет.` }),
            a.expenses.map((t) =>
              jsxRuntime.jsxs(
                `div`,
                {
                  className: `line`,
                  children: [
                    jsxRuntime.jsxs(`span`, {
                      children: [
                        jsxRuntime.jsxs(`small`, {
                          children: [vi(t.day), ` · `, t.category],
                        }),
                        jsxRuntime.jsx(`br`, {}),
                        jsxRuntime.jsx(`span`, { children: t.note }),
                      ],
                    }),
                    jsxRuntime.jsx(`b`, { children: bi(t.amount) }),
                    jsxRuntime.jsx(`button`, {
                      className: `light`,
                      onClick: async () => {
                        confirm(`Отменить этот расход?`) &&
                          (await e(`expenseVoid`, { id: t.id })) &&
                          i({ ...r });
                      },
                      children: `Отменить запись`,
                    }),
                  ],
                },
                t.id,
              ),
            ),
          ],
        }),
    ],
  });
}
var P = () =>
    new Intl.DateTimeFormat(`sv-SE`, { timeZone: `Europe/Moscow` }).format(
      new Date(),
    ),
  vi = (e) => (e ? e.split(`-`).reverse().join(`.`) : `—`),
  yi = (e) =>
    e
      ? new Date(e).toLocaleString(`ru`, {
          timeZone: `Europe/Moscow`,
          day: `numeric`,
          month: `short`,
          hour: `2-digit`,
          minute: `2-digit`,
        })
      : `—`,
  bi = (e) => Number(e).toLocaleString(`ru`) + ` ₽`,
  F = (e) => Object.fromEntries(new FormData(e.currentTarget));
function xi(e, t, n, r) {
  let i = React.useRef(r);
  ((i.current = r),
    React.useEffect(() => (t ? e(n, () => i.current()) : void 0), [e, t, n]));
}
function I({ l: e, opts: t, children: n, ...r }) {
  return jsxRuntime.jsxs(`label`, {
    children: [
      e,
      t
        ? jsxRuntime.jsx(`select`, {
            ...r,
            children: t.map((e) =>
              Array.isArray(e)
                ? jsxRuntime.jsx(
                    `option`,
                    { value: e[0], children: e[1] },
                    e[0],
                  )
                : jsxRuntime.jsx(`option`, { children: e }, e),
            ),
          })
        : n || jsxRuntime.jsx(`input`, { ...r }),
    ],
  });
}
function L({ title: e, children: t }) {
  return jsxRuntime.jsxs(`section`, {
    children: [e && jsxRuntime.jsx(`h3`, { children: e }), t],
  });
}
function Si() {
  return jsxRuntime.jsx(`p`, {
    className: `empty`,
    children: `Здесь пока нет записей`,
  });
}
async function Ci(e) {
  if (!e || e.size > 8388608) throw Error(`Файл до 8 МБ`);
  return new Promise((t, n) => {
    let r = new FileReader();
    ((r.onload = () => t(r.result.split(`,`)[1])),
      (r.onerror = n),
      r.readAsDataURL(e));
  });
}
async function R(e, t = {}) {
  let n = await fetch(`/api/` + e, {
    method: `POST`,
    headers: { "Content-Type": `application/json`, "X-Kitchen": `1` },
    body: JSON.stringify(t),
  });
  if (
    (n.status === 401 &&
      ![`state`, `resumeCook`].includes(e) &&
      location.reload(),
    !n.ok)
  )
    throw Object.assign(Error((await n.json()).error), { status: n.status });
  return e === `export` ? n.blob() : n.json();
}
var wi = [
    `Заказы`,
    `Календарь`,
    `График`,
    `План`,
    `Аналитика`,
    `Склад`,
    `Накладные`,
    `Команда и доступ`,
    `Гости и бонусы`,
    `Мой график`,
    `Отчёт о прибылях и убытках`,
    `Реестр тортов`,
  ],
  Ti = [ce, fe, ue, Se, me, oe, et, it, ct, be, me, ce];
function Ei() {
  return jsxRuntime.jsxs(`div`, {
    className: `brand`,
    children: [
      jsxRuntime.jsx(ce, {}),
      `KAVABANGA `,
      jsxRuntime.jsx(`em`, { children: `Kitchen` }),
    ],
  });
}
function ea({ d: e, p: t, day: n, D: r, prefs: i }) {
  let [a, o] = n.split(`-`).map(Number),
    s = new Date(a, o - 1, 1);
  function c(e) {
    r(new Date(a, o - 1 + e, 1).toLocaleDateString(`sv-SE`));
  }
  return jsxRuntime.jsxs(L, {
    children: [
      jsxRuntime.jsxs(`div`, {
        className: `row`,
        children: [
          jsxRuntime.jsx(`button`, {
            className: `light`,
            onClick: () => c(-1),
            children: jsxRuntime.jsx(ge, {}),
          }),
          jsxRuntime.jsx(`b`, {
            children: s.toLocaleDateString(`ru`, {
              month: `long`,
              year: `numeric`,
            }),
          }),
          jsxRuntime.jsx(`button`, {
            className: `light`,
            onClick: () => c(1),
            children: jsxRuntime.jsx(ve, {}),
          }),
        ],
      }),
      jsxRuntime.jsxs(`div`, {
        className: `calendar`,
        children: [
          `Пн Вт Ср Чт Пт Сб Вс`
            .split(` `)
            .map((e) => jsxRuntime.jsx(`small`, { children: e }, e)),
          Array.from({ length: (s.getDay() + 6) % 7 }, (e, t) =>
            jsxRuntime.jsx(`span`, {}, `e` + t),
          ),
          Array.from({ length: new Date(a, o, 0).getDate() }, (a, o) => {
            let s = n.slice(0, 8) + String(o + 1).padStart(2, `0`),
              c = (
                t === 2
                  ? e.shifts
                  : t === 9
                    ? e.schedule
                    : e.orders || e.calendar || []
              ).filter((e) => e.date === s),
              l =
                t === 9
                  ? c.some((t) => t.uid === e.user.id)
                    ? `green`
                    : ``
                  : t === 2
                    ? c.length > 1
                      ? `purple`
                      : c.length
                        ? /^Сергей( |$)/i.test(
                            e.users.find((e) => e.id === c[0].uid)?.name,
                          )
                          ? `blue`
                          : /^Регина( |$)/i.test(
                                e.users.find((e) => e.id === c[0].uid)?.name,
                              )
                            ? `pink`
                            : `green`
                        : ``
                    : ``;
            return jsxRuntime.jsxs(
              `button`,
              {
                className: l + (s === n ? ` chosen` : ``),
                "aria-current": s === n ? `date` : void 0,
                "aria-label":
                  t === 9 && c.length
                    ? vi(s) +
                      ` · сотрудников ` +
                      c.length +
                      (c.some((t) => t.uid === e.user.id)
                        ? ` · ваша смена`
                        : ``)
                    : vi(s),
                onClick: () => r(s),
                children: [
                  o + 1,
                  c.length > 0 &&
                    jsxRuntime.jsx(`b`, {
                      children:
                        t === 2 || t === 9
                          ? c.length
                          : c.reduce((e, t) => e + t.items.length, 0),
                    }),
                  t === 1 &&
                    i?.captions !== !1 &&
                    c.length > 0 &&
                    jsxRuntime.jsx(`span`, {
                      className: `dayCaption`,
                      children: c
                        .flatMap((e) => e.items.map((e) => e.title))
                        .join(` · `),
                    }),
                ],
              },
              o,
            );
          }),
        ],
      }),
      t === 2 &&
        jsxRuntime.jsx(`p`, { children: `🔵 Сергей　🩷 Регина　🟣 Вместе` }),
      t === 9 &&
        jsxRuntime.jsx(`p`, { children: `Зелёным отмечены ваши смены.` }),
    ],
  });
}
function KitchenApp() {
  let [e, t] = React.useState(null),
    [n, r] = React.useState([]),
    [i, a] = React.useState(!1),
    [o, s] = React.useState(``),
    [c, l] = React.useState(null),
    [u, d] = React.useState(!1),
    [f, p] = React.useState(!1),
    [m, h] = React.useState(),
    [g, _] = React.useState(0),
    [v, y] = React.useState(P()),
    [b, x] = React.useState(``),
    [S, ee] = React.useState(!1),
    [C, te] = React.useState(!1);
  async function w() {
    let e = await R(`state`);
    (h(e), m || _(0));
  }
  async function ne(e) {
    if (!S) {
      (ee(!0), x(``));
      try {
        let t = await e();
        if (t?.profiles) {
          r(t.profiles);
          return;
        }
        return (await w(), t?.message && x(t.message), t ?? !0);
      } catch (e) {
        return (x(e.message), !1);
      } finally {
        ee(!1);
      }
    }
  }
  (React.useEffect(() => {
    (async () => {
      try {
        (location.hash && history.replaceState(null, ``, location.pathname),
          await w());
      } catch (e) {
        if (e.status === 401) {
          let e = await mi();
          if (e)
            try {
              (await R(`resumeCook`, { key: e }), await w());
            } catch (e) {
              e.status === 401 ? hi(null) : x(e.message);
            }
        } else x(e.message);
      } finally {
        (te(!0), window.Telegram?.WebApp?.ready?.());
      }
    })();
  }, []),
    React.useEffect(() => {
      if (
        !m ||
        S ||
        !(m.user.admin ? [0, 3, 6, 11] : [0, 1, 3, 5, 6, 9]).includes(g)
      )
        return;
      let e = !0,
        t = async () => {
          if (!document.hidden)
            try {
              let t = await R(`state`);
              e && h(t);
            } catch (t) {
              e && t.status === 401
                ? (h(void 0), _(0), a(!1), s(``))
                : e && x(`Не удалось обновить данные`);
            }
        };
      t();
      let n = setInterval(t, 2e4);
      return (
        window.addEventListener(`focus`, t),
        () => {
          ((e = !1), clearInterval(n), window.removeEventListener(`focus`, t));
        }
      );
    }, [g, m?.user.id, S]));
  let E = (e, t) => ne(() => R(e, t)),
    re = React.useCallback(
      (e, t) => {
        let n = { page: g, label: e, action: t };
        return (l(n), () => l((e) => (e === n ? null : e)));
      },
      [g],
    ),
    D = c?.page === g ? c : null,
    ie = (function (e, t, n) {
      return Object.fromEntries(
        Object.entries(lr(e, t)).map(([e, t]) => [e, n?.[e] ?? t.initial]),
      );
    })(g, m?.user.admin, m?.views?.[g]),
    O = {
      d: m,
      p: g,
      go: _,
      day: v,
      D: y,
      save: E,
      run: ne,
      M: x,
      prefs: ie,
      registerBack: re,
      invoiceTask: e,
      openInvoice: (e) => {
        (t(e), _(6));
      },
    },
    oe = (e) =>
      e === 0 && !m?.user.admin
        ? `Торты и изделия`
        : e === 3 && !m?.user.admin
          ? `Мой план`
          : wi[e],
    se = m ? cr(m.user.admin) : [],
    ce = se.filter((e) => m.views?.[e]?.pinned !== !1),
    le = se.filter((e) => !ce.includes(e)),
    ue = (e, t = !1) => {
      (_(e), x(``), s(``), a(t));
    },
    de = (e) => {
      let t = Ti[e];
      return jsxRuntime.jsxs(
        `button`,
        {
          className: g === e ? `active` : ``,
          "aria-current": g === e ? `page` : void 0,
          onClick: () => ue(e),
          children: [jsxRuntime.jsx(t, {}), ` `, oe(e)],
        },
        e,
      );
    };
  return jsxRuntime.jsxs(jsxRuntime.Fragment, {
    children: [
      b &&
        !i &&
        jsxRuntime.jsxs(`button`, {
          className: `toast`,
          onClick: () => x(``),
          children: [b, ` ×`],
        }),
      S &&
        jsxRuntime.jsx(`div`, { className: `loading`, children: `Сохраняем…` }),
      m
        ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
            children: [
              jsxRuntime.jsxs(`aside`, {
                children: [
                  jsxRuntime.jsx(Ei, {}),
                  jsxRuntime.jsxs(`nav`, {
                    children: [
                      ce.map(de),
                      le.length > 0 &&
                        jsxRuntime.jsxs(`button`, {
                          className: le.includes(g) ? `active` : ``,
                          "aria-haspopup": `dialog`,
                          onClick: () => s(`more`),
                          children: [jsxRuntime.jsx(A, {}), ` Ещё`],
                        }),
                    ],
                  }),
                  jsxRuntime.jsxs(`button`, {
                    onClick: async () => {
                      (await R(`logout`), hi(null), location.reload());
                    },
                    children: [jsxRuntime.jsx(we, {}), m.user.name, ` · Выйти`],
                  }),
                ],
              }),
              jsxRuntime.jsxs(`main`, {
                "data-density": ie.compact ? `compact` : void 0,
                children: [
                  jsxRuntime.jsxs(`header`, {
                    className: D ? `pageHeaderNested` : void 0,
                    children: [
                      jsxRuntime.jsxs(`div`, {
                        className: `pageHeading`,
                        children: [
                          jsxRuntime.jsx(`button`, {
                            type: `button`,
                            className: `light iconButton`,
                            "aria-label": D?.label ?? `В меню`,
                            title: D?.label ?? `В меню`,
                            "aria-haspopup": D ? void 0 : `dialog`,
                            disabled: !!(D && S),
                            onClick: D ? D.action : () => s(`main`),
                            children: jsxRuntime.jsx(ge, {}),
                          }),
                          jsxRuntime.jsxs(`div`, {
                            children: [
                              jsxRuntime.jsxs(`small`, {
                                children: [
                                  m.user.name,
                                  ` / `,
                                  vi(P()),
                                  ` · МСК`,
                                ],
                              }),
                              jsxRuntime.jsx(`h1`, { children: oe(g) }),
                            ],
                          }),
                        ],
                      }),
                      jsxRuntime.jsxs(`div`, {
                        className: `headerActions`,
                        children: [
                          !m.user.admin &&
                            jsxRuntime.jsxs(`button`, {
                              type: `button`,
                              className: `light iconButton orderBell`,
                              "aria-label":
                                `Новые заказы` +
                                (m.orderNotices.length
                                  ? ` · ` + m.orderNotices[0].count
                                  : ``),
                              title: `Новые заказы`,
                              onClick: () => p(!0),
                              children: [
                                jsxRuntime.jsx(ae, {}),
                                m.orderNotices.length > 0 &&
                                  jsxRuntime.jsx(`span`, {
                                    children: m.orderNotices[0].count,
                                  }),
                              ],
                            }),
                          jsxRuntime.jsx(`button`, {
                            type: `button`,
                            className: `light iconButton`,
                            "aria-label": `На главный экран`,
                            title: `На главный экран`,
                            onClick: () => d(!0),
                            children: jsxRuntime.jsx(ot, {}),
                          }),
                          jsxRuntime.jsx(`button`, {
                            className: `light iconButton`,
                            onClick: () => ne(async () => {}),
                            "aria-label": `Обновить`,
                            title: `Обновить`,
                            children: jsxRuntime.jsx(nt, {}),
                          }),
                          jsxRuntime.jsx(`button`, {
                            className: `light iconButton`,
                            onClick: () => {
                              (x(``), a(!0));
                            },
                            "aria-haspopup": `dialog`,
                            "aria-label": `Настроить раздел`,
                            title: `Настроить раздел`,
                            children: jsxRuntime.jsx(it, {}),
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxRuntime.jsxs(
                    `fieldset`,
                    {
                      disabled: S,
                      children: [
                        [1, 2, 3, 9].includes(g) &&
                          !(m.user.admin && g === 3) &&
                          jsxRuntime.jsxs(`div`, {
                            className: `row`,
                            children: [
                              jsxRuntime.jsx(`input`, {
                                type: `date`,
                                value: v,
                                onChange: (e) => y(e.target.value || P()),
                              }),
                              jsxRuntime.jsx(`button`, {
                                className: `light`,
                                onClick: () => y(P()),
                                children: `Сегодня`,
                              }),
                            ],
                          }),
                        [1, 2, 9].includes(g) && jsxRuntime.jsx(ea, { ...O }),
                        [0, 1].includes(g) && !m.user.admin
                          ? jsxRuntime.jsx(hn, { ...O })
                          : [0, 1].includes(g)
                            ? jsxRuntime.jsx(En, { ...O })
                            : g === 8
                              ? jsxRuntime.jsx(rr, { ...O })
                              : g === 5
                                ? jsxRuntime.jsx(wr, { ...O })
                                : g === 6
                                  ? jsxRuntime.jsx(Tr, { ...O })
                                  : g === 10
                                    ? jsxRuntime.jsx(_i, { ...O })
                                    : g === 11 && m.user.admin
                                      ? jsxRuntime.jsx(_n, { ...O })
                                      : g === 4
                                        ? jsxRuntime.jsx(Er, { ...O })
                                        : g === 7
                                          ? jsxRuntime.jsx(ei, { ...O })
                                          : jsxRuntime.jsx(N, { ...O }),
                      ],
                    },
                    g,
                  ),
                ],
              }),
              i &&
                jsxRuntime.jsx(
                  ui,
                  {
                    title: oe(g),
                    props: O,
                    msg: b,
                    busy: S,
                    jump: (e) => ue(e, !0),
                    close: () => {
                      (a(!1), x(``));
                    },
                  },
                  g,
                ),
              o &&
                jsxRuntime.jsx(li, {
                  title: o === `main` ? `Меню Kitchen` : `Другие разделы`,
                  close: () => s(``),
                  children: jsxRuntime.jsx(`div`, {
                    className: `morePages`,
                    children: (o === `main` ? se : le).map(de),
                  }),
                }),
              f &&
                !m.user.admin &&
                jsxRuntime.jsx(li, {
                  title: `Новые заказы`,
                  close: () => p(!1),
                  children: m.orderNotices.length
                    ? jsxRuntime.jsxs(jsxRuntime.Fragment, {
                        children: [
                          jsxRuntime.jsx(`button`, {
                            type: `button`,
                            className: `light`,
                            onClick: () =>
                              E(`readOrderNotices`, {
                                id: m.orderNotices[0].id,
                              }),
                            children: `Отметить прочитанными`,
                          }),
                          m.orderNotices.map((e) =>
                            jsxRuntime.jsxs(
                              `article`,
                              {
                                className: `compactOrder`,
                                children: [
                                  jsxRuntime.jsxs(`strong`, {
                                    children: [`№`, e.id, ` · `, e.product],
                                  }),
                                  jsxRuntime.jsxs(`p`, {
                                    children: [vi(e.date), ` · `, e.place],
                                  }),
                                  jsxRuntime.jsx(`button`, {
                                    type: `button`,
                                    className: `light`,
                                    onClick: () => {
                                      (y(e.date), ue(1), p(!1));
                                    },
                                    children: `К выдаче за этот день`,
                                  }),
                                ],
                              },
                              e.id,
                            ),
                          ),
                        ],
                      })
                    : jsxRuntime.jsx(`p`, { children: `Новых заказов нет.` }),
                }),
            ],
          })
        : jsxRuntime.jsx(`div`, {
            className: `login`,
            children: jsxRuntime.jsxs(`section`, {
              children: [
                jsxRuntime.jsx(Ei, {}),
                jsxRuntime.jsx(`h1`, { children: `Вход в Kitchen` }),
                jsxRuntime.jsx(`p`, {
                  children: `Вход по логину и паролю с любого устройства`,
                }),
                jsxRuntime.jsxs(`form`, {
                  onSubmit: (e) => {
                    e.preventDefault();
                    let t = F(e);
                    ne(async () => {
                      let e = await R(`login`, {
                        ...t,
                        rememberDevice: !!pi(),
                      });
                      return (e.deviceKey && hi(e.deviceKey), e);
                    });
                  },
                  children: [
                    jsxRuntime.jsx(I, {
                      l: `Логин`,
                      name: `login`,
                      autoComplete: `username`,
                      required: !0,
                      onChange: () => r([]),
                    }),
                    jsxRuntime.jsx(I, {
                      l: `Пароль`,
                      name: `password`,
                      autoComplete: `current-password`,
                      type: `password`,
                      required: !0,
                      onChange: () => r([]),
                    }),
                    n.length > 0 &&
                      jsxRuntime.jsx(I, {
                        l: `Кто сегодня работает?`,
                        name: `profile`,
                        opts: [
                          [``, `Выберите своё имя`],
                          ...n.map((e) => [e.id, e.name]),
                        ],
                        required: !0,
                      }),
                    jsxRuntime.jsx(`button`, {
                      disabled: !C || S,
                      children: `Войти`,
                    }),
                  ],
                }),
                jsxRuntime.jsxs(`button`, {
                  type: `button`,
                  className: `light shortcutLogin`,
                  onClick: () => d(!0),
                  children: [jsxRuntime.jsx(ot, {}), ` На главный экран`],
                }),
              ],
            }),
          }),
      u && jsxRuntime.jsx(gi, { close: () => d(!1) }),
    ],
  });
}
createRoot(document.getElementById("root")).render(
  jsxRuntime.jsx(KitchenApp, {}),
);
