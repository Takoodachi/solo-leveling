-- Workouts → Plan (November 2026, at the owner's request): saved weekly plans, each a name and a
-- routine (or rest) for every weekday, one of them in use (settings."weekPlans": [{ id, name,
-- days: 7 routine uuids or null, Sunday first, active }]; features/workouts/plans.ts).
--
-- Idempotent: safe to re-run. Run this BEFORE the app update goes live: PostgREST rejects unknown
-- columns, so until then settings changes won't sync (other tables are unaffected).

alter table public.settings
  add column if not exists "weekPlans" jsonb;

notify pgrst, 'reload schema';
