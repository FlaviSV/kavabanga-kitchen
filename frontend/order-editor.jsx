import * as React from "react";
import { catalogQuote } from "./products.jsx";
import { readMessage } from "./message.jsx";
import {
  socialNetworks,
  socialFromSource,
  orderContact,
  ContactFields,
} from "./contacts.jsx";
import { newLine, LineEditor } from "./line-editor.jsx";
import { useOrderDraft } from "./draft.jsx";
import {
  birthday,
  today,
  date,
  rub,
  values,
  Field,
  Box,
  api,
} from "./shared.jsx";
var inputValue = (e, t, n = `text`, r = {}) => (
  <Field key={t} l={e} name={t} type={n} {...r} />
);
function contactSocial(social, current) {
  if (!social || current.socialHandle) return {};
  const [network, handle] = social.split(" · ");
  if (socialNetworks.includes(network) && handle)
    return {
      socialNetwork: network,
      socialHandle: handle,
    };
  return current.socialNetwork
    ? {
        socialHandle: social,
      }
    : {};
}
function GuestPicker({
  d,
  M,
  initial,
  selected,
  onPick,
  recipient,
  setRecipient,
  children,
  createGuest,
  setCreateGuest,
  guestBirth,
  setGuestBirth,
}) {
  const [matches, setMatches] = React.useState([]);
  const { customer, contact, socialHandle } = recipient;
  React.useEffect(() => {
    let active = true;
    if (initial)
      api("card", {
        id: initial,
      })
        .then(({ guest }) => {
          if (active && guest) onPick(guest, false);
        })
        .catch((error) => {
          if (active) M(error.message);
        });
    return () => {
      active = false;
    };
  }, [initial]);
  React.useEffect(() => {
    setMatches([]);
    if (
      selected ||
      (!customer.trim() &&
        contact.replace(/\D/g, "").length < 5 &&
        !socialHandle.trim())
    )
      return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const results = await api("orderGuestMatches", {
          name: customer,
          raw: contact,
          handle: socialHandle,
        });
        if (active) setMatches(results);
      } catch (error) {
        if (active) M(error.message);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customer, contact, socialHandle, selected]);
  return (
    <Box title="Клиент">
      {children}
      <ContactFields
        recipient={recipient}
        change={(next) => {
          if (
            selected &&
            (next.customer !== customer ||
              next.contact !== contact ||
              next.socialHandle !== socialHandle ||
              next.socialNetwork !== recipient.socialNetwork)
          )
            onPick(null);
          setRecipient(next);
        }}
      />
      {selected ? (
        <div className="guestMatch">
          <span>
            Карта · {selected.name || customer}
            {selected.balance != null && " · " + selected.balance + " б."}
          </span>
          <button type="button" className="light" onClick={() => onPick(null)}>
            Снять выбор
          </button>
        </div>
      ) : (
        <>
          {matches.length > 0 && (
            <div>
              <h4>Похожие гости</h4>
              {matches.map((g) => (
                <div key={g.id} className="guestMatch">
                  <span>
                    {[
                      g.name,
                      g.raw,
                      g.social,
                      g.balance + " б.",
                      birthday(g.birth, d.settings.days),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <button
                    type="button"
                    className="light"
                    onClick={() => onPick(g)}
                  >
                    Выбрать гостя
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="cardEnrollment">
            <label className="productionCheck">
              <input
                type="checkbox"
                checked={createGuest}
                onChange={(event) => setCreateGuest(event.target.checked)}
              />
              Создать бонусную карту и привязать к заказу
            </label>
            {createGuest && (
              <>
                <small>
                  Достаточно имени или ника в соцсети. Телефон можно добавить
                  позже.
                </small>
                <Field
                  l="Дата рождения"
                  type="date"
                  value={guestBirth}
                  onChange={(event) => setGuestBirth(event.target.value)}
                />
              </>
            )}
          </div>
        </>
      )}
    </Box>
  );
}
function TelegramImport({ catalog: e, day: t, open: n, expanded: r }) {
  let [i, a] = React.useState(``);
  return (
    <details className={`catalogAdd`} open={r}>
      <summary>{`Из подтверждения Telegram`}</summary>
      <label>
        {`Вставьте текст подтверждения`}
        <textarea
          value={i}
          rows={6}
          maxLength={6e3}
          onChange={(e) => a(e.target.value)}
        />
      </label>
      <p>{`Проверьте дату, позиции и оплату. Сумма из сообщения не подтверждает получение денег.`}</p>
      <button
        type={`button`}
        disabled={!i.trim()}
        onClick={() => n(readMessage(i.trim(), e, t))}
      >{`Заполнить новый заказ`}</button>
    </details>
  );
}
function OrderEditor(props) {
  let { o: order, d: data, close: close, run: run } = props,
    initialInfo = order.imported?.info ?? order.info ?? {},
    draft = order.draft?.data,
    fields = draft?.fields,
    form = React.useRef(null),
    [recipient, setRecipient] = React.useState(() =>
      orderContact(fields ?? initialInfo),
    ),
    [channel, setChannel] = React.useState(
      fields?.channel ?? initialInfo.channel ?? ``,
    ),
    [createGuest, setCreateGuest] = React.useState(draft?.createGuest ?? false),
    [guestBirth, setGuestBirth] = React.useState(draft?.guestBirth ?? ""),
    initialGuest = draft ? draft.guest : order.guest,
    [lines, setLines] = React.useState(() => {
      var e;
      return draft
        ? draft.lines.map((e) => ({
            ...e,
            pics: [],
          }))
        : (e = order).imported?.lines.length
          ? e.imported.lines.map((e) => ({
              ...newLine(),
              ...e,
            }))
          : e.items?.map((e) => ({
              ...newLine(),
              ...e,
              line: e.id,
              title: e.title === e.product ? `` : e.title,
              design: e.design || ``,
            })) || [newLine()];
    }),
    [delivery, setDelivery] = React.useState(
      draft?.delivery ?? !!initialInfo.delivery,
    ),
    [enteredPrice, setEnteredPrice] = React.useState(
      draft?.price ?? (order.imported?.price || order.price || ""),
    ),
    [manualPrice, setManualPrice] = React.useState(
      draft?.manualPrice ??
        Boolean(order.id || order.imported?.price || draft?.price),
    ),
    quote = catalogQuote(lines, data.catalog),
    price = manualPrice
      ? enteredPrice
      : quote.complete
        ? String(quote.total)
        : "",
    [paymentMode, setPaymentMode] = React.useState(
      draft?.mode ??
        (order.imported?.mode ||
          order.info?.paymentMode ||
          (order.id ? `legacy` : `pending`)),
    ),
    [due, setDue] = React.useState(
      fields?.due ?? order.imported?.due ?? order.date ?? props.day,
    ),
    [award, setAward] = React.useState(
      draft ? draft.manual : order.reason ? order.award : null,
    ),
    [selectedGuest, setSelectedGuest] = React.useState(
      initialGuest
        ? {
            id: initialGuest,
          }
        : null,
    ),
    [points, setPoints] = React.useState(0),
    revision = draft?.sourceRevision ?? order.revision,
    autosave = useOrderDraft(order.draft, () => ({
      form: form.current,
      lines: lines,
      source: order.id,
      sourceRevision: revision,
      guest: selectedGuest?.id,
      mode: paymentMode,
      delivery: delivery,
      skipGuest: false,
      createGuest,
      guestBirth,
      manualPrice,
      price: String(price),
      manual: award == null ? null : String(award),
    }));
  async function closeEditor() {
    (!autosave.dirty || (await run(() => autosave.flush()))) &&
      (autosave.done(), close());
  }
  {
    let t = props.registerBack,
      n = `Назад из конструктора`,
      r = closeEditor,
      i = React.useRef(r);
    ((i.current = r),
      React.useEffect(() => t(n, () => i.current()), [t, true, n]));
  }
  let bonus = Math.round(Math.round(price * 100) / 1e3),
    catalogOptions = (e) => [
      [``, `Выберите…`],
      ...data.catalog
        .filter((t) => t.kind === e && t.active)
        .map((e) => [e.id, e.name]),
    ];
  return (
    <React.Fragment>
      <div className={`line`}>
        <h2>{order.id ? `Заказ №` + order.id : `Новый заказ`}</h2>
        <button className={`light`} onClick={closeEditor}>{`Закрыть`}</button>
      </div>
      <form
        ref={form}
        onChange={autosave.changed}
        onSubmit={async (e) => {
          e.preventDefault();
          let n = {
            ...values(e),
            payment:
              paymentMode === `legacy`
                ? void 0
                : {
                    mode: paymentMode,
                    amount: values(e).paymentAmount || price,
                    date: values(e).paymentDate,
                  },
            delivery: delivery,
            guest: selectedGuest?.id,
            guestMode: createGuest && !selectedGuest ? "create" : "unlinked",
            guestBirth: createGuest && !selectedGuest ? guestBirth : undefined,
            award: award,
            id: order.id,
            revision: revision,
          };
          (!order.guest ||
            selectedGuest ||
            confirm(`Убрать связь с гостем?`)) &&
            (await run(async () => {
              let e = await autosave.flush();
              return api(`order`, {
                ...n,
                draft: {
                  id: e.id,
                  revision: e.revision,
                },
                items: e.data.lines.map(({ photos: e, ...t }) => ({
                  ...t,
                  refs: e,
                })),
              });
            })) &&
            (autosave.done(), close());
        }}
      >
        <div className={`orderWithContacts`}>
          <div>
            <LineEditor
              lines={lines}
              set={(e) => {
                (setLines(e), autosave.changed());
              }}
              d={data}
              o={order}
              draftId={autosave.id}
            />
          </div>
          <GuestPicker
            {...props}
            initial={initialGuest}
            selected={selectedGuest}
            recipient={recipient}
            setRecipient={setRecipient}
            {...{
              createGuest,
              setCreateGuest,
              guestBirth,
              setGuestBirth,
            }}
            onPick={(e, t = true) => {
              t
                ? (setSelectedGuest(e),
                  setCreateGuest(false),
                  autosave.changed(),
                  e &&
                    setRecipient((t) => ({
                      ...t,
                      customer: e.name,
                      contact: e.raw || t.contact,
                      ...contactSocial(e.social, t),
                    })),
                  setPoints(0))
                : setSelectedGuest((t) => (t?.id === e.id ? e : t));
            }}
          >
            <Field
              l={`Откуда пришёл заказ`}
              name={`channel`}
              opts={catalogOptions(`Канал`)}
              value={channel}
              onChange={(e) => {
                let t = e.target.value;
                setChannel(t);
                let r = socialFromSource(
                  data.catalog.find((e) => e.id === Number(t))?.name,
                );
                if (r && r !== recipient.socialNetwork) {
                  if (selectedGuest && recipient.socialHandle)
                    setSelectedGuest(null);
                  setRecipient({
                    ...recipient,
                    socialNetwork: r,
                    socialHandle: recipient.socialNetwork
                      ? ``
                      : recipient.socialHandle,
                  });
                }
              }}
              required={true}
            />
          </GuestPicker>
        </div>
        <Box title={`Получение`}>
          <div className={`grid`}>
            {inputValue(`Выдача`, `due`, `date`, {
              required: true,
              value: due,
              onChange: (e) => setDue(e.target.value),
            })}
            {inputValue(`Время`, `time`, `time`, {
              defaultValue: fields?.time ?? initialInfo.time,
            })}
            <Field
              l={`Точка выдачи`}
              name={`location`}
              opts={catalogOptions(`Точка`)}
              defaultValue={fields?.location ?? initialInfo.location}
              required={true}
            />
            <Field
              l={`Получение`}
              opts={[`Самовывоз`, `Доставка`]}
              value={delivery ? `Доставка` : `Самовывоз`}
              onChange={() => setDelivery(!delivery)}
            />
            {delivery && (
              <React.Fragment>
                {inputValue(`Адрес`, `address`, `text`, {
                  defaultValue: fields?.address ?? initialInfo.address,
                  required: true,
                })}
                {inputValue(`Получатель и контакт`, `recipient`, `text`, {
                  defaultValue: fields?.recipient ?? initialInfo.recipient,
                })}
              </React.Fragment>
            )}
            {inputValue(`Для цеха · без контактов и цен`, `note`, `text`, {
              defaultValue: fields?.note ?? initialInfo.note,
            })}
            {inputValue(`Личная заметка`, `private`, `text`, {
              defaultValue: fields?.private ?? initialInfo.private,
            })}
          </div>
        </Box>
        <Box title={`Оплата`}>
          <div className={`grid`}>
            {paymentMode !== `barter` && (
              <Field
                l={`Стоимость всего заказа, ₽`}
                name={`price`}
                type={`number`}
                min={`.01`}
                step={`.01`}
                required={true}
                value={price}
                onChange={(e) => {
                  setManualPrice(true);
                  setEnteredPrice(e.target.value);
                }}
              />
            )}
            {paymentMode !== "barter" && quote.total > 0 && (
              <div className="quoteNote">
                <span>
                  {quote.complete ? "По каталогу" : "Изделия с ценой"} ·{" "}
                  <b>{rub(quote.total)}</b>
                </span>
                {quote.complete && manualPrice && (
                  <button
                    className="light"
                    type="button"
                    onClick={() => {
                      setManualPrice(false);
                      autosave.changed();
                    }}
                  >
                    Вернуть цену каталога
                  </button>
                )}
                {!quote.complete && (
                  <small>
                    Введите общую стоимость с учётом остальных позиций.
                  </small>
                )}
              </div>
            )}
            <Field
              l={`Как оплачен заказ`}
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              opts={[
                ...(paymentMode === `legacy`
                  ? [[`legacy`, `Оставить как есть`]]
                  : []),
                [`pending`, `Ожидаем оплату`],
                [`transfer`, `Перевод получен`],
                [`cash`, `Наличные при выдаче`],
                [`cashPaid`, `Наличные получены`],
                [`barter`, `Бартер`],
              ]}
            />
            {[`transfer`, `cashPaid`].includes(paymentMode) && (
              <React.Fragment>
                <Field
                  key={paymentMode}
                  l={`Дата оплаты`}
                  type={`date`}
                  name={`paymentDate`}
                  defaultValue={
                    fields?.paymentDate ??
                    (paymentMode === `cashPaid` ? due : today())
                  }
                  required={true}
                />
                <Field
                  l={`Получено, ₽`}
                  name={`paymentAmount`}
                  type={`number`}
                  min={`.01`}
                  max={price || void 0}
                  step={`.01`}
                  placeholder={price || `Вся сумма`}
                  defaultValue={fields?.paymentAmount}
                />
              </React.Fragment>
            )}
            {paymentMode === `cash` && (
              <p>
                {`Оплата при выдаче · `}
                {date(due)}
              </p>
            )}
            {paymentMode !== `barter` && selectedGuest?.balance != null && (
              <React.Fragment>
                <Field
                  l={`Бонусы к начислению`}
                  type={`number`}
                  required={true}
                  min={0}
                  value={award ?? bonus}
                  onChange={(e) => setAward(e.target.value)}
                />
                <button
                  type={`button`}
                  className={`light`}
                  onClick={() => setAward(null)}
                >
                  {`Вернуть 10% · `}
                  {bonus}
                </button>
                {award != null &&
                  inputValue(`Причина изменения`, `reason`, `text`, {
                    required: true,
                    defaultValue: fields?.reason ?? order.reason,
                  })}
                <Field
                  l={`Списать бонусы · только расчёт`}
                  type={`number`}
                  min={0}
                  max={Math.min(
                    +selectedGuest.balance,
                    +price,
                    data.settings.cap
                      ? (price * data.settings.cap) / 100
                      : 1 / 0,
                  )}
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                />
                <button
                  type={`button`}
                  className={`light`}
                  onClick={() =>
                    props.save(`quote`, {
                      id: selectedGuest.id,
                      points: points,
                      price: price,
                    })
                  }
                >{`Проверить лимит`}</button>
                <p>
                  {`После возможного списания `}
                  {rub(price - points)}
                  {`. Списание отключено.`}
                </p>
              </React.Fragment>
            )}
          </div>
        </Box>
        <div className={`row`}>
          <button>
            {paymentMode === `barter`
              ? `Сохранить заказ`
              : [`Сохранить заказ · `, rub(price)]}
          </button>
          <button
            type={`button`}
            className={`light`}
            onClick={async () => {
              (await run(() => autosave.flush())) && (autosave.done(), close());
            }}
          >{`В черновики`}</button>
          {autosave.status && <small role={`status`}>{autosave.status}</small>}
        </div>
      </form>
    </React.Fragment>
  );
}
export { TelegramImport, OrderEditor };
