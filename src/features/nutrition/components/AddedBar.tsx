import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatKcal } from '@/lib/format'

/** One thing added in the add-food sheet: a food, a saved meal, calories on their own. */
export interface Added {
  label: string
  kcal: number
  /** The logs it made, for Undo. */
  uuids: string[]
  foodIds: string[]
}

/** What's been added since the sheet opened: the last thing, how many in all, Undo and Done. */
export default function AddedBar({ added, onUndo, onDone }: { added: Added[]; onUndo: () => void; onDone: () => void }) {
  return (
    <div className="mx-5 mt-2 flex shrink-0 items-center gap-2.5 rounded-2xl bg-primary/10 py-1.5 pl-3.5 pr-1.5">
      <Check size={18} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block truncate font-medium">{added[added.length - 1].label}</span>
        <span className="block text-sm text-muted-foreground">
          {added.length} added, {formatKcal(added.reduce((sum, a) => sum + a.kcal, 0))} kcal
        </span>
      </span>
      <button type="button" onClick={onUndo} className="eyebrow h-11 shrink-0 px-2 text-primary">Undo</button>
      <Button className="shrink-0" onClick={onDone}>Done</Button>
    </div>
  )
}
