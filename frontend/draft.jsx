import * as React from "react";
import { file, api } from "./shared.jsx";
var draftFields = [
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
  draftText = (e) => String(e ?? ``);
function useOrderDraft(e, t) {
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
      finished: false,
    }),
    c = React.useRef(t);
  c.current = t;
  function l() {
    let { form: e, lines: t, ...n } = c.current();
    if (!e) return null;
    let r = new FormData(e);
    n.fields = Object.fromEntries(
      draftFields.filter((e) => r.has(e)).map((e) => [e, r.get(e)]),
    );
    let i = new Map();
    return (
      (n.lines = t.map((e) => ({
        key: e.key,
        line: e.line,
        kind: e.kind,
        title: draftText(e.title),
        item: draftText(e.item),
        kg: draftText(e.kg),
        qty: draftText(e.qty),
        design: draftText(e.design),
        unit_weight: draftText(e.unit_weight),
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
      {
        data: n,
        photos: i,
        signature: JSON.stringify(n),
      }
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
                  (await api(`orderDraftPhoto`, {
                    id: n,
                    token: r,
                    data: await file(i),
                  }),
                  t.uploaded.add(r));
              let r = await api(`saveOrderDraft`, {
                id: n,
                revision: t.revision,
                data: e.data,
              });
              ((t.revision = r.revision), (t.signature = e.signature));
              let i = new Set(e.data.lines.flatMap((e) => e.photos));
              t.uploaded = new Set([...t.uploaded].filter((e) => i.has(e)));
            }
            return {
              id: n,
              revision: t.revision,
              data: e.data,
            };
          }
        });
    return ((t.chain = r), r);
  }
  return (
    React.useEffect(() => {
      if (!r) return;
      let e = l();
      ((s.current.pending = e), o(`Сохраняем черновик…`));
      let t = true,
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
        ((t = false), clearTimeout(n));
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
        s.current.finished = true;
      },
    }
  );
}
export { useOrderDraft };
