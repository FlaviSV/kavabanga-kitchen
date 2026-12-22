alter table orders add column production_release text not null default 'legacy' check(production_release in ('legacy','payment','cash'));
alter table orders alter column production_release set default 'payment';
create view production_orders as
select o.* from orders o
where not archived and (production_release in ('legacy','cash') or price<=coalesce((select sum(amount) from payments where oid=o.id),0));
create table expenses (
 id serial primary key,
 day date not null,
 category text not null,
 note text not null,
 amount numeric(12,2) not null check(amount>0),
 actor integer not null references users,
 void boolean not null default false
);
create index expense_days on expenses(day) where not void;
