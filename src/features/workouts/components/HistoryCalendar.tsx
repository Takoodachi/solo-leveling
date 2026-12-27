import { format } from 'date-fns'
import MonthGrid from '@/components/MonthGrid'
import Peak from '@/components/Peak'
import { plural } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Props {
  /** The month on show, "yyyy-MM". */
  month: string
  /** Workouts per day ("yyyy-MM-dd"), for the days that had any. */
  trained: Map<string, number>
  /** The day the list is narrowed to, if any. */
  selected: string | null
  today: string
  /** The earliest month worth paging back to ("yyyy-MM"). */
  firstMonth: string
  /** One line under the grid: what the month added up to. */
  summary: string
  /** What a day's peak stands for, read out after its date ("2 workouts" unless given). */
  label?: (count: number) => string
  onMonth: (month: string) => void
  onSelect: (day: string | null) => void
}

/**
 * A month at a glance, Monday first: a peak stands on each day with a workout (one for each), and
 * tapping such a day narrows the list to it. Days without one are just days (nothing marks a miss).
 * The food history is the same calendar, with the days food was logged on.
 */
export default function HistoryCalendar({ month, trained, selected, today, firstMonth, summary, label = n => plural(n, 'workout'), onMonth, onSelect }: Props) {
  return (
    <section className="rounded-3xl bg-card p-3">
      <MonthGrid
        month={month}
        onMonth={onMonth}
        min={firstMonth}
        max={today.slice(0, 7)}
        day={(day, date) => {
          const count = trained.get(day) ?? 0
          const isSelected = day === selected
          return (
            <button
              type="button"
              disabled={count === 0}
              onClick={() => onSelect(isSelected ? null : day)}
              aria-pressed={count > 0 ? isSelected : undefined}
              aria-label={`${format(date, 'EEEE d MMMM')}${count ? `, ${label(count)}` : ''}`}
              className={cn(
                'press flex h-11 w-11 flex-col items-center justify-end rounded-xl pb-0.5 text-sm tabular-nums',
                count > 0 ? 'font-bold' : 'text-muted-foreground',
                day === today && 'font-bold text-foreground underline decoration-primary decoration-2 underline-offset-4',
                isSelected && 'picked',
              )}
            >
              {count > 0 && (
                <span className="mb-px flex justify-center text-primary">
                  {Array.from({ length: Math.min(3, count) }, (_, i) => <Peak key={i} width={26} height={15} className={cn(i > 0 && '-ml-3.5')} />)}
                </span>
              )}
              {format(date, 'd')}
            </button>
          )
        }}
      />
      <p className="mt-2 text-center text-sm text-muted-foreground">{summary}</p>
    </section>
  )
}
