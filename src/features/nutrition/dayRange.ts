import { toDateStr } from '@/lib/date'
import type { Range } from '@/lib/terrain'
import type { FoodLogWithFood, MealType } from '@/types'

/** How tall the day at the top of Nutrition is, and the room for its hours at the foot. */
export const DAY_SCENE = 200
const FOOT = 26

/** When each meal usually is: where it stands if it was logged at some other time, or on another day. */
const USUAL: Record<MealType, number> = { breakfast: 8, lunch: 12.5, snack: 15.5, dinner: 18.5 }
const FIRST = 5.5
const LAST = 23
/** Hours between two tops, so their numbers don't run into each other. */
const APART = 2.2

/** Where an hour stands across the day, as a share of its width. */
export const atHour = (hour: number): number => 0.05 + ((hour - FIRST) / (LAST - FIRST)) * 0.9

export interface MealPeak {
  meal: MealType
  kcal: number
  hour: number
}

/** The meals eaten that day, first to last: each at the hour it was logged, where that can be when it was eaten. */
export function mealPeaks(byMeal: Record<MealType, FoodLogWithFood[]>, date: string): MealPeak[] {
  const peaks = (Object.keys(USUAL) as MealType[]).flatMap((meal): MealPeak[] => {
    const kcal = byMeal[meal].reduce((sum, e) => sum + e.food.kcalPerServing * e.servings, 0)
    if (kcal < 1) return []
    const logged = new Date(Math.min(...byMeal[meal].map(e => e.updatedAt)))
    const hour = logged.getHours() + logged.getMinutes() / 60
    const then = toDateStr(logged) === date && Math.abs(hour - USUAL[meal]) <= (meal === 'snack' ? 7 : 3)
    return [{ meal, kcal, hour: then ? hour : USUAL[meal] }]
  }).sort((a, b) => a.hour - b.hour)
  for (let i = 1; i < peaks.length; i++) peaks[i].hour = Math.max(peaks[i].hour, peaks[i - 1].hour + APART)
  for (let i = peaks.length - 1, most = LAST - 1; i >= 0; i--, most -= APART) peaks[i].hour = Math.min(peaks[i].hour, most)
  return peaks
}

/** The day as a range: a mountain for each meal, as high as its calories. */
export const rangeOfDay = (peaks: MealPeak[]): Range => ({
  summits: peaks.map(p => ({ x: atHour(p.hour), h: 14 + Math.min(p.kcal, 950) * 0.112, r: 0.136, z: 0.36 })),
  base: DAY_SCENE - FOOT - 40,
  ground: 40,
  kind: 'near',
  top: 92,
  cols: 51,
  rows: 24,
  depth: 130,
  rough: 0.14,
  seed: 21,
})
