import type { ReactNode } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWorkoutStore } from '../store'
import type { WorkoutScreenProps } from '../workoutScreen'
import GymPill from './GymPill'
import SessionClock from './SessionClock'

const icon = 'flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-accent'

interface Props extends Pick<WorkoutScreenProps, 'draft' | 'doneSets' | 'totalSets' | 'onClose' | 'onCustomize' | 'onFinish'> {
  /** What hangs under it, over the cards (the rest timer, when it's put at the top). */
  children?: ReactNode
}

/** The new workout screen's header: the session in one line, and a piece per exercise, as wide as its sets, that fills as they're ticked. */
export default function SpotHeader({ draft, doneSets, totalSets, onClose, onCustomize, onFinish, children }: Props) {
  const rename = useWorkoutStore(s => s.rename)
  return (
    <div data-workout-header className="sticky top-0 z-30 bg-background/90 pt-safe backdrop-blur-xl">
      <div className="mx-auto flex max-w-md items-center gap-1 px-3 pb-2 pt-1.5">
        <button type="button" onClick={onClose} className={`${icon} text-muted-foreground`} aria-label="Discard workout"><X size={22} /></button>
        <div className="min-w-0 flex-1">
          <input
            value={draft.name}
            onChange={e => rename(e.target.value)}
            className="block w-full truncate bg-transparent font-heading text-lg font-bold leading-tight outline-none"
            aria-label="Workout name"
          />
          <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-sm text-muted-foreground">
            <SessionClock startedAt={draft.startedAt} />
            {/* A narrow phone keeps the gym's name instead: the bars below say how far along it is */}
            <span aria-label={`${doneSets} of ${totalSets} sets done`} className="max-[379px]:hidden">· {doneSets}/{totalSets}</span>
            <GymPill plain />
          </p>
        </div>
        <button type="button" onClick={onCustomize} className={icon} aria-label="Customize this screen"><SlidersHorizontal size={19} /></button>
        <Button size="sm" variant="secondary" onClick={onFinish} disabled={draft.blocks.length === 0}>Finish</Button>
      </div>
      {draft.blocks.length > 0 && (
        <div className="mx-auto flex max-w-md gap-1 px-4 pb-2.5" role="progressbar" aria-label="Sets done" aria-valuenow={doneSets} aria-valuemin={0} aria-valuemax={totalSets}>
          {draft.blocks.map((b, i) => (
            <span key={i} className="h-1.5 overflow-hidden rounded-full bg-foreground/15" style={{ flex: b.sets.length }}>
              <span className="block h-full rounded-full bg-primary transition-[width] duration-300 ease-out" style={{ width: `${(b.sets.filter(s => s.done).length / b.sets.length) * 100}%` }} />
            </span>
          ))}
        </div>
      )}
      {children && <div className="pointer-events-none absolute inset-x-0 top-full px-3 pt-2">{children}</div>}
    </div>
  )
}
