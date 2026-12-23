import * as React from "react";
import { stamp, values, Field } from "./shared.jsx";
var socialNetworks = [
  `Instagram`,
  `Telegram`,
  `ВКонтакте`,
  `WhatsApp`,
  `Другая`,
];
function socialFromSource(e) {
  let t = (e ?? ``).toLowerCase().trim();
  return [`instagram`, `инстаграм`, `инста`].includes(t)
    ? `Instagram`
    : [`telegram`, `телеграм`, `тг`].includes(t)
      ? `Telegram`
      : [`вконтакте`, `vk`, `вк`].includes(t)
        ? `ВКонтакте`
        : [`whatsapp`, `ватсап`].includes(t)
          ? `WhatsApp`
          : ``;
}
function orderContact(e = {}) {
  return {
    customer: e.customer ?? ``,
    contact: e.contact ?? ``,
    socialNetwork: e.socialNetwork ?? socialFromSource(e.origin),
    socialHandle: e.socialHandle ?? ``,
  };
}
function ContactFields({ recipient: e, change: t }) {
  let n = (n, r) =>
    t({
      ...e,
      [n]: r,
    });
  return (
    <div className={`contactFields`}>
      <Field
        l={`Имя клиента`}
        name={`customer`}
        value={e.customer}
        maxLength={1500}
        onChange={(e) => n(`customer`, e.target.value)}
      />
      <Field
        l={`Номер телефона`}
        name={`contact`}
        type={`tel`}
        value={e.contact}
        maxLength={1500}
        onChange={(e) => n(`contact`, e.target.value)}
      />
      <Field
        l={`Соцсеть`}
        name={`socialNetwork`}
        value={e.socialNetwork}
        opts={[[``, `Не указана`], ...socialNetworks]}
        onChange={(e) => n(`socialNetwork`, e.target.value)}
      />
      <Field
        l={`Ник или ID`}
        name={`socialHandle`}
        value={e.socialHandle}
        maxLength={150}
        placeholder={`@имя или ID`}
        onChange={(e) => n(`socialHandle`, e.target.value)}
      />
    </div>
  );
}
function ContactCard({ order: e, save: t, readOnly: n = false }) {
  let [r, i] = React.useState(false),
    [a, o] = React.useState(() => orderContact(e.info)),
    {
      customer: s,
      contact: c,
      socialNetwork: l,
      socialHandle: u,
    } = orderContact(e.info),
    d = c.replace(/[^+\d]/g, ``);
  return (
    <section
      className={`orderContacts` + (n ? ` orderContactsPreview` : ``)}
      aria-label={`Контакты клиента`}
    >
      <h3>{`Контакты клиента`}</h3>
      {r ? (
        <form
          onSubmit={async (n) => {
            (n.preventDefault(),
              (await t(`orderContact`, {
                ...values(n),
                id: e.id,
                revision: e.revision,
              })) && i(false));
          }}
        >
          <ContactFields recipient={a} change={o} />
          <div className={`row`}>
            <button type={`submit`}>{`Сохранить контакты`}</button>
            <button
              type={`button`}
              className={`light`}
              onClick={() => i(false)}
            >{`Отмена`}</button>
          </div>
        </form>
      ) : (
        <React.Fragment>
          {n && !s && !c && !l && !u && <p>{`Контакты не указаны`}</p>}
          <dl>
            {(!n || s) && (
              <React.Fragment>
                <dt>{`Имя`}</dt>
                <dd>{s || `—`}</dd>
              </React.Fragment>
            )}
            {(!n || c) && (
              <React.Fragment>
                <dt>{`Номер телефона`}</dt>
                <dd>
                  {d.length >= 10 ? <a href={`tel:` + d}>{c}</a> : c || `—`}
                </dd>
              </React.Fragment>
            )}
            {l && (
              <React.Fragment>
                <dt>{`Соцсеть`}</dt>
                <dd>{l}</dd>
              </React.Fragment>
            )}
            {u && (
              <React.Fragment>
                <dt>{`Ник или ID`}</dt>
                <dd>{u}</dd>
              </React.Fragment>
            )}
          </dl>
          {!n && (
            <button
              type={`button`}
              className={`light`}
              onClick={() => {
                (o(orderContact(e.info)), i(true));
              }}
            >{`Изменить контакты`}</button>
          )}
        </React.Fragment>
      )}
    </section>
  );
}
function Acknowledgement({ order: e, save: t }) {
  let n = !!e.acknowledged_at;
  return (
    <label className={`productionCheck orderAcknowledgement`}>
      <input
        type={`checkbox`}
        checked={n}
        disabled={n}
        onChange={() =>
          t(`acknowledgeOrder`, {
            id: e.id,
            revision: e.revision,
          })
        }
      />
      <span>
        {`Ознакомился с заказом`}
        {n && <small>{stamp(e.acknowledged_at)}</small>}
      </span>
    </label>
  );
}
function Acknowledgements({ acknowledgements: e }) {
  return (
    <div className={`orderAcknowledgements`}>
      <small>{`Ознакомились с заказом`}</small>
      {e.length ? (
        <ul>
          {e.map(({ uid: e, name: t, at: n }) => (
            <li key={e}>
              <strong>{t}</strong>
              {` · `}
              {stamp(n)}
            </li>
          ))}
        </ul>
      ) : (
        <p>{`Пока нет подтверждений`}</p>
      )}
    </div>
  );
}
export {
  socialNetworks,
  socialFromSource,
  orderContact,
  ContactFields,
  ContactCard,
  Acknowledgement,
  Acknowledgements,
};
