create table cook_devices (
  token text primary key,
  uid int not null references users(id) on delete cascade,
  expires timestamptz not null
);
create index cook_devices_uid on cook_devices(uid);
alter table sessions add column device text references cook_devices(token) on delete cascade;
alter table sessions add column remembered boolean not null default false;
