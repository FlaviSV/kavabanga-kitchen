export const broadcastFields = {
  number: "Заказ",
  title: "Изделие",
  filling: "Начинка",
  weight: "Вес",
  quantity: "Количество",
  customer: "Клиент",
  instagram: "Instagram",
  phone: "Телефон",
  date: "Дата выдачи",
  time: "Время",
  place: "Точка",
  total: "Сумма заказа",
  paid: "Оплачено",
  remainder: "Остаток",
  payment: "Оплата",
  note: "Комментарий",
  wishes: "Пожелания",
};

const lineFields = new Set([
  "title",
  "filling",
  "weight",
  "quantity",
  "wishes",
]);
const rubles = (value) => Number(value).toLocaleString("ru-RU") + " ₽";
export const defaultBroadcast = {
  enabled: false,
  time: "21:00",
  summary: false,
  format: "short",
  paymentInstructions: "",
  photos: true,
  hideEmpty: true,
  testChat: "",
  title: "Заказ Kitchen",
  intro: "",
  outro: "",
  boldLabels: true,
  fields: Object.entries(broadcastFields).map(([key, label]) => ({
    key,
    label,
    enabled: ![
      "phone",
      "instagram",
      "customer",
      "paid",
      "remainder",
      "total",
    ].includes(key),
  })),
};
export const broadcastSample = {
  id: 1,
  due: "2026-12-24",
  place: "Франко",
  price: 4500,
  paid: 2000,
  info: {
    time: "15:00",
    customer: "Тестовый клиент",
    note: "Пример сообщения",
  },
  items: [
    { id: 1, title: "Торт", kind: "Торт", product: "Ферреро", kg: 1.5, qty: 1 },
    { id: 2, title: "Набор Буэно", kind: "Продукт", kg: 0.6, qty: 2 },
  ],
};

export function orderPayment(order) {
  if (order.info?.paymentMode === "barter") return "Бартер";
  if (Number(order.paid) >= Number(order.price)) return "Оплачено";
  return Number(order.paid) > 0 ? "Частично оплачено" : "Не оплачено";
}

export function renderBroadcast(order, template, allowPhone = false) {
  const info = order.info ?? {};
  if (template.format === "short") {
    const lines = order.items.map((item) => ({
      value: item.kind === "Торт" ? "Торт" : item.title,
      bold: true,
    }));
    if (info.customer?.trim())
      lines.push({ label: "Клиент", value: info.customer.trim() });
    const status = orderPayment(order);
    lines.push({
      value: status === "Частично оплачено" ? "Не оплачено" : status,
      bold: true,
    });
    if (
      status !== "Оплачено" &&
      status !== "Бартер" &&
      template.paymentInstructions
    ) {
      lines.push({
        label: "К оплате",
        value: rubles(Math.max(0, Number(order.price) - Number(order.paid))),
      });
      lines.push({ value: template.paymentInstructions });
    }
    return lines;
  }
  const values = {
    number: "№" + order.id,
    customer: info.customer,
    instagram: info.socialNetwork === "Instagram" ? info.socialHandle : "",
    phone: allowPhone ? info.contact : "",
    date: order.due.split("-").reverse().join("."),
    time: info.time,
    place: order.place,
    total: rubles(order.price),
    paid: rubles(order.paid),
    remainder: rubles(Math.max(0, Number(order.price) - Number(order.paid))),
    payment: orderPayment(order),
    note: info.note,
  };
  const lines = [];
  const blocks = template.fields.filter(
    (field) => field.enabled && (field.key !== "phone" || allowPhone),
  );
  const add = (field, value) => {
    if (template.hideEmpty && (value == null || value === "")) return;
    lines.push({
      label: field.label,
      value: (value ?? "—").toString() || "—",
      bold: template.boldLabels,
    });
  };
  const plain = (value, bold = false) => {
    if (value) lines.push({ value, bold });
  };
  plain(template.title, true);
  plain(template.intro);
  for (const field of blocks) {
    if (!lineFields.has(field.key)) {
      add(field, values[field.key]);
    } else {
      for (const [index, item] of order.items.entries()) {
        const fields = {
          title: item.title,
          filling: item.kind === "Торт" ? item.product : "",
          weight: Number(item.kg) > 0 ? item.kg + " кг" : "",
          quantity: item.qty + " шт.",
          wishes: item.design,
        };
        add(
          order.items.length > 1
            ? { ...field, label: index + 1 + ". " + field.label }
            : field,
          fields[field.key],
        );
      }
    }
  }
  plain(template.outro);
  return lines;
}

export function broadcastParts(lines, max = 3900) {
  const messages = [];
  let text = "",
    entities = [];
  const push = () => {
    if (text) messages.push({ text, entities });
    text = "";
    entities = [];
  };
  for (const { label, value, bold } of lines) {
    const prefix = label ? label + ": " : "";
    const line = prefix + value;
    if (text && text.length + line.length + 1 > max) push();
    let remaining = line;
    let boldLeft = bold ? (label ? label.length : line.length) : 0;
    while (remaining.length) {
      if (text) text += "\n";
      let end = Math.min(max - text.length, remaining.length);
      if (end < remaining.length && /[\uD800-\uDBFF]/.test(remaining[end - 1]))
        end--;
      const length = Math.min(end, boldLeft);
      if (length) entities.push({ type: "bold", offset: text.length, length });
      text += remaining.slice(0, end);
      remaining = remaining.slice(end);
      boldLeft -= length;
      if (remaining.length) push();
    }
  }
  push();
  return messages;
}
