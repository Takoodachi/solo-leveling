import { Check, CornerDownRight } from 'lucide-react'
import type { WeightUnit } from '@/types'
import { cn } from '@/lib/utils'
import type { LastSet, SetDraft } from '../types'
import type { SetRowMode } from '../setColumns'
import { kindLabel } from '../setKinds'
import { setText } from '../spotlight'

interface Props {
  /** Its number among the exercise's ordinary sets; none on a drop set, rest-pause or partials row. */
  number?: number
  set: SetDraft
  mode: SetRowMode
  unit?: WeightUnit
  /** Last time's set at this place; left out where that isn't shown. */
  last?: LastSet
  onToggleDone: () => void
  /** Puts the spotlight on it: its numbers, big, to change or do now. */
  onPick: () => void
}

/** A set that isn't the one being done, on one line: ticked or still to come. */
export default function SpotSetLine({ number, set, mode, unit, last, onToggleDone, onPick }: Props) {
  const what = set.kind ? kindLabel(set.kind) : `Set ${number}`
  const text = setText(set, mode, unit)
  const before = last && setText(last, mode, unit)
  return (
    <div className="flex items-center gap-1 border-b border-foreground/[0.06]">
      <button
        type="button"
        onClick={onToggleDone}
        onPointerDown={e => e.stopPropagation()} // a slow tick is still a tick, not a hold on the row
        aria-pressed={set.done}
        aria-label={`${what}${set.failure ? ', to failure' : ''}: ${set.done ? 'mark not done' : 'mark done'}`}
        className="-ml-2.5 flex size-11 shrink-0 items-center justify-center"
      >
        <span className={cn('flex size-6 items-center justify-center rounded-full text-xs font-bold', set.done ? 'animate-pop bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground')}>
          {set.failure ? 'F' : set.done ? <Check size={14} strokeWidth={3.5} /> : set.kind ? <CornerDownRight size={13} strokeWidth={2.5} /> : number}
        </span>
      </button>
      <button type="button" onClick={onPick} aria-label={`${what}, ${text || 'empty'}: change`} className="flex h-11 min-w-0 flex-1 select-none items-center gap-3 text-left text-[0.9375rem]">
        <span className={cn('min-w-0 flex-1 truncate font-semibold tabular-nums', !set.done && 'text-muted-foreground')}>{text || '–'}</span>
        {(set.kind || before) && <span className="shrink-0 text-[0.8125rem] text-muted-foreground">{set.kind ? kindLabel(set.kind).toLowerCase() : `last ${before}`}</span>}
      </button>
    </div>
  )
}
