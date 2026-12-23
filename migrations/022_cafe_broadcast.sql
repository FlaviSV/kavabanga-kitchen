create table cafe_broadcast_settings (
  id integer primary key check (id=1),
  config jsonb not null
);
create table cafe_broadcast_chats (
  location integer primary key references catalog(id),
  chat text unique not null,
  active boolean not null default false
);
create table cafe_broadcast_runs (
  due date primary key,
  created timestamptz not null default now()
);
create table cafe_broadcast_orders (
  oid integer primary key references orders(id),
  location integer not null references catalog(id),
  chat text not null,
  due date not null,
  signature text not null,
  template jsonb not null,
  canceled boolean not null default false
);
create table cafe_broadcast_jobs (
  id bigserial primary key,
  event text unique not null,
  location integer references catalog(id),
  chat text not null,
  oid integer references orders(id),
  due date,
  revision integer,
  kind text not null,
  body jsonb not null,
  status text not null default 'queued' check (status in ('queued','sending','checked','sent','failed','unknown','skipped')),
  created timestamptz not null default now(),
  next_at timestamptz not null default now(),
  claimed_at timestamptz,
  completed timestamptz,
  attempts integer not null default 0,
  message_id bigint,
  error text
);
create index cafe_broadcast_pending on cafe_broadcast_jobs(next_at,id) where status='queued';
