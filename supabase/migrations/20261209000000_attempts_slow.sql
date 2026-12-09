-- an answer that ran out of time in a timed game (also counted as not correct)
alter table public.attempts add column if not exists slow boolean not null default false;
