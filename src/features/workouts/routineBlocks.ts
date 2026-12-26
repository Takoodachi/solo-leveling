import { db } from '@/db'
import type { RoutineExercise } from '@/types'
import { setModeFor } from '@/lib/workoutMath'
import { cardioSet, emptySet, type BlockDraft, type SetDraft } from './types'
import { weightText } from './units'
import { gymKey } from './gyms'
import { blockHistory } from './hooks/useWorkoutHistory'

function prefillSet(block: Pick<BlockDraft, 'exercise' | 'lastSets' | 'unit'>, index: number, targetReps: number): SetDraft {
  const last = block.lastSets?.[index] ?? block.lastSets?.at(-1)
  // A timed set's target is its time: minutes, or a stretch's seconds, as its field takes them
  return setModeFor(block.exercise) === 'time' || setModeFor(block.exercise) === 'stretch'
    ? emptySet({ duration: String(targetReps) })
    : emptySet({ weight: weightText(last?.weight, block.unit), reps: String(targetReps) })
}

/** Cardio from a routine: one entry with the target minutes (sets × minutes for older routines). */
function prefillCardio(block: Pick<BlockDraft, 'lastSets'>, minutes: number): SetDraft {
  return { ...cardioSet(block.lastSets?.[0]), duration: String(minutes) }
}

/**
 * A routine's exercises as a workout started from it opens with them, each with its history at `gym`.
 * Its own page reads today's aims from the same blocks (aims.ts), so the two can't disagree. In the
 * routine's order; undefined for an exercise that's gone.
 */
export async function routineBlocks(items: RoutineExercise[], gym: string | undefined): Promise<(BlockDraft | undefined)[]> {
  const exercises = await db.exercises.bulkGet(items.map(e => e.exerciseId))
  // All of them at once: one after the other, a seven-exercise routine waited seven times to open
  const histories = await Promise.all(exercises.map(e => (e ? blockHistory(e.uuid, gymKey({ gym })) : undefined)))
  return items.map((item, i) => {
    const exercise = exercises[i]
    const history = histories[i]
    if (!exercise || !history) return undefined
    const { lastSets, unit } = history
    const base = { exercise, lastSets, unit }
    const cardio = setModeFor(exercise) === 'cardio'
    return {
      ...history,
      exercise,
      restSec: cardio ? 0 : item.restSec,
      targetReps: item.reps,
      routineNote: item.note,
      sets: cardio
        ? [prefillCardio(base, Math.max(1, item.sets) * item.reps)]
        : Array.from({ length: Math.max(1, item.sets) }, (_, j) => prefillSet(base, j, item.reps)),
    }
  })
}
