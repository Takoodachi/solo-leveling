import { useFoods } from '../hooks/useFoods'
import { lastServings, logFoods, toastLogged, MEAL_LABELS } from '../logFoods'
import type { Food, MealType } from '@/types'

interface Props {
  date: string
  mealType: MealType
}

/** One tap logs a favorite into the current meal, in the amount used last time. */
export default function FavoriteFoods({ date, mealType }: Props) {
  const { favorites } = useFoods()

  if (favorites.length === 0) return null

  async function handleAdd(food: Food) {
    const uuids = await logFoods([{ date, foodId: food.uuid, servings: await lastServings(food.uuid), mealType }])
    toastLogged(`Added ${food.name} to ${MEAL_LABELS[mealType].toLowerCase()}`, uuids)
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-muted-foreground">Add a favorite to {MEAL_LABELS[mealType].toLowerCase()}</p>
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
        {favorites.map(food => (
          <button key={food.uuid} type="button" onClick={() => void handleAdd(food)} className="press h-11 shrink-0 rounded-full bg-card px-4 text-sm font-semibold">
            {food.name}
          </button>
        ))}
      </div>
    </div>
  )
}
