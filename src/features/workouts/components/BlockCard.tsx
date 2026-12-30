import type { ReactNode } from 'react'
import { ArrowLeftRight } from 'lucide-react'
import Collapse from '@/components/Collapse'
import type { BlockDraft } from '../types'
import type { HoldHandle } from '../hooks/useHoldToMove'
import BlockHeader from './BlockHeader'
import ExerciseNote from './ExerciseNote'
import RoutineNote from './RoutineNote'

/** What every logger card is given, whatever the exercise is logged with. */
export interface BlockCardProps {
  block: BlockDraft
  blockIdx: number
  isFirst: boolean
  isLast: boolean
  onShowInfo: () => void
  /** Swap this exercise for another, in the same place. Left off where that makes no sense (editing a past workout). */
  onReplace?: () => void
  /** Goes on the header: hold it to carry the card to another place. */
  hold?: HoldHandle
  /** A card is being carried: every card is down to its header, at once (nothing may still be moving under the finger). */
  folded?: boolean
}

interface Props extends BlockCardProps {
  subtitle: ReactNode
  /** What the exercise is logged with (set rows, or the cardio entry); hidden while the card is folded away. */
  children: ReactNode
  /** Under it all, and still there when the card has folded itself away (the question after the last set). */
  footer?: ReactNode
}

/** A logger card: the header (fold, move, remove), the routine's note and your own with the way to swap the exercise out, then its fields. */
export default function BlockCard({ block, blockIdx, isFirst, isLast, onShowInfo, onReplace, hold, folded, subtitle, children, footer }: Props) {
  return (
    <section className="rounded-3xl bg-card p-4">
      <BlockHeader
        name={block.exercise.name}
        subtitle={subtitle}
        blockIdx={blockIdx}
        isFirst={isFirst}
        isLast={isLast}
        collapsed={folded || block.collapsed}
        onShowInfo={onShowInfo}
        hold={hold}
      />
      {!folded && (
        <Collapse open={!block.collapsed}>
          {/* The space under the header is in here, not on the row that closes: padding can't shrink to nothing */}
          <div className="mb-3 flex flex-col gap-2 pt-3">
            <RoutineNote text={block.routineNote} />
            <div className="flex items-start gap-2">
              <ExerciseNote exerciseId={block.exercise.uuid} cardio={block.exercise.type === 'cardio'} brief={!!onReplace} className="min-w-0 flex-1" />
              {onReplace && (
                <button
                  type="button"
                  onClick={onReplace}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 text-xs font-semibold text-foreground/80 hover:bg-accent"
                >
                  <ArrowLeftRight size={14} /> Replace
                </button>
              )}
            </div>
          </div>
          {children}
        </Collapse>
      )}
      {!folded && footer}
    </section>
  )
}
