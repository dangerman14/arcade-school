-- Goals keep a running total so progress survives across devices,
-- and a new metric counts word problems solved.
alter table public.goals add column progress integer not null default 0;
alter table public.goals drop constraint goals_metric_check;
alter table public.goals add constraint goals_metric_check
  check (metric in ('questions', 'stars', 'mastered', 'days', 'boss', 'words'));
