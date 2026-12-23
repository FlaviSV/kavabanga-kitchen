import React, { useState } from "react";
import { Box, F, Media, date, stamp, values } from "./src.jsx";

const blank = () => ({
  key: crypto.randomUUID(),
  id: "",
  name: "",
  qty: "",
  unit: "кг",
});
export function InvoicePhoto({ d, taskId }) {
  const media = d.media.filter(
    (m) =>
      m.task === taskId &&
      ["Весы", "Стол"].includes(m.kind) &&
      m.mime.startsWith("image/"),
  );
  return (
    <div>
      <small>Фото готового торта</small>
      {media.length ? (
        <Media d={{ media }} task={taskId} />
      ) : (
        <p>Фото ещё не добавлено.</p>
      )}
    </div>
  );
}
export function InvoiceEditor({ d, save, tasks, invoiceTask }) {
  const [picked, pick] = useState(invoiceTask);
  const task = tasks.find((t) => t.id === Number(picked)) || tasks[0];
  if (!task) return <Box>Все готовые торты сданы на проверку.</Box>;
  const invoice = d.invoices.find((x) => x.task === task.id);
  const order = (d.calendar || d.orders).find((o) => o.id === task.oid);
  return (
    <Box
      title={
        invoice
          ? invoice.status + " · версия " + invoice.revision
          : "Не заполнена"
      }
    >
      <F
        l="Торт"
        value={task.id}
        opts={tasks.map((t) => [t.id, "№" + t.oid + " · " + t.product])}
        onChange={(e) => pick(e.target.value)}
      />
      <div className="orderFocus">
        <div>
          <strong>
            Заказ №{task.oid} · {task.product}
          </strong>
          <p>
            Выдача {date(task.due)} · Готово {stamp(task.fin)}
          </p>
          {order?.note && <p>{order.note}</p>}
          {invoice?.review_note && <p>{invoice.review_note}</p>}
        </div>
        {d.media.some((m) => m.oid === task.oid && m.line === task.line) && (
          <div>
            <small>Референс</small>
            <Media d={d} oid={task.oid} line={task.line} />
          </div>
        )}
        <InvoicePhoto d={d} taskId={task.id} />
      </div>
      <InvoiceForm
        key={task.id + "-" + (invoice?.revision || 0)}
        {...{ d, save, task, invoice }}
      />
    </Box>
  );
}
function InvoiceForm({ d, save, task, invoice }) {
  const catalog = d.catalog.filter(
    (c) =>
      c.active &&
      ["Компонент", "Начинка", "Продукт", "Сырьё", "Полуфабрикат"].includes(
        c.kind,
      ),
  );
  const [query, search] = useState("");
  const [lines, set] = useState(() =>
    invoice?.lines.length
      ? invoice.lines.map((l) => ({
          ...blank(),
          ...l,
          id: catalog.some((c) => c.id === l.id) ? l.id : "",
          qty: l.qty ?? "",
        }))
      : [blank()],
  );
  const change = (key, patch) =>
    set(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const draft = e.nativeEvent.submitter?.value === "draft";
        const { kg, note } = values(e);
        await save("invoice", {
          task: task.id,
          revision: invoice?.revision,
          kg: kg || task.result,
          note,
          draft,
          lines: lines.map((l) =>
            l.id
              ? { id: l.id, qty: l.qty || undefined }
              : {
                  name: l.name || undefined,
                  unit: l.unit,
                  qty: l.qty || undefined,
                },
          ),
        });
      }}
    >
      <div className="row">
        <F
          l="Вес торта, кг"
          name="kg"
          type="number"
          step=".001"
          min=".001"
          defaultValue={invoice?.kg || task.result}
          required
        />
        <F
          l="Поиск по справочнику"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      <div className="invoiceGrid">
        {lines.map((l) => (
          <div className="invoiceLine" key={l.key}>
            <div>
              <F
                l="Продукт"
                value={l.id}
                opts={[
                  ["", "Вписать вручную"],
                  ...catalog
                    .filter(
                      (c) =>
                        c.id == l.id ||
                        c.name.toLowerCase().includes(query.toLowerCase()),
                    )
                    .map((c) => [c.id, c.name + " · " + (c.unit || "кг")]),
                ]}
                onChange={(e) => {
                  const item = catalog.find((c) => c.id == e.target.value);
                  change(l.key, {
                    id: e.target.value,
                    unit: item?.unit || "кг",
                  });
                }}
              />
              {!l.id && (
                <F
                  l="Название продукта"
                  value={l.name}
                  onChange={(e) => change(l.key, { name: e.target.value })}
                  required
                />
              )}
            </div>
            <F
              l={["кг", "г"].includes(l.unit) ? "Вес" : "Количество"}
              type="number"
              value={l.qty}
              step=".001"
              min=".001"
              required
              onChange={(e) => change(l.key, { qty: e.target.value })}
            />
            <F
              l="Ед."
              value={l.unit}
              disabled={!!l.id}
              opts={["кг", "г", "шт", "л", "мл"]}
              onChange={(e) => change(l.key, { unit: e.target.value })}
            />
            <button
              type="button"
              className="light"
              onClick={() => set(lines.filter((x) => x.key !== l.key))}
              disabled={lines.length === 1}
              aria-label="Убрать строку"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="row">
        <button
          type="button"
          className="light"
          onClick={() => set([...lines, blank()])}
        >
          ＋ Строка
        </button>
        <F l="Комментарий" name="note" defaultValue={invoice?.note} />
        <button className="light" value="draft" formNoValidate>
          Сохранить черновик
        </button>
        <button value="submit">Отправить на проверку</button>
      </div>
    </form>
  );
}
