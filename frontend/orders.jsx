import * as React from "react";
import { QuantityBadge, OrderPhoto } from "./products.jsx";
import {
  ChevronLeft,
  SlidersHorizontal,
  ClipboardCheck,
  FilePenLine,
  Search,
  Clock3,
  CalendarDays,
  Trash,
  MapPin,
  Camera,
  Pencil,
  Archive,
} from "lucide-react";
import { Viewer, Media } from "./media.jsx";
import { OrderItemReady } from "./completion.jsx";
import { ContactCard, Acknowledgement, Acknowledgements } from "./contacts.jsx";
import {
  orderReady,
  archiveCakeOrder,
  today,
  date,
  stamp,
  rub,
  file,
  api,
} from "./shared.jsx";
import { TelegramImport } from "./order-editor.jsx";
import { Sheet } from "./sheet.jsx";
import { Calendar } from "./navigation.jsx";
var menuPages = (e) =>
    e ? [0, 12, 2, 3, 11, 8, 4, 10, 5, 6, 7] : [0, 12, 1, 3, 5, 6, 9],
  tomorrow = () =>
    new Date(Date.parse(today()) + 864e5).toISOString().slice(0, 10),
  info = (e) => e.info || e,
  kilograms = (e) => Number(e).toLocaleString(`ru`) + ` кг`,
  paymentStatus = (e) =>
    info(e).paymentMode === `barter` || e.barter
      ? `Бартер`
      : e.paymentStatus ||
        (+e.rest == 0
          ? `Оплачено`
          : +e.rest < +e.price
            ? `Частично`
            : `Не оплачено`),
  labels = [`В очереди`, `В работе`, `Готово`, `Ждём оплаты`];
function phase(e, t) {
  return orderReady(t, e)
    ? 2
    : e.user.admin && !e.released.some((e) => e.id === t.id)
      ? 3
      : +!!t.items.some(
          (t) =>
            e.tasks.some((e) => e.category === 1 && e.line === t.id && e.beg) ||
            e.cakeStatus?.some((e) => e.line === t.id && (e.done || e.taken)),
        );
}
function PaymentBadge({ o: e }) {
  let t = paymentStatus(e);
  return (
    <React.Fragment>
      {t !== `Бартер` && <strong>{rub(e.price)}</strong>}
      <span
        className={
          `pill ` +
          (t === `Оплачено` ? `paid` : t === `Бартер` ? `trade` : `debt`)
        }
      >
        {t}
      </span>
    </React.Fragment>
  );
}
function OrderTicket({ d: data, o: order, open }) {
  const first = order.items[0],
    details = info(order),
    status = phase(data, order);
  // Keep the original lines in the detail view even when an older order
  // entered identical sets as separate positions.
  const repeated =
    order.items.length > 1 &&
    order.items.every(
      (line) =>
        line.kind === "Продукт" &&
        line.title === first.title &&
        line.product === first.product &&
        line.item === first.item,
    );
  const quantity = repeated
    ? order.items.reduce((sum, line) => sum + Number(line.qty), 0)
    : first.qty;
  return (
    <div className={`ticket`}>
      <OrderPhoto d={data} o={order} item={first} Viewer={Viewer} />
      <button
        className={`facts`}
        aria-label={`Открыть заказ №` + order.id + ` · ` + first.title}
        onClick={open}
      >
        <span className={`between title`}>
          <strong>
            {first.title}
            {order.items.length > 1 && (
              <span className={`extra`}>
                {` +`}
                {order.items.length - 1}
                {` поз.`}
              </span>
            )}
          </strong>
          <span>
            {`№`}
            {order.id}
          </span>
        </span>
        <span className={`taste`}>
          {first.kind === `Торт` ? (
            first.product
          ) : (
            <QuantityBadge qty={quantity} />
          )}
          {` ·`}
          {` `}
          <strong>{kilograms(repeated ? order.kg : first.kg)}</strong>
        </span>
        {!repeated &&
          order.items
            .slice(1)
            .filter((item) => item.kind === "Продукт" && +item.qty > 1)
            .map((item) => (
              <span className="moreUnits" key={item.id}>
                <QuantityBadge qty={item.qty} /> {item.title}
              </span>
            ))}
        <span className={`slot`}>
          <strong>
            {date(order.date).slice(0, 5)}
            {` `}
            {details.time}
          </strong>
          {` `}
          {`· `}
          {details.place}
          {details.delivery ? ` · Доставка` : ``}
        </span>
        <span className={`badges`}>
          <PaymentBadge o={order} />
          <span className={`phase s` + status}>{labels[status]}</span>
        </span>
      </button>
    </div>
  );
}
function Filters({ f: e, set: t, places: n, close: r }) {
  return (
    <Sheet title={`Поиск и фильтры`} close={r}>
      <form
        className={`stack`}
        onSubmit={(e) => {
          (e.preventDefault(), r());
        }}
      >
        <label>
          {`Поиск`}
          <input
            type={`search`}
            autoFocus={true}
            placeholder={`Номер, торт, начинка`}
            value={e.term}
            onChange={(e) =>
              t({
                term: e.target.value,
              })
            }
          />
        </label>
        {Object.entries({
          place: [`Точка выдачи`, ...n],
          type: [`Тип изделия`, `Торт`, `Продукт`],
          status: [`Готовность`, ...labels],
          pay: [`Оплата`, `Оплачено`, `Частично`, `Не оплачено`, `Бартер`],
        }).map(([n, [r, ...i]]) => (
          <label key={n}>
            {r}
            <select
              value={e[n]}
              onChange={(e) =>
                t({
                  [n]: e.target.value,
                })
              }
            >
              <option value={``}>{`Все`}</option>
              {i.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
        ))}
        {e.range !== `date` && (
          <label>
            {`Период`}
            <select
              value={e.range}
              onChange={(e) =>
                t({
                  range: e.target.value,
                })
              }
            >
              <option value={`soon`}>{`Сегодня и завтра`}</option>
              <option value={`today`}>{`Сегодня`}</option>
              <option value={`tomorrow`}>{`Завтра`}</option>
              <option value={`all`}>{`Все заказы`}</option>
            </select>
          </label>
        )}
        <label>
          {`Сортировка`}
          <select
            value={e.sort}
            onChange={(e) =>
              t({
                sort: e.target.value,
              })
            }
          >
            <option value={`first`}>{`Ближайшие сначала`}</option>
            <option value={`last`}>{`Поздние сначала`}</option>
          </select>
        </label>
        <button>{`Показать заказы`}</button>
        <button
          type={`button`}
          className={`light`}
          onClick={() => t(defaultFilters)}
        >{`Сбросить фильтры`}</button>
      </form>
    </Sheet>
  );
}
var defaultFilters = {
  term: ``,
  place: ``,
  type: ``,
  pay: ``,
  status: ``,
  sort: `first`,
};
function Orders(props) {
  let {
      d: data,
      go: go,
      day: day,
      D: setDay,
      p: page,
      open: open,
      f: filters,
      set: setFilters,
      create: create,
      run: run,
      save: save,
      M: showMessage,
    } = props,
    [panel, setPanel] = React.useState(null),
    closePanel = () => setPanel(null),
    admin = data.user.admin,
    completed = page === 12,
    calendar = page === 1,
    orders = data.orders || data.calendar,
    eligible = orders.filter(
      (e) => calendar || orderReady(e, data) === completed,
    ),
    range = calendar ? `date` : filters.range,
    grouped = new Map(),
    filtered = eligible
      .filter((e) => {
        let n = info(e);
        return (
          (range === `all` ||
            (range === `date`
              ? e.date === day
              : range === `soon`
                ? [today(), tomorrow()].includes(e.date)
                : e.date === (range === `today` ? today() : tomorrow()))) &&
          (!filters.place || n.place === filters.place) &&
          (!filters.type || e.items.some((e) => e.kind === filters.type)) &&
          (!filters.pay || paymentStatus(e) === filters.pay) &&
          (!filters.status || labels[phase(data, e)] === filters.status) &&
          [
            e.id,
            n.customer,
            n.contact,
            n.place,
            n.socialHandle,
            ...e.items.flatMap((e) => [e.title, e.design, e.product]),
          ]
            .join(` `)
            .toLowerCase()
            .includes(filters.term.trim().toLowerCase())
        );
      })
      .sort((e, t) =>
        (function (e, t, n) {
          let r = (e.info ?? e).time || `99:99`,
            i = (t.info ?? t).time || `99:99`,
            a = e.date.localeCompare(t.date);
          return (n === `last` ? -a : a) || r.localeCompare(i) || e.id - t.id;
        })(e, t, filters.sort),
      );
  for (let e of filtered)
    (grouped.has(e.date) || grouped.set(e.date, []),
      grouped.get(e.date).push(e));
  let query = [`term`, `type`, `pay`, `status`, `place`].filter(
      (e) => filters[e],
    ).length,
    hasFilters = [
      [`today`, `Сегодня`],
      [`tomorrow`, `Завтра`],
      [`all`, `Все заказы`],
    ],
    choices = (e) =>
      e === today()
        ? `Сегодня`
        : e === tomorrow()
          ? `Завтра`
          : new Intl.DateTimeFormat(`ru`, {
              weekday: `long`,
            }).format(new Date(e));
  return (
    <React.Fragment>
      {calendar ? (
        <React.Fragment>
          <div className={`datebar`}>
            <input
              aria-label={`Дата выдачи`}
              type={`date`}
              value={day}
              onChange={(e) => setDay(e.target.value || today())}
            />
            <button
              className={`light`}
              onClick={() => setDay(today())}
            >{`Сегодня`}</button>
          </div>
          <Calendar {...props} p={1} />
        </React.Fragment>
      ) : (
        <div className={`range`}>
          {hasFilters.map(([e, t]) => (
            <button
              key={e}
              aria-pressed={range === e || (range === `soon` && e !== `all`)}
              onClick={() =>
                setFilters({
                  range: e,
                })
              }
            >
              {t}
            </button>
          ))}
          <button
            aria-label={`Поиск и фильтры`}
            className={query ? `selected` : ``}
            onClick={() => setPanel(`filter`)}
          >
            <SlidersHorizontal size={18} />
            {query || ``}
          </button>
        </div>
      )}
      <div className={`links`}>
        {calendar ? (
          <button onClick={() => go(0)}>
            <ChevronLeft />
            {`К заказам`}
          </button>
        ) : (
          <button
            aria-label={completed ? `Активные заказы` : `Приготовленные заказы`}
            onClick={() => go(completed ? 0 : 12)}
          >
            {completed ? <ChevronLeft /> : <ClipboardCheck />}
            {completed ? `Активные` : `Приготовленные`}
            {` `}
            <b>
              {orders.filter((e) => orderReady(e, data) !== completed).length}
            </b>
          </button>
        )}
        {!calendar && !completed && admin && (
          <button onClick={() => setPanel(`drafts`)}>
            <FilePenLine />
            {`Черновики `}
            {data.orderDrafts.length || ``}
          </button>
        )}
        {calendar ? (
          <button onClick={() => setPanel(`filter`)}>
            <Search />
            {`Поиск`}
          </button>
        ) : (
          !admin &&
          !completed && (
            <button onClick={() => go(3)}>
              <Clock3 />
              {`Мой план`}
            </button>
          )
        )}
      </div>
      {query > 0 && (
        <button className={`light`} onClick={() => setFilters(defaultFilters)}>
          {`Сбросить фильтры · `}
          {query}
        </button>
      )}
      {!filtered.length && (
        <div className={`blank`}>
          <CalendarDays />
          <strong>
            {query ? `Ничего не найдено` : `На эти даты заказов нет`}
          </strong>
          <button
            className={`light`}
            onClick={() => {
              (setFilters({
                ...defaultFilters,
                range: `all`,
              }),
                calendar && go(0));
            }}
          >{`Показать все даты`}</button>
        </div>
      )}
      {[...grouped].map(([e, n]) => (
        <div key={e} className={`dayGroup`}>
          <h2>
            {choices(e)}
            {` `}
            <span>{date(e)}</span>
            <b>{n.length}</b>
          </h2>
          <div className={`tickets`}>
            {n.map((e) => (
              <OrderTicket key={e.id} d={data} o={e} open={() => open(e.id)} />
            ))}
          </div>
        </div>
      ))}
      {panel === `filter` && (
        <Filters
          f={
            calendar
              ? {
                  ...filters,
                  range: `date`,
                }
              : filters
          }
          set={setFilters}
          places={[
            ...new Set(eligible.map((e) => info(e).place).filter(Boolean)),
          ]}
          close={closePanel}
        />
      )}
      {panel === `drafts` && (
        <Sheet title={`Черновики`} close={closePanel}>
          <TelegramImport
            day={day}
            catalog={data.catalog}
            open={(e) =>
              create({
                imported: e,
              })
            }
          />
          {!data.orderDrafts.length && <p>{`Черновиков пока нет`}</p>}
          {data.orderDrafts.map((e) => (
            <div key={e.id} className={`between draft`}>
              <button
                className={`light`}
                aria-label={`Продолжить черновик`}
                onClick={async () => {
                  let t = await run(() =>
                    api(`orderDraft`, {
                      id: e.id,
                    }),
                  );
                  if (!t) return;
                  let n = orders.find((e) => e.id === t.data.source);
                  if (!n && t.data.source)
                    return showMessage(`Заказ недоступен. Черновик сохранён.`);
                  create({
                    ...n,
                    draft: t,
                  });
                }}
              >
                {e.customer || `Новый заказ`}
                {` · `}
                {stamp(e.updated_at)}
              </button>
              <button
                className={`light`}
                aria-label={`Удалить черновик`}
                onClick={() =>
                  confirm(`Удалить черновик вместе с его фото?`) &&
                  save(`deleteOrderDraft`, {
                    id: e.id,
                    revision: e.revision,
                  })
                }
              >
                <Trash size={17} />
              </button>
            </div>
          ))}
        </Sheet>
      )}
    </React.Fragment>
  );
}
function PaymentForm({ o: e, d: t, save: n }) {
  let r = React.useRef(null);
  return (
    <details className={`fold`}>
      <summary>
        {`Оплата · `}
        {paymentStatus(e)}
      </summary>
      {t.payments
        .filter((t) => t.oid === e.id)
        .map((e) => (
          <p key={e.id}>
            {e.method + ` · ` + date(e.date) + ` · ` + rub(e.amount)}
          </p>
        ))}
      {+e.rest > 0 && paymentStatus(e) !== `Бартер` && (
        <form
          key={e.rest}
          className={`grid`}
          onSubmit={(t) => {
            if (
              (t.preventDefault(), !confirm(`Подтвердить поступление денег?`))
            )
              return;
            let i = {
                ...Object.fromEntries(new FormData(t.currentTarget)),
                id: e.id,
                rest: e.rest,
              },
              a = JSON.stringify(i);
            (r.current?.key !== a &&
              (r.current = {
                key: a,
                event: crypto.randomUUID(),
              }),
              n(`pay`, {
                ...i,
                event: r.current.event,
              }));
          }}
        >
          <label>
            {`Осталось `}
            {rub(e.rest)}
            <input
              name={`amount`}
              type={`number`}
              step={`.01`}
              min={`.01`}
              max={e.rest}
              defaultValue={e.rest}
              required={true}
            />
          </label>
          <label>
            {`Способ`}
            <select
              name={`method`}
              defaultValue={
                e.info.paymentMode === `transfer` ? `Перевод` : `Наличные`
              }
            >
              <option>{`Наличные`}</option>
              <option>{`Перевод`}</option>
            </select>
          </label>
          <label>
            {`Дата оплаты`}
            <input
              type={`date`}
              name={`paid`}
              defaultValue={e.info.paymentMode === `cash` ? e.date : today()}
            />
          </label>
          <button>{`Принять оплату`}</button>
        </form>
      )}
    </details>
  );
}
function OrderDetail(props) {
  let {
      d: data,
      o: order,
      save: save,
      run: run,
      openInvoice: openInvoice,
      create: create,
      back: back,
      go: go,
      D: setDay,
    } = props,
    admin = data.user.admin,
    details = info(order);
  const [picked, setPicked] = React.useState([]);
  React.useEffect(() => setPicked([]), [order.id]);
  const cafeRoute = data.cafeBroadcastRoutes?.find(
    (route) => route.location === Number(details.location),
  );
  const sentStatus = new Map(
    (data.cafeBroadcastSelections ?? []).map((row) => [row.line, row.status]),
  );
  const pickedActive = picked.filter(
    (id) => !sentStatus.has(id) && order.items.some((item) => item.id === id),
  );
  const statusLabels = {
    broadcast: "Включено в рассылку",
    queued: "В очереди Telegram",
    review: "Проверьте журнал Telegram",
    sent: "Отправлено в Telegram",
  };
  return (
    <div className={`detail`}>
      {order.items.map((o, s) => {
        let c = data.tasks.find((e) => e.line === o.id && e.category === 1),
          l = data.invoices.find((e) => e.task_ids.includes(c?.id));
        return (
          <div key={o.id} className={`block`}>
            <div className={`feature`}>
              <OrderPhoto d={data} o={order} item={o} large Viewer={Viewer} />
              <div>
                <small>
                  {order.items.length > 1
                    ? s + 1 + ` из ` + order.items.length + ` · `
                    : ``}
                  {o.kind === `Торт` ? `Торт` : `Изделие`}
                </small>
                <h2>{o.title}</h2>
                {order.items.length > 1 && (
                  <span
                    className={
                      `phase s` +
                      phase(data, {
                        ...order,
                        items: [o],
                      })
                    }
                  >
                    {
                      labels[
                        phase(data, {
                          ...order,
                          items: [o],
                        })
                      ]
                    }
                  </span>
                )}
                <p>
                  {o.kind === `Торт` ? (
                    `Начинка · ` + o.product
                  ) : (
                    <QuantityBadge qty={o.qty} />
                  )}
                </p>
                <strong>{kilograms(o.kg)}</strong>
              </div>
            </div>
            {s === 0 && (
              <React.Fragment>
                <div className={`delivery`}>
                  <Clock3 />
                  {date(order.date)}
                  {` · `}
                  {details.time || `Время не указано`}
                  <MapPin />
                  <span>
                    {details.place}
                    {details.delivery ? ` · Доставка` : ``}
                  </span>
                </div>
                <div className={`badges`}>
                  <PaymentBadge o={order} />
                  <span className={`phase s` + phase(data, order)}>
                    {labels[phase(data, order)]}
                  </span>
                </div>
              </React.Fragment>
            )}
            {o.design && <p className={`wish`}>{o.design}</p>}
            {s === 0 && !admin && <Acknowledgement order={order} save={save} />}
            {admin ? (
              <div className={`management`}>
                {cafeRoute &&
                  (sentStatus.has(o.id) ? (
                    <small>{statusLabels[sentStatus.get(o.id)]}</small>
                  ) : (
                    <label className="broadcastToggle">
                      <input
                        type="checkbox"
                        checked={pickedActive.includes(o.id)}
                        disabled={!data.telegramRunning}
                        onChange={(event) => {
                          const checked = event.target.checked;
                          setPicked((old) =>
                            checked
                              ? [...old, o.id]
                              : old.filter((id) => id !== o.id),
                          );
                        }}
                      />
                      {order.items.length > 1
                        ? "Отправить в Telegram · " + o.title
                        : "Отправить в Telegram"}
                    </label>
                  ))}
                {c && (
                  <p>
                    {c.fin ? `Готово` : c.beg ? `В работе` : `В плане`}
                    {` ·`}
                    {` `}
                    {date(c.date)}
                    {` · `}
                    {c.description}
                  </p>
                )}
                {c?.fin && (
                  <React.Fragment>
                    <Media d={data} task={c.id} />
                    <button
                      className={`light`}
                      onClick={() => openInvoice(c.id)}
                    >
                      {`Накладная · `}
                      {l?.status || `Не заполнена`}
                    </button>
                  </React.Fragment>
                )}
                {o.kind === `Торт` && (
                  <label className={`choose`}>
                    <Camera size={18} />
                    {` Добавить референсы`}
                    <input
                      type={`file`}
                      multiple={true}
                      accept={`image/jpeg,image/png`}
                      onChange={(e) => {
                        let t = [...e.target.files];
                        ((e.target.value = ``),
                          run(async () => {
                            for (let e of t)
                              await api(`upload`, {
                                oid: order.id,
                                line: o.id,
                                data: await file(e),
                              });
                          }));
                      }}
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className={`actions`}>
                {c && !c.beg && !c.fin && (
                  <button
                    onClick={() =>
                      save(`start`, {
                        id: c.id,
                      })
                    }
                  >{`Взять задачу`}</button>
                )}
                <OrderItemReady {...props} item={o} />
              </div>
            )}
          </div>
        );
      })}
      {admin && cafeRoute && pickedActive.length > 0 && (
        <button
          type="button"
          className="edit"
          onClick={async () => {
            if (
              await save("broadcastPick", {
                id: order.id,
                revision: order.revision,
                lines: pickedActive,
              })
            )
              setPicked([]);
          }}
        >
          Отправить в чат «{cafeRoute.name}» · {pickedActive.length}
        </button>
      )}
      {details.note && (
        <div className={`note`}>
          <strong>{`Цех`}</strong>
          {` · `}
          {details.note}
        </div>
      )}
      {admin && (
        <React.Fragment>
          <button className={`edit`} onClick={() => create(order)}>
            <Pencil size={17} />
            {`Изменить заказ`}
          </button>
          <details className={`fold`}>
            <summary>
              {`Клиент и выдача · `}
              {details.customer || `без имени`}
            </summary>
            <form
              key={order.revision}
              className="row"
              onSubmit={(event) => {
                event.preventDefault();
                save("orderPickupTime", {
                  id: order.id,
                  revision: order.revision,
                  time: event.currentTarget.elements.pickupTime.value,
                });
              }}
            >
              <label>
                Время выдачи · МСК
                <input
                  name="pickupTime"
                  type="time"
                  defaultValue={details.time || ""}
                  required
                />
              </label>
              <button>Сохранить время</button>
            </form>
            <ContactCard order={order} save={save} />
            <p>
              {[
                details.origin,
                details.address,
                details.recipient,
                details.private,
              ]
                .filter(Boolean)
                .join(` · `)}
            </p>
            {order.guest && (
              <p>
                {`Гость №`}
                {order.guest}
                {` · `}
                {order.award}
                {` бонусов `}
                {order.reason}
              </p>
            )}
          </details>
          <PaymentForm {...props} />
          <details className={`fold`}>
            <summary>{`Производство и ознакомление`}</summary>
            <Acknowledgements acknowledgements={order.acknowledgements} />
            {data.tasks
              .filter((e) => e.oid === order.id)
              .map((e) => (
                <p key={e.id}>
                  {date(e.date)}
                  {` · `}
                  {e.description}
                  {` ·`}
                  {` `}
                  {e.fin ? `Готово` : `В плане`}
                </p>
              ))}
            <p>{`Себестоимость iiko · нет данных`}</p>
          </details>
          <button
            className={`light`}
            onClick={async () => {
              (await archiveCakeOrder(save, order.id)) && back();
            }}
          >
            <Archive size={16} />
            {`В архив`}
          </button>
        </React.Fragment>
      )}
      <button
        className={`light`}
        onClick={() => {
          (setDay(order.date), go(1));
        }}
      >
        <CalendarDays size={16} />
        {`В календаре`}
      </button>
    </div>
  );
}
export { menuPages, Orders, OrderDetail };
