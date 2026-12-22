create table order_items (
  id serial primary key,
  oid integer not null references orders,
  position integer not null check(position>0),
  kind text not null check(kind in ('Торт','Продукт')),
  title text not null,
  item integer not null references catalog,
  product text not null,
  unit_weight numeric,
  kg numeric not null check(kg>0),
  qty integer not null check(qty>0),
  design text,
  active boolean not null default true,
  unique(oid,id)
);
create unique index order_positions on order_items(oid,position) where active;
insert into order_items(oid,position,kind,title,item,product,unit_weight,kg,qty,design)
select id,1,info->>'kind',product,(info->>'item')::integer,product,
 (info->>'unitWeight')::numeric,kg,qty,info->>'design' from orders;
alter table tasks add column line integer;
alter table tasks add foreign key(oid,line) references order_items(oid,id);
update tasks t set line=i.id from order_items i where i.oid=t.oid;
update tasks set source='cake-'||line where line is not null and source='order-'||oid;
alter table media add column line integer;
alter table media add foreign key(oid,line) references order_items(oid,id);
update media m set line=i.id from order_items i where i.oid=m.oid;
create index media_by_line on media(line);
create table pending_refs (
  token uuid primary key,
  owner_id integer not null references users,
  mime text not null, data bytea not null,
  created timestamptz not null default now()
);
