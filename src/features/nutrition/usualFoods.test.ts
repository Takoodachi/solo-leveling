import { describe, expect, it } from 'vitest'
import type { Food, FoodLog, MealType } from '@/types'
import { foodRows, lastUses } from './usualFoods'

const food = (uuid: string) => ({ uuid, name: uuid, kcalPerServing: 100 }) as Food
const FOODS = ['Oats', 'Banana', 'Milk', 'Rice', 'Apple', 'Zucchini'].map(food)
const TODAY = '2026-12-26'

/** A log `day` of December, at an hour of its own so the later one is known. */
let n = 0
const log = (day: number, foodId: string, servings = 1, mealType: MealType = 'breakfast'): FoodLog =>
  ({ uuid: `l${n++}`, date: `2026-12-${String(day).padStart(2, '0')}`, foodId, servings, mealType, updatedAt: day * 1000 + (n % 1000) })

const OPENED = 26 * 1000 + 999
const list = (logs: FoodLog[], over: { meal?: MealType; searching?: boolean; date?: string; foods?: Food[] } = {}) =>
  foodRows(over.foods ?? FOODS, logs, lastUses(logs, OPENED), { meal: 'breakfast', date: TODAY, searching: false, ...over })
const names = (rows: ReturnType<typeof list>) => rows.map(r => (r.heading ? `[${r.heading}] ` : '') + r.food.name)

describe('the add-food list', () => {
  // Ten breakfasts: oats in all of them, milk in four, a banana in two; rice only at dinner
  const logs = [
    ...Array.from({ length: 10 }, (_, i) => log(i + 10, 'Oats', i === 9 ? 0.8 : 1)),
    ...[10, 12, 14, 16].map(d => log(d, 'Milk')),
    ...[11, 13].map(d => log(d, 'Banana')),
    ...[10, 11, 12, 13, 24].map(d => log(d, 'Rice', 2, 'dinner')),
  ]

  it('starts with what is usual at the meal, then the other recent foods, then the rest by name', () => {
    const rows = list(logs)
    expect(names(rows)).toEqual(['[Usual at breakfast] Oats', 'Milk', '[Other recent foods] Rice', 'Banana', '[All other foods] Apple', 'Zucchini'])
    expect(rows.map(r => r.often)).toEqual(['10 of 10 breakfasts', '4 of 10', undefined, undefined, undefined, undefined])
    // As much as the last time; what was never logged has no amount to add
    expect(rows.map(r => r.servings)).toEqual([0.8, 1, 2, 1, undefined, undefined])
  })

  it('follows the meal, with the amount eaten at it', () => {
    const more = [...logs, log(20, 'Rice', 0.5, 'lunch')]
    expect(names(list(more, { meal: 'dinner' }))[0]).toBe('[Usual at dinner] Rice')
    expect(list(more, { meal: 'dinner' })[0]).toMatchObject({ servings: 2, often: '5 of 5 dinners' })
    expect(names(list(more, { meal: 'lunch' }))[0]).toBe('[Recent foods] Rice') // once isn't usual
  })

  it('counts a day once, and wants a quarter of the meals', () => {
    const twice = [...logs, log(10, 'Banana'), log(11, 'Banana')] // three days now, two logs on one of them
    expect(list(twice).find(r => r.food.name === 'Banana')!.often).toBe('3 of 10')
    const rare = [...twice, ...[1, 2, 3, 20, 21, 22, 23, 24].map(d => log(d, 'Oats'))]
    expect(list(rare).find(r => r.food.name === 'Banana')!.often).toBeUndefined() // 3 of 18
  })

  it('stays put while foods are being added', () => {
    const before = names(list(logs))
    const added = [...logs, { ...log(26, 'Banana', 3), updatedAt: OPENED + 1 }, { ...log(26, 'Oats', 2), updatedAt: OPENED + 2 }]
    expect(names(list(added))).toEqual(before)
    // …with the new amounts, a usual food's too
    expect(list(added).slice(0, 4).map(r => [r.food.name, r.servings])).toEqual([['Oats', 2], ['Milk', 1], ['Rice', 2], ['Banana', 3]])
    // A food logged for the first time joins the top of the recent ones
    const first = [...added, { ...log(26, 'Zucchini'), updatedAt: OPENED + 3 }]
    expect(names(list(first))[2]).toBe('[Other recent foods] Zucchini')
  })

  it('looks at the days before the one being logged', () => {
    expect(list(logs, { date: '2026-12-13' })[0].often).toBe('3 of 3 breakfasts')
  })

  it('is one list while searching, and leaves out foods that are not offered', () => {
    const found = [food('Rice'), food('Apple'), food('Oats')]
    expect(names(list(logs, { searching: true, foods: found }))).toEqual(['Rice', 'Oats', 'Apple'])
    expect(names(list(logs, { foods: found }))).toEqual(['[Usual at breakfast] Oats', '[Other recent foods] Rice', '[All other foods] Apple'])
  })

  it('has no headings for someone who has logged nothing', () => {
    expect(names(list([]))).toEqual(['Apple', 'Banana', 'Milk', 'Oats', 'Rice', 'Zucchini'])
  })
})
