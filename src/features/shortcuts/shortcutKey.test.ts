import { describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => void stored.set(key, value),
  removeItem: (key: string) => void stored.delete(key),
})

const { forgetKey, isCurrent, savedKey } = await import('./shortcutKey')

describe('the Shortcut key kept on this device', () => {
  const saved = { key: 'sl_x', createdAt: '2026-11-30T01:00:00+00:00' }

  it('is current while the server says the same key, or can’t say', () => {
    expect(isCurrent(saved, { createdAt: saved.createdAt, lastUsedAt: null })).toBe(true)
    expect(isCurrent(saved, undefined)).toBe(true) // offline, or not read yet
    expect(isCurrent({ key: 'sl_x', createdAt: null }, { createdAt: '2026-12-01T00:00:00+00:00', lastUsedAt: null })).toBe(true)
  })

  it('is stale once another device has made a newer one', () => {
    expect(isCurrent(saved, { createdAt: '2026-12-01T00:00:00+00:00', lastUsedAt: null })).toBe(false)
  })

  it('belongs to one account, and a damaged copy reads as none', () => {
    stored.set('solo:shortcutKey:a', JSON.stringify(saved))
    stored.set('solo:shortcutKey:b', 'not json')
    expect(savedKey('a')).toEqual(saved)
    expect(savedKey('b')).toBeNull()
    expect(savedKey('c')).toBeNull()
    forgetKey('a')
    expect(savedKey('a')).toBeNull()
  })
})
