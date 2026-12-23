import React, { useState } from "react";
import { F, values } from "./src.jsx";
import { socialFromSource, socialNetworks } from "./order-contacts.js";

export function orderContact(info = {}) {
  return {
    customer: info.customer ?? "",
    contact: info.contact ?? "",
    socialNetwork: info.socialNetwork ?? socialFromSource(info.origin),
    socialHandle: info.socialHandle ?? "",
  };
}

export function ContactFields({ recipient, change }) {
  const field = (name, value) => change({ ...recipient, [name]: value });
  return (
    <div className="contactFields">
      <F
        l="Имя клиента"
        name="customer"
        value={recipient.customer}
        maxLength={1500}
        onChange={(e) => field("customer", e.target.value)}
      />
      <F
        l="Номер телефона"
        name="contact"
        type="tel"
        value={recipient.contact}
        maxLength={1500}
        onChange={(e) => field("contact", e.target.value)}
      />
      <F
        l="Соцсеть"
        name="socialNetwork"
        value={recipient.socialNetwork}
        opts={[["", "Не указана"], ...socialNetworks]}
        onChange={(e) => field("socialNetwork", e.target.value)}
      />
      <F
        l="Ник или ID"
        name="socialHandle"
        value={recipient.socialHandle}
        maxLength={150}
        placeholder="@имя или ID"
        onChange={(e) => field("socialHandle", e.target.value)}
      />
    </div>
  );
}

export function ContactCard({ order, save, readOnly = false }) {
  const [editing, edit] = useState(false);
  const [recipient, change] = useState(() => orderContact(order.info));
  const { customer, contact, socialNetwork, socialHandle } = orderContact(
    order.info,
  );
  const dial = contact.replace(/[^+\d]/g, "");
  return (
    <section
      className={"orderContacts" + (readOnly ? " orderContactsPreview" : "")}
      aria-label="Контакты клиента"
    >
      <h3>Контакты клиента</h3>
      {editing ? (
        <form
          onSubmit={async (event) => {
            event.preventDefault();
            if (
              await save("orderContact", {
                ...values(event),
                id: order.id,
                revision: order.revision,
              })
            )
              edit(false);
          }}
        >
          <ContactFields {...{ recipient, change }} />
          <div className="row">
            <button type="submit">Сохранить контакты</button>
            <button type="button" className="light" onClick={() => edit(false)}>
              Отмена
            </button>
          </div>
        </form>
      ) : (
        <>
          {readOnly &&
            !customer &&
            !contact &&
            !socialNetwork &&
            !socialHandle && <p>Контакты не указаны</p>}
          <dl>
            {(!readOnly || customer) && (
              <>
                <dt>Имя</dt>
                <dd>{customer || "—"}</dd>
              </>
            )}
            {(!readOnly || contact) && (
              <>
                <dt>Номер телефона</dt>
                <dd>
                  {dial.length >= 10 ? (
                    <a href={"tel:" + dial}>{contact}</a>
                  ) : (
                    contact || "—"
                  )}
                </dd>
              </>
            )}
            {socialNetwork && (
              <>
                <dt>Соцсеть</dt>
                <dd>{socialNetwork}</dd>
              </>
            )}
            {socialHandle && (
              <>
                <dt>Ник или ID</dt>
                <dd>{socialHandle}</dd>
              </>
            )}
          </dl>
          {!readOnly && (
            <button
              type="button"
              className="light"
              onClick={() => {
                change(orderContact(order.info));
                edit(true);
              }}
            >
              Изменить контакты
            </button>
          )}
        </>
      )}
    </section>
  );
}
