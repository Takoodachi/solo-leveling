import { db } from '@/db'
import type { Routine, WeightUnit } from '@/types'
import { computeRanks } from '@/features/ranks/computeRanks'
import type { RankContext } from '@/features/ranks/liveRank'
import { orderEffect, type OrderEffect } from './fatigue'
import { gymName, gymsOf, startingGym } from './gyms'
import { suggestProgress, type ProgressHint } from './progression'
import { routineBlocks } from './routineBlocks'
import { blockLine } from './spotlight'
import { suggestStart, type RankedLift } from './startWeight'
import { emptySet, numText, type BlockDraft } from './types'
import { lastSetsOf, shownWeight } from './units'

/**
 * A routine's page before it's started (December 2026, the owner's pick of the ideas drawn for them):
 * what each exercise was last time, and what the workout's tip will say about it today. Both come
 * from the blocks the workout opens with, and the tip from the function its cards call.
 */

/** What to try today on a lift's block: from its last session, or a first weight for one never logged, until its first set is in. */
export function blockTip(block: BlockDraft, order: OrderEffect | undefined, ranks: { context: RankContext | null; lifts?: RankedLift[] }, restSec = block.restSec): ProgressHint | null {
  const { context, lifts } = ranks
  return suggestProgress({ ...block, restSec, bodyKg: context?.bodyKg, order })
    ?? (!block.lastSets?.length && context && lifts && !block.sets.some(s => s.done) ? suggestStart({ ...block, ...context, lifts }) : null)
}

/** A tip in the few characters the page has for it: the weight to use, where the tip names one, and what that is. */
export interface AimTag {
  kind: ProgressHint['kind']
  weight?: string
  says: string
}

export function aimTag({ kind, fill }: ProgressHint, unit: WeightUnit = 'kg'): AimTag | undefined {
  // A machine new at this gym: the tip only says what it was at the other one, and there's nothing to aim at
  if (kind === 'start' && !fill) return undefined
  const up = Math.round(((fill?.weight ?? 0) - (fill?.from ?? 0)) * 100) / 100
  const says: Record<AimTag['kind'], string> = {
    // An assisted move gets harder by taking help off; reps alone have no weight to go up to
    weight: up > 0 ? `up ${up}` : up < 0 ? `${-up} less help` : 'make it harder',
    reps: 'add reps',
    hold: 'as last time',
    ease: 'ease back in',
    reset: 'reset',
    start: 'to start',
  }
  return { kind, weight: fill?.weight != null ? `${fill.weight} ${unit}` : undefined, says: says[kind] }
}

export interface ExerciseAim {
  /** Last time's sets in a line, much as a done exercise reads in the workout: "64 kg × 9 · 8 · 7". */
  last?: string
  /** A machine done at another gym but never at this one (gyms.ts). */
  newHere?: boolean
  tag?: AimTag
}

/** Last time's sets as the workout's line for a finished exercise. */
function lastLine(block: BlockDraft): string | undefined {
  const sets = lastSetsOf(block)?.map((s, i) => emptySet({
    // Read, not edited: pounds to a tenth
    weight: numText(block.lastSets?.[i].weight && shownWeight(block.lastSets[i].weight, block.unit)),
    reps: numText(s.reps),
    duration: numText(s.duration),
    distanceKm: numText(s.distanceKm),
    kind: s.kind ?? undefined,
    done: true,
  }))
  return sets?.length ? blockLine({ ...block, sets }, ' · ') : undefined
}

/**
 * Each exercise's last time and aim, in the routine's order (undefined for one that's gone), and the
 * gym they're for when there are two. An aim is the tip as it will read once everything before it in
 * the routine is done. With the tips off (Settings → Workouts) there are only the last times.
 */
export async function routineAims(routine: Pick<Routine, 'uuid' | 'exercises'>, isTemplate: boolean): Promise<{ gym?: string; aims: (ExerciseAim | undefined)[] }> {
  const [settings, gym, ranks] = await Promise.all([db.settings.get(1), startingGym(isTemplate ? undefined : routine.uuid), computeRanks()])
  const blocks = await routineBlocks(routine.exercises, gym)
  const context = ranks.sex && ranks.bodyKg ? { sex: ranks.sex, bodyKg: ranks.bodyKg } : null
  const aims = blocks.map((block, i): ExerciseAim | undefined => {
    if (!block) return undefined
    const before = blocks.slice(0, i).flatMap(b => (b ? [{ ...b, sets: b.sets.map(s => ({ ...s, done: true })) }] : []))
    const tip = settings?.workoutTips !== false ? blockTip(block, orderEffect([...before, block], before.length), { context, lifts: ranks.lifts }) : null
    return { last: lastLine(block), newHere: !!block.elsewhere, tag: tip ? aimTag(tip, block.unit) : undefined }
  })
  return { gym: gym && gymName(gymsOf(settings), gym), aims }
}
