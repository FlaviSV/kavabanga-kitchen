alter table telegram_delivery add column orders boolean not null default true;
create table order_announcements (
  oid int primary key references orders(id) on delete cascade,
  at timestamptz not null default now()
);
create index order_announcements_at on order_announcements(at desc);
create table order_notice_reads (
  uid int primary key references users(id) on delete cascade,
  through timestamptz not null
);
