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
    <div className="mx-4 mt-2 flex shrink-0 items-center gap-2 rounded-2xl bg-primary/10 py-1.5 pl-3 pr-1.5">
      <Check size={16} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1 text-sm">
        <span className="block truncate">{added[added.length - 1].label}</span>
        <span className="block text-xs text-muted-foreground">
          {added.length} added · {formatKcal(added.reduce((sum, a) => sum + a.kcal, 0))} cal
        </span>
      </span>
      <button type="button" onClick={onUndo} className="h-10 shrink-0 px-2 text-xs text-muted-foreground hover:text-foreground">Undo</button>
      <Button size="sm" className="shrink-0" onClick={onDone}>Done</Button>
    </div>
  )
}
