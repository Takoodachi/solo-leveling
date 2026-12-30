import { format, parseISO } from 'date-fns'
import { Pencil, Plus, SlidersHorizontal, Timer, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { setModeFor } from '@/lib/workoutMath'
import { cn } from '@/lib/utils'
import { useWorkoutStore } from '../store'
import { useHoldToMove } from '../hooks/useHoldToMove'
import { useMusicKeys } from '../music'
import { useWorkoutLayout } from '../workoutLayout'
import type { WorkoutScreenProps } from '../workoutScreen'
import CardioLogCard from './CardioLogCard'
import EmptyWorkout from './EmptyWorkout'
import ExerciseLogCard from './ExerciseLogCard'
import GymPill from './GymPill'
import MusicButton from './MusicButton'
import MusicControls from './MusicControls'
import RestBanner from './RestBanner'
import SessionClock from './SessionClock'

/**
 * The workout screen from before December 2026, kept as a choice at the owner's request: a card per
 * exercise, folding on its own, with every set a row of a table. A past workout is always corrected
 * here, since all its numbers can be changed in place.
 */
export default function ClassicScreen({ draft, doneSets, totalSets, rest, cardFor, liftFor, cardio, stretches, onClose, onAdd, onFinish, onCustomize }: WorkoutScreenProps) {
  const { rename, moveBlock } = useWorkoutStore()
  // Hold an exercise's name to carry its card to another place in the workout
  const { attach, handle, style, from } = useHoldToMove(moveBlock)
  const layout = useWorkoutLayout()
  const keys = useMusicKeys()
  const { editing } = draft
  const banner = { endAt: rest.endAt, totalSeconds: rest.totalSeconds, why: rest.why, onAdjust: rest.addSeconds, onSkip: rest.stop }

  return (
    <>
      {/* Header (its own safe-area padding keeps it clear of the status bar while stuck) */}
      <div className="sticky top-0 z-30 bg-background/90 pt-safe backdrop-blur-xl">
        <div className="mx-auto flex max-w-md items-center gap-2 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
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
            <p className="flex items-center gap-1.5 whitespace-nowrap text-xs text-muted-foreground">
              {editing ? (
                <>
                  <Pencil size={12} className="shrink-0 text-primary" />
                  <span>Editing · {format(parseISO(editing.date), 'EEE d MMM')}</span>
                </>
              ) : (
                <>
                  <Timer size={12} className="shrink-0 text-primary" />
                  <SessionClock startedAt={draft.startedAt} />
                </>
              )}
              {!editing && <span aria-label={`${doneSets} of ${totalSets} sets done`} className="max-[379px]:hidden">· {doneSets}/{totalSets}</span>}
              <GymPill />
            </p>
          </div>
          {/* With its controls on screen, the app's name there opens it */}
          {!editing && !keys && <MusicButton />}
          <Button size="sm" onClick={onFinish} disabled={draft.blocks.length === 0}>
            {editing ? 'Save' : 'Finish'}
          </Button>
        </div>
        {!editing && layout.music === 'top' && <MusicControls />}
        {/* How far through the workout: sets ticked of all the sets in it */}
        <div className="h-0.5 bg-foreground/5" role="progressbar" aria-label="Sets done" aria-valuenow={doneSets} aria-valuemin={0} aria-valuemax={totalSets}>
          <div className="h-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }} />
        </div>
        {/* The rest timer at the top hangs under the header, over the cards, so nothing below it moves */}
        {layout.rest === 'top' && (
          <div className="pointer-events-none absolute inset-x-0 top-full px-3 pt-2">
            <RestBanner edge="top" {...banner} />
          </div>
        )}
      </div>

      <div
        className={cn(
          'mx-auto flex max-w-md flex-col gap-3 px-4 pt-4',
          !editing && layout.music === 'bottom' ? 'pb-[calc(env(safe-area-inset-bottom)+12rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+8rem)]',
        )}
      >
        {draft.blocks.length === 0 && <EmptyWorkout />}
        {stretches || (draft.blocks.length > 0 && (
          <div ref={attach} className="relative flex flex-col gap-3">
            {draft.blocks.map((block, idx) => {
              // While one card is in the air they all fold to their headers, so the workout fits the screen
              const card = { ...cardFor(block, idx), folded: from != null, hold: handle(idx) }
              return (
                <div
                  key={`${block.exercise.uuid}-${idx}`}
                  style={style(idx)}
                  // The scroll margins keep a card that has just landed clear of the header and the rest timer
                  className={cn('scroll-mb-28 scroll-mt-24 rounded-3xl', from === idx && 'wallpaper-solid bg-card shadow-2xl ring-2 ring-primary/60')}
                >
                  {setModeFor(block.exercise) === 'cardio' ? <CardioLogCard {...card} {...cardio} /> : <ExerciseLogCard {...card} {...liftFor(block)} />}
                </div>
              )
            })}
          </div>
        ))}

        <Button variant="secondary" size="lg" className="gap-2" onClick={onAdd}>
          <Plus size={18} />
          Add exercise
        </Button>
        {!editing && (
          <button type="button" onClick={onCustomize} className="mx-auto flex h-11 items-center gap-2 px-4 text-sm text-muted-foreground">
            <SlidersHorizontal size={15} /> Customize this screen
          </button>
        )}
      </div>

      {/* What floats at the bottom: the rest timer over the music bar, whichever of them is put there */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
        {layout.rest === 'bottom' && <RestBanner edge="bottom" {...banner} />}
        {!editing && layout.music === 'bottom' && <MusicControls floating />}
      </div>
    </>
  )
}
