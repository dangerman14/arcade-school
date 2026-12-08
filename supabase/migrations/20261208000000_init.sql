-- Maths Quest schema. One parent account (Supabase auth user) owns a family of child profiles.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  -- SHA-256 of the parent PIN (hashed on the device), guards the parent area
  pin_hash text,
  created_at timestamptz not null default now()
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  avatar text not null default 'av_fox',
  year_level smallint not null check (year_level between 1 and 8),
  working_year smallint not null check (working_year between 1 and 8),
  coins integer not null default 0 check (coins >= 0),
  xp integer not null default 0 check (xp >= 0),
  streak integer not null default 0,
  best_streak integer not null default 0,
  last_active date,
  equipped jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  stats jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index children_parent_idx on public.children(parent_id);

create table public.skill_states (
  child_id uuid not null references public.children(id) on delete cascade,
  skill_id text not null,
  state jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (child_id, skill_id)
);

create table public.attempts (
  id bigint generated always as identity primary key,
  child_id uuid not null references public.children(id) on delete cascade,
  skill_id text not null,
  game text not null,
  correct boolean not null,
  tier smallint not null,
  ms integer,
  created_at timestamptz not null default now()
);
create index attempts_child_time_idx on public.attempts(child_id, created_at desc);

create table public.inventory (
  child_id uuid not null references public.children(id) on delete cascade,
  item_id text not null,
  acquired_at timestamptz not null default now(),
  primary key (child_id, item_id)
);

create table public.trophies (
  child_id uuid not null references public.children(id) on delete cascade,
  trophy_id text not null,
  earned_at timestamptz not null default now(),
  primary key (child_id, trophy_id)
);

create table public.daily_quests (
  child_id uuid not null references public.children(id) on delete cascade,
  day date not null,
  quests jsonb not null,
  primary key (child_id, day)
);

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  -- null = a family goal everyone contributes to
  child_id uuid references public.children(id) on delete cascade,
  title text not null,
  metric text not null check (metric in ('questions', 'stars', 'mastered', 'days', 'boss')),
  target integer not null check (target > 0),
  reward text not null default '',
  starts_on date not null default current_date,
  ends_on date,
  achieved_at timestamptz,
  created_at timestamptz not null default now()
);
create index goals_parent_idx on public.goals(parent_id);
create index goals_child_idx on public.goals(child_id);

-- Create a profile row for every new auth user
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Row level security: a parent sees only their own family
alter table public.profiles enable row level security;
alter table public.children enable row level security;
alter table public.skill_states enable row level security;
alter table public.attempts enable row level security;
alter table public.inventory enable row level security;
alter table public.trophies enable row level security;
alter table public.daily_quests enable row level security;
alter table public.goals enable row level security;

create policy "own profile" on public.profiles for all to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "own children" on public.children for all to authenticated
  using (parent_id = (select auth.uid())) with check (parent_id = (select auth.uid()));

create policy "own goals" on public.goals for all to authenticated
  using (parent_id = (select auth.uid()))
  with check (parent_id = (select auth.uid()) and (child_id is null or exists (
    select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid()))));

create policy "own skill states" on public.skill_states for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));

create policy "own attempts" on public.attempts for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));

create policy "own inventory" on public.inventory for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));

create policy "own trophies" on public.trophies for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));

create policy "own daily quests" on public.daily_quests for all to authenticated
  using (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())))
  with check (exists (select 1 from public.children c where c.id = child_id and c.parent_id = (select auth.uid())));
