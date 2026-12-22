create table order_acknowledgements (
  oid int not null references orders(id) on delete cascade,
  revision int not null check (revision>0),
  uid int not null references users(id),
  at timestamptz not null default now(),
  primary key (oid,revision,uid)
);
