-- Live read-aloud: a connection to live speech-to-text counts as a use too ('live'), with no recording size.
alter table public.read_aloud_uses alter column bytes drop not null;
alter table public.read_aloud_uses add column kind text not null default 'file' check (kind in ('file', 'live'));
