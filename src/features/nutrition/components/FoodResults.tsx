import { Fragment, useState } from 'react'
import { Bookmark, Plus, Star } from 'lucide-react'
import { formatKcal } from '@/lib/format'
import type { Food } from '@/types'
import type { SavedMealWithSummary } from '../hooks/useMeals'
import { amountLabel } from '../logFoods'
import type { FoodRow } from '../usualFoods'
import type { Added } from './AddedBar'
import MealOptionRow from './MealOptionRow'

interface Props {
  rows: FoodRow[]
  meals: SavedMealWithSummary[]
  searching: boolean
  added: Added[]
  onSelect: (food: Food, servings?: number) => void
  onQuickAdd: (food: Food, servings: number) => void
  onAddMeal: (meal: SavedMealWithSummary) => void
  onToggleFavorite: (food: Food) => void
}

// Foods drawn at once: all of them took seconds to open on a phone and froze each keystroke
const PAGE = 40

/** The add-food sheet's list: saved meals, then foods under their headings (see `foodRows`), a page at a time. */
export default function FoodResults({ rows, meals, searching, added, onSelect, onQuickAdd, onAddMeal, onToggleFavorite }: Props) {
  const [shown, setShown] = useState(PAGE)
  if (rows.length === 0 && meals.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No foods found</p>
  }

  return (
    <>
      {meals.length > 0 && (
        <div className="px-3 pt-1">
          {meals.map(m => (
            <MealOptionRow
              key={m.uuid}
              icon={<Bookmark size={18} className="shrink-0 text-primary" />}
              title={m.name}
              subtitle={`${formatKcal(m.kcal)} kcal, ${m.names}`}
              onAdd={() => onAddMeal(m)}
            />
          ))}
        </div>
      )}
      {rows.slice(0, shown).map(({ food, servings, often, heading }) => {
        // The lines stay where they are while foods are added, so the ones just added say so
        const tag = added.some(a => a.foodIds.includes(food.uuid)) ? 'Added' : searching && servings != null ? 'Recent' : null
        return (
          <Fragment key={food.uuid}>
            {heading && <h3 className="px-3 pb-1 pt-3 text-base font-bold">{heading}</h3>}
            {/* Row, quick add and favorite star are sibling buttons (a button can't contain a button). */}
            <div className="flex items-center rounded-xl pr-1">
              <button type="button" onClick={() => onSelect(food, servings)} className="press-row min-w-0 flex-1 rounded-xl px-3 py-2 text-left">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-base font-medium">{food.name}</span>
                  {tag && <span className="eyebrow shrink-0 text-primary">{tag}</span>}
                </span>
                <span className="block truncate text-sm text-muted-foreground">
                  {servings != null
                    ? [amountLabel(food, servings), `${formatKcal(food.kcalPerServing * servings)} kcal`, often].filter(Boolean).join(', ')
                    : `${food.kcalPerServing} kcal per ${food.servingSize} ${food.servingUnit}`}
                </span>
              </button>
              {servings != null && (
                <button
                  type="button"
                  onClick={() => onQuickAdd(food, servings)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-primary active:bg-primary/15"
                  aria-label={`Add ${amountLabel(food, servings)} of ${food.name}`}
                >
                  <Plus size={20} strokeWidth={2.5} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleFavorite(food)}
                className="flex size-11 shrink-0 items-center justify-center rounded-full"
                aria-label={food.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
              >
                <Star size={17} className={food.isFavorite ? 'fill-primary text-primary' : 'text-muted-foreground'} />
              </button>
            </div>
          </Fragment>
        )
      })}
      {rows.length > shown && (
        <button type="button" onClick={() => setShown(n => n + PAGE * 2)} className="press-row eyebrow w-full rounded-xl py-3 text-primary">
          Show more ({rows.length - shown})
        </button>
      )}
    </>
  )
}
