import { useState } from 'react'
import { Equal, Flag, Plus, RotateCcw, TrendingUp, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ProgressHint as Hint } from '../progression'

const ICON: Record<Hint['kind'], LucideIcon> = { weight: TrendingUp, reps: Plus, hold: Equal, ease: RotateCcw, reset: RotateCcw, start: Flag }

/** The mark of a kind of tip (up, more reps, a reset…), wherever a tip shows. */
export function HintIcon({ kind, size, className }: { kind: Hint['kind']; size: number; className?: string }) {
  const Icon = ICON[kind]
  return <Icon size={size} className={cn('shrink-0', className)} aria-hidden="true" />
}

interface Props {
  hint: Hint
  /** Fills the hint's numbers into the sets not done yet; left out when they're already there. */
  onUse?: () => void
  className?: string
}

/** The same tip as two lines of text, for the new workout screen's box; a tap reads it in full. */
export function CompactHint({ hint, onUse }: Omit<Props, 'className'>) {
  const [full, setFull] = useState(false)
  return (
    <div className="mt-2.5 flex items-start gap-2 text-sm leading-snug">
      <HintIcon kind={hint.kind} size={15} className="mt-0.5 text-primary" />
      <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className={cn('min-w-0 flex-1 text-left', !full && 'line-clamp-2')}>
        <b>{hint.title}.</b> <span className="text-foreground/75">{hint.why}</span>
      </button>
      {onUse && (
        <button type="button" onClick={onUse} className="relative h-8 shrink-0 rounded-full bg-secondary px-3.5 text-sm font-semibold after:absolute after:-inset-1.5 hover:bg-accent">
          Use
        </button>
      )}
    </div>
  )
}

/** What to try today on this lift, from last time's numbers (see progression.ts); on the summary, a plateau's reset for next time. */
export default function ProgressHint({ hint, onUse, className }: Props) {
  return (
    <div className={cn('mb-3 flex items-center gap-3 rounded-2xl bg-primary/10 px-3 py-2', className)}>
      <HintIcon kind={hint.kind} size={16} className="text-primary" />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-tight work:text-base work:leading-tight">{hint.title}</p>
        <p className="mt-0.5 text-xs text-muted-foreground work:text-sm">{hint.why}</p>
      </div>
      {onUse && (
        <button type="button" onClick={onUse} className="h-9 shrink-0 rounded-full bg-secondary px-3 text-sm font-semibold hover:bg-accent">
          Use
        </button>
      )}
    </div>
  )
}
