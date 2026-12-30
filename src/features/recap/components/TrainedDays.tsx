import { format, parseISO } from 'date-fns'
import { cn } from '@/lib/utils'
import { trainedMonths, type Recap } from '../recap'

/** The year recap's grid: a row per month and a square per day, the days with a workout in the accent. */
export default function TrainedDays({ recap, today }: { recap: Recap; today: string }) {
  if (recap.trainedDays.length === 0) return null
  return (
    <section className="rounded-3xl bg-card p-4" aria-labelledby="trained-days">
      <h2 id="trained-days" className="mb-3 font-semibold">Every day you trained</h2>
      <ul className="flex flex-col gap-[0.4375rem]">
        {trainedMonths(recap, today).map(({ month, days }) => {
          const name = format(parseISO(`${month}-01`), 'MMMM')
          const count = days.filter(Boolean).length
          return (
            // 31 columns whatever the month, so a day of the month is in the same place in every row
            <li key={month} className="grid grid-cols-[1.25rem_repeat(31,minmax(0,1fr))] items-center gap-x-[3px]">
              <span aria-hidden="true" className="text-[0.6875rem] font-semibold leading-none text-muted-foreground">{name[0]}</span>
              <span className="sr-only">{count} {count === 1 ? 'day' : 'days'} trained in {name}</span>
              {days.map((on, i) => (
                <span key={i} aria-hidden="true" className={cn('aspect-square rounded-[calc(0.15rem*var(--round))]', on ? 'bg-primary' : on === false && 'bg-foreground/10')} />
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
