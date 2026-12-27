import { db } from '@/db'
import { allSets, cached, exercisesById, workoutsById } from '@/db/read'
import { setModeFor } from '@/lib/workoutMath'
import type { Range } from '@/lib/terrain'
import type { Exercise, RoutineExercise, WorkoutSetWithExercise } from '@/types'
import { liftKind, type LiftKind } from './progression'

/**
 * A routine as the ground it covers (the 2027 look): a peak for each exercise in its order, as high
 * as what it was done with last is heavy beside the routine's heaviest.
 */

/** The heaviest weight in each exercise's last session. */
const lastWeights = cached([db.workoutSets, db.workouts], async (): Promise<ReadonlyMap<string, number>> => {
  const workouts = await workoutsById()
  const last = new Map<string, { at: number; weight: number }>()
  for (const s of await allSets()) {
    const at = s.weight ? workouts.get(s.workoutId)?.createdAt : undefined
    if (at === undefined || !s.weight) continue
    const had = last.get(s.exerciseId)
    if (!had || at > had.at) last.set(s.exerciseId, { at, weight: s.weight })
    else if (at === had.at && s.weight > had.weight) had.weight = s.weight
  }
  return new Map([...last].map(([id, { weight }]) => [id, weight]))
})

/** Before a lift has a weight, about how heavy its kind is. */
const TYPICAL: Record<LiftKind, number> = { heavy: 0.9, compound: 0.66, single: 0.42, small: 0.24 }

/** How high each exercise stands, 0–1. */
export function peaksOf(items: Pick<RoutineExercise, 'exerciseId' | 'sets' | 'reps'>[], exercises: ReadonlyMap<string, Exercise>, weights: ReadonlyMap<string, number>): number[] {
  const heaviest = Math.max(0, ...items.map(i => weights.get(i.exerciseId) ?? 0))
  return items.map(item => {
    const exercise = exercises.get(item.exerciseId)
    const mode = exercise && setModeFor(exercise)
    if (mode === 'cardio') return Math.min(1, 0.3 + (item.reps * Math.max(1, item.sets)) / 60)
    if (mode === 'time' || mode === 'stretch') return 0.4
    const weight = weights.get(item.exerciseId)
    // Of the root: a leg press would leave every curl beside it a pebble
    return weight ? 0.2 + 0.8 * Math.sqrt(weight / heaviest) : TYPICAL[liftKind(exercise?.name ?? '')]
  })
}

export const routinePeaks = async (items: RoutineExercise[]): Promise<number[]> => peaksOf(items, await exercisesById(), await lastWeights())

/** More peaks than this and their weights run into each other (they're in the list below too). */
export const PEAK_LABELS = 8

/** How tall the scene on a routine's page is. */
export const SCENE = 172

/** The widest foot a peak gets, as a share of the picture: one or two exercises across all of it would be mounds. */
const WIDEST = 0.36

/** The peaks at the top of its page, big enough to carry their weights. */
export function sceneOfPeaks(items: Pick<RoutineExercise, 'sets'>[], peaks: number[]): Range {
  const step = 1 / peaks.length
  return {
    summits: peaks.map((p, i) => ({ x: step * (i + 0.5), h: 24 + p * 84, r: Math.min(WIDEST, step * (0.66 + Math.min(6, items[i].sets) * 0.06)), z: 0.34 + (i % 2) * 0.05 })),
    base: SCENE - 50,
    ground: 50,
    kind: 'near',
    top: 112,
    cols: 51,
    rows: 30,
    depth: 150,
    rough: 0.14,
    seed: 12,
  }
}

/** The same for a workout that's done, a little taller: the flags of its new bests stand on top. */
export const DONE_SCENE = SCENE + 20

/** What a finished workout lifted (or ran, or held), exercise by exercise in its order, as its peaks. */
export function sceneOfWorkout(exercises: WorkoutSetWithExercise[][]): Range {
  const items = exercises.map(sets => ({ exerciseId: sets[0].exerciseId, sets: sets.length, reps: sets[0].duration ?? 0 }))
  const weights = new Map(exercises.map(sets => [sets[0].exerciseId, topWeight(sets)]))
  const scene = sceneOfPeaks(items, peaksOf(items, new Map(exercises.map(([set]) => [set.exerciseId, set.exercise])), weights))
  return { ...scene, base: scene.base + DONE_SCENE - SCENE }
}

export const topWeight = (sets: Pick<WorkoutSetWithExercise, 'weight'>[]) => Math.max(0, ...sets.map(s => s.weight ?? 0))

/** How tall the week at the top of the Plan page is. */
export const WEEK_SCENE = 142

/** A planned week: a peak on each day with something on it, as high as it takes long. */
export function sceneOfWeek(minutes: number[]): Range {
  return {
    summits: minutes.flatMap((min, i) => (min ? [{ x: (i + 0.5) / 7, h: 18 + 62 * Math.min(1, min / 80), r: 0.105, z: 0.34 + (i % 2) * 0.06 }] : [])),
    base: WEEK_SCENE - 58,
    ground: 40,
    kind: 'near',
    top: 82,
    cols: 54,
    rows: 24,
    depth: 130,
    rough: 0.14,
    seed: 3,
  }
}

/** The peaks across a card, `height` px tall. */
export function rowOfPeaks(items: Pick<RoutineExercise, 'sets'>[], peaks: number[], height: number): Range {
  const step = 1 / peaks.length
  return {
    summits: peaks.map((p, i) => ({ x: step * (i + 0.5), h: height * (0.24 + p * 0.56), r: Math.min(WIDEST, step * (0.52 + Math.min(6, items[i].sets) * 0.05)), z: 0.4 })),
    base: height - 14,
    ground: 16,
    kind: 'near',
    top: height * 0.8,
    cols: 48,
    rows: 10,
    depth: 90,
    rough: 0.13,
    seed: 4,
  }
}
