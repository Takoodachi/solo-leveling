import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'

/**
 * The key an iPhone Shortcut sends steps, water, creatine and magnesium with (Settings → Apple
 * Health; the server side is supabase/migrations/20261130000000_shortcut_keys.sql). The server keeps
 * only its hash, so the key itself is kept on the phone that made it, to be copied into the
 * shortcuts again: it can only add to this account, never read it, and the Shortcuts app holds it
 * in plain text anyway. Signing out forgets it.
 */

/** Where a Shortcut sends (Get Contents of URL), and the publishable key it sends in its `apikey` header. */
export const SHORTCUT_URL = `${import.meta.env.VITE_SUPABASE_URL as string}/rest/v1/rpc/shortcut_log`
export const APP_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

const storeKey = (userId: string) => `solo:shortcutKey:${userId}`

/** The key made on this device, with when the server made it (to tell when another device has made a newer one). */
export interface SavedKey {
  key: string
  createdAt: string | null
}

export function savedKey(userId: string): SavedKey | null {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey(userId)) ?? 'null') as SavedKey | null
    return typeof saved?.key === 'string' ? saved : null
  } catch {
    return null
  }
}

export const forgetKey = (userId: string): void => localStorage.removeItem(storeKey(userId))

/** Whether the key saved here is the account's current one (unknown counts as current). */
export const isCurrent = (saved: SavedKey, info: KeyInfo | null | undefined): boolean =>
  !info || !saved.createdAt || info.createdAt === saved.createdAt

/** A new key for the signed-in account; the one before stops working. */
export async function makeKey(userId: string): Promise<{ saved: SavedKey; info: KeyInfo | null }> {
  const { data, error } = await supabase.rpc('shortcut_new_key')
  if (error || typeof data !== 'string') throw new Error(error?.message ?? 'No key came back')
  const info = await keyInfo().catch(() => null)
  const saved = { key: data, createdAt: info?.createdAt ?? null }
  localStorage.setItem(storeKey(userId), JSON.stringify(saved))
  return { saved, info }
}

/** Copy for pasting into a shortcut, inside the tap (iOS only lets a page write the clipboard from one). */
export function copy(text: string | null, what: string): void {
  if (!text) return void toast.error('Make your key first', { description: 'It’s at the top of this card.' })
  navigator.clipboard.writeText(text).then(
    () => toast.success(`${what} copied`, { description: 'Paste it into the shortcut.' }),
    () => toast.error('Couldn’t copy it', { description: 'Press and hold the text to copy it instead.' }),
  )
}

export interface KeyInfo {
  createdAt: string
  lastUsedAt: string | null
}

/** When this account's key was made and last used (null: it has none). */
export async function keyInfo(): Promise<KeyInfo | null> {
  const { data, error } = await supabase.from('shortcut_keys').select('createdAt,lastUsedAt').maybeSingle()
  if (error) throw new Error(error.message)
  return data as KeyInfo | null
}
