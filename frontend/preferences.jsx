import * as React from "react";
var flagSetting = (e, t) => ({
    label: e,
    initial: t,
  }),
  choiceSetting = (e, t) => ({
    label: e,
    initial: t[0][0],
    options: t,
  }),
  periodSetting = choiceSetting(`Период при открытии`, [
    [`month`, `С начала месяца`],
    [`week`, `Последние 7 дней`],
    [`today`, `Сегодня`],
  ]);
function viewFields(e, t) {
  let n = {
    compact: flagSetting(`Компактный список`, false),
    ...(e === 0
      ? {}
      : {
          pinned: flagSetting(`Выше в меню «Ещё»`, true),
        }),
  };
  switch (e) {
    case 0:
    case 12:
      ((n.range = choiceSetting(`Заказы при открытии`, [
        [`soon`, `Сегодня и завтра`],
        [`today`, `Сегодня`],
        [`all`, `Все даты`],
      ])),
        (n.order = choiceSetting(`Порядок выдачи`, [
          [`first`, `Ближайшие сначала`],
          [`last`, `Поздние сначала`],
        ])),
        e === 12 && (n.range.initial = `all`));
      break;
    case 1:
      n.captions = flagSetting(`Названия тортов в календаре`, true);
      break;
    case 2:
    case 9:
      n.attendance = flagSetting(`Показывать историю явок`, true);
      break;
    case 3:
      n.finished = flagSetting(`Показывать выполненные задачи`, true);
      break;
    case 4:
    case 10:
      n.period = periodSetting;
      break;
    case 5:
      n.stock = choiceSetting(`Позиции на складе`, [
        [`all`, `Все`],
        [`low`, `Ниже минимального остатка`],
      ]);
      break;
    case 6:
      n.invoices = choiceSetting(`Список накладных`, [
        [`all`, `Все`],
        [t ? `review` : `work`, t ? `На проверке` : `Требуют заполнения`],
      ]);
      break;
    case 11:
      n.archive = choiceSetting(`Записи при открытии`, [
        [`active`, `Рабочие и выполненные`],
        [`all`, `Все, включая архив`],
        [`archive`, `Архив`],
      ]);
  }
  return n;
}
function reportStart(e, t) {
  return e === `today`
    ? t
    : e === `week`
      ? new Date(Date.parse(t) - 5184e5).toISOString().slice(0, 10)
      : t.slice(0, 8) + `01`;
}
export { viewFields, reportStart };
