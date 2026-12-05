-- Gyms (Settings → Workouts → Gyms; src/features/workouts/gyms.ts): the gyms an account trains at,
-- whose machines and cables keep their own weights at each, and the gym each workout was at.
-- settings.gyms: [{ id, name, ranked? }] (jsonb); workouts.gym: a gym's id (null = the first gym).
-- Idempotent: run it in the Supabase SQL editor before deploying the app that writes these columns.

alter table public.settings add column if not exists "gyms" jsonb;
alter table public.workouts add column if not exists "gym" text;

notify pgrst, 'reload schema';
