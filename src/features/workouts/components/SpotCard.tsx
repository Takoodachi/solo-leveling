import { useState, type ReactNode } from 'react'
import { Check, ChevronDown, MoreHorizontal, StickyNote } from 'lucide-react'
import Collapse from '@/components/Collapse'
import ProgressRing from '@/components/ProgressRing'
import { ink } from '@/lib/colors'
import { cn } from '@/lib/utils'
import type { WeightUnit } from '@/types'
import RankBadge from '@/features/ranks/components/RankBadge'
import type { RankInfo } from '@/features/ranks/tiers'
import { showsPart, useLook } from '@/features/settings/look'
import { useExerciseNote } from '../hooks/useExerciseNote'
import { blockLine } from '../spotlight'
import type { BlockCardProps } from './BlockCard'
import ExerciseMenu from './ExerciseMenu'
import ExerciseNote from './ExerciseNote'
import RoutineNote from './RoutineNote'
import { CHIP } from './spotChip'

/** What the new workout screen gives every card, besides what Classic's get. */
export interface SpotProps {
  /** It's the exercise being done: the one card that is open (spotlight.ts). */
  open: boolean
  onOpen: () => void
  /** The dock's place for the button (DockButton). */
  slot: HTMLElement | null
  /** With every set ticked, what the button does instead: on to the next exercise, or finish. */
  next: { label: string; go: () => void }
}

interface Props extends BlockCardProps, Pick<SpotProps, 'open' | 'onOpen'> {
  rank?: RankInfo
  /** The answer to the reps-left question, on its line once it's folded. */
  tag?: string
  onUnit?: (unit: WeightUnit) => void
  /** Buttons beside "Note". */
  chips?: ReactNode
  children: ReactNode
  /** Under it all, folded or not (the question after the last set). */
  footer?: ReactNode
}

/** An exercise in the new workout screen: open, its name, rank, notes and fields; otherwise one line with how far along it is. */
export default function SpotCard({ open, onOpen, rank, tag, onUnit, chips, children, footer, hold, folded, ...card }: Props) {
  const { block, onShowInfo } = card
  const { name, uuid, type } = block.exercise
  const [menu, setMenu] = useState(false)
  const [writing, setWriting] = useState(false)
  const look = useLook()
  const note = useExerciseNote(uuid)
  const notes = showsPart(look, 'notes')
  const done = block.sets.filter(s => s.done).length
  const all = done === block.sets.length
  const full = open && !folded

  return (
    <section data-spot-card className="rounded-3xl bg-card">
      <header className={cn('flex items-center gap-2 px-4', full && 'pt-3.5')}>
        {/* One button in both forms, and all of its presses its own: it's what is held to move the card, and the cards fold as one lifts */}
        <button
          type="button"
          {...hold}
          onClick={full ? onShowInfo : onOpen}
          aria-expanded={full ? undefined : false}
          className={cn('min-w-0 flex-1 select-none text-left [-webkit-touch-callout:none] [&_*]:pointer-events-none', !full && 'flex h-16 items-center gap-3')}
        >
          {full ? (
            <>
              <h3 className="line-clamp-2 animate-fade-in text-xl font-bold leading-tight">{name}</h3>
              {rank && showsPart(look, 'rank') && (
                <span className="mt-0.5 flex animate-fade-in items-center gap-1 text-[0.8125rem] font-semibold" style={{ color: ink(rank.tier.color) }}>
                  <RankBadge tier={rank.tier.key} size={18} />{rank.label}
                </span>
              )}
            </>
          ) : (
            <>
              <ProgressRing size={36} stroke={4} value={done / block.sets.length} trackColor="hsl(var(--foreground) / 0.12)">
                {all ? <Check size={16} strokeWidth={3} className="text-primary" aria-label="Done" /> : <span className="text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">{done}/{block.sets.length}</span>}
              </ProgressRing>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.9375rem] font-semibold">{name}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground">{[blockLine(block), tag].filter(Boolean).join(' · ')}</span>
              </span>
              <ChevronDown size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            </>
          )}
        </button>
        {full && (
          <button type="button" onClick={() => setMenu(true)} aria-label={`More for ${name}`} className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent">
            <MoreHorizontal size={20} />
          </button>
        )}
      </header>
      {!folded && (
        <Collapse open={open}>
          <div className="px-4 pb-4 pt-2">
            {notes && (block.routineNote || note || writing) && (
              <div className="flex flex-col gap-2 pb-1">
                <RoutineNote text={block.routineNote} />
                {(note || writing) && <ExerciseNote exerciseId={uuid} cardio={type === 'cardio'} writing={writing} onDone={() => setWriting(false)} />}
              </div>
            )}
            {children}
            <div className="mt-3 flex flex-wrap gap-2">
              {chips}
              {notes && note === '' && !writing && (
                <button type="button" onClick={() => setWriting(true)} className={CHIP}><StickyNote size={14} /> Note</button>
              )}
            </div>
          </div>
        </Collapse>
      )}
      {!folded && footer && <div className="-mt-2 px-4 pb-4">{footer}</div>}
      <ExerciseMenu {...card} open={menu} onClose={() => setMenu(false)} onUnit={onUnit} />
    </section>
  )
}
