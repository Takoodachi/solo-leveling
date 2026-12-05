import { useLiveQuery } from 'dexie-react-hooks'
import { format, startOfWeek, subWeeks, parseISO } from 'date-fns'
import { db } from '@/db'
import { allSets, exercisesById, setsOfWorkouts, workoutsById } from '@/db/read'
import type { Exercise } from '@/types'
import { est1RM, setVolume } from '@/lib/workoutMath'
import { lastNDays, toDateStr } from '@/lib/date'
import { gymKey, gymName, gymsOf, rankedGym, splitsByGym } from '@/features/workouts/gyms'

export interface WeekVolume {
  /** The week's Monday (YYYY-MM-DD). */
  date: string
  label: string
  volume: number
  workouts: number
}

/** Training volume and workout count per week (Mon-start), oldest first. */
export function useWeeklyVolume(weeks: number): WeekVolume[] | undefined {
  return useLiveQuery(async () => {
    const thisWeek = startOfWeek(new Date(), { weekStartsOn: 1 })
    const starts = Array.from({ length: weeks }, (_, i) => subWeeks(thisWeek, weeks - 1 - i))
    const from = toDateStr(starts[0])
    const workouts = await db.workouts.where('date').aboveOrEqual(from).toArray()
    const sets = await setsOfWorkouts(workouts.map(w => w.uuid))
    const weekOf = (date: string) => toDateStr(startOfWeek(parseISO(date), { weekStartsOn: 1 }))
    const workoutWeek = new Map(workouts.map(w => [w.uuid, weekOf(w.date)]))

    const buckets = new Map(starts.map(s => [toDateStr(s), { date: toDateStr(s), label: format(s, 'MMM d'), volume: 0, workouts: 0 }]))
    for (const w of workouts) {
      const b = buckets.get(weekOf(w.date))
      if (b) b.workouts += 1
    }
    for (const s of sets) {
      const b = buckets.get(workoutWeek.get(s.workoutId) ?? '')
      if (b) b.volume += setVolume(s)
    }
    return [...buckets.values()].map(b => ({ ...b, volume: Math.round(b.volume) }))
  }, [weeks])
}

/** Exercises that have weighted sets logged, most-trained first. */
export function useLiftedExercises(): { exercise: Exercise; sessions: number }[] | undefined {
  return useLiveQuery(async () => {
    const [sets, exerciseOf] = await Promise.all([allSets(), exercisesById()])
    const sessions = new Map<string, Set<string>>()
    for (const s of sets) if (s.weight && s.reps) sessions.set(s.exerciseId, (sessions.get(s.exerciseId) ?? new Set()).add(s.workoutId))
    return [...sessions]
      .flatMap(([id, workouts]) => {
        const exercise = exerciseOf.get(id)
        return exercise ? [{ exercise, sessions: workouts.size }] : []
      })
      .sort((a, b) => b.sessions - a.sessions)
  }, [])
}

export interface OneRmPoint {
  date: string
  est1RM: number
  topWeight: number
  topReps: number
}

/** One line of a lift's strength chart: a machine's at one gym, once there are two (workouts/gyms.ts). */
export interface OneRmLine {
  /** The gym it's at, for a machine with two gyms or more. */
  gym?: string
  name?: string
  points: OneRmPoint[]
}

/** A lift's best est. 1RM per session, oldest first; a machine's apart at each gym, the ranked gym's first. */
export function useOneRmHistory(exerciseId: string | undefined): OneRmLine[] | undefined {
  return useLiveQuery(async () => {
    if (!exerciseId) return []
    const [sets, workoutOf, exerciseOf, settings] = await Promise.all([
      db.workoutSets.where('exerciseId').equals(exerciseId).toArray(),
      workoutsById(),
      exercisesById(),
      db.settings.get(1),
    ])
    const gyms = gymsOf(settings)
    const exercise = exerciseOf.get(exerciseId)
    const split = gyms.length > 1 && !!exercise && splitsByGym(exercise)
    const lines = new Map<string, Map<string, OneRmPoint>>()
    for (const s of sets) {
      const workout = workoutOf.get(s.workoutId)
      if (!workout || !s.weight || !s.reps || s.kind) continue // a drop set or the like isn't a strength mark (workouts/setKinds.ts)
      const gym = split ? gymKey(workout) : ''
      const best = lines.get(gym) ?? new Map<string, OneRmPoint>()
      lines.set(gym, best)
      const e = est1RM(s.weight, s.reps)
      const cur = best.get(workout.date)
      if (!cur || e > cur.est1RM) best.set(workout.date, { date: workout.date, est1RM: Math.round(e * 10) / 10, topWeight: s.weight, topReps: s.reps })
    }
    const ranked = rankedGym(gyms)
    return [...lines]
      .sort(([a], [b]) => Number(b === ranked) - Number(a === ranked))
      .map(([gym, best]) => ({
        ...(gym ? { gym, name: gymName(gyms, gym) } : {}),
        points: [...best.values()].sort((a, b) => a.date.localeCompare(b.date)),
      }))
  }, [exerciseId])
}

/** Steps per day for the last `days` days (0 when not logged). */
export function useStepsHistory(days: number): { date: string; steps: number }[] | undefined {
  return useLiveQuery(async () => {
    const dates = lastNDays(days)
    const rows = await db.dailyActivity.where('date').aboveOrEqual(dates[0]).toArray()
    const byDate = new Map(rows.map(r => [r.date, r.steps]))
    return dates.map(date => ({ date, steps: byDate.get(date) ?? 0 }))
  }, [days])
}
