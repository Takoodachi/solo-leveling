import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronLeft, ChevronRight, History } from 'lucide-react'
import { addDays, parseISO } from 'date-fns'
import PageHeader from '@/components/PageHeader'
import DatePicker from '@/components/DatePicker'
import { useEntryState } from '@/hooks/useEntryState'
import { useIsNavTab } from '@/hooks/useNavTabs'
import { useDailyLog } from '@/features/nutrition/hooks/useDailyLog'
import { useCalorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import CalorieSummary from '@/features/nutrition/components/CalorieSummary'
import DayRange from '@/features/nutrition/components/DayRange'
import FavoriteFoods from '@/features/nutrition/components/FavoriteFoods'
import CopyDayCard from '@/features/nutrition/components/CopyDayCard'
import MealSection from '@/features/nutrition/components/MealSection'
import AddFoodSheet from '@/features/nutrition/components/AddFoodSheet'
import { formatDisplayDate, toDateStr } from '@/lib/date'
import { useNow } from '@/hooks/useNow'
import type { MealType } from '@/types'

const MEAL_ORDER: MealType[] = ['breakfast', 'lunch', 'dinner', 'snack']
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/** Best-guess meal for a quick add from the + menu. */
function mealForNow(hour: number): MealType {
  if (hour < 10) return 'breakfast'
  if (hour < 15) return 'lunch'
  if (hour < 21) return 'dinner'
  return 'snack'
}

export default function NutritionPage() {
  const now = useNow()
  const todayStr = toDateStr(now)
  // The day on show belongs to the visit: opened afresh (its tab, "Log food" from +) it is today,
  // and Back finds the day that was being looked at. Until one is picked it follows the clock:
  // kept app-wide, "Log food" went to whichever day was looked at last, days later too.
  // A link can ask for a day (`?date=`: the food history's "Open this day").
  const [params, setParams] = useSearchParams()
  const asked = ISO_DAY.test(params.get('date') ?? '') ? params.get('date') : null
  const [picked, setPicked] = useEntryState<string | null>('nutrition-day', asked)
  const selectedDate = picked ?? todayStr
  const setDate = (date: string) => setPicked(date === todayStr ? null : date)
  const { logs, totals, byMeal } = useDailyLog(selectedDate)
  const budget = useCalorieBudget(selectedDate)
  const quickAdd = params.get('add') === '1'
  const isTab = useIsNavTab('/nutrition')

  function shift(direction: 1 | -1) {
    setDate(toDateStr(addDays(parseISO(selectedDate), direction)))
  }

  return (
    <div className="flex flex-col gap-5">
      <DayRange byMeal={byMeal} date={selectedDate} now={selectedDate === todayStr ? now.getHours() + now.getMinutes() / 60 : undefined}>
        <PageHeader
          // Opened on a day from the history: Back goes there, even where Nutrition is a tab
          back={asked ? '/nutrition/history' : isTab ? undefined : '/home'}
          title="Nutrition"
          sub={
            <div className="-ml-2.5 -mt-1 flex items-center text-foreground/85">
              <button type="button" onClick={() => shift(-1)} className="press flex h-11 w-9 items-center justify-center" aria-label="Previous day"><ChevronLeft size={18} /></button>
              <DatePicker value={selectedDate} onChange={setDate} aria-label={`${formatDisplayDate(selectedDate)}: pick another day`} className="press flex h-11 items-center gap-1.5 px-0.5">
                {formatDisplayDate(selectedDate)} <CalendarDays size={15} />
              </DatePicker>
              <button type="button" onClick={() => shift(1)} className="press flex h-11 w-9 items-center justify-center" aria-label="Next day"><ChevronRight size={18} /></button>
            </div>
          }
          action={<Link to="/nutrition/history" className="press on-sky" aria-label="Food history"><History size={20} /></Link>}
        />
      </DayRange>

      <CalorieSummary totals={totals} budget={budget} />

      {logs.length === 0 && <CopyDayCard date={selectedDate} />}

      <FavoriteFoods date={selectedDate} mealType={mealForNow(now.getHours())} />

      <section aria-label="Meals" className="rows rounded-3xl bg-card">
        {MEAL_ORDER.map(meal => <MealSection key={meal} mealType={meal} entries={byMeal[meal] ?? []} date={selectedDate} />)}
      </section>

      <AddFoodSheet
        // Search on Home opens a food with ?q=<name>, the + button the scanner with ?scan=1; a new one starts it afresh.
        key={`${params.get('q') ?? ''}/${params.get('scan') ?? ''}`}
        initialQuery={params.get('q') ?? ''}
        scanning={params.get('scan') === '1'}
        open={quickAdd}
        onClose={() => setParams({}, { replace: true })}
        date={selectedDate}
        mealType={mealForNow(now.getHours())}
      />
    </div>
  )
}
