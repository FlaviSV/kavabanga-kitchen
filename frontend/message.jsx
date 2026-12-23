import * as React from "react";
const normalizedText = (e) =>
  e.trim().toLowerCase().replaceAll(`ё`, `е`).replace(/\s+/g, ` `);
function findCatalogMatch(e, t, n) {
  if (!n) return;
  let r = e.filter(
    (e) =>
      e.active && e.kind === t && normalizedText(e.name) === normalizedText(n),
  );
  return r.length === 1 ? r[0].id : void 0;
}
function parseDue(e, t) {
  let n = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?(?:\s+|$)(.*)$/.exec(e);
  if (!n) return {};
  let [, r, i, a, o] = n,
    s = `${a || t.slice(0, 4)}-${i.padStart(2, `0`)}-${r.padStart(2, `0`)}`;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s))
    return {
      location: o,
    };
  let c = Date.parse(s);
  return {
    due:
      Number.isFinite(c) && new Date(c).toISOString().slice(0, 10) === s
        ? s
        : void 0,
    location: o,
  };
}
function readMessage(e, t, n) {
  let r = [],
    i = {};
  for (let t of e.split(/\r?\n/)) {
    let e = t.trim();
    if (!e || /^ваш заказ\s*:?$/i.test(e)) continue;
    let n = /^(дата|вес|начинка|дизайн|к оплате)\s*:\s*(.+)$/i.exec(e);
    if (n) i[n[1].toLowerCase()] = n[2];
    else if (/^(инст(?:а|аграм)?|instagram)\s*:?\s+\S/i.test(e)) {
      let [, t, n] =
        /^(?:инст(?:а|аграм)?|instagram)\s*:?\s+(@?[\w.]+)(?:\s+(.*))?/i.exec(
          e,
        ) ?? [];
      t &&
        Object.assign(i, {
          socialNetwork: `Instagram`,
          socialHandle: t,
          customer: n,
        });
    } else
      /^\+?\d[\d ()-]{8,}$/.test(e)
        ? (i.contact = e)
        : /^оплата\s*:?\s*\d/i.test(e)
          ? (i[`к оплате`] = e.replace(/^оплата\s*:?\s*/i, ``))
          : !/^(перевод|бартер|наличными)(?:\s|$)/i.test(e) &&
            !Object.keys(i).length &&
            r.push(e);
  }
  let a = parseDue(i.дата ?? ``, n),
    o = /^(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?(?![\d,])/.exec(
      i[`к оплате`] ?? ``,
    ),
    s = /^(\d+(?:[.,]\d+)?)\s*(кг|г)?/i.exec(i.вес ?? ``);
  return {
    lines: r.map((e) => {
      let n = /^торт(?:\s|$)/i.test(e);
      return {
        kind: n ? `Торт` : `Продукт`,
        title: n ? e.slice(4).trim() : ``,
        item:
          findCatalogMatch(t, n ? `Начинка` : `Продукт`, n ? i.начинка : e) ??
          ``,
        kg:
          n && s
            ? String(
                Number(s[1].replace(`,`, `.`)) /
                  (s[2]?.toLowerCase() === `г` ? 1e3 : 1),
              )
            : ``,
        design: n ? (i.дизайн ?? ``) : ``,
      };
    }),
    mode: /^\s*бартер(?:\s|$)/im.test(e) ? `barter` : void 0,
    due: a.due,
    price: o ? o[1].replace(/[.\s]/g, ``) + (o[2] ? `.` + o[2] : ``) : ``,
    info: {
      location: findCatalogMatch(t, `Точка`, a.location),
      channel:
        findCatalogMatch(t, `Канал`, `Telegram`) ??
        findCatalogMatch(t, `Канал`, `Телеграм`),
      contact: i.contact,
      customer: i.customer,
      socialNetwork: i.socialNetwork,
      socialHandle: i.socialHandle,
      private: e.slice(0, 1500),
    },
  };
}
export { readMessage };
