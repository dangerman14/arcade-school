-- Read-aloud marking: one row each time a parent's account sends a recording to the read-aloud function,
-- so it can hold each family to a daily limit. Nothing about the recording itself is kept.
create table public.read_aloud_uses (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  bytes integer not null check (bytes > 0),
  created_at timestamptz not null default now()
);
create index read_aloud_uses_user_time_idx on public.read_aloud_uses(user_id, created_at desc);

alter table public.read_aloud_uses enable row level security;
-- a parent sees and adds only their own rows; no update or delete, so the daily count can't be reset
create policy "own uses: read" on public.read_aloud_uses for select to authenticated using (user_id = (select auth.uid()));
create policy "own uses: add" on public.read_aloud_uses for insert to authenticated with check (user_id = (select auth.uid()));

grant select, insert on public.read_aloud_uses to authenticated;
grant all on public.read_aloud_uses to service_role;
