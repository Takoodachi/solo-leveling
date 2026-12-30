import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  /** When the hold ends. */
  endAt: number
  /** How long it is, in seconds. */
  total: number
  /** In the new workout screen's big box. */
  big?: boolean
}

/**
 * A stretch's hold counting down in its set row, in place of its seconds field. It ticks in here,
 * so it's this cell that is drawn again four times a second and not the workout screen around it.
 * Derived from endAt, so a hidden tab catches up at once.
 */
export default function HoldTimer({ endAt, total, big }: Props) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const left = Math.max(0, Math.ceil((endAt - now) / 1000))
  const done = total > 0 ? Math.min(1, Math.max(0, 1 - (endAt - now) / (total * 1000))) : 1

  return (
    <div role="timer" aria-label={`${left} seconds left`} className={cn('relative flex items-center justify-center overflow-hidden bg-secondary', big ? 'h-[68px] min-w-0 flex-1 rounded-2xl' : 'h-11 rounded-xl')}>
      {/* Scaled, not resized, so a tick doesn't lay the page out again */}
      <span className="absolute inset-0 origin-left bg-primary/25 transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${done})` }} />
      <span className={cn('relative tabular-nums text-primary', big ? 'font-heading text-[2.5rem] font-bold leading-none' : 'text-base font-semibold')}>{left}{big ? '' : 's'}</span>
    </div>
  )
}
