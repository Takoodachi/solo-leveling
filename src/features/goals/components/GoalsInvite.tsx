import { Link } from 'react-router-dom'
import { ChevronRight, Target, X } from 'lucide-react'

/** "Set goals for 2027": opens the sheet. With `onDismiss` it can be put away. */
export default function GoalsInvite({ year, onDismiss }: { year: number; onDismiss?: () => void }) {
  return (
    <div className="flex items-center gap-1 rounded-3xl bg-card py-3.5 pl-4 pr-2">
      <Link to="/home?goals=1" replace className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Target size={20} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-tight">Set goals for {year}</span>
          <span className="mt-0.5 block text-balance text-[0.8125rem] text-muted-foreground">Up to three, with your pace on Home</span>
        </span>
        {!onDismiss && <ChevronRight size={18} className="mr-2 shrink-0 text-muted-foreground" />}
      </Link>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent" aria-label={`Dismiss goals for ${year}`}>
          <X size={18} />
        </button>
      )}
    </div>
  )
}
