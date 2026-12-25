import { exercisesById, setsOfWorkouts } from '@/db/read'
import type { Routine, RoutineCategory, Workout } from '@/types'

/**
 * A weekday holds up to two routines, a workout and a stretch (December 2026, at the owner's
 * request: it used to be one or the other). Which of the two a routine is comes from its category,
 * so nothing new is saved. Everything that reads the plan asks here.
 */
export interface PlannedDay<T> {
  workout?: T
  stretch?: T
}

export type PlanKind = keyof PlannedDay<unknown>

interface Planned {
  category: RoutineCategory
  scheduleDays: number[]
}

export const isStretch = (r: { category: RoutineCategory }): boolean => r.category === 'stretching'

/** What a weekday (0 = Sunday) holds. */
export function dayPlan<T extends Planned>(routines: T[], weekday: number): PlannedDay<T> {
  const day = routines.filter(r => r.scheduleDays.includes(weekday))
  return { workout: day.find(r => !isStretch(r)), stretch: day.find(isStretch) }
}

/** The one routine a weekday is about: its workout, or its stretch when that's all it holds. */
export function dayRoutine<T extends Planned>(routines: T[], weekday: number): T | undefined {
  const { workout, stretch } = dayPlan(routines, weekday)
  return workout ?? stretch
}

/** The weekdays with a workout planned. A stretch alone doesn't make a training day (its carbs, the weekly goal, the check-in). */
export function trainingDays(routines: Planned[]): Set<number> {
  return new Set(routines.filter(r => !isStretch(r)).flatMap(r => r.scheduleDays))
}

/** Which of these workouts were nothing but stretches (ids). */
export async function stretchSessions(workouts: Workout[]): Promise<Set<string>> {
  const [sets, exerciseOf] = await Promise.all([setsOfWorkouts(workouts.map(w => w.uuid)), exercisesById()])
  const only = new Map<string, boolean>()
  for (const s of sets) only.set(s.workoutId, only.get(s.workoutId) !== false && exerciseOf.get(s.exerciseId)?.type === 'flexibility')
  return new Set([...only].filter(([, stretches]) => stretches).map(([id]) => id))
}

/** Whether a day's workouts did what was `planned`: any of them does, but a stretch alone doesn't stand in for a workout. */
export async function planDone(planned: Routine | undefined, workouts: Workout[]): Promise<boolean> {
  if (!planned || isStretch(planned)) return workouts.length > 0
  return (await stretchSessions(workouts)).size < workouts.length
}
