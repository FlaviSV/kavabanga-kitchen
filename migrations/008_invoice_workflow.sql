alter table invoices add column status text not null default 'На проверке' check(status in ('Черновик','На проверке','Возвращена','Подтверждена','Выгружена','Отправляется в iiko','Ошибка'));
alter table invoices add column revision integer not null default 1;
alter table invoices add column review_note text;
update invoices set status='Выгружена' where entered is not null;
create table invoice_history (
  invoice integer not null references invoices,
  revision integer not null,
  actor integer not null references users,
  at timestamptz not null default now(),
  snapshot jsonb not null,
  primary key(invoice,revision)
);
create table iiko_catalog_map(
  catalog_id integer primary key references catalog,
  external_id text unique not null,
  external_category text,
  external_unit text not null,
  active boolean not null default true
);
create table attendance_card_map(
  uid integer primary key references users,
  terminal text not null,
  external_id text not null,
  unique(terminal,external_id)
);
