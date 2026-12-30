-- Dedicated single-row read-only table for scheduled keep-alive checks.
-- Ensures PostgreSQL executes a real index + heap row read without exposing
-- private tables or granting anonymous write permissions.
create table if not exists public.keep_alive (
  id smallint primary key check (id = 1),
  label text not null default 'ok',
  created_at timestamptz not null default now()
);

insert into public.keep_alive (id, label)
values (1, 'ok')
on conflict (id) do nothing;

alter table public.keep_alive enable row level security;

revoke all on table public.keep_alive from public, anon, authenticated;
grant select on table public.keep_alive to anon, authenticated;

drop policy if exists "Allow keep-alive healthcheck read" on public.keep_alive;
create policy "Allow keep-alive healthcheck read"
on public.keep_alive
for select
to anon, authenticated
using (id = 1);
