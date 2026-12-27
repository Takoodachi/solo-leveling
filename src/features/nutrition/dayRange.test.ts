import { describe, expect, it } from 'vitest'
import type { FoodLogWithFood, MealType } from '@/types'
import { mealPeaks } from './dayRange'

const DAY = '2026-12-26'
const log = (kcal: number, at: string) => ({ servings: 1, updatedAt: new Date(at).getTime(), food: { kcalPerServing: kcal } }) as FoodLogWithFood
const day = (meals: Partial<Record<MealType, FoodLogWithFood[]>>) => ({ breakfast: [], lunch: [], dinner: [], snack: [], ...meals })

describe('a day of eating as a range', () => {
  it('stands a meal at the hour it was logged, by its first food', () => {
    expect(mealPeaks(day({ breakfast: [log(300, `${DAY}T09:30`), log(100, `${DAY}T10:15`)] }), DAY)).toEqual([{ meal: 'breakfast', kcal: 400, hour: 9.5 }])
  })

  it('goes by the usual hour where the log can’t be when it was eaten', () => {
    // Everything put in at night, and a day filled in on the next one
    expect(mealPeaks(day({ breakfast: [log(300, `${DAY}T22:00`)] }), DAY)[0].hour).toBe(8)
    expect(mealPeaks(day({ lunch: [log(300, '2026-12-27T12:00')] }), DAY)[0].hour).toBe(12.5)
  })

  it('keeps the meals in order and apart, inside the day', () => {
    const peaks = mealPeaks(day({ dinner: [log(700, `${DAY}T21:20`)], snack: [log(200, `${DAY}T21:30`)] }), DAY)
    expect(peaks.map(p => p.meal)).toEqual(['dinner', 'snack'])
    expect(peaks[1].hour - peaks[0].hour).toBeGreaterThanOrEqual(2.2 - 1e-9)
    expect(peaks[1].hour).toBeLessThanOrEqual(22)
  })
})
