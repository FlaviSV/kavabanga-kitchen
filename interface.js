const toggle = (label, initial) => ({ label, initial });
const choice = (label, options) => ({ label, initial: options[0][0], options });
const period = choice("Период при открытии", [
  ["month", "С начала месяца"],
  ["week", "Последние 7 дней"],
  ["today", "Сегодня"],
]);

export const menuPages = (admin) =>
  admin ? [0, 12, 2, 3, 11, 8, 4, 10, 5, 6, 7] : [0, 12, 1, 3, 5, 6, 9];

export function viewFields(page, admin) {
  const fields = {
    compact: toggle("Компактный список", false),
    ...(page === 0
      ? {}
      : { pinned: toggle("Показывать в основном меню", true) }),
  };
  switch (page) {
    case 0:
    case 12:
      fields.range = choice("Заказы при открытии", [
        ["soon", "Сегодня и завтра"],
        ["today", "Сегодня"],
        ["all", "Все даты"],
      ]);
      if (page === 12) fields.range.initial = "all";
      fields.order = choice("Порядок выдачи", [
        ["first", "Ближайшие сначала"],
        ["last", "Поздние сначала"],
      ]);
      break;
    case 1:
      fields.captions = toggle("Названия тортов в календаре", true);
      break;
    case 2:
    case 9:
      fields.attendance = toggle("Показывать историю явок", true);
      break;
    case 3:
      fields.finished = toggle("Показывать выполненные задачи", true);
      break;
    case 4:
    case 10:
      fields.period = period;
      break;
    case 5:
      fields.stock = choice("Позиции на складе", [
        ["all", "Все"],
        ["low", "Ниже минимального остатка"],
      ]);
      break;
    case 6:
      fields.invoices = choice("Список накладных", [
        ["all", "Все"],
        [
          admin ? "review" : "work",
          admin ? "На проверке" : "Требуют заполнения",
        ],
      ]);
      break;
    case 11:
      fields.archive = choice("Записи при открытии", [
        ["active", "Рабочие и выполненные"],
        ["all", "Все, включая архив"],
        ["archive", "Архив"],
      ]);
      break;
  }
  return fields;
}

export function viewSettings(page, admin, saved) {
  return Object.fromEntries(
    Object.entries(viewFields(page, admin)).map(([key, field]) => [
      key,
      saved?.[key] ?? field.initial,
    ]),
  );
}

export function reportStart(period, end) {
  if (period === "today") return end;
  if (period === "week")
    return new Date(Date.parse(end) - 6 * 86400000).toISOString().slice(0, 10);
  return end.slice(0, 8) + "01";
}
