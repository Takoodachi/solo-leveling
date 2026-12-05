import { beforeEach, describe, expect, it } from 'vitest'
import { BUILT_IN_EXERCISES } from '@/data/exercises'
import { db } from '@/db'
import { toDateStr } from '@/lib/date'
import { resetDb } from '@/test/db'
import type { Exercise, Gym, Settings, Workout } from '@/types'
import { computeRanks } from '@/features/ranks/computeRanks'
import { FIRST_GYM, addGym, gymsOf, historyAt, rankGym, rankedGym, removeGym, splitsByGym, type GymSession } from './gyms'
import { suggestProgress } from './progression'
import { blockHistory, findNewBests, getWorkoutWithSets } from './hooks/useWorkoutHistory'
import { useWorkoutStore } from './store'
import { emptySet } from './types'

const ex = (id: string): Exercise => {
  const found = BUILT_IN_EXERCISES.find(e => e.uuid === id)
  if (!found) throw new Error(`no ${id}`)
  return found
}
const legPress = ex('ex-leg-press')
const bench = ex('ex-barbell-bench-press')
const assisted = ex('ex-assisted-pull-up')
const GYM_B = 'gym-b'
const GYMS: Gym[] = [{ id: FIRST_GYM, name: 'Home gym', ranked: true }, { id: GYM_B, name: 'Campus' }]

const DAY = 86_400_000
const now = Date.now()
const sets = (weight: number, ...reps: number[]) => reps.map(r => ({ weight, reps: r }))
const session = (daysAgo: number, gym: string, weight: number, ...reps: number[]): GymSession => ({ at: now - daysAgo * DAY, gym, sets: sets(weight, ...reps) })

describe('which lifts keep their numbers apart at each gym', () => {
  it('is machines, cables and Smith machines, not free weights or bodyweight', () => {
    expect(splitsByGym(legPress)).toBe(true)
    expect(splitsByGym(ex('ex-lat-pulldown'))).toBe(true)
    expect(splitsByGym(ex('ex-smith-machine-squat'))).toBe(true)
    expect(splitsByGym(assisted)).toBe(true)
    expect(splitsByGym(bench)).toBe(false)
    expect(splitsByGym(ex('ex-dumbbell-curl'))).toBe(false)
    expect(splitsByGym(ex('ex-single-leg-calf-raise'))).toBe(false)
    expect(splitsByGym(ex('ex-pull-up'))).toBe(false)
  })
})

describe('a machine’s history at one gym', () => {
  it('reads its own sessions, and carries over what the other gym gained since', () => {
    // Here 10 days ago; there 12 days ago (before it) and 3 days ago (since), about 10% stronger
    const all = [session(3, GYM_B, 88, 10, 10), session(10, FIRST_GYM, 100, 8, 8), session(12, GYM_B, 80, 10, 10), session(17, FIRST_GYM, 100, 8, 8)]
    const view = historyAt(all, FIRST_GYM, GYMS, now)
    expect(view.past.map(s => s.gym)).toEqual([FIRST_GYM, FIRST_GYM])
    expect(view.transfer?.from).toBe('Campus')
    expect(view.transfer?.ratio).toBeCloseTo(1.1)
    // Away from the lift is counted from the last session anywhere, and gaining there isn't a plateau here
    expect(view.trend).toMatchObject({ gapDays: 3, flat: 1 })
    expect(view.elsewhere).toBeUndefined()
  })

  it('carries nothing over without a session there from before, or when it barely moved', () => {
    expect(historyAt([session(3, GYM_B, 88, 10), session(10, FIRST_GYM, 100, 8)], FIRST_GYM, GYMS, now).transfer).toBeUndefined()
    const same = [session(3, GYM_B, 80, 10), session(10, FIRST_GYM, 100, 8), session(12, GYM_B, 80, 10)]
    expect(historyAt(same, FIRST_GYM, GYMS, now).transfer).toBeUndefined()
    // Far stronger: no more than 15%
    const far = [session(3, GYM_B, 150, 10), session(10, FIRST_GYM, 100, 8), session(12, GYM_B, 80, 10)]
    expect(historyAt(far, FIRST_GYM, GYMS, now).transfer?.ratio).toBeCloseTo(1.15)
  })

  it('never done here: no numbers, only the last session elsewhere', () => {
    const view = historyAt([session(3, GYM_B, 80, 10, 9), session(12, FIRST_GYM, 100, 8)], 'gym-c', GYMS, now)
    expect(view.past).toEqual([])
    expect(view.trend).toBeUndefined()
    expect(view.elsewhere).toEqual({ from: 'Campus', sets: sets(80, 10, 9) })
  })
})

describe('the tip at a gym', () => {
  it('expects more reps after progress at the other gym', () => {
    const hint = suggestProgress({ exercise: legPress, lastSets: sets(100, 8, 8, 8), trend: { gapDays: 3, flat: 1 }, targetReps: 12, transfer: { ratio: 1.1, from: 'Campus' } })
    expect(hint?.why).toContain('Up about 10% at Campus since you were last here, so expect about 4 reps more.')
    const without = suggestProgress({ exercise: legPress, lastSets: sets(100, 8, 8, 8), trend: { gapDays: 3, flat: 1 }, targetReps: 12 })
    expect(without?.why).not.toContain('Campus')
  })

  it('leaves the help on an assisted move alone', () => {
    const hint = suggestProgress({ exercise: assisted, lastSets: sets(30, 8, 8), trend: { gapDays: 3, flat: 1 }, targetReps: 10, transfer: { ratio: 1.1, from: 'Campus' } })
    expect(hint?.why).not.toContain('Campus')
  })

  it('the first time at a gym, shows what was done at the other', () => {
    const hint = suggestProgress({ exercise: legPress, targetReps: 10, elsewhere: { from: 'Campus', sets: sets(80, 10, 9) } })
    expect(hint).toMatchObject({ kind: 'start', title: 'First time at this gym' })
    expect(hint?.why).toBe('Last time at Campus: 10 · 9 at 80 kg. Machines differ between gyms, so find a weight here for about 10 reps.')
    expect(hint?.fill).toBeUndefined()
  })
})

describe('the gyms list', () => {
  it('reads only well-formed gyms', () => {
    const raw = [{ id: FIRST_GYM, name: ' Home ', ranked: true }, { id: FIRST_GYM, name: 'Twice' }, { name: 'No id' }, 'junk', { id: GYM_B, name: 'Campus', ranked: 'yes' }]
    expect(gymsOf({ gyms: raw as unknown as Gym[] })).toEqual([{ id: FIRST_GYM, name: 'Home', ranked: true }, { id: GYM_B, name: 'Campus' }])
    expect(gymsOf({ gyms: null })).toEqual([])
  })

  it('starts from the first gym, keeps it, and keeps one gym counting for ranks', () => {
    const two = addGym([], GYM_B)
    expect(two).toEqual([{ id: FIRST_GYM, name: 'Gym 1', ranked: true }, { id: GYM_B, name: 'Gym 2' }])
    expect(removeGym(two, FIRST_GYM)).toBe(two)
    const moved = rankGym(two, GYM_B)
    expect(rankedGym(moved)).toBe(GYM_B)
    expect(rankedGym(removeGym(moved, GYM_B))).toBe(FIRST_GYM)
  })
})

let count = 0
/** A workout `daysAgo` at `gym`, each lift's sets at one weight. */
async function logWorkout(daysAgo: number, gym: string | undefined, lifts: [Exercise, number, number[]][]): Promise<Workout> {
  const at = now - daysAgo * DAY
  const workout: Workout = { uuid: `w${count++}`, date: toDateStr(new Date(at)), notes: '', durationMin: 60, createdAt: at, updatedAt: at, ...(gym ? { gym } : {}) }
  await db.workouts.put(workout)
  await db.workoutSets.bulkPut(lifts.flatMap(([exercise, weight, reps], b) => reps.map((r, i) => (
    { uuid: `${workout.uuid}-${b}-${i}`, workoutId: workout.uuid, exerciseId: exercise.uuid, setIndex: b * 100 + i, weight, reps: r, updatedAt: at }
  ))))
  return workout
}

describe('history, bests and ranks with two gyms', () => {
  beforeEach(async () => {
    await resetDb()
    await db.exercises.bulkPut([legPress, bench])
    await db.settings.put({ id: 1, sex: 'male', gyms: GYMS, updatedAt: now } as Settings)
    await db.bodyMetrics.put({ uuid: 'weight', date: toDateStr(new Date(now - 20 * DAY)), weightKg: 80, updatedAt: now })
  })

  it('gives a machine each gym’s numbers, and free weights the latest anywhere', async () => {
    await logWorkout(10, undefined, [[legPress, 100, [10, 10]], [bench, 60, [8, 8]]])
    await logWorkout(5, GYM_B, [[legPress, 80, [10, 10]], [bench, 62.5, [8, 8]]])
    const home = await blockHistory(legPress.uuid, FIRST_GYM)
    expect(home.lastSets?.[0]).toMatchObject({ weight: 100, reps: 10 })
    expect(home.best).toBeCloseTo(100 * (1 + 10 / 30))
    expect((await blockHistory(legPress.uuid, GYM_B)).lastSets?.[0]).toMatchObject({ weight: 80 })
    expect((await blockHistory(bench.uuid, FIRST_GYM)).lastSets?.[0]).toMatchObject({ weight: 62.5 })
    const fresh = await blockHistory(legPress.uuid, 'gym-c')
    expect(fresh.lastSets).toBeUndefined()
    expect(fresh.best).toBe(0)
    expect(fresh.elsewhere).toMatchObject({ from: 'Campus', sets: [{ weight: 80, reps: 10 }, { weight: 80, reps: 10 }] })
  })

  it('reads as before for an account without gyms', async () => {
    await db.settings.put({ id: 1, sex: 'male', updatedAt: now } as Settings)
    await logWorkout(10, undefined, [[legPress, 100, [10]]])
    await logWorkout(5, undefined, [[legPress, 110, [10]]])
    const history = await blockHistory(legPress.uuid)
    expect(history.lastSets?.[0]).toMatchObject({ weight: 110 })
    expect(history.transfer).toBeUndefined()
    expect(history.elsewhere).toBeUndefined()
  })

  it('counts a machine’s new best against the same gym only', async () => {
    await logWorkout(10, undefined, [[legPress, 100, [10]]])
    await logWorkout(8, GYM_B, [[legPress, 80, [10]]])
    const there = await logWorkout(1, GYM_B, [[legPress, 85, [10]]])
    const bests = await findNewBests((await getWorkoutWithSets(there.uuid))!)
    expect(bests).toHaveLength(1)
    expect(bests[0].previous).toBeCloseTo(106.7, 1)
    // The first time at a gym has nothing to beat there
    const first = await logWorkout(0, 'gym-c', [[legPress, 200, [10]]])
    expect(await findNewBests((await getWorkoutWithSets(first.uuid))!)).toEqual([])
  })

  it('ranks machines at the ranked gym only', async () => {
    await logWorkout(10, undefined, [[legPress, 100, [10]]])
    await logWorkout(5, GYM_B, [[legPress, 300, [10]], [bench, 100, [5]]])
    const lift = async (id: string) => (await computeRanks()).lifts.find(l => l.exerciseId === id)
    expect((await lift(legPress.uuid))?.best.weight).toBe(100)
    // Free weights count wherever they were lifted
    expect((await lift(bench.uuid))?.best.weight).toBe(100)
    await db.settings.put({ id: 1, sex: 'male', gyms: rankGym(GYMS, GYM_B), updatedAt: now + 1 } as Settings)
    expect((await lift(legPress.uuid))?.best.weight).toBe(300)
  })
})

describe('changing gym mid-workout', () => {
  it('moves the machine’s weights not yet done or typed to the new gym’s last', () => {
    const block = {
      exercise: legPress,
      restSec: 90,
      lastSets: sets(100, 10, 10, 10),
      sets: [emptySet({ weight: '100', reps: '10', done: true }), emptySet({ weight: '100', reps: '10' }), emptySet({ weight: '105', reps: '10' })],
    }
    useWorkoutStore.getState().start({ startedAt: now, name: 'Legs', notes: '', blocks: [block, { ...block, exercise: bench }] })
    useWorkoutStore.getState().setGym(GYM_B, new Map([[legPress.uuid, { lastSets: sets(80, 12, 12) }]]))
    const draft = useWorkoutStore.getState().draft!
    expect(draft.gym).toBe(GYM_B)
    expect(draft.blocks[0].sets.map(s => s.weight)).toEqual(['100', '80', '105'])
    expect(draft.blocks[0].lastSets?.[0]).toMatchObject({ weight: 80 })
    expect(draft.blocks[1].sets.map(s => s.weight)).toEqual(['100', '100', '105'])
    useWorkoutStore.getState().discard()
  })
})
