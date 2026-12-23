import React, { useEffect, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
  ZoomOut,
  Play,
} from "lucide-react";
import { createPortal } from "react-dom";

function Viewer({ entries, start, close }) {
  const ref = useRef(null),
    touch = useRef(null);
  const [index, show] = useState(start),
    [zoom, enlarge] = useState(false);
  const entry = entries[index];
  function move(n) {
    enlarge(false);
    show((index + n + entries.length) % entries.length);
  }
  useEffect(() => {
    const el = ref.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  if (!entry) return null;
  return createPortal(
    <dialog
      className="viewer"
      ref={ref}
      aria-label="Просмотр вложения"
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") move(-1);
        if (e.key === "ArrowRight") move(1);
      }}
    >
      <div className="tools">
        <strong>
          {entry.kind} · {index + 1} из {entries.length}
        </strong>
        {!entry.video && (
          <button
            type="button"
            aria-label={zoom ? "Уменьшить" : "Увеличить"}
            onClick={() => enlarge(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
        )}
        <button type="button" aria-label="Закрыть фото" onClick={close}>
          <X />
        </button>
      </div>
      <div
        key={index}
        className={"stage" + (zoom ? " enlarged" : "")}
        onTouchStart={(e) => {
          touch.current = e.touches.length === 1 ? e.touches[0] : null;
        }}
        onTouchEnd={(e) => {
          const a = touch.current,
            b = e.changedTouches[0];
          if (!a || zoom || entry.video) return;
          if (
            Math.abs(b.clientX - a.clientX) > 65 &&
            Math.abs(b.clientY - a.clientY) < 60
          )
            move(b.clientX < a.clientX ? 1 : -1);
        }}
      >
        {entry.video ? (
          <video src={entry.src} controls playsInline />
        ) : (
          <img
            src={entry.src}
            alt={entry.kind}
            onClick={() => enlarge(!zoom)}
          />
        )}
      </div>
      {entries.length > 1 && (
        <div className="tools">
          <button type="button" onClick={() => move(-1)}>
            <ChevronLeft />
            Назад
          </button>
          <button type="button" onClick={() => move(1)}>
            Далее
            <ChevronRight />
          </button>
        </div>
      )}
    </dialog>,
    document.body,
  );
}

export function Gallery({ entries, remove, limit }) {
  const [index, show] = useState(null);
  if (!entries.length) return null;
  return (
    <div className="gallery">
      {entries.slice(0, limit ?? entries.length).map((m, i) => (
        <div key={m.src}>
          <button
            type="button"
            className="thumb"
            aria-label={"Открыть " + m.kind + " " + (i + 1)}
            onClick={() => show(i)}
          >
            {m.video ? (
              <>
                <Play />
                {m.kind}
              </>
            ) : (
              <img src={m.src} alt={m.kind} loading="lazy" />
            )}
          </button>
          {remove && (
            <button type="button" className="discard" onClick={() => remove(i)}>
              Убрать
            </button>
          )}
        </div>
      ))}
      {index !== null && (
        <Viewer entries={entries} start={index} close={() => show(null)} />
      )}
    </div>
  );
}
export function Media({ d, task, oid, line, limit, kinds }) {
  const entries = d.media
    .filter((m) => !kinds || kinds.includes(m.kind))
    .filter((m) =>
      task ? m.task === task : m.oid === oid && (!line || m.line === line),
    )
    .map((m) => ({
      src: "/media/" + m.id,
      kind: m.kind,
      video: m.mime.startsWith("video"),
    }));
  return <Gallery entries={entries} limit={limit} />;
}
export function Preview({ files, remove }) {
  const [entries, set] = useState([]);
  useEffect(() => {
    const urls = files.map((f) => ({
      src: URL.createObjectURL(f),
      kind: "Референс",
    }));
    set(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u.src));
  }, [files]);
  return <Gallery entries={entries} remove={remove} />;
}
export function CatalogPhoto({ photo }) {
  if (!photo) return null;
  return (
    <Gallery
      entries={[{ src: "/product-photo/" + photo, kind: "Фото изделия" }]}
    />
  );
}
