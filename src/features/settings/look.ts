import { useEffect } from 'react'
import { create } from 'zustand'
import type { Look, WorkoutPart } from '@/types'
import { changeSettings, useSettings } from './hooks/useSettings'

/**
 * How the app looks for this account beyond its theme (`settings.look`; December 2026, at the
 * owner's request for more to customize): one synced column whose keys are each optional, so a new
 * choice needs no database change and unset always means how the app comes.
 */

const KEY = 'solo:look'

function stored(): Look {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? 'null') as Look | null) ?? {}
  } catch {
    return {}
  }
}

const ROUND: Record<NonNullable<Look['corners']>, string> = { soft: '0.55', sharp: '0.2' }
const TEXT: Record<NonNullable<Look['text']>, string> = { small: '93.75%', large: '112.5%' }

/** Corners and text size: `--round`, which every corner in tailwind.config.js is multiplied by, and the page's own font size, which everything set in rem follows. */
export function applyShape({ corners, text }: Look): void {
  const { style } = document.documentElement
  style.setProperty('--round', corners ? ROUND[corners] : null)
  style.fontSize = text ? TEXT[text] : ''
}

/** The look on show: `useLook(l => l.workout)` in a component. It starts from this device's copy, so a screen never opens in the other one first. */
export const useLook = create<Look>(stored)

/** Mount once (App): keeps `useLook`, and this device's copy of it, in step with the account's settings. */
export function useLookSync(): void {
  const { settings } = useSettings()
  const loaded = !!settings
  const text = JSON.stringify(settings?.look ?? {})
  useEffect(() => {
    if (!loaded) return // not read yet: the device's copy stands until they are
    const look = JSON.parse(text) as Look
    useLook.setState(look, true) // all of it: a key taken off is unset again
    applyShape(look)
    try {
      localStorage.setItem(KEY, text)
    } catch {
      // storage unavailable: this launch still has it
    }
  }, [loaded, text])
}

export const updateLook = (change: Partial<Look>): Promise<void> => changeSettings(s => ({ look: { ...s?.look, ...change } }))

/** What the new workout screen can leave out, as its switches name it (tips have a setting of their own: `workoutTips`). */
export const WORKOUT_PARTS: { part: WorkoutPart; label: string; description: string }[] = [
  { part: 'last', label: 'Last time', description: 'What you did in this set last session' },
  { part: 'pace', label: 'New-best line', description: 'Reps for a new best or the next rank' },
  { part: 'rank', label: 'Rank', description: 'The lift’s rank under its name' },
  { part: 'notes', label: 'Notes', description: 'Yours and the routine’s' },
  { part: 'music', label: 'Music buttons', description: 'Previous, pause and next, or your music app' },
]

export const showsPart = (look: Pick<Look, 'hide'>, part: WorkoutPart): boolean => !look.hide?.includes(part)

export const showPart = (part: WorkoutPart, on: boolean): Promise<void> =>
  changeSettings(s => {
    const hidden = (s?.look?.hide ?? []).filter(p => p !== part)
    return { look: { ...s?.look, hide: on ? hidden : [...hidden, part] } }
  })
