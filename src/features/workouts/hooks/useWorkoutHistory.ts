import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import { exercisesById, setsOfWorkouts, workoutsById } from '@/db/read'
import type { Exercise, WeightUnit, Workout, WorkoutSet, WorkoutWithSets, WorkoutSetWithExercise } from '@/types'
import { formatKm, formatSpeed, paceStyle, speedKmh } from '@/lib/cardio'
import { deleteSynced } from '@/lib/sync'
import { est1RM, totalVolume } from '@/lib/workoutMath'
import { trendOf } from '../progression'
import type { BlockHistory, LastSet, PastSession, Recent } from '../types'
import { overlap, preload, workDone } from '../fatigue'
import { FIRST_GYM, gymKey, gymsOf, historyAt, splitsByGym, type GymView } from '../gyms'
import { exerciseUnit } from './useExerciseNote'
import { shownWeight } from '../units'

export interface WorkoutSummary extends Workout {
  setCount: number
  /** Sets that aren't cardio entries. */
  liftSetCount: number
  /** A stretch's holds among them. */
  stretchSetCount: number
  distanceKm: number
  exerciseNames: string[]
  volume: number
}

/** Past workouts, newest first; with `date`, that day's only. */
export function useWorkoutList(limit = 1000, date?: string): WorkoutSummary[] | undefined {
  return useLiveQuery(async () => {
    const workouts = date
      ? await db.workouts.where('date').equals(date).toArray()
      : await db.workouts.orderBy('createdAt').reverse().limit(limit).toArray()
    if (workouts.length === 0) return []

    const [sets, exerciseOf] = await Promise.all([setsOfWorkouts(workouts.map(w => w.uuid)), exercisesById()])
    const isCardio = (id: string) => exerciseOf.get(id)?.type === 'cardio'

    const byWorkout = new Map<string, typeof sets>()
    for (const s of sets) byWorkout.set(s.workoutId, [...(byWorkout.get(s.workoutId) ?? []), s])

    return workouts.map(w => {
      const ws = (byWorkout.get(w.uuid) ?? []).sort((a, b) => a.setIndex - b.setIndex)
      const names: string[] = []
      for (const s of ws) {
        const n = exerciseOf.get(s.exerciseId)?.name
        if (n && !names.includes(n)) names.push(n)
      }
      const liftSets = ws.filter(s => !isCardio(s.exerciseId))
      const distanceKm = ws.reduce((sum, s) => sum + (isCardio(s.exerciseId) ? (s.distanceKm ?? 0) : 0), 0)
      const stretchSetCount = ws.filter(s => exerciseOf.get(s.exerciseId)?.type === 'flexibility').length
      return { ...w, setCount: ws.length, liftSetCount: liftSets.length, stretchSetCount, distanceKm, exerciseNames: names, volume: totalVolume(liftSets) }
    })
  }, [limit, date])
}

export async function getWorkoutWithSets(uuid: string): Promise<WorkoutWithSets | null> {
  const workout = await db.workouts.get(uuid)
  if (!workout) return null
  const sets = await db.workoutSets.where('workoutId').equals(uuid).sortBy('setIndex')
  const exercises = await db.exercises.bulkGet([...new Set(sets.map(s => s.exerciseId))])
  const map = new Map(exercises.flatMap(e => (e ? [[e.uuid, e]] : [])))
  const withEx: WorkoutSetWithExercise[] = sets.flatMap(s => {
    const exercise = map.get(s.exerciseId)
    return exercise ? [{ ...s, exercise }] : []
  })
  return { ...workout, sets: withEx }
}

/** The workout a summary is about to open on (`readWorkoutAhead`). */
let readAhead: WorkoutWithSets | null = null

/**
 * Read a workout for the summary about to open (on finishing it, or saving or calling off an edit),
 * so the summary has it on its first frame instead of an empty page while the database answers:
 * that flashed white on light themes. A failed read only costs that frame.
 */
export async function readWorkoutAhead(uuid: string): Promise<WorkoutWithSets | null> {
  readAhead = await getWorkoutWithSets(uuid).catch(() => null)
  return readAhead
}

export function useWorkoutDetail(uuid: string | undefined): WorkoutWithSets | null | undefined {
  // shortcut: the copy read ahead stands in only until the live read answers; on a later visit it may be a frame old
  return useLiveQuery(() => (uuid ? getWorkoutWithSets(uuid) : Promise.resolve(null)), [uuid], readAhead?.uuid === uuid ? readAhead : undefined)
}

export async function deleteWorkout(uuid: string): Promise<void> {
  const setIds = await db.workoutSets.where('workoutId').equals(uuid).primaryKeys()
  await deleteSynced(db.workoutSets, 'workout_sets', setIds)
  await deleteSynced(db.workouts, 'workouts', [uuid])
}

export type Session = PastSession & { workoutId: string; gym: string }

/** Earlier workouts that included this exercise, newest first, with its sets in order; with `gym`, that gym's only (gyms.ts). */
export async function pastSessions(exerciseId: string, beforeCreatedAt = Infinity, limit = 8, gym?: string): Promise<Session[]> {
  const sets = await db.workoutSets.where('exerciseId').equals(exerciseId).toArray()
  return sets.length === 0 ? [] : sessionsFrom(sets, await workoutsById(), beforeCreatedAt, limit, gym)
}

/** `pastSessions` from one exercise's sets already in hand (the plateaus on Home read them all at once). */
export function sessionsFrom(sets: readonly WorkoutSet[], workoutOf: ReadonlyMap<string, Workout>, beforeCreatedAt = Infinity, limit = 8, gym?: string): Session[] {
  const byWorkout = new Map<string, WorkoutSet[]>()
  for (const s of sets) {
    const list = byWorkout.get(s.workoutId)
    if (list) list.push(s)
    else byWorkout.set(s.workoutId, [s])
  }
  const workouts = [...byWorkout.keys()]
    .flatMap(id => workoutOf.get(id) ?? [])
    .filter(w => w.createdAt < beforeCreatedAt && (gym == null || gymKey(w) === gym))
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit)
  return workouts.map(w => ({
    at: w.createdAt,
    workoutId: w.uuid,
    gym: gymKey(w),
    sets: byWorkout.get(w.uuid)!
      .sort((a, b) => a.setIndex - b.setIndex)
      .map(s => ({ weight: s.weight, reps: s.reps, duration: s.duration, distanceKm: s.distanceKm, rpe: s.rpe, kind: s.kind })),
  }))
}

/** Sets from the most recent earlier workout that included this exercise (at `gym`, when given). */
export async function lastSessionSets(exerciseId: string, beforeCreatedAt = Infinity, gym?: string): Promise<LastSet[] | undefined> {
  return (await pastSessions(exerciseId, beforeCreatedAt, 1, gym))[0]?.sets
}

const DAY_MS = 86_400_000

/** Sets' worth of work per exercise in some logged sets (a cardio entry by its minutes). */
async function workByExercise(sets: WorkoutSet[]): Promise<{ exercise: Exercise; sets: number }[]> {
  const exerciseOf = await exercisesById()
  return [...new Set(sets.map(s => s.exerciseId))].flatMap(id => {
    const ex = exerciseOf.get(id)
    return ex ? [{ exercise: ex, sets: workDone(ex, sets.filter(s => s.exerciseId === id)) }] : []
  })
}

/**
 * The work this exercise's muscles got in the two days before `before`, in other workouts than
 * `skip`: a set from the last day counts whole, one from the day before it half (fatigue.ts).
 */
async function recentWork(exercise: Exercise, before: number, skip?: string): Promise<Recent> {
  const workouts = (await db.workouts.where('createdAt').between(before - 2 * DAY_MS, before, true, false).toArray()).filter(w => w.uuid !== skip)
  const by = new Map<string, number>()
  for (const w of workouts) {
    const work = await workByExercise(await db.workoutSets.where('workoutId').equals(w.uuid).toArray())
    // The exercise itself counts here, and whole: done the day before, it's what tires its muscles most
    const load = work.reduce((sum, e) => sum + e.sets * (e.exercise.uuid === exercise.uuid ? 1 : overlap(exercise, e.exercise)), 0)
    const name = w.name ?? 'a workout'
    if (load > 0) by.set(name, (by.get(name) ?? 0) + load * (before - w.createdAt <= DAY_MS ? 1 : 0.5))
  }
  return { sets: [...by.values()].reduce((a, b) => a + b, 0), after: [...by].sort((a, b) => b[1] - a[1]).map(([name]) => name) }
}

/**
 * What the last workout that had this exercise (`last`) says about today's (fatigue.ts): what came
 * before it in that workout, and how rested its muscles were, beside how rested they are now.
 */
async function lastTime(exerciseId: string, last: { at: number; workoutId: string } | undefined): Promise<Pick<BlockHistory, 'lastPreload' | 'recovery'>> {
  if (!last) return {}
  const exercise = (await exercisesById()).get(exerciseId)
  if (!exercise) return {}
  const all = await db.workoutSets.where('workoutId').equals(last.workoutId).toArray()
  // Sets are saved as block × 100 + position, so the block number is the order
  const blockOf = (s: WorkoutSet) => Math.floor(s.setIndex / 100)
  const at = Math.min(...all.filter(s => s.exerciseId === exerciseId).map(blockOf))
  const [lastPreload, today, before] = await Promise.all([
    workByExercise(all.filter(s => blockOf(s) < at)).then(work => preload(exercise, work)),
    recentWork(exercise, Date.now()),
    recentWork(exercise, last.at, last.workoutId),
  ])
  return { lastPreload, recovery: { today, last: before } }
}

/**
 * What a new logger block needs from history: the "Previous" column, the progression facts, the unit
 * it's logged in and what came before it last time. A machine lift reads `gym`'s history (gyms.ts).
 */
export async function blockHistory(exerciseId: string, gym = FIRST_GYM): Promise<BlockHistory> {
  const [sets, workoutOf, exerciseOf, settings] = await Promise.all([
    db.workoutSets.where('exerciseId').equals(exerciseId).toArray(),
    workoutsById(),
    exercisesById(),
    db.settings.get(1),
  ])
  const now = Date.now()
  const exercise = exerciseOf.get(exerciseId)
  const split = !!exercise && splitsByGym(exercise)
  const all = sessionsFrom(sets, workoutOf, Infinity, split ? Infinity : 8)
  const { past, trend, transfer, elsewhere }: GymView<Session> = split ? historyAt(all, gym, gymsOf(settings), now) : { past: all, trend: trendOf(all, now) }
  // The last workout that had it is the first of those: found once, not looked up again
  const [unit, last] = await Promise.all([exerciseUnit(exerciseId), lastTime(exerciseId, past[0])])
  const best = bestEst1RM(split ? sets.filter(s => gymKey(workoutOf.get(s.workoutId)) === gym) : sets)
  return { lastSets: past[0]?.sets, trend, best, unit, transfer, elsewhere, ...last }
}

/** The best est. 1RM (kg) among some sets of an exercise, as the summary's new bests count it; 0 with nothing weighed. */
const bestEst1RM = (sets: WorkoutSet[]) => sets.reduce((best, s) => (s.kind ? best : Math.max(best, est1RM(s.weight ?? 0, s.reps ?? 0))), 0)

export type BestKind = '1rm' | 'distance' | 'speed'

export interface NewBest {
  exerciseId: string
  exerciseName: string
  /** Missing on results saved before cardio bests existed (then it's an est. 1RM). */
  kind?: BestKind
  value: number
  previous: number
}

/** "est. 1RM 87.5 → 92 kg" (in the unit shown), "Longest 4.8 → 5.2 km", "Fastest 5:50 → 5:30 /km". */
export function describeBest(b: NewBest & { est1RM?: number }, unit: WeightUnit): { label: string; from: string; to: string } {
  const value = b.value ?? b.est1RM ?? 0
  switch (b.kind ?? '1rm') {
    case 'distance': return { label: 'Longest', from: formatKm(b.previous), to: formatKm(value) }
    case 'speed': return { label: 'Fastest', from: formatSpeed(b.exerciseId, b.previous), to: formatSpeed(b.exerciseId, value) }
    case '1rm': return { label: 'est. 1RM', from: String(shownWeight(b.previous, unit)), to: `${shownWeight(value, unit)} ${unit}` }
  }
}

// Divided by the steps in a whole, not multiplied by the step: 773 × 0.1 is 77.30000000000001
const round = (n: number, step: number) => Math.round(n / step) / Math.round(1 / step)
const maxOf = (xs: number[]) => Math.max(0, ...xs)

/**
 * Bests this workout set against every earlier workout: est. 1RM for lifts,
 * longest distance and fastest pace for cardio. First-ever sessions don't count
 * (nothing to beat).
 */
export async function findNewBests(workout: WorkoutWithSets): Promise<NewBest[]> {
  const bests: NewBest[] = []
  const workoutOf = await workoutsById()
  for (const exerciseId of new Set(workout.sets.map(s => s.exerciseId))) {
    const sets = workout.sets.filter(s => s.exerciseId === exerciseId)
    const history = await db.workoutSets.where('exerciseId').equals(exerciseId).toArray()
    // A machine lift is only set against the same gym's (gyms.ts)
    const gym = splitsByGym(sets[0].exercise) ? gymKey(workout) : undefined
    const earlier = history.filter(h => {
      const w = workoutOf.get(h.workoutId)
      return !!w && w.uuid !== workout.uuid && w.createdAt < workout.createdAt && (gym == null || gymKey(w) === gym)
    })
    const exerciseName = sets[0].exercise.name
    const add = (kind: BestKind, current: number, previous: number, step: number) => {
      if (previous > 0 && current > previous) bests.push({ exerciseId, exerciseName, kind, value: round(current, step), previous: round(previous, step) })
    }

    if (sets[0].exercise.type === 'cardio') {
      const distance = (xs: WorkoutSet[]) => maxOf(xs.map(s => s.distanceKm ?? 0))
      add('distance', distance(sets), distance(earlier), 0.01)
      if (paceStyle(exerciseId)) {
        // Pace only counts over a meaningful distance, so a 200 m jog isn't a "record".
        const minKm = paceStyle(exerciseId) === 'per-100m' ? 0.2 : 1
        const speed = (xs: WorkoutSet[]) => maxOf(xs.filter(s => (s.distanceKm ?? 0) >= minKm).map(s => speedKmh(s) ?? 0))
        add('speed', speed(sets), speed(earlier), 0.001)
      }
    } else {
      // Drop sets, rest-pause and partials carry a set on and never make a best (setKinds.ts)
      const oneRm = (xs: WorkoutSet[]) => maxOf(xs.filter(s => s.weight && s.reps && !s.kind).map(s => est1RM(s.weight!, s.reps!)))
      add('1rm', oneRm(sets), oneRm(earlier), 0.1)
    }
  }
  return bests
}
