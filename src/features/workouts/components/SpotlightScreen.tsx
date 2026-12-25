import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useKeyboardUp } from '@/hooks/useKeyboardUp'
import { setModeFor } from '@/lib/workoutMath'
import { cn } from '@/lib/utils'
import { showsPart, useLook } from '@/features/settings/look'
import { useWorkoutStore } from '../store'
import { useHoldToMove } from '../hooks/useHoldToMove'
import { nextSet, openBlock } from '../spotlight'
import { useWorkoutLayout } from '../workoutLayout'
import type { WorkoutScreenProps } from '../workoutScreen'
import DockButton from './DockButton'
import EmptyWorkout from './EmptyWorkout'
import MusicControls from './MusicControls'
import RestBanner from './RestBanner'
import SpotCardioCard from './SpotCardioCard'
import SpotHeader from './SpotHeader'
import SpotLiftCard from './SpotLiftCard'
import WorkoutDock from './WorkoutDock'

/**
 * The new workout screen (December 2026, the owner's pick of three drawn layouts; spotlight.ts):
 * the workout as a list where only the set being done is big, and a dock under the thumb with the
 * rest, the music and the button that logs that set.
 */
export default function SpotlightScreen({ cardFor, liftFor, cardio, stretches, onAdd, ...head }: WorkoutScreenProps) {
  const { draft, rest, onFinish } = head
  const { moveBlock, openOnly } = useWorkoutStore()
  // Hold an exercise's name to carry it to another place in the workout
  const { attach, handle, style, from } = useHoldToMove(moveBlock)
  const look = useLook()
  const layout = useWorkoutLayout()
  const keyboard = useKeyboardUp()
  const [slot, setSlot] = useState<HTMLElement | null>(null)

  const openAt = openBlock(draft)
  const todo = nextSet(draft)
  const next = todo
    ? { label: draft.blocks[todo.blockIdx].exercise.name, go: () => openOnly(todo.blockIdx) }
    : { label: 'Finish workout', go: onFinish }
  const music = showsPart(look, 'music')

  return (
    <>
      <SpotHeader {...head}>
        {layout.rest === 'top' && <RestBanner edge="top" endAt={rest.endAt} totalSeconds={rest.totalSeconds} why={rest.why} onAdjust={rest.addSeconds} onSkip={rest.stop} />}
      </SpotHeader>

      <div className="mx-auto flex max-w-md flex-col gap-2 px-4 pb-[calc(env(safe-area-inset-bottom)+12.5rem)] pt-3">
        {draft.blocks.length === 0 && <EmptyWorkout />}
        {stretches || (draft.blocks.length > 0 && (
          <div ref={attach} className="relative flex flex-col gap-2">
            {draft.blocks.map((block, idx) => {
              const card = { ...cardFor(block, idx), folded: from != null, hold: handle(idx), open: idx === openAt, onOpen: () => openOnly(idx), slot, next }
              return (
                <div
                  key={`${block.exercise.uuid}-${idx}`}
                  style={style(idx)}
                  // The scroll margins keep a card that has just landed clear of the header and the dock
                  className={cn('scroll-mb-48 scroll-mt-28 rounded-3xl', from === idx && 'wallpaper-solid bg-card shadow-2xl ring-2 ring-primary/60')}
                >
                  {setModeFor(block.exercise) === 'cardio' ? <SpotCardioCard {...card} {...cardio} /> : <SpotLiftCard {...card} {...liftFor(block)} />}
                </div>
              )
            })}
          </div>
        ))}
        {draft.blocks.length > 0 && (
          <Button variant="secondary" size="lg" className="mt-1 gap-2" onClick={onAdd}>
            <Plus size={18} /> Add exercise
          </Button>
        )}
      </div>

      {stretches ? (
        // The guided player has its own buttons: only the music goes under it
        music && <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"><MusicControls floating /></div>
      ) : (
        <WorkoutDock rest={layout.rest === 'bottom' ? rest : null} music={music} small={keyboard} slotRef={setSlot} />
      )}
      {!stretches && openAt < 0 && (
        draft.blocks.length === 0
          ? <DockButton slot={slot} onClick={onAdd}>Add exercise</DockButton>
          : <DockButton slot={slot} onClick={next.go}>{next.label}</DockButton>
      )}
    </>
  )
}
