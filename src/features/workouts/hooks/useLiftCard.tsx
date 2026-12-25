import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { WeightUnit } from '@/types'
import { est1RM, setModeFor } from '@/lib/workoutMath'
import { buzz, tap } from '@/lib/haptics'
import { chime, unlockSound } from '@/lib/sound'
import type { RankInfo } from '@/features/ranks/tiers'
import { liveRank, rankUpFromSet, type RankContext } from '@/features/ranks/liveRank'
import RankBadge from '@/features/ranks/components/RankBadge'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { showsPart, useLook } from '@/features/settings/look'
import { useWorkoutStore } from '../store'
import type { BlockDraft } from '../types'
import type { BlockCardProps } from '../components/BlockCard'
import type { SetRowMode } from '../setColumns'
import { lastMain } from '../setKinds'
import { applyFill, suggestProgress } from '../progression'
import { orderEffect } from '../fatigue'
import { suggestStart, type RankedLift } from '../startWeight'
import { EFFORTS, type Effort } from '../effort'
import { autoRest, restForFailure } from '../autoRest'
import { prPace } from '../prPace'
import { DEFAULT_HOLD_SECONDS, lastSetsOf, setsInKg } from '../units'
import { restEndsAt, stopRest } from './useRestTimer'
import { saveExerciseUnit } from './useExerciseNote'
import { useSetOptions } from './useSetOptions'

/** When a hold of `seconds` starting now ends: read when ▶ is pressed, never while the card is drawn. */
const holdEndsAt = (seconds: number) => Date.now() + seconds * 1000

export interface LiftCardProps extends BlockCardProps {
  /** A set was ticked: the screen starts its rest (autoRest.ts). */
  onSetDone: (block: BlockDraft, setIdx: number) => void
  /** Best rank so far on this lift (from history), if it's a ranked lift. */
  liftRank?: RankInfo
  rankContext: RankContext | null
  /** Every ranked lift of the lifter's: a lift never logged takes its first weight from them (startWeight.ts). */
  lifts?: RankedLift[]
  /** False for a machine at a gym whose machines don't count for ranks (gyms.ts): no live rank or rank-up. */
  ranked?: boolean
}

/**
 * Everything a lift's card in the logger knows and does, whichever screen draws it: the new one
 * (SpotLiftCard) or Classic (ExerciseLogCard). Cardio blocks have CardioLogCard; here it's
 * weight × reps, timed sets or a stretch's holds.
 */
export function useLiftCard({ block, blockIdx, onSetDone, liftRank, rankContext, lifts, ranked = true }: LiftCardProps) {
  const { updateSet, toggleDone, foldWhenDone, fillSets, setUnit, setEffort, draft } = useWorkoutStore()
  const { settings } = useSettings()
  const look = useLook()
  const setMode = setModeFor(block.exercise)
  const mode: SetRowMode = setMode === 'time' || setMode === 'stretch' ? setMode : 'load'
  // A stretch's hold counting down on one of its sets (by id, so a set moved meanwhile keeps it)
  const [holding, setHolding] = useState<{ setId: string; endAt: number; total: number } | null>(null)
  const done = block.sets.filter(s => s.done).length
  // The fields hold the block's unit; ranks only know kg, and last time's sets are stored in it
  const kgSets = setsInKg(block.sets, block.unit)
  const lastSets = lastSetsOf(block)
  // Drop sets, rest-pause and partials never count toward a rank or a best (setKinds.ts)
  const rankCtx = ranked ? rankContext : null
  const rank = rankCtx ? liveRank(block.exercise.uuid, kgSets.filter(s => s.done && !s.kind), liftRank, rankCtx) : ranked ? liftRank : undefined
  // Auto rest (Settings → Extras): the rest is picked from the movement and the set, not the routine's time
  const auto = extraOn('autoRest', settings?.extras)
  const autoPick = auto ? autoRest(block.exercise) : null
  // Tap a set's number: failure, a drop set, rest-pause or partials after it, or out (useSetOptions)
  const { numbers, menu, openMenu, carryOn } = useSetOptions(block, blockIdx, mode === 'load', auto)
  // "None" left is the last set's failure mark (an answer from before marks is the block's own)
  const lastSetFailed = !!block.sets[lastMain(block.sets)]?.failure
  const effort = lastSetFailed ? 'hard' : block.effort
  // No "what to try today" while correcting a workout that's already happened, or with tips switched off
  const live = !draft?.editing
  const tips = live && settings?.workoutTips !== false
  const hint = !tips
    ? null
    : (suggestProgress({ ...block, restSec: autoPick?.seconds ?? block.restSec, bodyKg: rankContext?.bodyKg, order: draft ? orderEffect(draft.blocks, blockIdx) : undefined })
      // Never logged: a first weight from the lifter's related lifts, until the first set is in
      ?? (!block.lastSets?.length && rankContext && lifts && done === 0 ? suggestStart({ ...block, ...rankContext, lifts }) : null))
  // Its last set was the latest ticked: ask how many reps that left (not while correcting a past workout)
  const asksEffort = live && draft?.justDone === block.exercise.uuid && mode === 'load' && done === block.sets.length
  const effortTag = EFFORTS.find(e => e.value === effort)?.tag
  const fill = hint?.fill
  const fillChanges = !!fill && applyFill(block.sets, fill).some((s, i) => s !== block.sets[i])

  // Aims that a short set brought down go into the sets still to do by themselves, so the tip, the
  // field, the PR line, the lock screen and the watch all name the same reps. Not over one put in by hand
  const reaim = hint?.reaim ? fill : undefined
  const behind = !!reaim && applyFill(block.sets, reaim, true).some((s, i) => s !== block.sets[i])
  useEffect(() => {
    if (behind && reaim) fillSets(blockIdx, reaim, true)
  })

  // The live PR line under an ordinary set still to do: the reps at its weight for a new best or the next division (prPace.ts)
  const wantsPace = live && mode === 'load' && (look.workout === 'classic' ? tips : showsPart(look, 'pace'))
  const paceFor = (setIdx: number): string | null => {
    const set = block.sets[setIdx]
    if (!wantsPace || !set || set.done || set.kind) return null
    return prPace({
      exerciseId: block.exercise.uuid,
      kg: Number(kgSets[setIdx].weight) || 0,
      planned: Number(set.reps) || block.lastSets?.[setIdx]?.reps || block.targetReps,
      best: kgSets.reduce((best, s) => (s.done && !s.kind ? Math.max(best, est1RM(Number(s.weight) || 0, Number(s.reps) || 0)) : best), block.best ?? 0),
      rank,
      ctx: rankCtx,
      assisted: /assisted/i.test(block.exercise.name),
    })
  }

  function handleToggle(setIdx: number) {
    if (holding && block.sets[setIdx]?.uuid === holding.setId) setHolding(null) // ticked by hand: that hold is over
    if (!toggleDone(blockIdx, setIdx)) return
    tap()
    onSetDone(block, setIdx)
    announceRankUp(setIdx)
    foldWhenDone(blockIdx) // the last one: the card gets out of the way of the next exercise
  }

  // A stretch's hold: ▶ counts the set's seconds down and ticks it at the end, so nothing has to be
  // watched or touched mid-stretch. Stopping it logs nothing.
  function toggleHold(setIdx: number) {
    const set = block.sets[setIdx]
    if (holding?.setId === set.uuid) return setHolding(null)
    let seconds = Number(set.duration)
    if (!(seconds > 0)) {
      seconds = DEFAULT_HOLD_SECONDS
      updateSet(blockIdx, setIdx, 'duration', String(seconds))
    }
    if (restEndsAt()) stopRest() // in place for the next hold: the rest is over
    tap()
    unlockSound() // from this tap, so the end of the hold can be heard
    setHolding({ setId: set.uuid, endAt: holdEndsAt(seconds), total: seconds })
  }

  // "None" left is a set to failure: Auto rest adds its 30 s to the rest running (and takes them back with it).
  // Not after a drop set or the like, whose rest is already the one after failure (autoRest.ts)
  function pickEffort(answer: Effort) {
    setEffort(blockIdx, answer)
    const failure = answer === 'hard' && !lastSetFailed // the same answer again takes it back
    if (failure !== lastSetFailed && !block.sets.at(-1)?.kind) restForFailure(block.exercise, failure, auto)
  }

  function announceRankUp(setIdx: number) {
    if (!rankCtx || block.sets[setIdx]?.kind) return
    const others = kgSets.filter((s, i) => s.done && i !== setIdx && !s.kind)
    const up = rankUpFromSet(block.exercise.uuid, kgSets[setIdx], others, liftRank, rankCtx)
    if (!up) return
    toast(up.from ? `Rank up! ${up.to.label}` : `Ranked ${up.to.label}`, {
      description: up.from ? `${block.exercise.name} · was ${up.from.label}` : block.exercise.name,
      icon: <RankBadge tier={up.to.tier.key} size={28} />,
    })
  }

  function copyLast(setIdx: number) {
    const last = lastSets?.[setIdx]
    if (!last) return
    if (last.weight != null) updateSet(blockIdx, setIdx, 'weight', String(last.weight))
    if (last.reps != null) updateSet(blockIdx, setIdx, 'reps', String(last.reps))
    if (last.duration != null) updateSet(blockIdx, setIdx, 'duration', String(last.duration))
    if (last.distanceKm != null) updateSet(blockIdx, setIdx, 'distanceKm', String(last.distanceKm))
  }

  // The fields keep their weight (60 kg reads 132.28 lb); the choice is remembered for this exercise
  function changeUnit(unit: WeightUnit) {
    setUnit(blockIdx, unit)
    void saveExerciseUnit(block.exercise.uuid, unit)
  }

  // The hold's end: tick its set, as the ✓ would, and buzz. Set again after every draw, so it acts on the card as it is
  useEffect(() => {
    if (!holding) return
    const timer = setTimeout(() => {
      setHolding(null)
      // The set as it is now: ticked by hand meanwhile, or gone, and there's nothing to do
      const now = useWorkoutStore.getState().draft?.blocks[blockIdx]
      const setIdx = now?.exercise.uuid === block.exercise.uuid ? now.sets.findIndex(s => s.uuid === holding.setId) : -1
      if (setIdx < 0 || now?.sets[setIdx].done) return
      handleToggle(setIdx)
      buzz([200, 100, 200]) // after the tick's own tap, which a vibration would cut short
      chime() // for a phone out of sight while stretching
    }, Math.max(0, holding.endAt - Date.now()))
    return () => clearTimeout(timer)
  })

  return {
    mode, live, done, rank, lastSets, autoPick, hint, paceFor, holding, handleToggle, toggleHold, copyLast, changeUnit,
    /** Writes the tip's numbers in; undefined when they're there already. */
    useHint: fill && fillChanges ? () => fillSets(blockIdx, fill) : undefined,
    /** A set's number among the ordinary ones, its options sheet, and how to open it. */
    numbers, menu, openMenu,
    /** The question after the last set, while it's asked; its answer as a tag once it isn't. */
    effort: { asks: asksEffort, value: effort, tag: asksEffort ? undefined : effortTag, pick: pickEffort, carryOn: (kind: Parameters<typeof carryOn>[1]) => carryOn(lastMain(block.sets), kind) },
  }
}
