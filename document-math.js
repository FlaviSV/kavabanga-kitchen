export function lineCents(line) {
  const thousandths = Math.round(Number(line.qty) * 1000),
    cents = Math.round(Number(line.price) * 100);
  return Math.round((thousandths * cents) / 1000);
}
export const totalCents = (lines) =>
  lines.reduce((sum, line) => sum + lineCents(line), 0);
export const requisites = {
  buyerType: "Тип покупателя",
  buyer: "Покупатель",
  buyerCode: "Код покупателя",
  warehouse: "Отгрузить со склада",
  warehouseCode: "Код склада",
  income: "Счёт выручки",
  expense: "Расходный счёт",
  supplier: "Поставщик",
};
export function lineError(line, barter) {
  if (!line.name?.trim()) return "Введите название";
  if (
    !(Number(line.qty) > 0 && Number(line.qty) <= 1e7) ||
    !/^\d+(\.\d{1,3})?$/.test(String(line.qty))
  )
    return "Укажите количество больше нуля с точностью до 0,001";
  if (line.unit === "шт" && !Number.isInteger(+line.qty))
    return "Количество штук должно быть целым";
  if (
    !/^\d+(\.\d{1,2})?$/.test(String(line.price)) ||
    +line.price > 1e7 ||
    (!barter && lineCents(line) < 1)
  )
    return "Проверьте цену в рублях и копейках";
  if (barter && +line.price !== 0) return "Для бартера укажите нулевую цену";
  if (lineCents(line) > 1e9) return "Сумма строки слишком велика";
  return "";
}
