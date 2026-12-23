import React, { useState } from "react";
import { CakeSlice, Cookie, Minus, Plus } from "lucide-react";

const money = (value) => value.toLocaleString("ru-RU") + " ₽";

function linePrice(line, catalog) {
  if (line.kind !== "Продукт" || !line.item) return null;
  const price = catalog.find(
    (product) => product.id === Number(line.item),
  )?.sale_price;
  return price == null ? null : Math.round(Number(price) * 100);
}

export function catalogQuote(lines, catalog) {
  let complete = true,
    cents = 0;
  for (const line of lines) {
    const price = linePrice(line, catalog);
    if (price == null || !Number.isInteger(+line.qty) || +line.qty < 1)
      complete = false;
    else cents += price * Number(line.qty);
  }
  return { complete, total: cents / 100 };
}

export function QuantityBadge({ qty }) {
  if (!qty) return null;
  return (
    <span className={+qty > 1 ? "unitsBadge multiple" : "unitsBadge"}>
      {Number(qty)} шт.
    </span>
  );
}

export function ProductQuantity({ line, update, kg, catalog }) {
  const cents = linePrice(line, catalog);
  const change = (qty) => update({ qty: String(qty) });
  return (
    <div className="quantityControl">
      <div>
        <label htmlFor={"units-" + line.key}>Количество, шт.</label>
        <div className="stepper">
          <button
            type="button"
            aria-label="Уменьшить количество"
            disabled={+line.qty <= 1}
            onClick={() => change(+line.qty - 1)}
          >
            <Minus size={19} />
          </button>
          <input
            id={"units-" + line.key}
            type="number"
            inputMode="numeric"
            name="qty"
            min="1"
            step="1"
            max="100000"
            required
            value={line.qty}
            onChange={(event) => change(event.target.value)}
          />
          <button
            type="button"
            aria-label="Увеличить количество"
            disabled={+line.qty >= 100000}
            onClick={() => change(+line.qty + 1)}
          >
            <Plus size={19} />
          </button>
        </div>
      </div>
      <div className="unitSubtotal" aria-live="polite">
        {cents != null && (
          <>
            <span>
              {money(cents / 100)} × {line.qty || 0}
            </span>
            <strong>{money((cents * line.qty) / 100)}</strong>
          </>
        )}
        <span>Вес · {Number(kg.toFixed(3)).toLocaleString("ru")} кг</span>
      </div>
    </div>
  );
}

export function orderItemPhotos(media, order, item) {
  const photos = media
    .filter(
      (m) =>
        m.line === item.id &&
        m.oid === order.id &&
        m.kind === "Референс" &&
        m.mime.startsWith("image/"),
    )
    .map((m) => ({ src: "/media/" + m.id, kind: m.kind }));
  if (item.photo)
    photos.push({ src: "/product-photo/" + item.photo, kind: "Каталог" });
  return photos;
}

export function OrderPhoto({ d, o, item, large = false, Viewer }) {
  const [failed, setFailed] = useState([]);
  const [open, setOpen] = useState(false);
  const stack = !large && o.items.length > 1;
  const groups = (stack ? o.items : [item]).map((line) => ({
    line,
    images: orderItemPhotos(d.media, o, line).filter(
      (image) => !failed.includes(image.src),
    ),
  }));
  // The first pass through the viewer shows a different item on each swipe.
  const entries = [
    ...groups.flatMap((g) => g.images.slice(0, 1)),
    ...groups.flatMap((g) => g.images.slice(1)),
  ];
  const tiles = stack
    ? [...groups]
        .sort((a, b) => Number(!a.images.length) - Number(!b.images.length))
        .slice(0, 2)
    : groups;
  const Tag = entries.length ? "button" : "span";
  return (
    <>
      <Tag
        {...(entries.length
          ? { type: "button", onClick: () => setOpen(true) }
          : { role: "img" })}
        aria-label={
          (entries.length ? "Посмотреть фото №" : "Нет фотографии №") + o.id
        }
        className={
          stack
            ? "photoStack"
            : "food " + (large ? "hero " : "") + "tone" + (item.id % 4)
        }
      >
        {tiles.map(({ line, images }) => {
          const Icon = line.kind === "Торт" ? CakeSlice : Cookie;
          const image = images[0];
          const content = image ? (
            <img
              alt={image.kind + " · " + line.title}
              src={image.src}
              loading={large ? "eager" : "lazy"}
              onError={() => setFailed((prev) => [...prev, image.src])}
            />
          ) : (
            <>
              <Icon size={large ? 42 : 25} strokeWidth={1.4} />
              {large && <small>Нет фото</small>}
            </>
          );
          return stack ? (
            <span key={line.id} className={"food tone" + (line.id % 4)}>
              {content}
            </span>
          ) : (
            <React.Fragment key={line.id}>{content}</React.Fragment>
          );
        })}
        {!stack && entries.length > 1 && <em>{entries.length}</em>}
      </Tag>
      {open && entries.length > 0 && (
        <Viewer entries={entries} start={0} close={() => setOpen(false)} />
      )}
    </>
  );
}
