import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db'
import { copiesDb } from '@/db/copies'
import { wipeLocalData } from '@/db/seed'
import { useAuthStore } from '@/features/auth/authStore'
import { resetDb } from '@/test/db'
import type { Routine, Workout, WorkoutSet } from '@/types'

const stored = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => stored.get(key) ?? null,
  setItem: (key: string, value: string) => void stored.set(key, value),
  removeItem: (key: string) => void stored.delete(key),
})
const { compareCopy, keepWeeklyCopy, putBack } = await import('./backup')

const on = (day: string) => vi.setSystemTime(new Date(`${day}T09:00:00`))
const routine = (uuid: string, name: string, updatedAt = 1): Routine =>
  ({ uuid, name, category: 'strength', exercises: [{ exerciseId: 'ex-squat', sets: 3, reps: 8 }], scheduleDays: [1], updatedAt } as Routine)
const copyDays = async () => (await copiesDb.copies.toCollection().primaryKeys())
/** What the copy of `key` would offer: "gone: 1 routine (Leg day)". */
const offered = async (key: string) =>
  (await compareCopy((await copiesDb.copies.get(key))!)).map(l => `${l.gone ? 'gone' : 'changed'}: ${l.label}${l.names && ` (${l.names})`}`)

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  await resetDb()
  await copiesDb.copies.clear()
  stored.clear()
  useAuthStore.setState({ userId: null })
})
afterEach(() => vi.useRealTimers())

describe('the weekly copy', () => {
  it('is made once a week, and the last four are kept', async () => {
    await db.routines.add(routine('r1', 'Leg day'))
    for (const day of ['2026-12-01', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-20', '2026-12-27', '2027-01-03']) {
      on(day)
      await keepWeeklyCopy()
    }
    expect(await copyDays()).toEqual(['2026-12-08', '2026-12-20', '2026-12-27', '2027-01-03'])
  })

  it('waits for something to be logged, and for an account to have arrived whole', async () => {
    on('2026-12-01')
    await keepWeeklyCopy()
    expect(await copyDays()).toEqual([])
    await db.routines.add(routine('r1', 'Leg day'))
    useAuthStore.setState({ userId: 'me' })
    await keepWeeklyCopy() // signed in, nothing pulled yet
    expect(await copyDays()).toEqual([])
  })

  it('goes with the rest when the data is wiped (signing out)', async () => {
    on('2026-12-01')
    await db.routines.add(routine('r1', 'Leg day'))
    await keepWeeklyCopy()
    await wipeLocalData()
    expect(await copyDays()).toEqual([])
  })
})

describe('putting a copy back', () => {
  beforeEach(async () => {
    on('2026-12-01')
    await db.routines.bulkAdd([routine('r1', 'Leg day'), routine('r2', 'Push day')])
    await db.workouts.add({ uuid: 'w1', name: 'Leg day', date: '2026-11-30', updatedAt: 1 } as Workout)
    await db.workoutSets.bulkAdd([1, 2].map(n => ({ uuid: `s${n}`, workoutId: 'w1', exerciseId: 'ex-squat', setIndex: n, reps: 8, weight: 60, updatedAt: 1 } as WorkoutSet)))
    await db.dailyActivity.add({ uuid: 'steps-2026-12-01', date: '2026-12-01', steps: 4000, updatedAt: 1 })
    await keepWeeklyCopy()
  })

  it('offers what is gone and what really changed, and nothing else', async () => {
    expect(await offered('2026-12-01')).toEqual([])
    await db.workouts.delete('w1')
    await db.workoutSets.clear()
    await db.routines.put({ ...routine('r2', 'Push day (home)', 2) })
    await db.routines.put({ updatedAt: 5, scheduleDays: [1], exercises: [{ reps: 8, sets: 3, exerciseId: 'ex-squat' }], category: 'strength', name: 'Leg day', uuid: 'r1' } as Routine) // as the server sends it back
    await db.routines.add(routine('r3', 'New since'))
    await db.dailyActivity.update('steps-2026-12-01', { steps: 9000, updatedAt: 2 }) // only grew
    expect(await offered('2026-12-01')).toEqual(['gone: 1 workout, 2 sets (Leg day (Nov 30))', 'changed: 1 routine (Push day)'])
  })

  it('brings back only what was picked, as newer than its deletion', async () => {
    await db.routines.delete('r1')
    await db.workouts.delete('w1')
    await db.pendingDeletes.bulkAdd([
      { key: 'routines:r1', table: 'routines', uuid: 'r1', deletedAt: 5 },
      { key: 'workouts:w1', table: 'workouts', uuid: 'w1', deletedAt: 5 },
    ])
    on('2026-12-03')
    const lines = await compareCopy((await copiesDb.copies.get('2026-12-01'))!)
    await putBack(lines.filter(l => l.rows.routines))
    expect(await db.routines.get('r1')).toMatchObject({ name: 'Leg day', updatedAt: Date.now(), syncPending: true })
    expect(await db.workouts.get('w1')).toBeUndefined()
    expect((await db.pendingDeletes.toArray()).map(p => p.uuid)).toEqual(['w1'])
    expect(await copiesDb.copies.get('before')).toBeUndefined() // nothing was overwritten
  })

  it('keeps how things were before it overwrites something, so that can be put back too', async () => {
    await db.routines.update('r2', { name: 'Push day (home)', updatedAt: 2 })
    on('2026-12-03')
    await putBack(await compareCopy((await copiesDb.copies.get('2026-12-01'))!))
    expect((await db.routines.get('r2'))?.name).toBe('Push day')
    on('2026-12-04')
    await putBack(await compareCopy((await copiesDb.copies.get('before'))!))
    expect((await db.routines.get('r2'))?.name).toBe('Push day (home)')
    on('2026-12-08')
    await keepWeeklyCopy() // 'before' is no weekly copy: it neither counts as one nor takes a place
    expect(await copyDays()).toEqual(['2026-12-01', '2026-12-08', 'before'])
  })
})
