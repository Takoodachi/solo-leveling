import { useEffect, useLayoutEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useEnterAnimation } from '@/hooks/useEnterAnimation'
import { dropFinished, useWorkoutStore } from '@/features/workouts/store'
import { useActiveWorkout } from '@/features/workouts/hooks/useActiveWorkout'
import { useEditWorkout } from '@/features/workouts/hooks/useEditWorkout'
import { useRestTimer, requestNotificationPermission } from '@/features/workouts/hooks/useRestTimer'
import { useWakeLock } from '@/features/workouts/hooks/useWakeLock'
import { blockHistory } from '@/features/workouts/hooks/useWorkoutHistory'
import StretchSession from '@/features/workouts/components/StretchSession'
import { parsePositive } from '@/features/workouts/types'
import { replacementBlock } from '@/features/workouts/replaceExercise'
import { setModeFor } from '@/lib/workoutMath'
import ExercisePickerSheet from '@/features/workouts/components/ExercisePickerSheet'
import WorkoutInfoSheet from '@/features/workouts/components/WorkoutInfoSheet'
import FinishWorkoutDialog from '@/features/workouts/components/FinishWorkoutDialog'
import DiscardWorkoutDialog from '@/features/workouts/components/DiscardWorkoutDialog'
import CustomizeWorkoutSheet from '@/features/workouts/components/CustomizeWorkoutSheet'
import ClassicScreen from '@/features/workouts/components/ClassicScreen'
import SpotlightScreen from '@/features/workouts/components/SpotlightScreen'
import type { WorkoutScreenProps } from '@/features/workouts/workoutScreen'
import { useSettings, DEFAULT_REST_SECONDS } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { useLook } from '@/features/settings/look'
import { restAfterSet } from '@/features/workouts/autoRest'
import type { BlockDraft } from '@/features/workouts/types'
import { useRanks } from '@/features/ranks/useRanks'
import { gymKey, gymsOf, rankedGym, splitsByGym } from '@/features/workouts/gyms'
import type { Exercise } from '@/types'

/** The workout in progress (or a past one being corrected): its logic and dialogs. What's on screen is SpotlightScreen's, or ClassicScreen's. */
export default function ActiveWorkoutPage() {
  const enter = useEnterAnimation()
  const navigate = useNavigate()
  const { draft, restored, addBlock, replaceBlock, discard, markAllFilledDone } = useWorkoutStore()
  const { finish } = useActiveWorkout()
  const { saveEdits, cancelEditing } = useEditWorkout()
  const { settings } = useSettings()
  const editing = draft?.editing
  const rest = useRestTimer()
  const look = useLook(l => l.workout)
  const [pickerOpen, setPickerOpen] = useState(false)
  // The card whose exercise is being swapped for another (the picker is open for it)
  const [replacing, setReplacing] = useState<{ idx: number; exercise: Exercise } | null>(null)
  const [finishOpen, setFinishOpen] = useState(false)
  // When Finish was last pressed: the session's length is read then, not kept ticking up here
  const [finishAt, setFinishAt] = useState(0)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [customizeOpen, setCustomizeOpen] = useState(false)
  const [info, setInfo] = useState<Exercise | null>(null)
  const ranks = useRanks()

  // Keep the screen on for the whole session.
  useWakeLock(!!draft && !editing)
  // This screen has a look of its own (index.css, data-workout). On <html>: its sheets and dialogs are drawn outside it
  useLayoutEffect(() => {
    document.documentElement.dataset.workout = ''
    return () => { delete document.documentElement.dataset.workout }
  }, [])
  // Finished (saved, or an edit called off): the draft stays until this screen is gone, so it
  // never draws an empty frame on its way out
  useEffect(() => () => dropFinished(), [])

  if (!restored) return null
  if (!draft) return <Navigate to="/workouts" replace />

  const defaultRest = settings?.defaultRestSeconds ?? DEFAULT_REST_SECONDS
  // Nothing but stretches: a guided player, one hold at a time, in place of the cards (not while correcting one)
  const guided = !editing && draft.blocks.length > 0 && draft.blocks.every(b => setModeFor(b.exercise) === 'stretch')
  const allSets = draft.blocks.flatMap(b => b.sets)
  const doneSets = allSets.filter(s => s.done).length
  const elapsedMin = Math.max(0, Math.round((finishAt - draft.startedAt) / 60_000))
  // A run logged after the fact can be longer than the session timer: default the duration to at least that.
  const cardioMin = Math.round(draft.blocks
    .filter(b => setModeFor(b.exercise) === 'cardio')
    .flatMap(b => b.sets.filter(s => s.done))
    .reduce((sum, s) => sum + (parsePositive(s.duration) ?? 0), 0))
  const rankOf = new Map(ranks?.lifts.map(l => [l.exerciseId, l.rank]))
  const rankContext = ranks?.sex && ranks.bodyKg ? { sex: ranks.sex, bodyKg: ranks.bodyKg } : null

  // Machines are ranked at one gym only (gyms.ts)
  const ranksHere = (exercise: Exercise) => !splitsByGym(exercise) || gymKey(draft) === rankedGym(gymsOf(settings))

  async function handleAddExercise(exercise: Exercise) {
    addBlock(exercise, { restSec: defaultRest, ...(await blockHistory(exercise.uuid, gymKey(draft))) })
  }

  // The new exercise takes the old one's place; sets already ticked stay logged under the old one
  async function handleReplace(exercise: Exercise) {
    if (!replacing || replacing.exercise.uuid === exercise.uuid) return
    const { idx } = replacing
    const history = await blockHistory(exercise.uuid, gymKey(draft))
    const old = useWorkoutStore.getState().draft?.blocks[idx]
    if (!old || old.exercise.uuid !== replacing.exercise.uuid) return
    const undo = replaceBlock(idx, replacementBlock(old, exercise, history))
    if (!undo) return
    const kept = old.sets.filter(s => s.done).length
    toast(`${exercise.name} instead of ${old.exercise.name}`, {
      description: kept > 0 ? `Your ${kept} logged ${kept === 1 ? 'set' : 'sets'} of ${old.exercise.name} ${kept === 1 ? 'stays' : 'stay'}.` : undefined,
      duration: 7000,
      action: { label: 'Undo', onClick: undo },
    })
  }

  function handleSetDone(block: BlockDraft, setIdx: number) {
    const pick = editing ? null : restAfterSet(block, setIdx, defaultRest, extraOn('autoRest', settings?.extras))
    if (!pick) return
    requestNotificationPermission() // inside the tap, as iOS requires
    rest.start(pick.seconds, pick.why)
  }

  function openFinish() {
    setFinishAt(Date.now())
    setFinishOpen(true)
  }

  function handleDiscard() {
    rest.stop()
    if (editing) {
      void cancelEditing()
      return
    }
    discard()
    navigate('/workouts', { replace: true })
  }

  const screen: WorkoutScreenProps = {
    draft,
    doneSets,
    totalSets: allSets.length,
    rest,
    cardFor: (block, idx) => ({
      block,
      blockIdx: idx,
      isFirst: idx === 0,
      isLast: idx === draft.blocks.length - 1,
      onShowInfo: () => setInfo(block.exercise),
      onReplace: editing ? undefined : () => setReplacing({ idx, exercise: block.exercise }),
    }),
    liftFor: block => ({ onSetDone: handleSetDone, liftRank: rankOf.get(block.exercise.uuid), rankContext, lifts: ranks?.lifts, ranked: ranksHere(block.exercise) }),
    cardio: { bodyKg: ranks?.bodyKg ?? undefined, runRank: ranks?.running?.rank, sex: ranks?.status === 'ready' ? ranks.sex ?? undefined : undefined },
    stretches: guided && <StretchSession onShowInfo={setInfo} onFinish={openFinish} />,
    onClose: () => setDiscardOpen(true),
    onAdd: () => setPickerOpen(true),
    onFinish: openFinish,
    onCustomize: () => setCustomizeOpen(true),
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-page pl-safe pr-safe">
      <div className={cn('relative', enter)}>
        {look === 'classic' || editing ? <ClassicScreen {...screen} /> : <SpotlightScreen {...screen} />}

        <ExercisePickerSheet open={pickerOpen} onOpenChange={setPickerOpen} onSelect={e => void handleAddExercise(e)} />
        <ExercisePickerSheet
          open={!!replacing}
          onOpenChange={open => !open && setReplacing(null)}
          onSelect={e => void handleReplace(e)}
          title={replacing ? `Replace ${replacing.exercise.name}` : 'Replace exercise'}
          initialCategory={replacing?.exercise.category}
        />
        <WorkoutInfoSheet exercise={info} onClose={() => setInfo(null)} />
        <CustomizeWorkoutSheet open={customizeOpen} onOpenChange={setCustomizeOpen} />

        <FinishWorkoutDialog
          open={finishOpen}
          onOpenChange={setFinishOpen}
          elapsedMin={editing ? editing.durationMin : Math.max(elapsedMin, cardioMin)}
          doneSets={doneSets}
          totalSets={allSets.length}
          onMarkAllDone={markAllFilledDone}
          editing={editing && { avgHeartRate: editing.avgHeartRate, notes: draft.notes }}
          onFinish={async opts => {
            rest.stop()
            await (editing ? saveEdits(opts) : finish(opts))
          }}
        />

        <DiscardWorkoutDialog open={discardOpen} onOpenChange={setDiscardOpen} editing={!!editing} onDiscard={handleDiscard} />
      </div>
    </div>
  )
}
