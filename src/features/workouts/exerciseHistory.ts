import { format, parseISO } from 'date-fns'
import { db } from '@/db'
import { workoutsById } from '@/db/read'
import type { Exercise, WeightUnit, WorkoutSet } from '@/types'
import { formatKm, formatSpeed, paceStyle, speedKmh } from '@/lib/cardio'
import { est1RM } from '@/lib/workoutMath'
import { describeSet } from './describeSet'
import { exerciseUnit } from './hooks/useExerciseNote'
import { holdSeconds, shownWeight } from './units'
import { gymKey, gymName, gymsOf, splitsByGym } from './gyms'

/** How many past sessions the info sheet lists. */
const SESSIONS_SHOWN = 5

export interface HistorySession {
  workoutId: string
  /** "Fri 9 Oct", with the year once it isn't this one. */
  day: string
  /** Its sets in order, as they were logged ("82.5×8"). */
  sets: string[]
  /** Where, for a machine once there are two gyms (gyms.ts). */
  gym?: string
}

export interface HistoryBest {
  label: string
  value: string
  day: string
  /** Where, for a machine once there are two gyms: each keeps its own bests (gyms.ts). */
  gym?: string
}

export interface ExerciseHistory {
  /** Every workout that had this exercise. */
  total: number
  /** The latest few, newest first. */
  sessions: HistorySession[]
  bests: HistoryBest[]
  /** The unit its weights read in (the one it's logged in). */
  unit: WeightUnit
}

type DatedSet = WorkoutSet & { date: string }

/** The set with the highest `score`, if any scores above zero. */
function top(sets: DatedSet[], score: (s: DatedSet) => number): DatedSet | undefined {
  let best: DatedSet | undefined
  for (const s of sets) if (score(s) > 0 && (!best || score(s) > score(best))) best = s
  return best
}

function bestsOf(sets: DatedSet[], exercise: Exercise, unit: WeightUnit, day: (date: string) => string): HistoryBest[] {
  const bests: HistoryBest[] = []
  const add = (label: string, set: DatedSet | undefined, value: (s: DatedSet) => string) => {
    if (set) bests.push({ label, value: value(set), day: day(set.date) })
  }

  if (exercise.type === 'cardio') {
    add('Longest', top(sets, s => s.distanceKm ?? 0), s => formatKm(s.distanceKm!))
    if (paceStyle(exercise.uuid)) {
      // Like the summary's bests: pace only counts over a real distance
      const minKm = paceStyle(exercise.uuid) === 'per-100m' ? 0.2 : 1
      add('Fastest', top(sets.filter(s => (s.distanceKm ?? 0) >= minKm), s => speedKmh(s) ?? 0), s => formatSpeed(exercise.uuid, speedKmh(s)!))
    }
    if (bests.length === 0) add('Longest', top(sets, s => s.duration ?? 0), s => `${s.duration} min`)
    return bests
  }

  if (exercise.type === 'flexibility') {
    add('Longest hold', top(sets, s => s.duration ?? 0), s => `${holdSeconds(s.duration!)} s`)
    return bests
  }

  // A drop set, rest-pause or partials row carries a set on: not a best of its own (setKinds.ts)
  const loaded = sets.filter(s => s.weight && s.reps && !s.kind)
  if (loaded.length > 0) {
    const w = (kg: number) => `${shownWeight(kg, unit)} ${unit}`
    add('Best set', top(loaded, s => est1RM(s.weight!, s.reps!)), s => `${w(s.weight!)} × ${s.reps} · est. 1RM ${w(Math.round(est1RM(s.weight!, s.reps!) * 10) / 10)}`)
    add('Heaviest', top(loaded, s => s.weight! * 1000 + s.reps!), s => `${w(s.weight!)} × ${s.reps}`) // more reps wins a tie
    // The same set twice says nothing new
    if (bests.length === 2 && bests[1].value === bests[0].value.split(' · ')[0] && bests[1].day === bests[0].day) bests.pop()
    return bests
  }
  add('Most reps', top(sets, s => s.reps ?? 0), s => `${s.reps} reps`)
  if (bests.length === 0) add('Longest', top(sets, s => s.duration ?? 0), s => `${s.duration} min`)
  return bests
}

/** What the info sheet shows of an exercise's past: the latest sessions and the best it has seen. */
export async function exerciseHistory(exercise: Exercise): Promise<ExerciseHistory> {
  const [unit, sets, workoutOf, settings] = await Promise.all([
    exerciseUnit(exercise.uuid),
    db.workoutSets.where('exerciseId').equals(exercise.uuid).toArray(),
    workoutsById(),
    db.settings.get(1),
  ])
  const workouts = [...new Set(sets.map(s => s.workoutId))].flatMap(id => workoutOf.get(id) ?? []).sort((a, b) => b.createdAt - a.createdAt)
  const dateOf = new Map(workouts.map(w => [w.uuid, w.date]))
  const thisYear = format(new Date(), 'yyyy')
  const day = (date: string) => format(parseISO(date), date.startsWith(thisYear) ? 'EEE d MMM' : 'd MMM yyyy')

  const dated = sets.flatMap(s => (dateOf.has(s.workoutId) ? [{ ...s, date: dateOf.get(s.workoutId)! }] : []))
  // A machine's numbers are its own at each gym (gyms.ts): its bests are kept apart, and each says where
  const gyms = gymsOf(settings)
  const split = gyms.length > 1 && splitsByGym(exercise)
  const gymOf = (workoutId: string) => gymKey(workoutOf.get(workoutId))
  const bests = split
    // The gym trained at most recently first
    ? [...new Set(workouts.map(w => gymKey(w)))].flatMap(gym =>
        bestsOf(dated.filter(s => gymOf(s.workoutId) === gym), exercise, unit, day).map(b => ({ ...b, gym: gymName(gyms, gym) })))
    : bestsOf(dated, exercise, unit, day)
  return {
    total: workouts.length,
    unit,
    bests,
    sessions: workouts.slice(0, SESSIONS_SHOWN).map(w => ({
      workoutId: w.uuid,
      day: day(w.date),
      gym: split ? gymName(gyms, gymKey(w)) : undefined,
      sets: sets.filter(s => s.workoutId === w.uuid).sort((a, b) => a.setIndex - b.setIndex).map(s => describeSet(s, exercise, unit)),
    })),
  }
}
