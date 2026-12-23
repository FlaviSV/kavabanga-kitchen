alter table attendance add column iiko_id uuid unique;
alter table attendance add column iiko_manual boolean not null default false;
