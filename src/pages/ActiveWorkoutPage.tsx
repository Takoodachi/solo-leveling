import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { Plus, X, Timer, Pencil } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useEnterAnimation } from '@/hooks/useEnterAnimation'
import { dropFinished, useWorkoutStore } from '@/features/workouts/store'
import { useActiveWorkout } from '@/features/workouts/hooks/useActiveWorkout'
import { useEditWorkout } from '@/features/workouts/hooks/useEditWorkout'
import { useRestTimer, requestNotificationPermission } from '@/features/workouts/hooks/useRestTimer'
import { useWakeLock } from '@/features/workouts/hooks/useWakeLock'
import { useElapsed } from '@/features/workouts/hooks/useElapsed'
import { useHoldToMove } from '@/features/workouts/hooks/useHoldToMove'
import { blockHistory } from '@/features/workouts/hooks/useWorkoutHistory'
import ExerciseLogCard from '@/features/workouts/components/ExerciseLogCard'
import CardioLogCard from '@/features/workouts/components/CardioLogCard'
import StretchSession from '@/features/workouts/components/StretchSession'
import { parsePositive } from '@/features/workouts/types'
import { replacementBlock } from '@/features/workouts/replaceExercise'
import { setModeFor } from '@/lib/workoutMath'
import ExercisePickerSheet from '@/features/workouts/components/ExercisePickerSheet'
import ExerciseInfoSheet from '@/features/workouts/components/ExerciseInfoSheet'
import RestBanner from '@/features/workouts/components/RestBanner'
import FinishWorkoutDialog from '@/features/workouts/components/FinishWorkoutDialog'
import MusicButton from '@/features/workouts/components/MusicButton'
import MusicControls from '@/features/workouts/components/MusicControls'
import { useWorkoutLayout } from '@/features/workouts/workoutLayout'
import DiscardWorkoutDialog from '@/features/workouts/components/DiscardWorkoutDialog'
import { useSettings, DEFAULT_REST_SECONDS } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { restAfterSet } from '@/features/workouts/autoRest'
import type { BlockDraft } from '@/features/workouts/types'
import { useRanks } from '@/features/ranks/useRanks'
import { gymKey, gymsOf, rankedGym, splitsByGym } from '@/features/workouts/gyms'
import GymPill from '@/features/workouts/components/GymPill'
import type { Exercise } from '@/types'

/** The session clock, on its own: its tick every second draws this again and not the whole workout. */
function SessionClock({ startedAt }: { startedAt: number }) {
  return <span className="tabular-nums">{useElapsed(startedAt).label}</span>
}

export default function ActiveWorkoutPage() {
  const enter = useEnterAnimation()
  const navigate = useNavigate()
  const { draft, restored, addBlock, replaceBlock, moveBlock, rename, discard, markAllFilledDone } = useWorkoutStore()
  // Hold an exercise's name to carry its card to another place in the workout
  const { attach, handle, style, from } = useHoldToMove(moveBlock)
  const { finish } = useActiveWorkout()
  const { saveEdits, cancelEditing } = useEditWorkout()
  const { settings } = useSettings()
  const editing = draft?.editing
  const rest = useRestTimer()
  const layout = useWorkoutLayout()
  const [pickerOpen, setPickerOpen] = useState(false)
  // The card whose exercise is being swapped for another (the picker is open for it)
  const [replacing, setReplacing] = useState<{ idx: number; exercise: Exercise } | null>(null)
  const [finishOpen, setFinishOpen] = useState(false)
  // When Finish was last pressed: the session's length is read then, not kept ticking up here
  const [finishAt, setFinishAt] = useState(0)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [info, setInfo] = useState<Exercise | null>(null)
  const ranks = useRanks()

  // Keep the screen on for the whole session.
  useWakeLock(!!draft && !editing)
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

  function handleDiscard() {
    rest.stop()
    if (editing) {
      void cancelEditing()
      return
    }
    discard()
    navigate('/workouts', { replace: true })
  }

  return (
    <div className="min-h-dvh overflow-x-clip bg-page pl-safe pr-safe">
      <div className={cn('relative', enter)}>
        {/* Header (its own safe-area padding keeps it clear of the status bar while stuck) */}
        <div className="sticky top-0 z-30 bg-background/90 pt-safe backdrop-blur-xl">
          <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-3">
            <button
              type="button"
              onClick={() => setDiscardOpen(true)}
              className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              aria-label={editing ? 'Discard changes' : 'Discard workout'}
            >
              <X size={22} />
            </button>
            <div className="min-w-0 flex-1">
              <input
                value={draft.name}
                onChange={e => rename(e.target.value)}
                className="w-full truncate bg-transparent font-heading text-lg font-bold outline-none"
                aria-label="Workout name"
              />
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                {editing ? (
                  <>
                    <Pencil size={12} className="text-primary" />
                    <span>Editing · {format(parseISO(editing.date), 'EEE d MMM')}</span>
                  </>
                ) : (
                  <>
                    <Timer size={12} className="text-primary" />
                    <SessionClock startedAt={draft.startedAt} />
                  </>
                )}
                <span>· {doneSets}/{allSets.length} sets</span>
                <GymPill />
              </p>
            </div>
            {!editing && <MusicButton />}
            <Button size="sm" onClick={() => { setFinishAt(Date.now()); setFinishOpen(true) }} disabled={draft.blocks.length === 0}>
              {editing ? 'Save' : 'Finish'}
            </Button>
          </div>
          {!editing && layout.music === 'top' && <MusicControls />}
          {/* How far through the workout: sets ticked of all the sets in it */}
          <div className="h-0.5 bg-foreground/5" role="progressbar" aria-label="Sets done" aria-valuenow={doneSets} aria-valuemin={0} aria-valuemax={allSets.length}>
            <div className="h-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${allSets.length ? (doneSets / allSets.length) * 100 : 0}%` }} />
          </div>
          {/* The rest timer at the top hangs under the header, over the cards, so nothing below it moves */}
          {layout.rest === 'top' && (
            <div className="pointer-events-none absolute inset-x-0 top-full px-3 pt-2">
              <RestBanner edge="top" endAt={rest.endAt} totalSeconds={rest.totalSeconds} why={rest.why} onAdjust={rest.addSeconds} onSkip={rest.stop} />
            </div>
          )}
        </div>

        <div
          className={cn(
            'mx-auto flex max-w-md flex-col gap-3 px-4 pt-4',
            !editing && layout.music === 'bottom' ? 'pb-[calc(env(safe-area-inset-bottom)+12rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+8rem)]',
          )}
        >
          {draft.blocks.length === 0 && (
            <div className="flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-12 text-center">
              <p className="font-semibold">Empty workout</p>
              <p className="text-sm text-muted-foreground">Add your first exercise to start logging sets.</p>
            </div>
          )}

          {guided ? (
            <StretchSession onShowInfo={setInfo} onFinish={() => { setFinishAt(Date.now()); setFinishOpen(true) }} />
          ) : draft.blocks.length > 0 && (
            <div ref={attach} className="relative flex flex-col gap-3">
              {draft.blocks.map((block, idx) => {
                const card = {
                  block,
                  // While one card is in the air they all fold to their headers, so the workout fits the screen
                  folded: from != null,
                  blockIdx: idx,
                  isFirst: idx === 0,
                  isLast: idx === draft.blocks.length - 1,
                  onShowInfo: () => setInfo(block.exercise),
                  onReplace: editing ? undefined : () => setReplacing({ idx, exercise: block.exercise }),
                  hold: handle(idx),
                }
                return (
                  <div
                    key={`${block.exercise.uuid}-${idx}`}
                    style={style(idx)}
                    // The scroll margins keep a card that has just landed clear of the header and the rest timer
                    className={cn('scroll-mb-28 scroll-mt-24 rounded-3xl', from === idx && 'wallpaper-solid bg-card shadow-2xl ring-2 ring-primary/60')}
                  >
                    {setModeFor(block.exercise) === 'cardio' ? (
                      <CardioLogCard
                        {...card}
                        bodyKg={ranks?.bodyKg ?? undefined}
                        runRank={ranks?.running?.rank}
                        sex={ranks?.status === 'ready' ? ranks.sex ?? undefined : undefined}
                      />
                    ) : (
                      <ExerciseLogCard {...card} onSetDone={handleSetDone} liftRank={rankOf.get(block.exercise.uuid)} rankContext={rankContext} lifts={ranks?.lifts} ranked={ranksHere(block.exercise)} />
                    )}
                  </div>
                )
              })}
            </div>
          )}

          <Button variant="secondary" size="lg" className="gap-2" onClick={() => setPickerOpen(true)}>
            <Plus size={18} />
            Add exercise
          </Button>
        </div>

        {/* What floats at the bottom: the rest timer over the music bar, whichever of them is put there */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          {layout.rest === 'bottom' && (
            <RestBanner edge="bottom" endAt={rest.endAt} totalSeconds={rest.totalSeconds} why={rest.why} onAdjust={rest.addSeconds} onSkip={rest.stop} />
          )}
          {!editing && layout.music === 'bottom' && <MusicControls floating />}
        </div>

        <ExercisePickerSheet open={pickerOpen} onOpenChange={setPickerOpen} onSelect={e => void handleAddExercise(e)} />
        <ExercisePickerSheet
          open={!!replacing}
          onOpenChange={open => !open && setReplacing(null)}
          onSelect={e => void handleReplace(e)}
          title={replacing ? `Replace ${replacing.exercise.name}` : 'Replace exercise'}
          initialCategory={replacing?.exercise.category}
        />
        <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />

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
