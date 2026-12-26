import { beforeEach, describe, expect, it } from 'vitest'
import { BUILT_IN_EXERCISES } from '@/data/exercises'
import { db } from '@/db'
import { toDateStr } from '@/lib/date'
import { resetDb } from '@/test/db'
import type { RoutineExercise, WorkoutSet } from '@/types'
import { aimTag, blockTip, routineAims } from './aims'
import { orderEffect } from './fatigue'
import type { ProgressHint } from './progression'
import { routineBlocks } from './routineBlocks'

const BENCH = 'ex-barbell-bench-press'
const PULLDOWN = 'ex-lat-pulldown'
const PUSHUP = 'ex-push-up'
const HAMSTRING = 'ex-seated-forward-fold'
const RUN = 'ex-running'
const DAY = 86_400_000

const item = (exerciseId: string, sets: number, reps: number): RoutineExercise => ({ exerciseId, sets, reps, restSec: 90 })
const plan = (...exercises: RoutineExercise[]) => ({ uuid: 'r1', exercises })
/** A workout some days ago: each exercise with its sets, in order. */
async function trained(daysAgo: number, work: Record<string, Partial<WorkoutSet>[]>, more: { gym?: string; routineId?: string } = {}) {
  const at = Date.now() - daysAgo * DAY
  const uuid = `w${daysAgo}${more.gym ?? ''}`
  await db.workouts.put({ uuid, date: toDateStr(new Date(at)), name: 'Upper', durationMin: 60, createdAt: at, updatedAt: at, ...more } as never)
  await db.workoutSets.bulkPut(Object.entries(work).flatMap(([exerciseId, sets], b) => sets.map((s, i) => ({ uuid: `${uuid}-${b}-${i}`, workoutId: uuid, exerciseId, setIndex: b * 100 + i, updatedAt: at, ...s }))) as never[])
}
const sets = (weight: number, ...reps: number[]) => reps.map(r => ({ weight, reps: r }))
const tip = (kind: ProgressHint['kind'], fill?: ProgressHint['fill']): ProgressHint => ({ kind, title: '', why: '', fill })

beforeEach(async () => {
  await resetDb()
  await db.exercises.bulkPut(BUILT_IN_EXERCISES)
})

describe('a tip in a few characters', () => {
  it('names the weight and how far it moved', () => {
    expect(aimTag(tip('weight', { weight: 82.5, from: 75 }))).toEqual({ kind: 'weight', weight: '82.5 kg', says: 'up 7.5' })
    expect(aimTag(tip('weight', { weight: 47.3, from: 45 }))?.says).toBe('up 2.3')
    expect(aimTag(tip('weight', { weight: 15, from: 20 }), 'lb')).toEqual({ kind: 'weight', weight: '15 lb', says: '5 less help' })
    expect(aimTag(tip('reset', { weight: 56.5, from: 64 }))).toMatchObject({ weight: '56.5 kg', says: 'reset' })
  })

  it('only says what to do where the tip names no weight', () => {
    expect(aimTag(tip('weight'))).toEqual({ kind: 'weight', weight: undefined, says: 'make it harder' })
    expect(aimTag(tip('reps', { reps: [9, 8] }))).toEqual({ kind: 'reps', weight: undefined, says: 'add reps' })
    expect(aimTag(tip('start'))).toBeUndefined()
  })
})

describe('a routine’s page', () => {
  it('has last time and today’s aim for each lift, and last time alone for a stretch or a run', async () => {
    await trained(3, {
      [BENCH]: sets(60, 8, 8, 8),
      [PULLDOWN]: sets(50, 10, 9, 8),
      [PUSHUP]: sets(0, 12, 10, 9),
      [HAMSTRING]: [{ duration: 0.5 }, { duration: 0.75 }],
      [RUN]: [{ duration: 28, distanceKm: 5.2 }],
    })
    const { gym, aims } = await routineAims(plan(item(BENCH, 3, 8), item(PULLDOWN, 3, 10), item(PUSHUP, 3, 20), item(HAMSTRING, 2, 30), item(RUN, 1, 30)), false)
    expect(gym).toBeUndefined()
    expect(aims.map(a => a?.last)).toEqual(['60 kg × 8 · 8 · 8', '50 kg × 10 · 9 · 8', '12 · 10 · 9 reps', '30 · 45 s', '28 min · 5.2 km'])
    expect(aims.map(a => a?.tag && [a.tag.weight, a.tag.says])).toEqual([['62.5 kg', 'up 2.5'], ['50 kg', 'add reps'], [undefined, 'add reps'], undefined, undefined])
  })

  it('says what the workout’s card will once everything before it is done', async () => {
    // Last time the bench came first; the routine now has a chest press before it
    await trained(3, { [BENCH]: sets(60, 8, 8, 8) })
    const items = [item('ex-machine-chest-press', 4, 10), item(BENCH, 3, 8)]
    const [press, bench] = (await routineBlocks(items, undefined)).filter(b => b !== undefined)
    const ranks = { context: null }
    const fresh = blockTip(bench, orderEffect([press, bench], 1), ranks)
    const tired = blockTip(bench, orderEffect([{ ...press, sets: press.sets.map(s => ({ ...s, done: true })) }, bench], 1), ranks)
    expect([fresh?.kind, tired?.kind]).toEqual(['weight', 'hold'])
    const { aims } = await routineAims(plan(...items), false)
    expect(aims[1]?.tag).toEqual(aimTag(tired!, 'kg'))
  })

  it('shows only the last times with the tips off, and nothing for what was never logged', async () => {
    await trained(3, { [BENCH]: sets(60, 8, 8, 8) })
    await db.settings.put({ id: 1, workoutTips: false })
    const { aims } = await routineAims(plan(item(BENCH, 3, 8), item(PULLDOWN, 3, 10), item('gone', 3, 10)), false)
    expect(aims).toEqual([{ last: '60 kg × 8 · 8 · 8', newHere: false, tag: undefined }, { last: undefined, newHere: false, tag: undefined }, undefined])
  })

  it('reads a machine at the gym the workout would start at', async () => {
    await db.settings.put({ id: 1, gyms: [{ id: 'gym-1', name: 'Home', ranked: true }, { id: 'gym-b', name: 'Campus' }] })
    await trained(9, { [PULLDOWN]: sets(64, 9, 8, 7), [BENCH]: sets(60, 8, 8, 8) }, { routineId: 'r1' })
    await trained(2, { [BENCH]: sets(65, 6, 6, 6) }, { gym: 'gym-b', routineId: 'r2' })
    const items = [item(PULLDOWN, 3, 8), item(BENCH, 3, 8)]
    const home = await routineAims(plan(...items), false)
    expect(home.gym).toBe('Home')
    expect(home.aims.map(a => a?.last)).toEqual(['64 kg × 9 · 8 · 7', '65 kg × 6 · 6 · 6'])
    // The other routine was done at the other gym, where the pulldown is new
    const campus = await routineAims({ uuid: 'r2', exercises: items }, false)
    expect(campus.gym).toBe('Campus')
    expect(campus.aims[0]).toMatchObject({ last: undefined, newHere: true, tag: undefined })
    // A template starts where the last workout was
    expect((await routineAims(plan(...items), true)).gym).toBe('Campus')
  })

  it('reads a lift logged in pounds in pounds, to a tenth', async () => {
    await trained(3, { [BENCH]: sets(60, 8, 8, 8) })
    await db.exerciseNotes.put({ uuid: `note-${BENCH}`, exerciseId: BENCH, text: '', unit: 'lb', updatedAt: 0 } as never)
    const [bench] = (await routineAims(plan(item(BENCH, 3, 8)), false)).aims
    expect(bench?.last).toBe('132.3 lb × 8 · 8 · 8')
    expect(bench?.tag?.weight).toBe('137.5 lb')
  })
})
