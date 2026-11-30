// Checks the iPhone Shortcut endpoint (supabase/migrations/20261130000000_shortcut_keys.sql) against a
// real project, through the same API a Shortcut uses. Needs a throwaway account (never a real one:
// this writes its steps, water and ticks for today and yesterday, and resets its Shortcut key):
//
//   node --env-file=.env.local scripts/check-shortcut-log.mjs
//
// with VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY (the publishable key), SHORTCUT_TEST_EMAIL and
// SHORTCUT_TEST_PASSWORD in .env.local. Prints no key or password. Exits 1 if anything is off.

const url = process.env.VITE_SUPABASE_URL
const apikey = process.env.VITE_SUPABASE_ANON_KEY
const email = process.env.SHORTCUT_TEST_EMAIL
const password = process.env.SHORTCUT_TEST_PASSWORD
if (!url || !apikey || !email || !password) {
  console.error('Set VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SHORTCUT_TEST_EMAIL and SHORTCUT_TEST_PASSWORD')
  process.exit(1)
}

let failed = 0
function check(name, ok, detail = '') {
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`)
}

async function call(path, body, token) {
  const res = await fetch(`${url}${path}`, {
    method: 'POST',
    headers: { apikey, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let json = null
  try { json = JSON.parse(text) } catch { /* not JSON */ }
  return { status: res.status, json, text }
}

/** What a Shortcut sends: the publishable key in the header, everything else in the body. */
const send = body => call('/rest/v1/rpc/shortcut_log', body)

const pad = n => String(n).padStart(2, '0')
const dayOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const now = new Date()
const today = dayOf(now)
const yesterday = dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
const longAgo = dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 10))
const ahead = dayOf(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3))

const signIn = await fetch(`${url}/auth/v1/token?grant_type=password`, {
  method: 'POST',
  headers: { apikey, 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
})
const session = await signIn.json()
if (!session.access_token) {
  console.error(`Couldn't sign in as the test account (HTTP ${signIn.status})`)
  process.exit(1)
}
const jwt = session.access_token
const userId = session.user.id

async function rows(table, uuid) {
  const res = await fetch(`${url}/rest/v1/${table}?uuid=eq.${encodeURIComponent(uuid)}&select=*`, {
    headers: { apikey, Authorization: `Bearer ${jwt}` },
  })
  return res.json()
}

// The key: only a signed-in account can make one
const noSession = await call('/rest/v1/rpc/shortcut_new_key', {})
check('a key can’t be made without signing in', noSession.status >= 400, `HTTP ${noSession.status}`)
const made = await call('/rest/v1/rpc/shortcut_new_key', {}, jwt)
const key = made.json
check('a signed-in account gets a key', made.status === 200 && /^sl_[A-Za-z0-9_-]{43}$/.test(key ?? ''), `HTTP ${made.status}`)

// Start from a clean slate for the days this touches (as the account itself, through RLS)
for (const day of [today, yesterday]) {
  await fetch(`${url}/rest/v1/daily_activity?date=eq.${day}`, { method: 'DELETE', headers: { apikey, Authorization: `Bearer ${jwt}` } })
  await fetch(`${url}/rest/v1/checkins?date=eq.${day}`, { method: 'DELETE', headers: { apikey, Authorization: `Bearer ${jwt}` } })
}

let r = await send({ token: key, kind: 'steps', day: today, value: 5000.4 })
check('steps are saved', r.status === 200 && r.json?.steps === 5000, r.json?.message)
r = await send({ token: key, kind: 'steps', day: today, value: 3000 })
check('a lower number doesn’t lower them', r.status === 200 && r.json?.steps === 5000, r.json?.message)
r = await send({ token: key, kind: 'steps', day: today, value: 8000 })
check('a higher number raises them', r.status === 200 && r.json?.steps === 8000, r.json?.message)
const [stepsRow] = await rows('daily_activity', `steps-${today}`)
check('the row is the app’s own: steps-<day>, stamped for sync',
  stepsRow?.steps === 8000 && stepsRow.date === today && stepsRow.deleted === false
    && Math.abs(Number(stepsRow.updatedAt) - Date.now()) < 120_000 && Number(stepsRow.serverUpdatedAt) > 0,
  stepsRow ? `updatedAt ${stepsRow.updatedAt}, serverUpdatedAt ${stepsRow.serverUpdatedAt}` : 'no row')
r = await send({ token: key, kind: 'steps', day: yesterday, value: 12000 })
check('yesterday can be sent', r.status === 200 && r.json?.steps === 12000, r.json?.message)

r = await send({ token: key, kind: 'water', day: today })
const first = r.json?.amount
r = await send({ token: key, kind: 'water', day: today })
check('water adds a glass each time', r.status === 200 && first > 0 && r.json?.amount === first * 2, r.json?.message)
const [waterRow] = await rows('checkins', `water-${today}`)
check('water is the day’s check-in', waterRow?.key === 'water' && waterRow.done === true && Number(waterRow.amount) === first * 2)

r = await send({ token: key, kind: 'creatine', day: today })
check('creatine is ticked', r.status === 200 && r.json?.message === 'Creatine ticked off', r.json?.message)
r = await send({ token: key, kind: 'creatine', day: today })
check('a second tap doesn’t untick it', r.status === 200 && r.json?.message === 'Creatine was already ticked off', r.json?.message)
const [creatineRow] = await rows('checkins', `creatine-${today}`)
check('creatine is the day’s check-in', creatineRow?.key === 'creatine' && creatineRow.done === true)
r = await send({ token: key, kind: 'magnesium', day: yesterday })
check('magnesium is ticked (yesterday)', r.status === 200 && r.json?.message === 'Magnesium ticked off', r.json?.message)

// Refused, each with a message a Shortcut can show
const refused = async (name, body, status) => {
  const res = await send(body)
  check(name, res.status === status && typeof res.json?.message === 'string', `HTTP ${res.status}: ${res.json?.message}`)
}
await refused('a made-up key', { token: `sl_${'A'.repeat(43)}`, kind: 'water', day: today }, 401)
await refused('something that isn’t a key', { token: 'hello', kind: 'water', day: today }, 401)
await refused('no key at all', { kind: 'water', day: today }, 401)
await refused('a wild number of steps', { token: key, kind: 'steps', day: today, value: 1_000_000 }, 400)
await refused('negative steps', { token: key, kind: 'steps', day: today, value: -5 }, 400)
await refused('steps without a number', { token: key, kind: 'steps', day: today }, 400)
await refused('a day long ago', { token: key, kind: 'water', day: longAgo }, 400)
await refused('a day ahead', { token: key, kind: 'water', day: ahead }, 400)
await refused('a day in another format', { token: key, kind: 'water', day: '30/11/2026' }, 400)
await refused('no day', { token: key, kind: 'water' }, 400)
await refused('something else to log', { token: key, kind: 'xp', day: today }, 400)
await refused('steps as text with a comma', { token: key, kind: 'steps', day: today, value: '8,532' }, 400)

// The key itself stays on the server: the account sees only its dates
const info = await fetch(`${url}/rest/v1/shortcut_keys?select=createdAt,lastUsedAt`, { headers: { apikey, Authorization: `Bearer ${jwt}` } })
const infoRows = await info.json()
check('the account can read when its key was made and used', info.status === 200 && infoRows.length === 1 && !!infoRows[0].lastUsedAt)
const hash = await fetch(`${url}/rest/v1/shortcut_keys?select=keyHash`, { headers: { apikey, Authorization: `Bearer ${jwt}` } })
check('but not its hash', hash.status >= 400, `HTTP ${hash.status}`)
const anonRead = await fetch(`${url}/rest/v1/shortcut_keys?select=createdAt`, { headers: { apikey } })
check('and nobody else can read the table', anonRead.status >= 400 || (await anonRead.json()).length === 0, `HTTP ${anonRead.status}`)
const authedLog = await call('/rest/v1/rpc/shortcut_log', { token: key, kind: 'water', day: today }, jwt)
check('a signed-in session can’t call it (only the publishable key)', authedLog.status >= 400, `HTTP ${authedLog.status}`)

// A new key replaces the old one
const remade = await call('/rest/v1/rpc/shortcut_new_key', {}, jwt)
const newKey = remade.json
check('a new key is different', remade.status === 200 && newKey !== key)
await refused('the old key stops working', { token: key, kind: 'water', day: today }, 401)
r = await send({ token: newKey, kind: 'creatine', day: today })
check('the new one works', r.status === 200, r.json?.message)

// At most 120 sends an hour per key (one went through above)
let limited = null
for (let i = 2; i <= 125 && !limited; i++) {
  const res = await send({ token: newKey, kind: 'creatine', day: today })
  if (res.status !== 200) limited = { i, res }
}
check('the 121st send in an hour is refused', limited?.i === 121 && limited.res.status === 429, limited ? `send ${limited.i}: HTTP ${limited.res.status}` : 'never refused')

// Leave the account with a fresh key (and no hour-long lock) for the app check
await call('/rest/v1/rpc/shortcut_new_key', {}, jwt)

console.log(`\n${failed ? `${failed} failed` : 'All passed'} (account ${userId.slice(0, 8)}…, ${today})`)
process.exit(failed ? 1 : 0)
