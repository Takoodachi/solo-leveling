import type { ReactNode } from 'react'
import Vista, { OnTop } from '@/components/Vista'
import { formatKcal } from '@/lib/format'
import type { FoodLogWithFood, MealType } from '@/types'
import { atHour, DAY_SCENE, mealPeaks, rangeOfDay } from '../dayRange'

interface Props {
  byMeal: Record<MealType, FoodLogWithFood[]>
  date: string
  /** The hour it is, on today's page. */
  now?: number
  children: ReactNode
}

/** The day at the top of Nutrition: a mountain for each meal at the time it was eaten, its calories over it, and where the day has got to. */
export default function DayRange({ byMeal, date, now, children }: Props) {
  const peaks = mealPeaks(byMeal, date)
  const range = rangeOfDay(peaks)
  const { base, ground } = range
  // Where a meal has just been logged, its mountain says so
  const showNow = now !== undefined && now > 5.5 && now < 23 && !peaks.some(p => Math.abs(p.hour - now) < 1.8)
  return (
    <Vista
      height={DAY_SCENE}
      ranges={[range]}
      over={
        <>
          {peaks.map((p, i) => <OnTop key={p.meal} range={range} at={i}>{formatKcal(p.kcal)}</OnTop>)}
          <div aria-hidden="true">
            {showNow && (
              <span className="absolute flex -translate-x-1/2 flex-col items-center text-xs font-bold" style={{ left: `${atHour(now) * 100}%`, top: base - 62 }}>
                Now
                <span className="mt-0.5 w-0.5 rounded-full bg-foreground" style={{ height: 62 + ground * 0.36 - 18 }} />
              </span>
            )}
            {[6, 9, 12, 15, 18, 21].map(h => (
              <span key={h} className="absolute -translate-x-1/2 text-xs font-medium tabular-nums text-foreground/60" style={{ left: `${atHour(h) * 100}%`, top: base + ground + 4 }}>{h}</span>
            ))}
          </div>
        </>
      }
    >
      {children}
    </Vista>
  )
}
