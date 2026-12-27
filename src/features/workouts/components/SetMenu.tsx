import { Check, CornerDownRight, Trash2 } from 'lucide-react'
import type { SetKind } from '@/types'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { SET_KINDS } from '../setKinds'

interface Props {
  /** What it's about ("Set 3", "Drop set"); null while closed. */
  title: string | null
  onClose: () => void
  /** An ordinary lift set's failure mark; left out where there's no such choice (a drop set, a hold). */
  failure?: boolean
  onFailure?: () => void
  /** What carried it on straight after (lifts only). */
  onAdd?: (kind: SetKind) => void
  /** Left out for an exercise's only set. */
  onRemove?: () => void
}

/** A set's options, from a tap on its number: taken to failure, a drop set, rest-pause or partials after it, or out (setKinds.ts). */
export default function SetMenu({ title, onClose, failure, onFailure, onAdd, onRemove }: Props) {
  const then = (fn: () => void) => () => {
    fn()
    onClose()
  }
  return (
    <Sheet open={title != null} onOpenChange={open => { if (!open) onClose() }}>
      <SheetContent side="bottom">
        <SheetHeader className="mb-3 text-left">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{onAdd ? 'How it went, and what came straight after it.' : 'This set’s options.'}</SheetDescription>
        </SheetHeader>
        <div className="rows -mx-5">
          {onFailure && (
            <button
              type="button"
              aria-pressed={failure}
              onClick={then(onFailure)}
              className="press-row flex h-14 w-full items-center gap-4 text-left"
            >
              <span className="w-5 text-center font-heading text-lg font-bold text-primary" aria-hidden="true">F</span>
              <span className="flex-1 font-medium">Taken to failure</span>
              {failure && <Check size={18} className="text-primary" aria-hidden="true" />}
            </button>
          )}
          {onAdd && SET_KINDS.map(k => (
            <button key={k.kind} type="button" onClick={then(() => onAdd(k.kind))} className="press-row flex min-h-14 w-full items-center gap-4 py-2 text-left">
              <CornerDownRight size={20} className="shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block font-medium">Add {k.label.toLowerCase()}</span>
                <span className="block text-sm text-muted-foreground">{k.hint}</span>
              </span>
            </button>
          ))}
          {onRemove && (
            <button type="button" onClick={then(onRemove)} className="press-row flex h-14 w-full items-center gap-4 text-left font-medium text-destructive">
              <Trash2 size={20} aria-hidden="true" /> Remove
            </button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
