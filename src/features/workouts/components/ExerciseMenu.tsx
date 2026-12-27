import { ArrowDown, ArrowLeftRight, ArrowUp, Info, Scale, Trash2, type LucideIcon } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import type { WeightUnit } from '@/types'
import { useWorkoutStore } from '../store'
import { otherUnit } from '../units'
import { removeExercise } from '../removeExercise'
import type { BlockCardProps } from './BlockCard'

interface Props extends Pick<BlockCardProps, 'block' | 'blockIdx' | 'isFirst' | 'isLast' | 'onShowInfo' | 'onReplace'> {
  open: boolean
  onClose: () => void
  /** Logs it in the other unit; left out where it has no weight. */
  onUnit?: (unit: WeightUnit) => void
}

/** The new workout screen's ⋯ on an exercise: what Classic keeps as buttons on every card. */
export default function ExerciseMenu({ open, onClose, block, blockIdx, isFirst, isLast, onShowInfo, onReplace, onUnit }: Props) {
  const moveBlock = useWorkoutStore(s => s.moveBlock)
  const to = otherUnit(block.unit)

  const row = (Icon: LucideIcon, label: string, act: () => void, look?: string, disabled = false) => (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        onClose()
        act()
      }}
      className={cn('press flex h-14 w-full items-center gap-3 rounded-2xl bg-secondary px-4 text-left font-medium disabled:opacity-40', look)}
    >
      <Icon size={18} className={look ? undefined : 'text-primary'} aria-hidden="true" /> {label}
    </button>
  )

  return (
    <Sheet open={open} onOpenChange={o => { if (!o) onClose() }}>
      <SheetContent side="bottom" className="px-5">
        <SheetHeader className="mb-3 pr-8 text-left">
          <SheetTitle className="text-lg">{block.exercise.name}</SheetTitle>
          <SheetDescription className="sr-only">What to do with this exercise</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-2 pb-2">
          {row(Info, 'How to do it, and your history', onShowInfo)}
          {onReplace && row(ArrowLeftRight, 'Replace it with another', onReplace)}
          {onUnit && row(Scale, `Log it in ${to === 'lb' ? 'pounds' : 'kilograms'}`, () => onUnit(to))}
          <div className="grid grid-cols-2 gap-2">
            {row(ArrowUp, 'Move up', () => moveBlock(blockIdx, blockIdx - 1), undefined, isFirst)}
            {row(ArrowDown, 'Move down', () => moveBlock(blockIdx, blockIdx + 1), undefined, isLast)}
          </div>
          {row(Trash2, 'Remove', () => removeExercise(blockIdx), 'h-12 justify-center bg-transparent text-sm font-semibold text-destructive')}
        </div>
      </SheetContent>
    </Sheet>
  )
}
