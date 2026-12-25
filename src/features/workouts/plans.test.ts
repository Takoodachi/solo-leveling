import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import { resetDb } from '@/test/db'
import type { Routine, Settings, WeekPlan } from '@/types'
import { calorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import { deleteRoutine, setDayRoutine } from './hooks/useRoutines'
import { choosePlan, createPlan, daysOf, deletePlan, renamePlan, restorePlan, weekOf } from './plans'

const now = Date.now()
const routine = (uuid: string, scheduleDays: number[], category: Routine['category'] = 'strength'): Routine =>
  ({ uuid, name: uuid, category, level: 'intermediate', exercises: [], scheduleDays, updatedAt: now })
/** Each routine's days, by name. */
const schedule = async () => Object.fromEntries((await db.routines.toArray()).map(r => [r.uuid, r.scheduleDays]))
const plans = async () => (await db.settings.get(1))?.weekPlans ?? []
const byName = async (name: string) => (await plans()).find(p => p.name === name)!

// Sunday first: PPL on Mon/Tue/Wed + Upper/Lower on Fri/Sat, and PPL twice a week
const PPL_UL = [null, 'push', 'pull', 'legs', null, 'upper', 'lower']
const PPL_TWICE = [null, 'push', 'pull', 'legs', 'push', 'pull', 'legs']

async function setUp() {
  await db.routines.bulkPut([routine('push', [1]), routine('pull', [2]), routine('legs', [3]), routine('upper', [5]), routine('lower', [6])])
  await createPlan('PPL + Upper/Lower')
  await createPlan('PPL twice')
  // The new plan is a copy of the week in use; the Schedule then edits it
  await setDayRoutine(4, { workout: 'push' })
  await setDayRoutine(5, { workout: 'pull' })
  await setDayRoutine(6, { workout: 'legs' })
}

describe('saved weekly plans', () => {
  beforeEach(resetDb)

  it('saves the week in use as a plan and puts it in use, moving nothing', async () => {
    await db.routines.bulkPut([routine('push', [1]), routine('pull', [2]), routine('legs', [3, 6])])
    await createPlan('PPL')
    expect(await plans()).toMatchObject([{ name: 'PPL', days: [null, 'push', 'pull', 'legs', null, null, 'legs'], active: true }])
    expect((await db.routines.toArray()).some(r => r.syncPending)).toBe(false)
    expect((await db.settings.get(1))?.syncPending).toBe(true)
  })

  it('switching puts the chosen plan on the schedule and keeps the week it replaces', async () => {
    await setUp()
    expect(weekOf(await db.routines.orderBy('name').toArray()).map(d => d.workout)).toEqual(PPL_TWICE)

    await choosePlan((await byName('PPL + Upper/Lower')).id)
    expect(await schedule()).toEqual({ push: [1], pull: [2], legs: [3], upper: [5], lower: [6] })
    // The Schedule's edits are what the plan it was in use for kept
    expect(await byName('PPL twice')).toMatchObject({ days: PPL_TWICE, active: false })
    expect(await byName('PPL + Upper/Lower')).toMatchObject({ active: true })
    expect((await plans()).filter(p => p.active)).toHaveLength(1)

    await choosePlan((await byName('PPL twice')).id)
    expect(await schedule()).toEqual({ push: [1, 4], pull: [2, 5], legs: [3, 6], upper: [], lower: [] })
    expect(await byName('PPL + Upper/Lower')).toMatchObject({ days: PPL_UL, active: false })
  })

  it('choosing the plan already in use writes nothing', async () => {
    await setUp()
    await db.routines.toCollection().modify({ syncPending: false })
    await choosePlan((await byName('PPL twice')).id)
    expect((await db.routines.toArray()).some(r => r.syncPending)).toBe(false)
  })

  it('a routine deleted since is a rest day in saved plans, and the plan stays', async () => {
    await setUp()
    await deleteRoutine('legs')
    const ul = await byName('PPL + Upper/Lower')
    expect(daysOf(ul, await db.routines.toArray()).map(d => d.workout)).toEqual([null, 'push', 'pull', null, null, 'upper', 'lower'])
    await choosePlan(ul.id)
    expect(await schedule()).toEqual({ push: [1], pull: [2], upper: [5], lower: [6] })
    // The plan it replaced lost only that routine's days
    expect((await byName('PPL twice')).days).toEqual([null, 'push', 'pull', null, 'push', 'pull', null])
  })

  it('renames, and removing the plan in use leaves its week, with Undo putting it back', async () => {
    await setUp()
    const twice = await byName('PPL twice')
    await renamePlan(twice.id, 'PPL ×2')
    expect((await plans()).map(p => p.name)).toEqual(['PPL + Upper/Lower', 'PPL ×2'])

    const removed = await deletePlan(twice.id)
    expect((await plans()).map(p => p.name)).toEqual(['PPL + Upper/Lower'])
    expect(await schedule()).toEqual({ push: [1, 4], pull: [2, 5], legs: [3, 6], upper: [], lower: [] })
    expect(removed).toMatchObject({ index: 1, plan: { name: 'PPL ×2', days: PPL_TWICE, active: true } })

    await restorePlan(removed!.plan, removed!.index)
    expect(await plans()).toMatchObject([{ name: 'PPL + Upper/Lower', active: false }, { name: 'PPL ×2', active: true }])
  })

  it('undoing a removal after another plan was put in use brings it back as a saved one', async () => {
    await setUp()
    const removed = await deletePlan((await byName('PPL twice')).id)
    await choosePlan((await byName('PPL + Upper/Lower')).id)
    await restorePlan(removed!.plan, removed!.index)
    expect(await byName('PPL twice')).toMatchObject({ days: PPL_TWICE, active: false })
    expect((await plans()).filter(p => p.active).map(p => p.name)).toEqual(['PPL + Upper/Lower'])
  })

  it('a day holds a workout and a stretch, each picked without touching the other', async () => {
    await db.routines.bulkPut([routine('upper', [5]), routine('lower', []), routine('stretch-upper', [], 'stretching'), routine('stretch-lower', [], 'stretching')])
    await setDayRoutine(5, { stretch: 'stretch-upper' })
    expect(await schedule()).toMatchObject({ upper: [5], 'stretch-upper': [5] })
    await setDayRoutine(5, { stretch: 'stretch-lower' })
    await setDayRoutine(5, { workout: 'lower' })
    expect(await schedule()).toEqual({ upper: [], lower: [5], 'stretch-upper': [], 'stretch-lower': [5] })
    await setDayRoutine(5, { workout: null })
    expect(await schedule()).toMatchObject({ lower: [], 'stretch-lower': [5] })
  })

  it('switching plans keeps each one’s stretches', async () => {
    await db.routines.bulkPut([routine('upper', [5]), routine('lower', []), routine('stretch', [2, 5], 'stretching')])
    await createPlan('With stretches')
    await createPlan('Lower week')
    await setDayRoutine(5, { workout: 'lower', stretch: null })
    await choosePlan((await byName('With stretches')).id)
    expect(await schedule()).toEqual({ upper: [5], lower: [], stretch: [2, 5] })
    await choosePlan((await byName('Lower week')).id)
    expect(await schedule()).toEqual({ upper: [], lower: [5], stretch: [2] })
  })

  it('a plan saved before a day could hold both still has its stretch day', async () => {
    await db.routines.bulkPut([routine('upper', []), routine('stretch', [], 'stretching')])
    const old: WeekPlan = { id: 'old', name: 'Old', days: [null, 'upper', null, null, null, 'stretch', null], active: false }
    await db.settings.put({ id: 1, weekPlans: [old], updatedAt: now } as Settings)
    await choosePlan('old')
    expect(await schedule()).toEqual({ upper: [1], stretch: [5] })
  })

  it('what reads the plan follows a switch: a workout day’s carbs come and go with it', async () => {
    await setUp()
    await db.settings.update(1, { dynamicTargetsEnabled: false } as Partial<Settings>)
    await db.targets.put({ id: 1, dailyKcal: 2350, dailyProtein: 175, dailyCarbs: 269, dailyFat: 64, updatedAt: now })
    const thursday = '2026-12-03'
    expect((await calorieBudget(thursday)).targets.carbs).toBeGreaterThan(269) // PPL twice trains Thursday
    await choosePlan((await byName('PPL + Upper/Lower')).id)
    expect((await calorieBudget(thursday)).targets.carbs).toBeLessThan(269) // a rest day gives the carbs back
  })
})
