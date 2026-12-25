import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { activeTheme, applyCachedTheme, dayAndNight, nearestPreset, rememberTheme, themeById, type ThemeChoice } from './themes'

const ids = (choice: ThemeChoice | undefined) => dayAndNight(choice).map(t => t.id)

describe('day and night themes', () => {
  it('is one theme twice until there are two', () => {
    expect(ids(undefined)).toEqual(['ember', 'ember'])
    expect(ids({ theme: 'sakura' })).toEqual(['sakura', 'sakura'])
    expect(ids({ theme: 'sakura', look: { auto: { day: 'matcha', night: 'gold' } } })).toEqual(['matcha', 'gold'])
    expect(ids({ look: { auto: { day: 'gone', night: 'custom' } } })).toEqual(['ember', 'ember'])
  })

  it('finds the preset nearest in colour in the other mode', () => {
    expect(nearestPreset(themeById('ember'), 'light').id).toBe('daylight')
    expect(nearestPreset(themeById('sakura'), 'light').id).toBe('sakura')
  })
})

describe('the theme a launch starts in', () => {
  const kept = new Map<string, string>()
  const launch = (phoneIsDark: boolean) => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: phoneIsDark }) })
    applyCachedTheme()
    return activeTheme().id
  }
  beforeEach(() => {
    kept.clear()
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) })
    vi.stubGlobal('document', { documentElement: { style: { setProperty: () => {} }, classList: { toggle: () => {} }, dataset: {} }, querySelector: () => null })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('follows the phone when there are two', () => {
    rememberTheme({ theme: 'sakura', look: { auto: { day: 'matcha', night: 'gold' } } })
    expect([launch(false), launch(true)]).toEqual(['matcha', 'gold'])
  })

  it('is the same day and night with one, its own colours included', () => {
    rememberTheme({ theme: 'custom', customTheme: { mode: 'light', accent: '200 80% 40%', background: '200 20% 96%' } })
    expect([launch(false), launch(true)]).toEqual(['custom', 'custom'])
  })

  it('reads what was kept before there could be two, and starts in Ember with nothing or a broken copy', () => {
    expect(launch(true)).toBe('ember')
    kept.set('solo:theme', 'matcha')
    expect([launch(false), launch(true)]).toEqual(['matcha', 'matcha'])
    kept.set('solo:theme', 'custom')
    kept.set('solo:customTheme', '{broken')
    expect(launch(false)).toBe('ember')
  })
})
