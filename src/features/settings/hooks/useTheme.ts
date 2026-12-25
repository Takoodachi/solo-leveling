import { useEffect, useSyncExternalStore } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import { activeTheme, applyTheme, phoneDark, rememberTheme, themeNow, type Theme, type ThemeChoice } from '../themes'
import { applyCardStyle } from '../cardStyle'

const listeners = new Set<() => void>()

/** Paint a theme now and tell subscribers (useActiveTheme). A preview, unless it's also saved. */
export function paintTheme(theme: Theme): void {
  applyTheme(theme)
  for (const l of listeners) l()
}

/** Back to the saved theme once a preview is over (`when` is asked again after the read, in case one restarted). */
export async function repaintSavedTheme(when: () => boolean = () => true): Promise<void> {
  const settings = await db.settings.get(1)
  if (when()) paintTheme(themeNow(settings))
}

/**
 * Mount once (in App): apply the synced theme and card style whenever they change, whether
 * set on this device or pulled from another one. With a theme for day and one for night, the
 * phone going dark or light changes it too.
 */
export function useThemeSync(): void {
  // As text, so an unrelated settings change doesn't repaint
  const saved = useLiveQuery(async () => {
    const settings = await db.settings.get(1)
    return JSON.stringify({ choice: { theme: settings?.theme, customTheme: settings?.customTheme, look: { auto: settings?.look?.auto } }, card: settings?.cardStyle })
  }, [])
  useEffect(() => {
    if (saved === undefined) return // still loading: keep the cached theme
    const { choice, card } = JSON.parse(saved) as { choice: ThemeChoice; card: unknown }
    const paint = () => paintTheme(themeNow(choice))
    paint()
    rememberTheme(choice)
    applyCardStyle(card)
    const dark = phoneDark()
    dark.addEventListener('change', paint)
    return () => dark.removeEventListener('change', paint)
  }, [saved])
}

/** The theme on screen right now (updates when it changes). */
export function useActiveTheme(): Theme {
  return useSyncExternalStore(cb => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }, activeTheme)
}
