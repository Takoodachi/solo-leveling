import { Link } from 'react-router-dom'
import { ChevronRight, Flag } from 'lucide-react'

/** "Set goals for 2027": opens the sheet. */
export default function GoalsInvite({ year }: { year: number }) {
  return (
    <Link to="/home?goals=1" replace className="press-row -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-1.5">
      <Flag size={22} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Set goals for {year}</span>
        <span className="block text-balance text-sm text-muted-foreground">Up to three, with your pace on Home</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </Link>
  )
}
