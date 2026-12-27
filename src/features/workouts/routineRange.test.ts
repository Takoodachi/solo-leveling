import { describe, expect, it } from 'vitest'
import type { Exercise, WorkoutSetWithExercise } from '@/types'
import { peaksOf, sceneOfWorkout } from './routineRange'

const exercise = (uuid: string, name: string, more: Partial<Exercise> = {}) => ({ uuid, name, type: 'strength', defaultUnit: 'kg', ...more }) as Exercise
const list = [
  exercise('squat', 'Barbell Back Squat'),
  exercise('curl', 'Dumbbell Curl'),
  exercise('run', 'Running', { type: 'cardio', defaultUnit: 'min' }),
  exercise('plank', 'Plank', { type: 'bodyweight', defaultUnit: 'min' }),
]
const byId = new Map(list.map(e => [e.uuid, e]))
const items = list.map(e => ({ exerciseId: e.uuid, sets: 3, reps: 8 }))

describe('a routine as the ground it covers', () => {
  it('stands each exercise as high as it was heavy beside the heaviest', () => {
    const [squat, curl] = peaksOf(items, byId, new Map([['squat', 100], ['curl', 25]]))
    expect(squat).toBe(1)
    expect(curl).toBeCloseTo(0.6)
  })

  it('goes by the kind of lift before there is a weight', () => {
    const [squat, curl, run, plank] = peaksOf(items, byId, new Map())
    expect(squat).toBeGreaterThan(curl)
    expect([run, plank]).toEqual([0.7, 0.4]) // (a run: by its minutes)
  })

  it('draws a workout’s exercises in the order they were done', () => {
    const set = (id: string, weight: number) => ({ exerciseId: id, exercise: byId.get(id), weight, reps: 8 }) as WorkoutSetWithExercise
    const { summits } = sceneOfWorkout([[set('curl', 12), set('curl', 14)], [set('squat', 100)]])
    expect(summits.map(s => s.x)).toEqual([0.25, 0.75])
    expect(summits[0].h).toBeLessThan(summits[1].h)
    // One alone is still a peak, not a mound as wide as the picture
    expect(sceneOfWorkout([[set('squat', 100)]]).summits[0].r).toBeLessThan(0.4)
  })
})
