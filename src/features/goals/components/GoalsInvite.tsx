import { Link } from 'react-router-dom'
import { ChevronRight, Flag } from 'lucide-react'

/** "Set goals for 2027": opens the sheet. */
export default function GoalsInvite({ year }: { year: number }) {
  return (
    <Link to="/home?goals=1" replace className="flex items-center gap-3 rounded-3xl bg-card px-4 py-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Flag size={20} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-tight">Set goals for {year}</span>
        <span className="mt-0.5 block text-balance text-[0.8125rem] text-muted-foreground">Up to three, with your pace on Home</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </Link>
  )
}
