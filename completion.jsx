import React, { useEffect, useState } from "react";
import { F, Media, api, file, stamp, values } from "./src.jsx";

function reopen(save, task) {
  return save("reopenOrderItem", { id: task.id, finishedAt: task.fin });
}

export function UndoOrderReady({ save, task }) {
  return (
    <button type="button" className="light" onClick={() => reopen(save, task)}>
      Снять готовность
    </button>
  );
}

export function CompletionPhotos({
  d,
  run,
  task,
  openInvoice,
  auto,
  showInvoice = true,
}) {
  const [expanded, setExpanded] = useState(auto || false);
  useEffect(() => {
    if (auto) setExpanded(true);
  }, [auto]);
  const invoice = d.invoices.find((i) => i.task === task);
  return (
    <div className="completion">
      <label className="productionCheck">
        <input
          type="checkbox"
          checked={
            expanded ||
            d.media.some((m) => m.task === task && m.kind === "Весы")
          }
          onClick={() => setExpanded(!expanded)}
          readOnly
        />
        Фото и видео
      </label>
      {showInvoice && (
        <label className="productionCheck">
          <input
            type="checkbox"
            checked={!!invoice}
            onClick={() => openInvoice(task)}
            readOnly
          />
          Накладная
        </label>
      )}
      <Media d={d} task={task} />
      {expanded && (
        <div className="grid">
          {["Весы", "Instagram"].map((kind) => (
            <F
              key={kind}
              l={kind === "Весы" ? "Фото на весах" : "Контент для Instagram"}
              type="file"
              accept={
                kind === "Весы"
                  ? "image/jpeg,image/png"
                  : "image/jpeg,image/png,video/mp4"
              }
              onChange={(e) => {
                const photo = e.target.files[0];
                e.target.value = "";
                if (photo)
                  run(async () =>
                    api("upload", { task, kind, data: await file(photo) }),
                  );
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderItemReady({
  d,
  save,
  run,
  item,
  openInvoice,
  compact = false,
  auto,
  onComplete,
}) {
  const [weight, showWeight] = useState(false);
  const [completedHere, setCompletedHere] = useState(false);
  const cake = item.kind === "Торт";
  const label = cake ? "Торт готов" : "Изделие готово";
  const task = d.tasks.find(
    (t) => t.line === item.id && t.fin && t.category === 1,
  );
  const inProgress = d.tasks.find(
    (t) =>
      t.line === item.id &&
      t.category === 1 &&
      t.beg &&
      !t.fin &&
      t.uid === d.user.id,
  );
  const status = d.cakeStatus.find((s) => s.line === item.id);
  if (compact && status?.done) {
    return (
      <label className="productionCheck orderReadyControl">
        <input
          type="checkbox"
          checked
          disabled={!task}
          onChange={() => task && reopen(save, task)}
        />
        {label} · {stamp(status.finished_at)}
      </label>
    );
  }
  if (task)
    return (
      <>
        <div className="row">
          <span className="doneBadge">Готово · {stamp(task.fin)}</span>
          <UndoOrderReady {...{ save, task }} />
        </div>
        <CompletionPhotos
          {...{ d, run, openInvoice }}
          task={task.id}
          auto={completedHere || auto}
          showInvoice={cake}
        />
      </>
    );
  if (status?.done)
    return (
      <>
        <p className="doneBadge">Готово · {stamp(status.finished_at)}</p>
        <Media d={d} task={status.task} />
      </>
    );
  if (status?.taken) return compact ? null : <p>В работе у коллеги</p>;
  async function complete(result) {
    if (await save("cakeDone", { line: item.id, result })) {
      showWeight(false);
      setCompletedHere(true);
      onComplete?.();
    }
  }
  return (
    <>
      <label className="productionCheck orderReadyControl">
        <input
          type="checkbox"
          checked={weight}
          onChange={(e) => {
            if (cake) showWeight(e.target.checked);
            else if (e.target.checked) complete();
          }}
        />
        {label}
      </label>
      {!compact && inProgress && <Media d={d} task={inProgress.id} />}
      {weight && (
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault();
            complete(values(event).weight);
          }}
        >
          <F
            l="Фактический вес, кг"
            name="weight"
            type="number"
            step=".001"
            min=".001"
            defaultValue={item.kg}
            required
          />
          <button>Подтвердить готовность</button>
        </form>
      )}
    </>
  );
}
