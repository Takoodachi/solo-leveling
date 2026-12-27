import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { tap } from '@/lib/haptics'
import { homeWidgetDef } from '@/features/dashboard/homeWidgets'
import { toggleCheckin, useCheckin, useCheckinStreak, type Supplement } from '../useCheckins'

/** Home: one tap ticks off the selected day's creatine or magnesium. */
export default function SupplementCard({ kind, date, today }: { kind: Supplement; date: string; today: string }) {
  const done = useCheckin(kind, date)
  const streak = useCheckinStreak(kind, today)
  const def = homeWidgetDef(kind)
  const isToday = date === today
  const future = date > today

  let status = isToday ? 'Tap when taken' : 'Not logged'
  if (done) status = isToday ? 'Taken today' : 'Taken'
  if (done && isToday && streak >= 2) status = `${streak} days in a row`
  if (future) status = 'Upcoming'

  async function handleTap() {
    if (future) return
    if (!done) tap() // inside the tap: iPhones only tick from a touch
    await toggleCheckin(kind, date)
  }

  if (!def) return null
  return (
    <button
      type="button"
      id={kind} // its reminder opens /home#creatine or /home#magnesium
      onClick={() => void handleTap()}
      disabled={future}
      aria-pressed={done}
      className="press flex min-h-11 min-w-0 items-center gap-3 self-center text-left disabled:opacity-60"
    >
      <span
        key={String(done)}
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
          done ? 'animate-pop border-primary bg-primary text-primary-foreground' : 'border-foreground/25 text-transparent',
        )}
      >
        <Check size={20} strokeWidth={3} />
      </span>
      <span className="block min-w-0">
        <span className="block truncate font-semibold">{def.label}</span>
        <span className="block text-sm text-muted-foreground">{status}</span>
      </span>
    </button>
  )
}
