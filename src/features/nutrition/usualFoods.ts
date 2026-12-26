import type { Food, FoodLog, MealType } from '@/types'

/** How many days back the add-food list looks: for what's usual at a meal, and for what was logged lately. */
export const LIST_DAYS = 28
// Usual = in a quarter of those meals at least, and three times: twice can be a coincidence
const MIN_SHARE = 0.25
const MIN_TIMES = 3

const USUAL: Record<MealType, { heading: string; meals: string }> = {
  breakfast: { heading: 'Usual at breakfast', meals: 'breakfasts' },
  lunch: { heading: 'Usual at lunch', meals: 'lunches' },
  dinner: { heading: 'Usual at dinner', meals: 'dinners' },
  snack: { heading: 'Usual snacks', meals: 'snack days' },
}

/** A food's last log: how much it was, and when (its place among the recent ones). */
export interface LastUse {
  servings: number
  at: number
}

/** A line of the add-food list. */
export interface FoodRow {
  food: Food
  /** What its + adds: as much as the last time (at this meal, for a usual food). None = not logged lately. */
  servings?: number
  /** "23 of 27 breakfasts": how often it was in this meal (the word on the first line only). */
  often?: string
  /** The heading over it: on the first line of its section, never while searching. */
  heading?: string
}

/**
 * Each food's last log. One logged again since the list was opened keeps its place, with the new
 * amount: a line mustn't move under the finger that has just added it.
 */
export function lastUses(logs: FoodLog[], opened: number): Map<string, LastUse> {
  const uses = new Map<string, LastUse>()
  for (const log of [...logs].sort((a, b) => a.updatedAt - b.updatedAt)) {
    const before = uses.get(log.foodId)
    uses.set(log.foodId, { servings: log.servings, at: before && log.updatedAt > opened ? before.at : log.updatedAt })
  }
  return uses
}

/**
 * What's usually eaten at a meal, the most frequent first, as much as the last time there. It counts
 * the days before `date`, the one being logged, so adding to it changes neither order nor counts.
 */
function usualAt(foods: Map<string, Food>, logs: FoodLog[], uses: Map<string, LastUse>, meal: MealType, date: string): FoodRow[] {
  const meals = new Set<string>()
  const daysOf = new Map<string, Set<string>>()
  const servings = new Map<string, number>()
  for (const log of logs.filter(l => l.mealType === meal).sort((a, b) => a.updatedAt - b.updatedAt)) {
    servings.set(log.foodId, log.servings)
    if (log.date >= date) continue
    meals.add(log.date)
    daysOf.set(log.foodId, (daysOf.get(log.foodId) ?? new Set()).add(log.date))
  }
  return [...daysOf]
    .filter(([id, days]) => foods.has(id) && days.size >= Math.max(MIN_TIMES, meals.size * MIN_SHARE))
    .sort(([a, x], [b, y]) => y.size - x.size || uses.get(b)!.at - uses.get(a)!.at)
    .map(([id, days], i) => ({
      food: foods.get(id)!,
      servings: servings.get(id),
      often: `${days.size} of ${meals.size}${i === 0 ? ` ${USUAL[meal].meals}` : ''}`,
    }))
}

const under = (heading: string | undefined, rows: FoodRow[]): FoodRow[] => rows.map((row, i) => (i === 0 ? { ...row, heading } : row))

/**
 * The add-food list: what's usual at this meal, the other foods logged lately (the last one first),
 * then the rest by name. A search is a single list, with what was logged lately first.
 */
export function foodRows(
  foods: Food[],
  logs: FoodLog[],
  uses: Map<string, LastUse>,
  { meal, date, searching }: { meal: MealType; date: string; searching: boolean },
): FoodRow[] {
  const row = (food: Food): FoodRow => ({ food, servings: uses.get(food.uuid)?.servings })
  const lately = foods.filter(f => uses.has(f.uuid)).sort((a, b) => uses.get(b.uuid)!.at - uses.get(a.uuid)!.at)
  const rest = foods.filter(f => !uses.has(f.uuid)).sort((a, b) => a.name.localeCompare(b.name))
  if (searching) return [...lately, ...rest].map(row)

  const usual = usualAt(new Map(foods.map(f => [f.uuid, f])), logs, uses, meal, date)
  const isUsual = new Set(usual.map(u => u.food))
  return [
    ...under(USUAL[meal].heading, usual),
    ...under(usual.length > 0 ? 'Other recent foods' : 'Recent foods', lately.filter(f => !isUsual.has(f)).map(row)),
    ...under(lately.length > 0 ? 'All other foods' : undefined, rest.map(row)),
  ]
}
