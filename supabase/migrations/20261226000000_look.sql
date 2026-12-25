-- How the app looks and what it's aimed at, for each account (src/features/settings/look.ts): the
-- workout screen's style, day and night themes, corners and text size, the title and photo frame
-- worn on the leaderboard, what the + button offers, and the goals for the year.
-- settings.look (jsonb): one column for all of them, each key optional and checked as it's read.
-- Idempotent: run it in the Supabase SQL editor before deploying the app that writes this column.

alter table public.settings add column if not exists "look" jsonb;

notify pgrst, 'reload schema';
