import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import { resetDb } from '@/test/db'
import type { Exercise, Settings, Workout, WorkoutSet, YearGoal } from '@/types'
import { homeWidgetsFrom } from '@/features/dashboard/homeWidgets'
import { countBetween, countedView, goalSeason, goalsFrom, goalViews, liftBests, liftView, liveGoals, loadGoalSetup, nextGoalYear, paceOf, saveYearGoals, suggestedWeight } from './yearGoals'

const workouts = (target: number): YearGoal => ({ kind: 'workouts', target })
const lift = (exerciseId: string, target = 100): YearGoal => ({ kind: 'lift', exerciseId, target, from: 80 })

describe('reading saved goals', () => {
  it('drops what isn’t a goal, a second one for the same thing, and any past three', () => {
    const items = [
      null, 'bench', { kind: 'weight', target: 70 }, { kind: 'steps', target: '3000000' }, { kind: 'workouts', target: -5 }, { kind: 'workouts', target: NaN },
      { kind: 'lift', target: 100 }, workouts(200), workouts(300), { ...lift('a'), from: 'x' }, lift('b'), lift('a', 120), lift('c'),
    ]
    expect(goalsFrom({ year: 2027, items })).toEqual({ year: 2027, items: [workouts(200), { ...lift('a'), from: 0 }, lift('b')] })
  })

  it('reads anything else as no goals', () => {
    for (const saved of [undefined, null, 'x', 7, [], {}, { year: 2027 }, { year: '2027', items: [workouts(200)] }, { year: 2027, items: {} }, { year: 2027, items: [] }]) {
      expect(goalsFrom(saved)).toBeUndefined()
    }
  })

  it('shows them until their year is over, and offers the next', () => {
    const settings = { look: { goals: { year: 2027, items: [workouts(200)] } } }
    expect(liveGoals(settings, '2026-12-26')?.year).toBe(2027)
    expect(liveGoals(settings, '2027-12-31')?.year).toBe(2027)
    expect(liveGoals(settings, '2028-01-01')).toBeUndefined()
    expect(['2026-12-26', '2027-01-31', '2027-11-30', '2027-12-26'].map(nextGoalYear)).toEqual([2027, 2027, 2027, 2028])
    expect(['2026-12-25', '2026-12-26', '2027-01-01', '2027-01-31', '2027-02-01'].map(goalSeason)).toEqual([false, true, true, true, false])
  })
})

describe('the pace of a counted goal', () => {
  const at = (done: number, day: string, target = 200) => countedView({ kind: 'workouts', target }, done, 2027, day)

  it('says it starts January 1 until then', () => {
    expect(at(0, '2026-12-26')).toEqual({ kind: 'workouts', title: '200 workouts', now: 'about 4 a week', status: 'starts January 1', at: 0 })
  })

  it('asks for nothing on the first day', () => {
    expect(at(0, '2027-01-01')).toMatchObject({ now: '0 done', status: 'on pace', at: 0, today: 1 / 365 })
  })

  it('tells ahead, on pace, and what gets there from behind', () => {
    // March 29 is the 88th day: 48 workouts would be on pace, one or two either way still are
    expect(at(52, '2027-03-29')).toMatchObject({ now: '52 done', status: '4 ahead of pace', at: 0.26 })
    expect(at(50, '2027-03-29').status).toBe('on pace')
    expect(at(47, '2027-03-29').status).toBe('on pace')
    expect(at(45, '2027-03-29').status).toBe('4 a week gets there')
    expect(at(20, '2027-03-29').status).toBe('5 a week gets there')
  })

  it('says what’s left when no weekly number helps any more', () => {
    expect(at(60, '2027-10-01').status).toBe('140 to go')
    expect(at(198, '2027-12-28').status).toBe('2 to go')
  })

  it('counts a day’s steps and a week’s km the same way', () => {
    const steps = (done: number) => countedView({ kind: 'steps', target: 3_000_000 }, done, 2027, '2027-03-29')
    expect(steps(702_000)).toMatchObject({ title: '3,000,000 steps', now: '702,000 so far', status: 'on pace' })
    expect(steps(600_000).status).toBe('8,700 a day gets there')
    expect(countedView({ kind: 'distance', target: 1000 }, 200.5, 2027, '2027-03-29')).toMatchObject({ title: '1,000 km of cardio', now: '200.5 km so far', status: '21 km a week gets there' })
  })

  it('stops at reached, with no line for today', () => {
    const reached = at(210, '2027-11-02')
    expect(reached).toMatchObject({ now: '210 done', status: 'reached', at: 1 })
    expect(reached.today).toBeUndefined()
  })

  it('judges a target before it’s set', () => {
    expect(paceOf('workouts', 208, 365)).toBe('about 4 a week')
    expect(paceOf('steps', 3_650_000, 365)).toBe('about 10,000 a day')
    expect(paceOf('distance', 20, 365)).toBe('less than 1 km a week')
  })
})

describe('a lift goal', () => {
  it('fills with the way travelled since it was set', () => {
    const bench = (best: number, unit: 'kg' | 'lb' = 'kg') => liftView({ target: 100, from: 80 }, best, 'Bench', unit)
    expect(bench(87.5)).toEqual({ kind: 'lift', title: 'Bench 100 kg', now: 'best 87.5 kg', status: '12.5 kg to go', at: 0.375 })
    expect(bench(100)).toMatchObject({ status: 'reached', at: 1 })
    expect(bench(75).at).toBe(0) // sets removed since
    expect(liftView({ target: 90, from: 100 }, 80, 'Pulldown', 'kg')).toMatchObject({ status: '10 kg to go', at: 0 }) // another gym counts now
    expect(bench(0).now).toBe('no set yet')
    // Set and shown in the unit the lift is logged in: 185 and 225 lb
    expect(liftView({ target: 102.06, from: 79.38 }, 83.91, 'Bench', 'lb')).toMatchObject({ title: 'Bench 225 lb', now: 'best 185 lb', status: '40 lb to go' })
  })

  it('suggests about a tenth over the best, at a weight the lift goes up by', () => {
    expect(suggestedWeight('Barbell Bench Press', 87.5, 'kg')).toBe(97.5)
    expect(suggestedWeight('Lat Pulldown', 50, 'kg')).toBe(55)
    expect(suggestedWeight('Barbell Bench Press', 83.91, 'lb')).toBeCloseTo(92.99, 2) // 185 lb → 205
  })
})

const exercise = (uuid: string, name: string, type: Exercise['type'] = 'strength') => ({ uuid, name, type, category: 'Chest', defaultUnit: type === 'cardio' ? 'km' : 'kg', isCustom: false, updatedAt: 0 }) as Exercise
const [bench, pulldown, assisted, run] = [exercise('bench', 'Barbell Bench Press'), exercise('pulldown', 'Lat Pulldown'), exercise('assisted', 'Assisted Pull-Up', 'bodyweight'), exercise('run', 'Running', 'cardio')]

let count = 0
async function logWorkout(date: string, sets: (Partial<WorkoutSet> & { exerciseId: string })[], gym?: string) {
  const workout: Workout = { uuid: `w${count++}`, date, notes: '', durationMin: 60, createdAt: count, updatedAt: 1, ...(gym ? { gym } : {}) }
  await db.workouts.put(workout)
  await db.workoutSets.bulkPut(sets.map((s, i) => ({ uuid: `${workout.uuid}-${i}`, workoutId: workout.uuid, setIndex: i, updatedAt: 1, ...s })))
}

describe('goals against what’s logged', () => {
  beforeEach(async () => {
    await resetDb()
    await db.exercises.bulkPut([bench, pulldown, assisted, run])
  })

  it('counts the year’s workouts, each day’s steps once and cardio’s distance alone', async () => {
    await logWorkout('2026-12-31', [{ exerciseId: 'run', distanceKm: 9 }])
    await logWorkout('2027-01-01', [{ exerciseId: 'run', distanceKm: 5.2 }, { exerciseId: 'bench', weight: 60, reps: 8 }])
    await logWorkout('2027-12-31', [{ exerciseId: 'run', distanceKm: 10.1 }, { exerciseId: 'bench', distanceKm: 3 }])
    await db.dailyActivity.bulkPut([['a', '2027-01-02', 8000], ['b', '2027-01-02', 9000], ['c', '2027-01-03', 1000], ['d', '2026-12-31', 7000]]
      .map(([uuid, date, steps]) => ({ uuid, date, steps, updatedAt: 1 }) as never))
    const inYear = (kind: 'workouts' | 'steps' | 'distance') => countBetween(kind, '2027-01-01', '2027-12-31')
    expect([await inYear('workouts'), await inYear('steps'), await inYear('distance')]).toEqual([2, 10_000, 15.3])
  })

  it('takes the heaviest ordinary set, a machine’s at the gym that counts, and no assisted lift', async () => {
    await db.settings.put({ id: 1, gyms: [{ id: 'gym-1', name: 'Home', ranked: true }, { id: 'b', name: 'Campus' }] } as Settings)
    await logWorkout('2026-10-01', [{ exerciseId: 'bench', weight: 80, reps: 5 }, { exerciseId: 'bench', weight: 95, reps: 6, kind: 'partials' }, { exerciseId: 'assisted', weight: 30, reps: 8 }])
    await logWorkout('2026-10-08', [{ exerciseId: 'pulldown', weight: 50, reps: 10 }])
    await logWorkout('2026-10-09', [{ exerciseId: 'pulldown', weight: 70, reps: 10 }, { exerciseId: 'bench', weight: 85, reps: 1 }], 'b')
    expect((await liftBests()).map(l => [l.exercise.uuid, l.best, l.sessions])).toEqual([['bench', 85, 2], ['pulldown', 50, 1]])
    expect((await liftBests('pulldown'))[0].best).toBe(50)
    const views = await goalViews({ year: 2027, items: [lift('bench'), workouts(200)] }, '2026-12-26')
    expect(views.map(v => v.status)).toEqual(['15 kg to go', 'starts January 1'])
  })

  it('suggests from the user’s own numbers', async () => {
    await db.settings.put({ id: 1, weeklyWorkoutGoal: 4, dailyStepGoal: 8000 } as Settings)
    expect((await loadGoalSetup('2026-12-26')).counted).toMatchObject({
      workouts: { suggested: 208 }, steps: { suggested: 2_920_000 }, distance: { suggested: 260 },
    })
    await logWorkout('2027-06-20', [{ exerciseId: 'run', distanceKm: 84 }])
    // Halfway through the year: what's done, and 27 more weeks at that rate
    const { year, left, counted } = await loadGoalSetup('2027-07-01')
    expect({ year, left }).toEqual({ year: 2027, left: 184 })
    expect(counted).toMatchObject({ workouts: { done: 1, suggested: 105 }, distance: { done: 84, suggested: 270 } })
  })
})

describe('saving goals', () => {
  beforeEach(resetDb)
  const saved = async () => {
    const settings = await db.settings.get(1)
    return { onHome: homeWidgetsFrom(settings).includes('goals'), goals: goalsFrom(settings?.look?.goals), look: settings?.look }
  }

  it('puts the card on Home with a year’s first goals only, and takes it off with the last', async () => {
    await db.settings.put({ id: 1, homeWidgets: ['workout', 'macros', 'rank'], look: { text: 'large' } } as Settings)
    await saveYearGoals(2027, [workouts(200)])
    expect((await db.settings.get(1))?.homeWidgets).toEqual(['workout', 'macros', 'goals', 'rank'])
    expect((await saved()).look?.text).toBe('large')

    // Taken off Home by hand: changing the goals leaves it off, next year's bring it back
    await db.settings.update(1, { homeWidgets: ['workout'] })
    await saveYearGoals(2027, [workouts(180)])
    expect(await saved()).toMatchObject({ onHome: false, goals: { year: 2027, items: [workouts(180)] } })
    await saveYearGoals(2028, [workouts(150)])
    expect((await saved()).onHome).toBe(true)

    await saveYearGoals(2028, [])
    expect(await saved()).toMatchObject({ onHome: false, goals: undefined, look: { text: 'large' } })
  })
})
