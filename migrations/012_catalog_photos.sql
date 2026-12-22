create table catalog_photos (
  item int primary key references catalog(id) on delete cascade,
  rev uuid not null unique,
  mime text not null check (mime in ('image/jpeg','image/png')),
  data bytea not null
);
