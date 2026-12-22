create table view_preferences (
  uid integer not null references users(id) on delete cascade,
  page smallint not null,
  options jsonb not null check (jsonb_typeof(options) = 'object'),
  primary key (uid, page)
);
