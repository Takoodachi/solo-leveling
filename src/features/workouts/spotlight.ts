import type { WeightUnit } from '@/types'
import { setModeFor } from '@/lib/workoutMath'
import type { BlockDraft, SetDraft, WorkoutDraft } from './types'
import type { SetField, SetRowMode } from './setColumns'
import { isMainSet } from './setKinds'

/**
 * The new workout screen (December 2026, the owner's pick of three drawn layouts): still a list, but
 * only the set being done is big. One exercise is open at a time, its other sets a line each, and
 * every other exercise is one line. The screen before it stays as "Classic" (`Look.workout`). What's
 * next is worked out here once, for that screen, the lock-screen notification and the watch.
 */

type Draft = Pick<WorkoutDraft, 'blocks'>
const toDo = (b: BlockDraft) => b.sets.some(s => !s.done)

/** The set that's next, which the notification and the watch show and the watch's Done ticks: the first one to do in an unfolded exercise, the one being worked on, else in any. */
export function nextSet({ blocks }: Draft): { blockIdx: number; setIdx: number } | null {
  let blockIdx = blocks.findIndex(b => !b.collapsed && toDo(b))
  if (blockIdx < 0) blockIdx = blocks.findIndex(toDo)
  return blockIdx < 0 ? null : { blockIdx, setIdx: blocks[blockIdx].sets.findIndex(s => !s.done) }
}

/** The one exercise shown open: the one being worked on, else a finished one unfolded for a look, else the first with a set to do. -1 once they're all done and folded. */
export function openBlock({ blocks }: Draft): number {
  for (const fits of [(b: BlockDraft) => !b.collapsed && toDo(b), (b: BlockDraft) => !b.collapsed, toDo]) {
    const at = blocks.findIndex(fits)
    if (at >= 0) return at
  }
  return -1
}

/** A set's numbers in a few characters: "64 × 8", "8 reps", "30 s"; '' with none yet. */
export function setText(s: { weight?: string | number; reps?: string | number; duration?: string | number }, mode: SetRowMode, unit: WeightUnit = 'kg'): string {
  if (mode !== 'load') return s.duration ? `${s.duration} ${mode === 'stretch' ? 's' : 'min'}` : ''
  const weight = Number(s.weight) > 0 ? s.weight : null
  if (weight && s.reps) return `${weight} × ${s.reps}`
  return s.reps ? `${s.reps} reps` : weight ? `${weight} ${unit}` : ''
}

/**
 * What a set still needs before the big button ticks it off, or null: its reps or its time, and on a
 * weighted lift its weight first, since "8 reps" is an easy mistake on a lift with no history. 0 is
 * an answer, a bodyweight move needs none, and neither does a lift done without any last time.
 */
export function missingField(set: SetDraft, { exercise, lastSets }: Pick<BlockDraft, 'exercise' | 'lastSets'>, mode: SetRowMode): SetField | null {
  if (mode !== 'load') return set.duration ? null : 'duration'
  if (!set.weight && exercise.type === 'strength' && !lastSets?.some(s => !s.weight)) return 'weight'
  return set.reps ? null : 'reps'
}

/** A folded exercise in one line: what's planned ("3 × 10, 27 kg") or, once it's done, what was done ("64 kg × 8, 7, 6"). `between`: the routine's page puts dots there, as the rest of the app does. */
export function blockLine(block: Pick<BlockDraft, 'exercise' | 'sets' | 'unit'>, between = ', '): string {
  const mode = setModeFor(block.exercise)
  if (mode === 'cardio') {
    const { duration, distanceKm } = block.sets[0] ?? {}
    return [duration && `${duration} min`, distanceKm && `${distanceKm} km`].filter(Boolean).join(between) || 'Cardio'
  }
  const sets = block.sets.filter(isMainSet)
  const amounts = sets.map(s => (mode === 'load' ? s.reps : s.duration)).filter(Boolean)
  const weights = [...new Set(mode === 'load' ? sets.map(s => Number(s.weight)).filter(w => w > 0) : [])].sort((a, b) => a - b)
  const unit = mode === 'load' ? '' : mode === 'stretch' ? ' s' : ' min'
  if (amounts.length === sets.length && block.sets.every(s => s.done)) {
    if (weights.length > 1) return sets.map(s => setText(s, mode, block.unit).replaceAll(' ', '')).join(between)
    return `${weights.length ? `${weights[0]} ${block.unit ?? 'kg'} × ` : ''}${amounts.join(between)}${unit || (weights.length ? '' : ' reps')}`
  }
  const same = amounts.length === sets.length && new Set(amounts).size === 1
  const count = same ? `${sets.length} × ${amounts[0]}${unit}` : `${sets.length} ${sets.length === 1 ? 'set' : 'sets'}`
  const load = weights.length > 1 ? `${weights[0]}–${weights[weights.length - 1]}` : weights[0]
  return load ? `${count}${between}${load} ${block.unit ?? 'kg'}` : count
}
