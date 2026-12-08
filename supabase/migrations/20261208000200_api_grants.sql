-- New Supabase projects no longer expose public tables to the API roles by default.
-- Signed-in parents get table access; row-level security still limits them to their own family.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on
  public.profiles, public.children, public.skill_states, public.attempts,
  public.inventory, public.trophies, public.daily_quests, public.goals
  to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
