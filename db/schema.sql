create table if not exists manuals (id text primary key, saved jsonb not null);
revoke all on manuals from public;
alter table manuals enable row level security;
