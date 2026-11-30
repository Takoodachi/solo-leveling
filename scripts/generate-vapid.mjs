// Prints new secrets for web push (reminder notifications). Run once: node scripts/generate-vapid.mjs > push-secrets.env
//
// - All three lines go in the send-reminders function's secrets (Supabase → Edge Functions → Secrets).
// - The PUBLIC key also goes in .env.production as VITE_VAPID_PUBLIC_KEY (committed: it's public).
// - The PRIVATE key and the token go nowhere else, except the token into the cron job (README). Don't commit them.
//
// Changing the keys later signs every device out of push: each has to switch reminders on again.
import { generateKeyPairSync, randomBytes } from 'crypto'

const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' })
const pub = publicKey.export({ format: 'jwk' })
const priv = privateKey.export({ format: 'jwk' })

// Web push wants the raw uncompressed point (0x04 | X | Y) and the raw private scalar, base64url
const point = Buffer.concat([Buffer.from([4]), Buffer.from(pub.x, 'base64url'), Buffer.from(pub.y, 'base64url')])

console.log(`VAPID_PUBLIC_KEY=${point.toString('base64url')}`)
console.log(`VAPID_PRIVATE_KEY=${priv.d}`)
// The cron job sends it and the function checks it: the function runs without Supabase's JWT check
console.log(`PUSH_JOB_TOKEN=${randomBytes(32).toString('base64url')}`)
