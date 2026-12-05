import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { parseISO, startOfDay } from 'date-fns'
import { db } from '@/db'
import type { Routine, WorkoutSet } from '@/types'
import type { RoutineTemplate } from '@/data/routineTemplates'
import { requestSync } from '@/lib/sync'
import { isAndroidApp } from '@/lib/native'
import { today } from '@/lib/date'
import { updateStreak } from '@/lib/streak'
import { grantXp, XP } from '@/lib/xp'
import { evaluateAchievements } from '@/lib/achievementEval'
import { announceAchievements } from '@/features/gamification/announce'
import { afterStage, holdStage } from '@/features/gamification/celebration'
import { estimateWorkoutKcal, liftMetFor, liftMetFromHeartRate, setModeFor } from '@/lib/workoutMath'
import { rpeFor } from '@/lib/cardio'
import { findRankUps, rankUpXp, type RankUp } from '@/features/ranks/computeRanks'
import { playsIntro } from '@/features/ranks/useRankUpIntro'
import { useWorkoutStore } from '../store'
import { cardioSet, emptySet, parsePositive, type BlockDraft, type SetDraft } from '../types'
import { durationOf, weightKg, weightText } from '../units'
import { liftRpe } from '../effort'
import { CARRY_ON_CREDIT, lastMain } from '../setKinds'
import { blockHistory, findNewBests, readWorkoutAhead, type NewBest } from './useWorkoutHistory'
import { showsPlateaus, workoutPlateaus, type LiftPlateau } from '../plateau'
import { gymKey, startingGym } from '../gyms'

export interface FinishOptions {
  durationMin: number
  avgHeartRate?: number
  notes?: string
  /** The day it was done (YYYY-MM-DD), when that isn't today. */
  date?: string
}

/** Passed to the summary screen via router state right after finishing. */
export interface FinishResult {
  celebrate: true
  xp: number
  newBests: NewBest[]
  rankUps: RankUp[]
  /** Lifts that plateaued with this workout (unset on summaries from before it existed). */
  plateaus?: LiftPlateau[]
}

const num = parsePositive

/** XP for cardio: 1 per minute, capped per entry (sets earn XP.PER_SET). */
const CARDIO_XP_CAP = 120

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

export function useActiveWorkout() {
  const navigate = useNavigate()

  function guardExistingDraft(): boolean {
    const draft = useWorkoutStore.getState().draft
    if (!draft) return false
    if (draft.editing) toast('You’re editing a workout', { description: 'Save or discard the changes before starting another.' })
    else toast('You have a workout in progress', { description: 'Finish or discard it before starting another.' })
    navigate('/workouts/active')
    return true
  }

  async function startFromRoutine(routine: Routine | RoutineTemplate, isTemplate = false): Promise<void> {
    if (guardExistingDraft()) return
    const [exercises, gym] = await Promise.all([
      db.exercises.bulkGet(routine.exercises.map(e => e.exerciseId)),
      startingGym(isTemplate ? undefined : routine.uuid),
    ])
    // All of them at once: one after the other, a seven-exercise routine waited seven times to open
    const histories = await Promise.all(exercises.map(e => (e ? blockHistory(e.uuid, gymKey({ gym })) : undefined)))
    const blocks: BlockDraft[] = []
    for (const [i, re] of routine.exercises.entries()) {
      const exercise = exercises[i]
      const history = histories[i]
      if (!exercise || !history) continue
      const { lastSets, trend, best, unit, lastPreload, recovery, transfer, elsewhere } = history
      const base = { exercise, lastSets, unit }
      const cardio = setModeFor(exercise) === 'cardio'
      blocks.push({
        exercise,
        // Only the first card open: a six-exercise workout was a few thousand pixels of cards not reached yet
        collapsed: blocks.length > 0,
        restSec: cardio ? 0 : re.restSec,
        targetReps: re.reps,
        lastSets,
        trend,
        best,
        unit,
        lastPreload,
        recovery,
        transfer,
        elsewhere,
        routineNote: re.note,
        sets: cardio
          ? [prefillCardio(base, Math.max(1, re.sets) * re.reps)]
          : Array.from({ length: Math.max(1, re.sets) }, (_, j) => prefillSet(base, j, re.reps)),
      })
    }
    useWorkoutStore.getState().start({
      startedAt: Date.now(),
      name: routine.name,
      routineId: isTemplate ? undefined : routine.uuid,
      category: routine.category,
      notes: '',
      blocks,
      gym,
    })
    navigate('/workouts/active')
  }

  async function startEmpty(): Promise<void> {
    if (guardExistingDraft()) return
    const gym = await startingGym()
    useWorkoutStore.getState().start({ startedAt: Date.now(), name: 'Workout', notes: '', blocks: [], gym })
    navigate('/workouts/active')
  }

  /** Save the draft's completed sets as a workout and open the summary. */
  async function finish(opts: FinishOptions): Promise<void> {
    const { draft, finished } = useWorkoutStore.getState()
    if (!draft || finished) return // already saved, and on its way to the summary

    const now = Date.now()
    const workoutUuid = crypto.randomUUID()
    // Written down after the fact: it goes in the history on its own day, at the hour it was entered
    const day = opts.date ?? today()
    const startedAt = day === today() ? draft.startedAt : parseISO(day).getTime() + (draft.startedAt - startOfDay(draft.startedAt).getTime())
    const cardioIds = new Set(draft.blocks.filter(b => setModeFor(b.exercise) === 'cardio').map(b => b.exercise.uuid))
    const sets: WorkoutSet[] = draft.blocks.flatMap((block, bi) => {
      const done = block.sets.filter(s => s.done)
      const last = lastMain(done)
      return done.map((s, si) => ({
        uuid: s.uuid,
        workoutId: workoutUuid,
        exerciseId: block.exercise.uuid,
        setIndex: bi * 100 + si,
        reps: num(s.reps),
        weight: weightKg(s.weight, block.unit),
        duration: durationOf(s.duration, block),
        distanceKm: num(s.distanceKm),
        // Cardio's effort; a lift's failure marks, and its "reps left" on its last set (effort.ts)
        rpe: cardioIds.has(block.exercise.uuid) ? rpeFor(s.intensity ?? 'moderate') : liftRpe(s, si === last, block.effort),
        kind: s.kind,
        updatedAt: now,
        syncPending: true,
      }))
    })

    const latestWeight = await db.bodyMetrics.orderBy('date').last()
    const cardioSets = sets.filter(s => cardioIds.has(s.exerciseId))
    const kcalEst = estimateWorkoutKcal({
      durationMin: opts.durationMin,
      bodyKg: latestWeight?.weightKg,
      liftMet: opts.avgHeartRate ? liftMetFromHeartRate(opts.avgHeartRate) : liftMetFor(draft.category, draft.blocks.map(b => b.exercise)),
      cardio: cardioSets,
    })

    await db.transaction('rw', db.workouts, db.workoutSets, async () => {
      await db.workouts.add({
        uuid: workoutUuid,
        date: day,
        name: draft.name.trim() || 'Workout',
        routineId: draft.routineId,
        notes: opts.notes?.trim() ?? draft.notes,
        durationMin: opts.durationMin,
        startedAt,
        createdAt: startedAt,
        avgHeartRate: opts.avgHeartRate,
        kcalEst,
        gym: draft.gym,
        updatedAt: now,
        syncPending: true,
      })
      if (sets.length > 0) await db.workoutSets.bulkAdd(sets)
    })
    // Android app: the watch's heart rate for it, from Health Connect, now or once it arrives
    if (isAndroidApp() && day === today() && !opts.avgHeartRate) {
      void import('@/features/health/workoutHeartRate')
        .then(m => m.awaitHeartRate(workoutUuid, draft.startedAt, now))
        .catch(err => console.warn('[heart rate] failed:', err))
    }

    // Saved. What follows is extras: it must never keep the logger up with a workout already
    // saved (a second Finish would save it twice), so a failure there still ends on the summary.
    let result: FinishResult = { celebrate: true, xp: 0, newBests: [], rankUps: [] }
    try {
      const saved = await readWorkoutAhead(workoutUuid)
      const newBests = saved ? await findNewBests(saved) : []
      const rankUps = saved ? await findRankUps(saved) : []
      // Lifts that plateaued with it, for the summary: a failed read costs only those
      const plateaus = saved ? await showsPlateaus(today()).then(on => (on ? workoutPlateaus(saved) : [])).catch(() => []) : []
      // The summary opens with the rank-up sequence: the toasts below wait for it (or 5 s, if it never opens)
      if (playsIntro(rankUps)) holdStage(5000)

      if (day === today()) await updateStreak() // a day that has passed can't be added to the streak
      const cardioXp = cardioSets.reduce((sum, s) => sum + Math.min(CARDIO_XP_CAP, Math.round((s.duration ?? 0) * XP.PER_CARDIO_MIN)), 0)
      // A drop set, rest-pause or partials row is half a set (setKinds.ts)
      const setXp = Math.round(sets.reduce((n, s) => n + (cardioIds.has(s.exerciseId) ? 0 : s.kind ? CARRY_ON_CREDIT : 1), 0) * XP.PER_SET)
      const xp = XP.WORKOUT + setXp + cardioXp + newBests.length * XP.NEW_BEST + rankUpXp(rankUps)
      const xpResult = await grantXp(xp)
      const achievements = await evaluateAchievements()
      requestSync()

      if (xpResult?.leveledUp) afterStage(() => toast.success(`Level up! You're now level ${xpResult.newLevel}`, { icon: '⭐' }))
      await announceAchievements(achievements)
      result = { celebrate: true, xp, newBests, rankUps, plateaus }
    } catch (err) {
      console.warn('[finish] after saving:', err)
    }

    // Only now, with everything worked out: the logger (its dialog saying "Saving…") stays up until
    // the summary has taken its place, and the draft goes then (dropFinished). Cleared earlier, it
    // sent you to Workouts for those seconds, and later left an empty frame between the two.
    useWorkoutStore.setState({ finished: true })
    navigate(`/workouts/summary/${workoutUuid}`, { replace: true, state: result })
  }

  return { startFromRoutine, startEmpty, finish }
}
