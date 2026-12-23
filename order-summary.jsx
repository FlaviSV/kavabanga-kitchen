import React from "react";
import { date, rub, stamp } from "./src.jsx";

export function OrderAcknowledgement({ order, save }) {
  const confirmed = Boolean(order.acknowledged_at);
  return (
    <label className="productionCheck orderAcknowledgement">
      <input
        type="checkbox"
        checked={confirmed}
        disabled={confirmed}
        onChange={() =>
          save("acknowledgeOrder", { id: order.id, revision: order.revision })
        }
      />
      <span>
        Ознакомился с заказом
        {confirmed && <small>{stamp(order.acknowledged_at)}</small>}
      </span>
    </label>
  );
}

export function OrderAcknowledgements({ acknowledgements }) {
  return (
    <div className="orderAcknowledgements">
      <small>Ознакомились с заказом</small>
      {acknowledgements.length ? (
        <ul>
          {acknowledgements.map(({ uid, name, at }) => (
            <li key={uid}>
              <strong>{name}</strong> · {stamp(at)}
            </li>
          ))}
        </ul>
      ) : (
        <p>Пока нет подтверждений</p>
      )}
    </div>
  );
}

export function OrderFacts({ order, heading: Heading = "h3" }) {
  const { id, info, date: due, rest, price } = order;
  const payStatus =
    +rest === 0
      ? "Оплачено"
      : +rest < +price
        ? "Частично · осталось " + rub(rest)
        : "Не оплачено";
  return (
    <>
      <div className="orderFacts">
        <div>
          <Heading className="orderNumber">Заказ №{id}</Heading>
          <p className="orderDate">
            <time dateTime={info.time ? due + "T" + info.time : due}>
              {date(due)}
              {info.time && " " + info.time}
            </time>
            {info.place && " · " + info.place}
          </p>
        </div>
        <div className="orderPayment">
          <strong>{rub(price)}</strong>
          <span className={+rest === 0 ? "paymentPaid" : ""}>{payStatus}</span>
        </div>
      </div>
      <p className="orderFulfilment">
        {[
          info.origin,
          info.delivery ? "Доставка" : "Самовывоз",
          info.delivery && info.address,
          info.delivery && info.recipient,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {(info.note || info.private) && (
        <div className="orderNotes">
          {info.note && (
            <p className="orderComment">
              <small>Для цеха</small>
              {info.note}
            </p>
          )}
          {info.private && (
            <p className="orderComment">
              <small>Личная заметка</small>
              {info.private}
            </p>
          )}
        </div>
      )}
      {order.guest && (
        <p>
          Гость №{order.guest} · {order.award} бонусов
          {order.reason && " · " + order.reason}
        </p>
      )}
    </>
  );
}

export function paymentLine(payment) {
  return (
    payment.method + " · " + date(payment.date) + " · " + rub(payment.amount)
  );
}
