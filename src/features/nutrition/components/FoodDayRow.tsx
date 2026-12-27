import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ChevronDown } from 'lucide-react'
import Collapse from '@/components/Collapse'
import { buttonVariants } from '@/components/ui/button'
import { formatKcal } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useDailyLog } from '../hooks/useDailyLog'
import type { FoodDay } from '../hooks/useFoodDays'
import { MEAL_OPTIONS, amountLabel } from '../logFoods'
import { MacroTotals } from './FoodAmountFields'

interface Props {
  day: FoodDay
  open: boolean
  onToggle: () => void
}

/** What was eaten that day, meal by meal. Read-only: the day itself is changed in Nutrition. */
function Eaten({ date }: { date: string }) {
  const { byMeal, totals } = useDailyLog(date)
  const round = Math.round
  return (
    <div className="flex flex-col gap-4 pb-4 pt-1">
      <MacroTotals kcal={round(totals.kcal)} protein={round(totals.protein)} carbs={round(totals.carbs)} fat={round(totals.fat)} />
      {MEAL_OPTIONS.filter(meal => byMeal[meal.value].length > 0).map(meal => (
        <div key={meal.value}>
          <p className="font-semibold">{meal.label}</p>
          {byMeal[meal.value].map(entry => (
            <div key={entry.uuid} className="flex items-baseline justify-between gap-3 py-1 text-sm">
              <span className="min-w-0">{entry.food.name} <span className="text-muted-foreground">{amountLabel(entry.food, entry.servings)}</span></span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{formatKcal(entry.food.kcalPerServing * entry.servings)} kcal</span>
            </div>
          ))}
        </div>
      ))}
      <Link to={`/nutrition?date=${date}`} className={buttonVariants({ variant: 'secondary' })}>Open this day</Link>
    </div>
  )
}

/** One day of the food history: what it added up to, and, opened, everything eaten on it. */
export default function FoodDayRow({ day, open, onToggle }: Props) {
  const date = parseISO(day.date)
  return (
    <div>
      <button type="button" onClick={onToggle} aria-expanded={open} className="press flex min-h-16 w-full items-center gap-3.5 py-2.5 text-left">
        <span className="w-9 shrink-0 text-center">
          <span className="block font-heading text-lg font-bold leading-none">{format(date, 'd')}</span>
          <span className="mt-0.5 block text-xs font-semibold text-muted-foreground">{format(date, 'MMM')}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{format(date, 'EEEE')}</span>
          <span className="block truncate text-sm text-muted-foreground">{day.names.join(', ')}</span>
        </span>
        <span className="shrink-0 font-heading text-lg font-bold tabular-nums">{formatKcal(day.kcal)}</span>
        <ChevronDown size={18} className={cn('shrink-0 text-muted-foreground transition-transform duration-200', open && 'rotate-180')} />
      </button>
      <Collapse open={open}>
        <Eaten date={day.date} />
      </Collapse>
    </div>
  )
}
