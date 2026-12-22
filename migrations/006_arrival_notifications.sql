update shifts set beg='07:00',fin='19:00' where day >= (now() at time zone 'Europe/Moscow')::date;
alter table shifts add check(beg='07:00' and fin='19:00') not valid;
create table telegram_delivery (
  id integer primary key check(id=1),
  chat text not null,
  tasks boolean not null default false,
  plans boolean not null default true
);
create table telegram_outbox (
  event text primary key,
  chat text not null,
  message text not null,
  status text not null default 'queued',
  attempts int not null default 0,
  next_at timestamptz not null default now(),
  last_error text
);
