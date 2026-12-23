import React, { useEffect, useRef, useState } from "react";
import { Box, F, api, date, file, rub, stamp, values } from "./src.jsx";

function GuestForm({ guest, save, done }) {
  const [separate, allow] = useState(false);
  return (
    <form
      className="guestForm"
      onSubmit={async (event) => {
        event.preventDefault();
        const { name, raw, birth, social } = values(event);
        if (
          await save(guest ? "guestUpdate" : "guest", {
            id: guest?.id,
            name,
            raw,
            birth: birth || null,
            social,
            confirm: true,
            separate,
          })
        )
          done();
      }}
    >
      <div className="grid">
        <F l="ФИО" name="name" defaultValue={guest?.name} required />
        <F
          l="Дата рождения"
          name="birth"
          type="date"
          defaultValue={guest?.birth}
        />
        <F
          l="Номер телефона"
          name="raw"
          type="tel"
          defaultValue={guest?.raw}
          required
        />
        <F
          l="Соцсеть"
          name="social"
          defaultValue={guest?.social || ""}
          placeholder="@имя или ссылка"
          maxLength={250}
        />
      </div>
      <details>
        <summary>Если есть совпадение</summary>
        <label className="viewToggle">
          <span>Я проверил совпадение. Это другой гость.</span>
          <input
            type="checkbox"
            checked={separate}
            onChange={(e) => allow(e.target.checked)}
          />
        </label>
      </details>
      <button>{guest ? "Сохранить гостя" : "Добавить гостя"}</button>
    </form>
  );
}

function GuestRow({ guest, d, save, M, reload }) {
  const [details, show] = useState("");
  const [history, setHistory] = useState(null);
  const pending = useRef(null);
  return (
    <article className="guestCard">
      <div className="guestRow">
        <div className="guestIdentity">
          <strong>{guest.name}</strong>
          <p>
            <a href={"tel:" + guest.raw.replace(/[^+\d]/g, "")}>{guest.raw}</a>
            {guest.birth && <span>День рождения · {date(guest.birth)}</span>}
            {guest.social && <span>{guest.social}</span>}
          </p>
        </div>
        <div className="guestBalance">
          <small>Баланс</small>
          <strong>{Number(guest.balance).toLocaleString("ru")} б.</strong>
        </div>
        <form
          className="guestAdjust"
          onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const delta =
              Number(values(event).amount) *
              Number(event.nativeEvent.submitter?.value ?? 1);
            if (pending.current?.delta !== delta)
              pending.current = { delta, event: crypto.randomUUID() };
            if (await save("adjust", { id: guest.id, ...pending.current })) {
              form.reset();
              pending.current = null;
              reload();
              if (details === "history")
                setHistory(
                  await api("card", { id: guest.id }).catch((e) => {
                    M(e.message);
                    return null;
                  }),
                );
            }
          }}
        >
          <F
            l="Сумма"
            name="amount"
            type="number"
            step=".001"
            min=".001"
            max="10000000"
            inputMode="decimal"
            placeholder="0"
            required
          />
          <button type="submit" value="1" aria-label="Начислить бонусы">
            +
          </button>
          <button
            type="submit"
            className="light"
            value="-1"
            aria-label="Уменьшить баланс"
            disabled={Number(guest.balance) <= 0}
          >
            −
          </button>
        </form>
      </div>
      <div className="row guestActions">
        <button
          type="button"
          className="light"
          aria-expanded={details === "edit"}
          onClick={() => show(details === "edit" ? "" : "edit")}
        >
          Изменить
        </button>
        <button
          type="button"
          className="light"
          aria-expanded={details === "history"}
          onClick={async () => {
            if (details === "history") return show("");
            show("history");
            setHistory(null);
            try {
              setHistory(await api("card", { id: guest.id }));
            } catch (e) {
              show("");
              M(e.message);
            }
          }}
        >
          История
        </button>
      </div>
      {details === "edit" && (
        <GuestForm
          guest={guest}
          save={save}
          done={() => {
            show("");
            reload();
          }}
        />
      )}
      {details === "history" && (
        <div className="guestHistory">
          {!history ? (
            <p>Загружаем историю…</p>
          ) : (
            <>
              <h3>Операции с бонусами</h3>
              {!history.ledger.length && <p>Операций пока нет.</p>}
              {history.ledger.map((operation) => (
                <p key={operation.id}>
                  {stamp(operation.at)} · {operation.reason} ·{" "}
                  {operation.before} → {operation.after}
                  {operation.actor
                    ? " · " +
                      (d.users.find((u) => u.id === operation.actor)?.name ||
                        "—")
                    : ""}
                </p>
              ))}
              {history.orders.length > 0 && <h3>Заказы</h3>}
              {history.orders.map((order) => (
                <p key={order.id}>
                  №{order.id} · {date(order.due)} · {rub(order.price)}
                </p>
              ))}
            </>
          )}
        </div>
      )}
    </article>
  );
}

export function Guests({ d, save, run, M }) {
  const [term, search] = useState("");
  const [page, changePage] = useState(0);
  const [birthday, birthdays] = useState(false);
  const [list, setList] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [mode, show] = useState("");
  const [version, update] = useState(0);
  const reload = () => update((n) => n + 1);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const data = await api("guestList", { term, page, birthday });
        if (active) setList(data);
      } catch (e) {
        if (active) M(e.message);
      } finally {
        if (active) setLoaded(true);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [term, page, birthday, version]);
  return (
    <>
      <div className="guestToolbar">
        <F
          l="Найти гостя"
          value={term}
          type="search"
          maxLength={250}
          placeholder="ФИО, телефон или соцсеть"
          onChange={(e) => {
            search(e.target.value);
            changePage(0);
          }}
        />
        <div className="row">
          <button
            type="button"
            onClick={() => show(mode === "add" ? "" : "add")}
            aria-expanded={mode === "add"}
          >
            ＋ Новый гость
          </button>
          <button
            type="button"
            className="light"
            aria-pressed={birthday}
            onClick={() => {
              birthdays(!birthday);
              changePage(0);
            }}
          >
            Дни рождения
          </button>
          <button
            type="button"
            className="light"
            aria-expanded={mode === "excel"}
            onClick={() => show(mode === "excel" ? "" : "excel")}
          >
            Excel
          </button>
        </div>
      </div>
      {mode === "add" && (
        <Box title="Новый гость">
          <GuestForm
            save={save}
            done={() => {
              show("");
              reload();
            }}
          />
        </Box>
      )}
      {mode === "excel" && <GuestExcel {...{ run, save, M, reload }} />}
      {!loaded ? (
        <p>Загружаем гостей…</p>
      ) : (
        list?.rows.length === 0 && <p>Гости не найдены.</p>
      )}
      {list?.rows.map((guest) => (
        <GuestRow key={guest.id} {...{ guest, d, save, M, reload }} />
      ))}
      {(page > 0 || list?.more) && (
        <div className="row">
          <button
            type="button"
            className="light"
            disabled={page === 0}
            onClick={() => changePage(page - 1)}
          >
            Назад
          </button>
          <span>Страница {page + 1}</span>
          <button
            type="button"
            className="light"
            disabled={!list?.more}
            onClick={() => changePage(page + 1)}
          >
            Дальше
          </button>
        </div>
      )}
    </>
  );
}

function GuestExcel({ run, save, M, reload }) {
  const [data, store] = useState("");
  const [view, setView] = useState(null);
  const [choices, choose] = useState({});
  async function preview(upload, map) {
    const result = await run(() => api("preview", { data: upload, map }));
    if (!result) return;
    store(upload);
    setView(result);
    choose(
      Object.fromEntries(
        result.rows.map((row, i) => [
          i,
          !row.error && !row.duplicate && !row.matches.length ? "new" : "skip",
        ]),
      ),
    );
  }
  const newRows = view?.rows.filter((_, i) => choices[i] === "new") ?? [];
  return (
    <Box title="Гости и операции в Excel">
      <div className="row">
        {["Скачать гостей", "Скачать операции"].map((label, i) => (
          <button
            type="button"
            className="light"
            key={label}
            onClick={() =>
              run(async () => {
                const link = document.createElement("a");
                link.download = (i ? "Операции" : "Гости") + ".xlsx";
                link.href = URL.createObjectURL(
                  await api("export", { log: Boolean(i) }),
                );
                link.click();
                setTimeout(() => URL.revokeObjectURL(link.href), 5000);
              })
            }
          >
            {label}
          </button>
        ))}
      </div>
      <F
        l="Загрузить файл XLSX"
        type="file"
        accept=".xlsx"
        onChange={async (event) => {
          const input = event.currentTarget;
          const upload = input.files[0];
          if (!upload) return;
          setView(null);
          input.value = "";
          try {
            await preview(await file(upload));
          } catch (e) {
            M(e.message);
          }
        }}
      />
      {view && (
        <>
          <details>
            <summary>Проверить соответствие колонок</summary>
            <div className="grid">
              {["ФИО", "Телефон", "Дата рождения", "Баланс", "Соцсеть"].map(
                (label, i) => (
                  <F
                    key={label}
                    l={label}
                    value={view.map[i]}
                    opts={[
                      ...([2, 4].includes(i) ? [[0, "Пропустить поле"]] : []),
                      ...view.headers.map((value, j) => [j + 1, value]),
                    ]}
                    onChange={(e) => {
                      const map = [...view.map];
                      const picked = Number(e.target.value);
                      const old = picked ? map.indexOf(picked) : -1;
                      if (old >= 0) map[old] = map[i];
                      map[i] = picked;
                      preview(data, map);
                    }}
                  />
                ),
              )}
            </div>
          </details>
          <p>
            Новых гостей {newRows.length} · ошибок{" "}
            {view.rows.filter((row) => row.error).length} · начисление{" "}
            {newRows.reduce((sum, row) => sum + row.amount, 0)} б.
          </p>
          <div className="excelRows">
            {view.rows.map((row, i) => (
              <div className="line" key={row.row}>
                <span>
                  {row.row}. {row.name} · {row.raw}{" "}
                  {row.amount != null && "· " + row.amount + " б."}
                </span>
                {row.error ||
                  (row.duplicate ? (
                    "Повтор телефона"
                  ) : (
                    <F
                      l="Действие"
                      value={choices[i]}
                      opts={[
                        ["skip", "Пропустить"],
                        ...(row.matches.length
                          ? row.matches.map((m) => [
                              m.id,
                              "Обновить " +
                                m.name +
                                " " +
                                m.raw +
                                " без изменения баланса",
                            ])
                          : [["new", "Создать и начислить"]]),
                      ]}
                      onChange={(e) =>
                        choose({ ...choices, [i]: e.target.value })
                      }
                    />
                  ))}
              </div>
            ))}
          </div>
          <button
            disabled={
              !Object.values(choices).some((choice) => choice !== "skip")
            }
            onClick={async () => {
              if (
                confirm("Импортировать выбранные строки?") &&
                (await save("import", {
                  data,
                  map: view.map,
                  choices,
                  preview: view.preview,
                  confirm: true,
                }))
              ) {
                setView(null);
                reload();
              }
            }}
          >
            Импортировать
          </button>
        </>
      )}
    </Box>
  );
}
