alter table catalog add column shelf_days int check(shelf_days between 1 and 3650);
create table prep_rules (
  product integer references catalog, prep integer references catalog,
  rate numeric(14,3) not null check(rate>0), primary key(product,prep)
);
create table prep_lots (
  id serial primary key, item integer not null references catalog,
  movement integer unique references movements, made date, expires date,
  original numeric not null, remaining numeric not null check(remaining>=0 and remaining<=original),
  check(expires>=made)
);
insert into prep_lots(item,original,remaining)
select c.id,sum(delta),sum(delta) from movements m join catalog c on c.id=m.item
where c.kind='Полуфабрикат' group by c.id having sum(delta)>0;
alter table tasks add column missed_at timestamptz, add column miss_reason text, add column calculation jsonb;
alter table tasks add constraint missed_not_finished check(missed_at is null or fin is null);
alter table invoices add column doc jsonb, add column request_id uuid unique, add column reviewed_at timestamptz;
create table invoice_tasks (task integer primary key references tasks, invoice integer not null references invoices);
insert into invoice_tasks select task,id from invoices where task is not null;
create index invoice_tasks_document on invoice_tasks(invoice);
create table workshop_settings (id int primary key check(id=1), defaults jsonb not null);
insert into workshop_settings values(1,'{"buyerType":"Поставщик","buyerCode":"161","warehouseCode":"3","income":"Торговая выручка","expense":"Расход продуктов","supplier":"","buyer":"Розничный покупатель","warehouse":"Кондитерский цех"}');

