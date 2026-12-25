import { useLiveQuery } from 'dexie-react-hooks'
import { parseISO } from 'date-fns'
import { db } from '@/db'
import { today } from '@/lib/date'
import { targetsForDay, type DayPlan, type EffectiveTargets } from '@/lib/macroTargets'
import { loadStepBurns, type StepBurn } from '@/lib/stepCalories'
import { trainingDays } from '@/features/workouts/dayPlan'

export interface CalorieBudget {
  targets: EffectiveTargets
  /** What the day's steps burned; null when no steps are logged or step calories are off. */
  burn: StepBurn | null
}

/** The day's targets plus its step calories. Use this everywhere a target is shown. */
export function useCalorieBudget(date?: string): CalorieBudget {
  const day = date ?? today()
  const data = useLiveQuery(() => calorieBudget(day), [day])
  return data ?? { targets: targetsForDay(undefined, 0), burn: null }
}

/** The same budget outside React (the Android widgets, features/widgets). */
export async function calorieBudget(day: string): Promise<CalorieBudget> {
  const [baseline, burns, settings, routines, skip, pause] = await Promise.all([
    db.targets.get(1), loadStepBurns([day]), db.settings.get(1), db.routines.toArray(), db.checkins.get(`skip-${day}`), db.checkins.get(`pause-${day}`),
  ])
  const burn = burns.get(day) ?? null
  const weekdays = trainingDays(routines)
  // A paused day has no plan to balance: the baseline, neither a workout day's carbs nor a rest day's give-back
  const plan: DayPlan | undefined = settings?.trainingDayCarbs !== false && weekdays.size > 0 && !pause?.done
    ? { training: weekdays.has(parseISO(day).getDay()) && !skip?.done, perWeek: weekdays.size }
    : undefined
  return { targets: targetsForDay(baseline, burn?.kcal ?? 0, plan), burn }
}

/** Calories eaten minus what steps burned. */
export function netKcal(eaten: number, burn: StepBurn | null): number {
  return eaten - (burn?.kcal ?? 0)
}
