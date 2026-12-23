import * as React from "react";
import { ProductQuantity, QuantityBadge } from "./products.jsx";
import { Gallery, Media, Preview, CatalogPhoto } from "./media.jsx";
import { Field } from "./shared.jsx";
function newLine() {
  return {
    key: crypto.randomUUID(),
    kind: `Торт`,
    title: ``,
    item: ``,
    kg: ``,
    qty: 1,
    design: ``,
    pics: [],
  };
}
function LineEditor({ lines, set: setLines, d: data, o: order, draftId }) {
  const units = lines.reduce(
    (sum, line) => sum + (line.kind === "Торт" ? 1 : Number(line.qty)),
    0,
  );
  const [expanded, setExpanded] = React.useState(lines[0]?.key),
    lineWeight = (e) =>
      e.kind === `Торт`
        ? Number(e.kg)
        : e.qty *
          Number(
            e.item == order.items?.find((t) => t.id === e.line)?.item
              ? e.unit_weight
              : data.catalog.find((t) => t.id == e.item)?.amount || 0,
          );
  return (
    <React.Fragment>
      {lines.map((c, l) => {
        let u = (n) =>
            setLines(
              lines.map((e) =>
                c.key === e.key
                  ? {
                      ...e,
                      ...n,
                    }
                  : e,
              ),
            ),
          d = c.kind === `Торт`,
          f = data.catalog
            .filter((e) => e.active && e.kind === (d ? `Начинка` : `Продукт`))
            .map((e) => [e.id, e.name]),
          p = order.items?.find((e) => e.id === c.line);
        if (p && p.kind === c.kind) {
          let e = f.findIndex((e) => e[0] === p.item);
          e < 0
            ? f.push([p.item, p.product + ` · архив`])
            : (f[e] = [p.item, p.product]);
        }
        return (
          <details
            key={c.key}
            open={expanded === c.key}
            onInvalidCapture={() => setExpanded(c.key)}
          >
            <summary
              onClick={(e) => {
                (e.preventDefault(),
                  setExpanded(expanded === c.key ? null : c.key));
              }}
            >
              {`Позиция `}
              {l + 1}
              {` ·`}
              {` `}
              {c.title || f.find((e) => e[0] == c.item)?.[1] || c.kind}
              {` ·`}
              {` `}
              {!d && <QuantityBadge qty={c.qty} />} {+lineWeight(c).toFixed(3)}
              {` кг`}
            </summary>
            <div className={`line`}>
              {lines.length > 1 && (
                <button
                  type={`button`}
                  className={`light`}
                  onClick={() => {
                    confirm(`Убрать позицию из заказа?`) &&
                      setLines(lines.filter((e) => e.key !== c.key));
                  }}
                >{`Убрать позицию`}</button>
              )}
            </div>
            <div className={`grid`}>
              <Field
                l={`Тип`}
                opts={[`Торт`, [`Продукт`, `Изделие из каталога`]]}
                value={c.kind}
                onChange={(e) => {
                  ((!c.pics.length && !c.line) ||
                    confirm(
                      `Сменить тип? Референсы этой позиции не перейдут в новый тип.`,
                    )) &&
                    u({
                      ...newLine(),
                      key: c.key,
                      kind: e.target.value,
                      line: void 0,
                    });
                }}
              />
              {d && (
                <Field
                  l={`Название торта`}
                  name={`title`}
                  placeholder={`Например, Лесная сказка`}
                  maxLength={120}
                  value={c.title}
                  onChange={(e) =>
                    u({
                      title: e.target.value,
                    })
                  }
                />
              )}
              <Field
                l={d ? `Начинка` : `Изделие`}
                name={`item`}
                required={true}
                opts={[[``, `Выберите…`], ...f]}
                value={c.item}
                onChange={(e) =>
                  u({
                    item: e.target.value,
                  })
                }
              />
              {d ? (
                <React.Fragment>
                  <Field
                    l={`Вес, кг`}
                    name={`kg`}
                    type={`number`}
                    step={`.001`}
                    min={`.001`}
                    required={true}
                    value={c.kg}
                    onChange={(e) =>
                      u({
                        kg: e.target.value,
                      })
                    }
                  />
                  <Field
                    name={`design`}
                    l={`Пожелания к торту`}
                    placeholder={`Например, надпись или цвет`}
                    value={c.design}
                    maxLength={1500}
                    onChange={(e) =>
                      u({
                        design: e.target.value,
                      })
                    }
                  />
                  <Field
                    l={`Референсы · JPEG, PNG до 8 МБ`}
                    type={`file`}
                    multiple={true}
                    accept={`image/png,image/jpeg`}
                    onChange={(e) => {
                      (u({
                        pics: [...c.pics, ...e.target.files],
                      }),
                        (e.target.value = ``));
                    }}
                  />
                </React.Fragment>
              ) : (
                <ProductQuantity
                  line={c}
                  update={u}
                  kg={lineWeight(c)}
                  catalog={data.catalog}
                />
              )}
            </div>
            {!d && (
              <CatalogPhoto
                photo={data.catalog.find((e) => e.id === Number(c.item))?.photo}
              />
            )}
            {c.line && <Media d={data} oid={order.id} line={c.line} />}
            <Gallery
              entries={(c.photos ?? []).map((e) => ({
                src: `/draft-photo/` + draftId + `/` + e,
                kind: `Фото черновика`,
              }))}
              remove={(e) =>
                u({
                  photos: c.photos.filter((t, n) => n !== e),
                })
              }
            />
            <Preview
              files={c.pics}
              remove={(e) =>
                u({
                  pics: c.pics.filter((t, n) => e !== n),
                })
              }
            />
          </details>
        );
      })}
      <div className={`line`}>
        <button
          type={`button`}
          className={`light`}
          onClick={() => {
            let n = newLine();
            (setLines([...lines, n]), setExpanded(n.key));
          }}
        >{`＋ Добавить позицию`}</button>
        <b>
          {`Всего `}
          {lines.some((line) => line.kind === "Продукт") && units > 0 && (
            <>{units} шт. · </>
          )}
          {+lines.reduce((e, t) => e + lineWeight(t), 0).toFixed(3)}
          {` кг`}
        </b>
      </div>
      <small>{`Название, декор, фото и комментарий для цеха видны кондитерам. Не указывайте в них цены и контакты.`}</small>
    </React.Fragment>
  );
}
export { newLine, LineEditor };
