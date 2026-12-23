import * as React from "react";
import * as ReactDOM from "react-dom";
import {
  ZoomOut,
  ZoomIn,
  X,
  ChevronLeft,
  ChevronRight,
  Play,
} from "lucide-react";
async function compressImage(e) {
  let t = URL.createObjectURL(e);
  try {
    let e = new Image();
    e.src = t;
    try {
      await e.decode();
    } catch {
      throw Error(`Браузер не открыл фото. Попробуйте JPEG или PNG.`);
    }
    let n = Math.min(1, 1800 / Math.max(e.naturalWidth, e.naturalHeight)),
      r = document.createElement(`canvas`);
    ((r.width = Math.max(1, Math.round(e.naturalWidth * n))),
      (r.height = Math.max(1, Math.round(e.naturalHeight * n))));
    let i = r.getContext(`2d`, {
      alpha: false,
    });
    if (!i) throw Error(`Не удалось подготовить фото.`);
    return (
      (i.fillStyle = `#fff`),
      i.fillRect(0, 0, r.width, r.height),
      i.drawImage(e, 0, 0, r.width, r.height),
      r.toDataURL(`image/jpeg`, 0.88).split(`,`)[1]
    );
  } finally {
    URL.revokeObjectURL(t);
  }
}
function Viewer({ entries: e, start: t, close: n }) {
  let r = React.useRef(null),
    i = React.useRef(null),
    [a, o] = React.useState(t),
    [s, c] = React.useState(false),
    l = e[a];
  function u(t) {
    (c(false), o((a + t + e.length) % e.length));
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
      ? ReactDOM.createPortal(
          <dialog
            className={`viewer`}
            ref={r}
            aria-label={`Просмотр вложения`}
            onCancel={n}
            onKeyDown={(e) => {
              (e.key === `ArrowLeft` && u(-1), e.key === `ArrowRight` && u(1));
            }}
          >
            <div className={`tools`}>
              <strong>
                {l.kind}
                {` · `}
                {a + 1}
                {` из `}
                {e.length}
              </strong>
              {!l.video && (
                <button
                  type={`button`}
                  aria-label={s ? `Уменьшить` : `Увеличить`}
                  onClick={() => c(!s)}
                >
                  {s ? <ZoomOut /> : <ZoomIn />}
                </button>
              )}
              <button type={`button`} aria-label={`Закрыть фото`} onClick={n}>
                <X />
              </button>
            </div>
            <div
              key={a}
              className={`stage` + (s ? ` enlarged` : ``)}
              onTouchStart={(e) => {
                i.current = e.touches.length === 1 ? e.touches[0] : null;
              }}
              onTouchEnd={(e) => {
                let t = i.current,
                  n = e.changedTouches[0];
                !t ||
                  s ||
                  l.video ||
                  (Math.abs(n.clientX - t.clientX) > 65 &&
                    Math.abs(n.clientY - t.clientY) < 60 &&
                    u(n.clientX < t.clientX ? 1 : -1));
              }}
            >
              {l.video ? (
                <video src={l.src} controls={true} playsInline={true} />
              ) : (
                <img src={l.src} alt={l.kind} onClick={() => c(!s)} />
              )}
            </div>
            {e.length > 1 && (
              <div className={`tools`}>
                <button type={`button`} onClick={() => u(-1)}>
                  <ChevronLeft />
                  {`Назад`}
                </button>
                <button type={`button`} onClick={() => u(1)}>
                  {`Далее`}
                  <ChevronRight />
                </button>
              </div>
            )}
          </dialog>,
          document.body,
        )
      : null
  );
}
function Gallery({ entries: e, remove: t, limit: n }) {
  let [r, i] = React.useState(null);
  return e.length ? (
    <div className={`gallery`}>
      {e.slice(0, n ?? e.length).map((e, n) => (
        <div key={e.src}>
          <button
            type={`button`}
            className={`thumb`}
            aria-label={`Открыть ` + e.kind + ` ` + (n + 1)}
            onClick={() => i(n)}
          >
            {e.video ? (
              <React.Fragment>
                <Play />
                {e.kind}
              </React.Fragment>
            ) : (
              <img src={e.src} alt={e.kind} loading={`lazy`} />
            )}
          </button>
          {t && (
            <button
              type={`button`}
              className={`discard`}
              onClick={() => t(n)}
            >{`Убрать`}</button>
          )}
        </div>
      ))}
      {r !== null && <Viewer entries={e} start={r} close={() => i(null)} />}
    </div>
  ) : null;
}
function Media({ d: e, task: t, oid: n, line: r, limit: i, kinds: a }) {
  let o = e.media
    .filter((e) => !a || a.includes(e.kind))
    .filter((e) => (t ? e.task === t : e.oid === n && (!r || e.line === r)))
    .map((e) => ({
      src: `/media/` + e.id,
      kind: e.kind,
      video: e.mime.startsWith(`video`),
    }));
  return <Gallery entries={o} limit={i} />;
}
function Preview({ files: e, remove: t }) {
  let [n, r] = React.useState([]);
  return (
    React.useEffect(() => {
      let t = e.map((e) => ({
        src: URL.createObjectURL(e),
        kind: `Референс`,
      }));
      return (r(t), () => t.forEach((e) => URL.revokeObjectURL(e.src)));
    }, [e]),
    (<Gallery entries={n} remove={t} />)
  );
}
function CatalogPhoto({ photo: e }) {
  return e ? (
    <Gallery
      entries={[
        {
          src: `/product-photo/` + e,
          kind: `Фото изделия`,
        },
      ]}
    />
  ) : null;
}
export { compressImage, Viewer, Gallery, Media, Preview, CatalogPhoto };
