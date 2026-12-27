# Solo Leveling

A personal workout + nutrition tracker PWA for a few friends. Offline-first (IndexedDB), with optional
per-user cloud sync through Supabase. Installable on Android and iOS; all hosting runs on free tiers.

## Run locally

```bash
npm install
cp .env.local.example .env.local   # fill in your Supabase URL + publishable key (or leave empty for local-only)
npm run dev
```

`npm run typecheck`, `npm run lint` and `npm run build` should all pass before deploying.

## How it looks

Since v0.7.0 ("Ascent") the app draws your own numbers as mountains: the year, a routine, a day of eating,
your rank. They are drawn on the device (`src/lib/terrain.ts`), in the colours of the theme, so there are no
picture files. *Settings → Theme → Mountains* switches them off for a plainer app. The rules of the look
(type sizes, what each colour means, the shared pieces) are in `CLAUDE.md`, under *The look*.

## Backend: Supabase (free tier)

1. **Schema**: open Supabase → SQL Editor, paste `supabase/migrations/20260921000000_sync_v2.sql`, and run it.
   It's idempotent (safe on an existing project and safe to re-run). It creates/updates every synced table
   and adds row-level security, so each user only ever sees their own rows.
   Then run each later migration in that folder in filename order (`20260922000000_checkins.sql`,
   `20260923000000_home_water.sql`, `20260924000000_volume_radar.sql`, `20260925000000_leaderboard.sql`, …). Run a migration **before** deploying the code that needs it:
   until then, the tables/columns it adds fail to sync.
2. **Auth** → *Sign In / Providers* → Email: keep enabled. **Turn off "Allow new users to sign up".**
3. **Auth** → *Users* → **Add user → Create new user** for each person (email + password,
   tick *Auto Confirm User*). No email service is needed for this.
4. **Auth** → *URL Configuration* (needed for the email sign-in link):
   - **Site URL**: the full app URL **including `https://`**, e.g. `https://solo-leveling.<you>.workers.dev`.
     Without the scheme, Supabase treats it as a path on its own domain and links land on a dead page.
   - **Redirect URLs**: add `https://solo-leveling.<you>.workers.dev/**` (plus `http://localhost:5173/**` for
     local dev). The app asks to return to its own address; anything not listed falls back to the Site URL.

Free projects pause after 7 days without traffic. `.github/workflows/supabase-keepalive.yml` pings the
database every ~3 days. Add two repository secrets for it: `SUPABASE_URL` and `SUPABASE_ANON_KEY`
(the publishable key, never the service_role key).

## Hosting: Cloudflare Workers static assets (free)

Workers & Pages → Create → *Import a repository* → this repo. Settings:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Non-production branch deploy command | `npx wrangler versions upload` |
| **Build** variables (Settings → Build → Variables and secrets) | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (the web push key is in `.env.production`, see *Reminder notifications*) |

- `wrangler.jsonc` serves `dist/` as static assets, with `not_found_handling: "single-page-application"` so
  deep links like `/workouts/active` load the app. Don't add a `_redirects` file: Cloudflare rejects
  `/* /index.html 200` as an infinite loop.
- One small Worker script, `worker/index.js`, runs for `/api/*` only (`run_worker_first`): `/api/food-search`
  asks Open Food Facts' fast search for the add-food sheet, which a browser can't call itself. Static
  requests run no code. It needs no variables or secrets and fits the free plan (100,000 requests a day).
  After a deploy, `https://<your-site>/api/food-search?q=oat` should answer with JSON; if it answers with
  the app's HTML instead, the Worker isn't deployed and the app quietly uses the slower search.
  Locally: `npm run build`, then `npx wrangler dev`.
- The Supabase values must be **build** variables, not runtime ones: Vite bakes them into the bundle at build time.
- `.nvmrc` pins Node 22 for the build.
- Every push to `main` redeploys; other branches get preview versions.
- `public/_headers` stops the service worker and HTML from being cached, so installed apps pick up updates.
- `netlify.toml` still works if you ever deploy to Netlify instead.

## Install on a phone

- **Android (Chrome)**: open the site → menu → *Add to Home screen* / *Install app*.
- **iPhone (Safari)**: open the site → Share → *Add to Home Screen*. Sign in **inside the installed app**.
  iOS keeps the home-screen app's storage separate from Safari.

## Android app (Samsung Health steps)

An optional Android app for the owner's phone. It's the same site in a Capacitor shell
(`capacitor.config.ts`) that loads the live URL, so every deploy reaches it just like the web app.
It adds one thing: daily steps imported from Samsung Health through Health Connect
(Settings → Steps, only shown in the app). iOS and browsers are unaffected.

**Build** (needs Android Studio for the SDK; the script uses its bundled JDK 21):

```bash
npm run android
```

This writes `solo-leveling.apk`. Only rebuild after **native** changes (plugins, permissions,
icons, `capacitor.config.ts`); web changes just need the usual deploy.

**Install**: copy the APK to the phone and open it (allow *Install unknown apps* for the app you
open it with when Android asks), or connect by USB with developer mode on and run
`npm run android -- --install`. Updating = installing a newer APK over it; data is kept.

**Updates install themselves** (from build 11 on). To release one: bump `LATEST_APK` in
`src/lib/apkBuild.ts` (build, date, news), commit and push (a branch is enough), then run

```bash
npm run android:release
```

It builds the APK and publishes it as the GitHub release `apk-<build>`. Then merge to `main`, which
deploys the site that tells the phones. Each app fetches the new APK at its next launch and installs
it the next time it's left with no workout open, or at once from *Update now*; a notification
("Updated to build N") opens it again. The first time, Android asks to allow installs from Solo
Leveling. Google Play Protect asks to scan a build that no phone has scanned yet (*Scan app*, then
*Install*); once one has, it goes in without asking on any phone, so trying each release in the
emulator first (below) spares the phone that question. On a Samsung, *Auto Blocker* (Settings →
Security and privacy) has to stay off, as it must for installing by hand.

**The signing key**: every APK is signed with this computer's Android debug key,
`%USERPROFILE%\.android\debug.keystore`, and Android only updates an app with an APK signed by the
same key (the watch app pairs only with it too). **Keep a copy of that file somewhere safe.** Without
it, the next APK can only be installed after uninstalling the app.

**First run**: sign in (the app has its own storage, separate from Chrome's home-screen app),
then Settings → Steps → **Connect** and allow *Steps*. In Samsung Health, turn on
Settings → Health Connect and let it share steps. Steps then import whenever the app is opened.

**Dev**: `CAP_SERVER_URL=http://10.0.2.2:5174 npm run android` builds an APK that loads a local
dev server (`npm run dev -- --host 127.0.0.1 --port 5174`) in the Android emulator.

**The emulator** (from Android Studio's SDK; the device here is `Medium_Phone`, Android 16 with Google Play):

```bash
"$LOCALAPPDATA/Android/Sdk/emulator/emulator.exe" -avd Medium_Phone -qt-hide-window -gpu host
```

starts it without a window (leave out `-qt-hide-window` to see it). It's ready when
`adb shell getprop sys.boot_completed` says 1 (adb is `%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe`).
`adb install -r -g solo-leveling.apk` installs an APK with its permissions granted,
`adb exec-out screencap -p > shot.png` takes a screenshot, `adb shell input tap <x> <y>` taps, and
`adb shell uiautomator dump` lists what's on screen with its bounds. For a local copy of the site on
a secure address (camera, service worker), build with `CAP_SERVER_URL=http://localhost:4173`, serve a
build with `npx vite preview --host 127.0.0.1 --port 4173` and run `adb reverse tcp:4173 tcp:4173`.

**Testing an update in the emulator** (a release N, before it's merged to `main`), in this order:

1. With `LATEST_APK.build` set to N − 1 for a moment (not committed), run
   `CAP_SERVER_URL=http://localhost:4173 npm run android` and copy `solo-leveling.apk` aside: an older
   app that loads the local site.
2. Back at N, commit, push and `npm run android:release`. That also leaves `dist/` built at N.
3. `npx vite preview --host 127.0.0.1 --port 4173`, `adb reverse tcp:4173 tcp:4173`, then
   `adb install -r -d -i com.google.android.packageinstaller <the older APK>` (`-i` makes Android's
   installer the installer of record, as after an install by hand).
4. Open the app: it fetches apk-N (*A newer app is out*). Press Home. If Play Protect asks, tap
   *Scan app*, then *Install*; that scan is what spares the phones the question. "Updated to build N"
   appears in the shade, and
   `adb shell dumpsys package io.github.takoodachi.sololeveling | grep -E "versionCode|installerPackageName"`
   shows it. Step 3's install puts the older app back to go again (a downgrade, data kept).

**What only the app has** (all need a current APK; older ones say so in Settings):
- **Reminders** as the phone's own scheduled notifications: no server, they ring with the app closed.
- **Step sync in the background** (Settings → Steps → *Sync in the background*): about once an hour,
  needs Health Connect's "Access data in the background" (Android 14+).
- **Long-press shortcuts** on the app icon: Start workout, Log food and Log weight to begin with; Settings → App icon swaps them (up to four).
- The **rest timer** rings as a notification when the phone is locked or the app is behind another.

## Watch app (Galaxy Watch, Wear OS)

A small companion for a Wear OS watch (the owner's Galaxy Watch Ultra; a Galaxy Fit3 can't run
apps). While a workout is open in the Android app, the watch shows it: when it starts, a card and an
icon on the watch face (one buzz); tap either for the screen with the rest counting down (a ring
around the edge, two firm buzzes when it's over) or the workout's time, the next exercise and set,
and your heart rate from the watch's sensor. Its buttons act on the phone's workout: **Done** ticks
the set it shows (filled from last time if it's empty) and starts the rest, **Skip** and **+15 s**
change the rest. A **tile** shows the same a swipe from the watch face: swipe left to the end of
your tiles, tap **+**, and pick Solo Leveling's *Workout*. A watch doesn't buzz while it's off the wrist.

It's built with the phone app: `npm run android` writes `solo-leveling-watch.apk` beside
`solo-leveling.apk`. The two only talk to each other when they come from the **same build machine**
(same app id and debug signing key), so install both from the same `npm run android`.

**Install on the watch** (once; an update is the same last step):

1. On the watch: Settings → About watch → Software information → tap *Software version* 5 times,
   then Settings → Developer options → turn on *ADB debugging* and *Wireless debugging* (watch and
   laptop on the same Wi-Fi).
2. In Wireless debugging, tap *Pair new device*. On the laptop, with the address and code it shows:
   `"%LOCALAPPDATA%\Android\Sdk\platform-tools\adb.exe" pair <address>` and type the code.
3. Wireless debugging also shows the watch's own address (IP:port, not the pairing one). Run
   `npm run android -- --watch=<ip:port>`: it builds both apps and installs the watch one
   (`adb install -g`, which also allows its notifications).
4. Install the phone APK from that same build on the phone, and turn Wireless debugging off again.

It follows Settings → Extras → *Workout notification*: switched off, nothing reaches the watch.
With the phone locked, the phone's own rest alert can reach the watch too (a second buzz); Galaxy
Wearable → Watch settings → Notifications can leave Solo Leveling out for this watch.

## Reminder notifications

Settings → Reminders picks what to be reminded of (workout, stretching, creatine, magnesium, food,
weigh-in, water, weekly recap) and when. Those choices sync with the account. Showing them is per device:

- **Android app**: works as soon as notifications are switched on there. Nothing to set up.
- **iPhone home-screen app, browsers**: web push, set up once (done on 2026-11-30, steps below in case
  it's ever needed again). Everything is on Supabase's free tier.

One-time setup for web push:

1. **Secrets**: `node scripts/generate-vapid.mjs > push-secrets.env` (outside the repo). It writes a key
   pair and a random token: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_JOB_TOKEN`.
2. **Database**: run `supabase/migrations/20260930000000_reminders_push.sql` in the SQL Editor
   (do this before deploying, like every migration).
3. **Function**: `supabase functions deploy send-reminders` (`supabase/config.toml` turns its JWT check
   off), or Supabase → Edge Functions → *Deploy a new function* → `send-reminders`, paste
   `supabase/functions/send-reminders/index.ts` and switch **Verify JWT** off. The check has to be off
   because the project's publishable key isn't a JWT; the function checks the job's token instead.
   Then Edge Functions → **Secrets**: add the three from step 1.
4. **Schedule**: in the SQL Editor, run this with your project URL and the `PUSH_JOB_TOKEN` filled in
   (the function's second argument is the job's token, sent as `Authorization: Bearer …`):

   ```sql
   select cron.schedule('solo-reminders', '* * * * *',
     $$select public.sl_send_due_pushes('https://YOUR-PROJECT.supabase.co/functions/v1/send-reminders', 'YOUR-PUSH-JOB-TOKEN')$$);
   select cron.schedule('solo-cron-cleanup', '17 3 * * *',
     $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
   ```

   It checks the queue every minute and only calls the function when a reminder is due.
5. **Site**: put the public key in `.env.production` as `VITE_VAPID_PUBLIC_KEY` and deploy. Then delete
   `push-secrets.env`: the private key and the token now live only in Supabase.

Each person then opens Settings → Reminders on their phone and switches notifications on. On an
iPhone this only works in the installed home-screen app (iOS 16.4+), not in Safari.

How it fits together: the app works out the coming reminders on the device (it knows the timezone
and what's already logged that day) and saves them to `push_queue`; the scheduled job sends the due
ones through the function to the account's subscribed devices (`push_subscriptions`). The function
has no database access and uses no service key.

## How sync works (short version)

- Every write goes to IndexedDB first (`updatedAt`, `syncPending: true`), then a background sync runs.
- Push, then pull. Deletions are sent as tombstones (`deleted = true`) so they reach other devices.
- Pull uses the server's `serverUpdatedAt` as its cursor, so edits made offline and uploaded later still arrive.
- Conflicts are last-write-wins on `updatedAt`, enforced by a server trigger.
- See `src/lib/sync.ts`.
