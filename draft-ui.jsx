import { useEffect, useRef, useState } from "react";
import { api, file } from "./src.jsx";

const editable = [
  "customer",
  "contact",
  "socialNetwork",
  "socialHandle",
  "channel",
  "due",
  "time",
  "location",
  "address",
  "recipient",
  "note",
  "private",
  "paymentAmount",
  "paymentDate",
  "reason",
];
const text = (value) => String(value ?? "");

export function useOrderDraft(initial, collect) {
  const [id] = useState(() => initial?.id ?? crypto.randomUUID());
  const [changes, changed] = useState(0);
  const [status, show] = useState(initial ? "Черновик сохранён" : "");
  const edit = useRef({
    revision: initial?.revision ?? 0,
    signature: "",
    chain: Promise.resolve(),
    tokens: new WeakMap(),
    uploaded: new Set(),
    pending: null,
    finished: false,
  });
  const grab = useRef(collect);
  grab.current = collect;

  function snapshot() {
    const { form, lines, ...data } = grab.current();
    if (!form) return null;
    const values = new FormData(form);
    data.fields = Object.fromEntries(
      editable
        .filter((key) => values.has(key))
        .map((key) => [key, values.get(key)]),
    );
    const photos = new Map();
    data.lines = lines.map((line) => ({
      key: line.key,
      line: line.line,
      kind: line.kind,
      title: text(line.title),
      item: text(line.item),
      kg: text(line.kg),
      qty: text(line.qty),
      design: text(line.design),
      unit_weight: text(line.unit_weight),
      photos: [
        ...(line.photos ?? []),
        ...line.pics.map((image) => {
          if (!edit.current.tokens.has(image))
            edit.current.tokens.set(image, crypto.randomUUID());
          const token = edit.current.tokens.get(image);
          photos.set(token, image);
          return token;
        }),
      ],
    }));
    return { data, photos, signature: JSON.stringify(data) };
  }

  function enqueue(next) {
    const stored = edit.current;
    const job = stored.chain
      .catch(() => {})
      .then(async () => {
        if (stored.finished || !next) return;
        if (stored.signature !== next.signature || !stored.revision) {
          for (const [token, image] of next.photos) {
            if (stored.uploaded.has(token)) continue;
            await api("orderDraftPhoto", {
              id,
              token,
              data: await file(image),
            });
            stored.uploaded.add(token);
          }
          const saved = await api("saveOrderDraft", {
            id,
            revision: stored.revision,
            data: next.data,
          });
          stored.revision = saved.revision;
          stored.signature = next.signature;
          const liveTokens = new Set(
            next.data.lines.flatMap((line) => line.photos),
          );
          stored.uploaded = new Set(
            [...stored.uploaded].filter((token) => liveTokens.has(token)),
          );
        }
        return { id, revision: stored.revision, data: next.data };
      });
    stored.chain = job;
    return job;
  }

  useEffect(() => {
    if (!changes) return;
    const next = snapshot();
    edit.current.pending = next;
    show("Сохраняем черновик…");
    let active = true;
    const timer = setTimeout(() => {
      enqueue(next)
        .then(() => {
          if (active) show("Черновик сохранён");
        })
        .catch((error) => {
          if (active) show(error.message);
        });
    }, 750);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [changes]);
  useEffect(() => {
    const stored = edit.current;
    const warn = (event) => {
      if (
        stored.finished ||
        !stored.pending ||
        stored.pending.signature === stored.signature
      )
        return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (!stored.finished && stored.pending)
        enqueue(stored.pending).catch(() => {});
    };
  }, []);

  return {
    id,
    status,
    changed: () => changed((n) => n + 1),
    dirty: changes > 0,
    flush: async () => {
      const next = snapshot();
      edit.current.pending = next;
      return enqueue(next);
    },
    done: () => {
      edit.current.finished = true;
    },
  };
}
