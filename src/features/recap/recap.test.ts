import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import { resetDb } from '@/test/db'
import type { Exercise, Settings, WorkoutSet } from '@/types'
import { setPause } from '@/features/workouts/pause'
import { periodDates } from './period'
import { headline } from './headline'
import { bestsOf, buildRecap, trainedMonths } from './recap'

const week = '2026-11-02' // a Monday

describe('the recap’s workout goal', () => {
  beforeEach(resetDb)

  it('counts only the days training wasn’t paused, and a paused week is nothing logged', async () => {
    await db.settings.put({ id: 1, weeklyWorkoutGoal: 4, updatedAt: Date.now() } as Settings)
    expect((await buildRecap('week', week)).workoutGoal).toBe(4)
    await setPause('2026-11-05', '2026-11-09') // Thursday to Sunday
    expect((await buildRecap('week', week)).workoutGoal).toBe(2) // 4 × 3/7
    await setPause('2026-11-02', '2026-11-09')
    const paused = await buildRecap('week', week)
    expect(paused.workoutGoal).toBe(0)
    expect(paused.empty).toBe(true)
  })
})

describe('the grid of days trained', () => {
  const year = periodDates('year', '2026-01-01')
  const rows = (today: string, since: string, trainedDays: string[]) => trainedMonths({ dates: year, since, trainedDays }, today)

  it('begins at the first month trained in, and draws nothing before the first day logged', () => {
    const months = rows('2027-01-04', '2026-09-21', ['2026-09-21', '2026-10-05', '2026-12-31'])
    expect(months.map(m => m.month)).toEqual(['2026-09', '2026-10', '2026-11', '2026-12'])
    expect(months.map(m => m.days.length)).toEqual([30, 31, 30, 31])
    expect(months[0].days.slice(18, 23)).toEqual([null, null, true, false, false])
    expect(months.map(m => m.days.filter(Boolean).length)).toEqual([1, 1, 0, 1])
    // Food logged since June: still from September, whose days before the workout are days like any other
    const fed = rows('2027-01-04', '2026-06-03', ['2026-09-21'])
    expect(fed.map(m => m.month)).toEqual(['2026-09', '2026-10', '2026-11', '2026-12'])
    expect(fed[0].days.slice(18, 22)).toEqual([false, false, true, false])
  })

  it('leaves the days to come of a year still going undrawn', () => {
    const months = rows('2026-02-03', '2026-01-01', ['2026-01-10', '2026-02-03'])
    expect(months.map(m => m.month)).toEqual(['2026-01', '2026-02'])
    expect(months[1].days.slice(0, 5)).toEqual([false, false, true, null, null])
  })
})

describe('the year’s days and new bests', () => {
  beforeEach(resetDb)

  it('gives each trained day once, and what beat everything before the year', async () => {
    const kinds = { bench: ['Barbell Bench Press', 'strength'], pulldown: ['Lat Pulldown', 'strength'], squat: ['Back Squat', 'strength'], run: ['Running', 'cardio'] }
    await db.exercises.bulkPut(Object.entries(kinds).map(([uuid, [name, type]]) => ({ uuid, name, type, category: 'Chest', defaultUnit: 'kg', isCustom: false, updatedAt: 0 }) as Exercise))
    await db.settings.put({ id: 1, gyms: [{ id: 'gym-1', name: 'Home' }, { id: 'b', name: 'Campus' }] } as Settings)
    const log = async (uuid: string, date: string, gym: string | undefined, ...sets: Partial<WorkoutSet>[]) => {
      await db.workouts.put({ uuid, date, gym, notes: '', durationMin: 60, createdAt: Date.parse(date), updatedAt: 1 })
      await db.workoutSets.bulkPut(sets.map((s, i) => ({ uuid: `${uuid}-${i}`, workoutId: uuid, setIndex: i, updatedAt: 1, ...s }) as WorkoutSet))
    }
    await log('a', '2025-12-30', undefined, { exerciseId: 'bench', weight: 80, reps: 5 }, { exerciseId: 'pulldown', weight: 60, reps: 10 }, { exerciseId: 'run', distanceKm: 5 })
    await log('b', '2025-12-31', 'b', { exerciseId: 'pulldown', weight: 40, reps: 10 })
    await log('c', '2026-03-01', 'b', { exerciseId: 'pulldown', weight: 50, reps: 10 }, { exerciseId: 'squat', weight: 100, reps: 5 }, { exerciseId: 'run', distanceKm: 8 })
    await log('d', '2026-03-01', undefined, { exerciseId: 'bench', weight: 85, reps: 5 }, { exerciseId: 'bench', weight: 200, reps: 9, kind: 'partials' })
    await log('e', '2027-01-02', undefined, { exerciseId: 'bench', weight: 120, reps: 5 })

    // The squat, done once, has nothing to beat, and a machine's best is its gym's own
    const bests = async () => (await bestsOf('2026-01-01', '2026-12-31')).map(b => [b.name, b.from, b.to, b.kind])
    expect(await bests()).toEqual([
      ['Running', 5, 8, 'distance'],
      ['Lat Pulldown · Campus', 53.3, 66.7, '1rm'],
      ['Barbell Bench Press', 93.3, 99.2, '1rm'],
    ])
    const recap = await buildRecap('year', '2026-01-01')
    expect(recap.trainedDays).toEqual(['2026-03-01'])
    expect(headline(recap)).toBe('2 workouts and 3 new bests.')

    // First done in the year: set against its first session, whichever was saved first
    await log('0-later', '2026-05-01', undefined, { exerciseId: 'squat', weight: 110, reps: 5 }, { exerciseId: 'squat', weight: 90, reps: 5 })
    expect((await bests())[2]).toEqual(['Back Squat', 116.7, 128.3, '1rm'])
  })
})
