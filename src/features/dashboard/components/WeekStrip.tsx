import { format, parseISO } from 'date-fns'
import Peak from '@/components/Peak'
import { cn } from '@/lib/utils'
import type { DaySummary } from '../hooks/useWeekSummary'

interface Props {
  days: DaySummary[]
  selected: string
  today: string
  scheduledWeekdays: Set<number>
  /** Days whose planned workout was skipped, or training paused: nothing planned to show. */
  off: Set<string>
  onSelect: (date: string) => void
}

/** The tallest a day's peak gets, and how many minutes trained that takes. */
const TALL = 30
const TALL_MIN = 90

/**
 * The week as seven small peaks, each a button for its day: a day trained stands, as high as it was
 * long; a planned one is only drawn; the rest is level ground (a missed day is just a day).
 */
export default function WeekStrip({ days, selected, today, scheduledWeekdays, off, onSelect }: Props) {
  return (
    <div className="grid grid-cols-7">
      {days.map(d => {
        const date = parseISO(d.date)
        const isToday = d.date === today
        const isSelected = d.date === selected
        const trained = d.workouts > 0
        const planned = !trained && d.date >= today && scheduledWeekdays.has(date.getDay()) && !off.has(d.date)
        return (
          <button
            key={d.date}
            type="button"
            onClick={() => onSelect(d.date)}
            aria-pressed={isSelected}
            aria-label={`${format(date, 'EEEE d MMMM')}${trained ? ', trained' : planned ? ', workout planned' : ''}`}
            className="press flex flex-col items-center"
          >
            <span className={cn('flex w-full items-end justify-center border-b-[1.5px] border-foreground/20', isToday ? 'text-primary' : 'text-foreground')} style={{ height: TALL + 2 }}>
              {trained && <Peak height={12 + (TALL - 12) * Math.min(1, d.activeMin / TALL_MIN)} />}
              {planned && <Peak height={24} plan className={isToday ? undefined : 'opacity-60'} />}
            </span>
            <span className={cn('mt-1.5 whitespace-nowrap rounded-full px-1.5 py-px text-sm tabular-nums', isToday ? 'font-bold' : 'font-medium text-muted-foreground', isSelected && !isToday && 'picked font-bold')}>
              {format(date, 'EEEEE d')}
            </span>
          </button>
        )
      })}
    </div>
  )
}
