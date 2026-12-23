create table cafe_broadcast_selection (
  due date not null,
  line integer not null references order_items(id),
  event text not null,
  primary key (due,line)
);
