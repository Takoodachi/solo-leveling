import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import { resetDb } from '@/test/db'
import type { Exercise, Routine, Settings, Workout } from '@/types'
import { calorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import { loadQuest } from '@/features/gamification/quest'
import { planCommitment } from '@/features/nutrition/checkIn'
import { dayPlan, dayRoutine, planDone, trainingDays } from './dayPlan'

const now = Date.now()
const routine = (uuid: string, scheduleDays: number[], category: Routine['category'] = 'strength'): Routine =>
  ({ uuid, name: uuid, category, level: 'intermediate', exercises: [], scheduleDays, updatedAt: now })

// By name, as the app reads them: the stretch comes before the workout on Friday
const stretch = routine('Stretching Upper', [0, 5], 'stretching')
const upper = routine('Upper', [5])

/** A finished workout of one set of each exercise named. */
async function log(uuid: string, date: string, ...exercises: ('bench' | 'pec')[]): Promise<Workout> {
  const workout: Workout = { uuid, date, notes: '', durationMin: 20, createdAt: now, updatedAt: now }
  await db.workouts.put(workout)
  await db.workoutSets.bulkPut(exercises.map((exerciseId, i) => ({ uuid: `${uuid}-${i}`, workoutId: uuid, exerciseId, setIndex: i, updatedAt: now })))
  return workout
}

describe('a day with a workout and a stretch', () => {
  beforeEach(async () => {
    await resetDb()
    const exercise = { muscles: [], category: 'Chest', defaultUnit: 'kg', isCustom: false, updatedAt: now }
    await db.exercises.bulkPut([
      { ...exercise, uuid: 'bench', name: 'Bench', type: 'strength' },
      { ...exercise, uuid: 'pec', name: 'Pec Stretch', type: 'flexibility' },
    ] as unknown as Exercise[])
    await db.routines.bulkPut([stretch, upper])
  })

  it('holds both, and is about the workout', () => {
    expect(dayPlan([stretch, upper], 5)).toEqual({ workout: upper, stretch })
    expect(dayRoutine([stretch, upper], 5)).toBe(upper)
    expect(dayRoutine([stretch, upper], 0)).toBe(stretch) // Sunday holds the stretch alone
    expect(dayRoutine([stretch, upper], 1)).toBeUndefined()
    expect([...trainingDays([stretch, upper])]).toEqual([5])
  })

  it('isn’t done by the stretch alone; a day that only holds the stretch is', async () => {
    const stretched = await log('a', '2026-11-06', 'pec')
    expect(await planDone(upper, [stretched])).toBe(false)
    expect(await planDone(stretch, [stretched])).toBe(true)
    expect(await planDone(upper, [stretched, await log('b', '2026-11-06', 'bench', 'pec')])).toBe(true)
    expect(await planDone(upper, [])).toBe(false)
  })

  it('leaves the quest’s “do today’s workout” open after the stretch', async () => {
    // The Fridays whose quest asks for the planned routine
    const fridays = ['2026-11-06', '2026-11-13', '2026-11-20', '2026-11-27', '2026-12-04', '2026-12-11', '2026-12-18', '2026-12-25']
    const asks = async (day: string) => (await loadQuest(day)).objectives.find(o => o.id === 'workout')
    let day = ''
    for (const f of fridays) if (!day && (await asks(f))) day = f
    expect(day).not.toBe('')
    expect(await asks(day)).toMatchObject({ label: 'Do today’s Upper', done: false })
    await log('a', day, 'pec')
    expect(await asks(day)).toMatchObject({ done: false })
    await log('b', day, 'bench')
    expect(await asks(day)).toMatchObject({ done: true })
  })

  it('a stretch alone is no training day: not for the carbs, nor the check-in’s planned workouts', async () => {
    await db.settings.put({ id: 1, dynamicTargetsEnabled: false, updatedAt: now } as Settings)
    await db.targets.put({ id: 1, dailyKcal: 2350, dailyProtein: 175, dailyCarbs: 269, dailyFat: 64, updatedAt: now })
    expect((await calorieBudget('2026-11-06')).targets.carbs).toBeGreaterThan(269) // Friday
    expect((await calorieBudget('2026-11-08')).targets.carbs).toBeLessThan(269) // Sunday, the stretch alone
    await log('a', '2026-11-13', 'pec')
    await log('b', '2026-11-20', 'bench')
    expect(await planCommitment('2026-12-01')).toEqual({ planned: 4, done: 1 })
  })
})
