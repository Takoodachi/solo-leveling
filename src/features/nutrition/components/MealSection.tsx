import { useState } from 'react'
import { Bookmark, ChevronDown, Plus } from 'lucide-react'
import Collapse from '@/components/Collapse'
import FoodLogRow from './FoodLogRow'
import AddFoodSheet from './AddFoodSheet'
import EditFoodLogDialog from './EditFoodLogDialog'
import MealsSheet from './MealsSheet'
import { useRecentMeals, pastDayLabel } from '../hooks/useMeals'
import { logMealItems, removeFoodLog, toastLogged, itemCount, MEAL_LABELS } from '../logFoods'
import { formatKcal } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { FoodLogWithFood, MealType } from '@/types'

interface Props {
  mealType: MealType
  entries: FoodLogWithFood[]
  date: string
}

/** A meal in the day's list: what was eaten in a line, + to add to it, and, opened, each food to change or remove. */
export default function MealSection({ mealType, entries, date }: Props) {
  const [open, setOpen] = useState(false)
  const [showAdd, setShowAdd] = useState(false)
  const [showMeals, setShowMeals] = useState(false)
  const [editing, setEditing] = useState<FoodLogWithFood | null>(null)
  const recent = useRecentMeals(mealType, date) ?? []
  const last = recent[0]
  const label = MEAL_LABELS[mealType]
  const mealKcal = entries.reduce((sum, e) => sum + e.food.kcalPerServing * e.servings, 0)

  async function repeatLast() {
    if (!last) return
    const uuids = await logMealItems(last.items, date, mealType)
    toastLogged(`Added ${itemCount(uuids.length)} to ${label.toLowerCase()}`, uuids)
  }

  return (
    <div className="py-3">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="press flex min-h-11 w-full items-center gap-3 text-left">
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-semibold">
                {label}
                <ChevronDown size={16} className={cn('text-muted-foreground transition-transform duration-200', open && 'rotate-180')} />
              </span>
              {entries.length > 0
                ? <span className="block truncate text-sm text-muted-foreground">{entries.map(e => e.food.name).join(', ')}</span>
                : !last && <span className="block text-sm text-muted-foreground">Nothing yet</span>}
            </span>
            {entries.length > 0 && <span className="shrink-0 font-heading text-lg font-bold tabular-nums">{formatKcal(mealKcal)}</span>}
          </button>
          {/* Nothing logged here yet: offer the last time's meal in one tap */}
          {entries.length === 0 && last && (
            <button type="button" onClick={() => void repeatLast()} className="-mt-3.5 block min-h-9 max-w-full truncate pt-1 text-left text-sm font-medium text-primary">
              Same as {pastDayLabel(last.date, date)}, {formatKcal(last.kcal)} kcal
            </button>
          )}
        </div>
        <button type="button" onClick={() => setShowAdd(true)} aria-label={`Add food to ${label.toLowerCase()}`} className="press -mr-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent">
          <Plus size={20} />
        </button>
      </div>

      <Collapse open={open}>
        <div className="pt-1">
          {entries.map(entry => (
            <FoodLogRow key={entry.uuid} entry={entry} onEdit={() => setEditing(entry)} onDelete={() => void removeFoodLog(entry)} />
          ))}
          <button type="button" onClick={() => setShowMeals(true)} className="flex h-11 items-center gap-2 text-sm font-semibold text-primary">
            <Bookmark size={17} /> Saved and recent meals
          </button>
        </div>
      </Collapse>

      <AddFoodSheet open={showAdd} onClose={() => setShowAdd(false)} date={date} mealType={mealType} />
      <EditFoodLogDialog entry={editing} onClose={() => setEditing(null)} />
      <MealsSheet open={showMeals} onOpenChange={setShowMeals} mealType={mealType} date={date} entries={entries} recent={recent} />
    </div>
  )
}
