create table order_drafts (
  id uuid primary key,
  owner int not null references users(id) on delete cascade,
  revision int not null default 1,
  updated_at timestamptz not null default now(),
  data jsonb not null
);
create index order_drafts_owner on order_drafts(owner, updated_at desc);
create table order_draft_photos (
  draft uuid not null,
  owner int not null references users(id) on delete cascade,
  token uuid not null,
  created_at timestamptz not null default now(),
  mime text not null check (mime in ('image/jpeg','image/png')),
  data bytea not null,
  primary key (draft, owner, token)
);
