-- Solo Leveling: steps from Apple Health, and water, creatine and magnesium, sent by an iPhone Shortcut.
--
-- Run after 20261122000000_set_kind.sql. Idempotent: safe to re-run.
--
-- A web page can't read Apple Health, but the Shortcuts app can, and it can call a URL. So each
-- account can have one personal key. `shortcut_new_key()` (signed in) makes a new one, returns it
-- once and keeps only its SHA-256; making one replaces the last, so the old key stops working.
-- A Shortcut then calls `shortcut_log` with the publishable key alone and its own key in the body
-- (never in the URL). The key names the account, and only that account's rows are written, as the
-- app writes them: steps raise only (like the Android import), water gets one glass, creatine and
-- magnesium are ticked (never unticked). Each write goes through the tables' own `sl_stamp`
-- trigger, with an "updatedAt" past the row's last one, so the server keeps it and every device
-- takes it on its next pull. No service key; the synced tables' RLS is untouched.

create table if not exists public.shortcut_keys (
  user_id uuid primary key references auth.users on delete cascade,
  "keyHash" bytea not null unique,
  "createdAt" timestamptz not null default now(),
  "lastUsedAt" timestamptz,
  -- The rate limit: sends counted since "hitsSince", at most 120 an hour
  hits integer not null default 0,
  "hitsSince" timestamptz not null default now()
);

-- The app reads when its key was made and last used (Settings), nothing else; only the functions write
alter table public.shortcut_keys enable row level security;
revoke all on public.shortcut_keys from anon, authenticated;
grant select ("createdAt", "lastUsedAt") on public.shortcut_keys to authenticated;
drop policy if exists sl_shortcut_keys_read on public.shortcut_keys;
create policy sl_shortcut_keys_read on public.shortcut_keys for select to authenticated
  using (user_id = (select auth.uid()));

-- A new key for the signed-in account, returned this once: the old one stops working.
create or replace function public.shortcut_new_key() returns text
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_key text;
begin
  if v_uid is null then
    raise sqlstate 'PT401' using message = 'Sign in first';
  end if;
  -- 32 bytes from two random UUIDs (244 random bits, pg_strong_random), as base64url
  v_key := 'sl_' || translate(
    encode(decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex'), 'base64'),
    '+/=', '-_');
  insert into public.shortcut_keys (user_id, "keyHash")
  values (v_uid, sha256(convert_to(v_key, 'UTF8')))
  on conflict (user_id) do update
    set "keyHash" = excluded."keyHash", "createdAt" = now(), "lastUsedAt" = null, hits = 0, "hitsSince" = now();
  return v_key;
end $$;

-- What a Shortcut sends: { token, kind: steps | water | creatine | magnesium, day: YYYY-MM-DD, value }.
-- `day` is the phone's own date; `value` is the day's steps (steps only). Returns { message, … },
-- and refuses with a message too (PostgREST's error body has `message`), so a Shortcut can show either.
-- Every argument has a default so a field left out gets that message, not "function not found".
create or replace function public.shortcut_log(token text default null, kind text default null, day text default null, value numeric default null)
returns json
language plpgsql volatile security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_hits integer;
  v_day date;
  v_steps integer;
  v_glass integer;
  v_goal integer;
  v_total numeric;
  v_changed boolean;
begin
  if token is null or token !~ '^sl_[A-Za-z0-9_-]{43}$' then
    raise sqlstate 'PT401' using message = 'That isn’t a Solo Leveling key. Copy it again from Settings → Apple Health.';
  end if;
  -- Counted only when the send goes through: a refused one rolls this back with everything else
  update public.shortcut_keys k
     set hits = case when k."hitsSince" < now() - interval '1 hour' then 1 else k.hits + 1 end,
         "hitsSince" = case when k."hitsSince" < now() - interval '1 hour' then now() else k."hitsSince" end,
         "lastUsedAt" = now()
   where k."keyHash" = sha256(convert_to(token, 'UTF8'))
  returning k.user_id, k.hits into v_uid, v_hits;
  if v_uid is null then
    raise sqlstate 'PT401' using message = 'This key doesn’t work any more. Copy the new one from Settings → Apple Health.';
  end if;
  if v_hits > 120 then
    raise sqlstate 'PT429' using message = 'Too many sends this hour. Try again later.';
  end if;

  if kind is null or kind not in ('steps', 'water', 'creatine', 'magnesium') then
    raise sqlstate 'PT400' using message = 'kind must be steps, water, creatine or magnesium';
  end if;
  if day is null or day !~ '^\d{4}-\d{2}-\d{2}$' then
    raise sqlstate 'PT400' using message = 'day must look like 2026-11-30 (Format Date → Custom → yyyy-MM-dd)';
  end if;
  v_day := day::date;
  -- Today or yesterday on the phone, wherever it is: a day that is today or yesterday somewhere on Earth
  if v_day < (now() at time zone 'UTC' - interval '12 hours')::date - 1
     or v_day > (now() at time zone 'UTC' + interval '14 hours')::date then
    raise sqlstate 'PT400' using message = 'Only today or yesterday can be sent';
  end if;

  if kind = 'steps' then
    if value is null or value < 0 or value > 100000 then
      raise sqlstate 'PT400' using message = 'value must be the day’s steps, 0 to 100,000';
    end if;
    v_steps := round(value);
    -- Raise only, as the Android import does: a number typed in the app, or sent earlier, is never lowered.
    -- One row per day (unique on user_id + date), whatever its id, as the app's writeSteps finds it.
    insert into public.daily_activity as a (user_id, uuid, date, steps, "updatedAt", deleted)
    values (v_uid, 'steps-' || day, day, v_steps, public.sl_now_ms(), false)
    on conflict (user_id, date) do update
      set steps = excluded.steps, deleted = false,
          "updatedAt" = greatest(excluded."updatedAt", a."updatedAt" + 1)
      where a.deleted or a.steps < excluded.steps
    returning a.steps into v_total;
    if v_total is null then -- the day already had as many
      select a.steps into v_total from public.daily_activity a where a.user_id = v_uid and a.date = day;
      return json_build_object('message', format('Already %s steps on %s', to_char(v_total, 'FM999,999,999'), to_char(v_day, 'Mon FMDD')), 'steps', v_total);
    end if;
    return json_build_object('message', format('%s steps on %s', to_char(v_total, 'FM999,999,999'), to_char(v_day, 'Mon FMDD')), 'steps', v_total);
  end if;

  if kind = 'water' then
    -- One glass of the size set in the app (Home's water card), as its + does
    select s."waterGlassMl", s."waterGoalMl" into v_glass, v_goal from public.settings s where s.user_id = v_uid;
    v_glass := least(greatest(coalesce(v_glass, 250), 50), 2000);
    v_goal := coalesce(v_goal, 2500);
    insert into public.checkins as c (user_id, uuid, date, key, done, amount, "updatedAt", deleted)
    values (v_uid, 'water-' || day, day, 'water', true, v_glass, public.sl_now_ms(), false)
    on conflict (user_id, uuid) do update
      set amount = (case when c.deleted then 0 else coalesce(c.amount, 0) end) + v_glass,
          done = true, key = 'water', date = excluded.date, deleted = false,
          "updatedAt" = greatest(excluded."updatedAt", c."updatedAt" + 1)
      where (case when c.deleted then 0 else coalesce(c.amount, 0) end) + v_glass <= 10000
    returning c.amount into v_total;
    if v_total is null then
      raise sqlstate 'PT400' using message = 'That’s already 10 L of water on that day';
    end if;
    return json_build_object('message', format('+%s ml water · %s / %s ml', v_glass, to_char(v_total, 'FM999,999'), to_char(v_goal, 'FM999,999')), 'amount', v_total);
  end if;

  -- creatine or magnesium: tick only, never untick, so a second tap can't undo the first
  insert into public.checkins as c (user_id, uuid, date, key, done, "updatedAt", deleted)
  values (v_uid, kind || '-' || day, day, kind, true, public.sl_now_ms(), false)
  on conflict (user_id, uuid) do update
    set done = true, key = excluded.key, date = excluded.date, deleted = false,
        "updatedAt" = greatest(excluded."updatedAt", c."updatedAt" + 1)
    where c.deleted or not c.done
  returning true into v_changed;
  return json_build_object('message', initcap(kind) || case when v_changed then ' ticked off' else ' was already ticked off' end);
end $$;

revoke all on function public.shortcut_new_key() from public, anon;
grant execute on function public.shortcut_new_key() to authenticated;
-- The advisor warns that anon can run a SECURITY DEFINER function: here that is the point, since a
-- Shortcut has no session, only its key, and the function writes nothing but that key's account.
revoke all on function public.shortcut_log(text, text, text, numeric) from public, authenticated;
grant execute on function public.shortcut_log(text, text, text, numeric) to anon;

notify pgrst, 'reload schema';
