import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db'
import { resetDb } from '@/test/db'
import { buildMySnapshot } from './snapshot'

describe('the leaderboard snapshot', () => {
  beforeEach(resetDb)

  it('shares routines without their notes', async () => {
    await db.routines.put({
      uuid: 'lower-home', name: 'Lower (home)', category: 'strength', level: 'intermediate', notes: 'In the garage',
      exercises: [{ exerciseId: 'ex-smith-squat', sets: 3, reps: 10, restSec: 90, note: 'Bar on hook 5' }],
      scheduleDays: [3], updatedAt: Date.now(),
    })
    const snapshot = await buildMySnapshot()
    expect(snapshot.routines?.[0].items).toEqual([{ id: 'ex-smith-squat', sets: 3, reps: 10, rest: 90 }])
    expect(JSON.stringify(snapshot)).not.toMatch(/hook 5|garage/)
  })

  it('shares the title and frame worn, and nothing else about how the app looks', async () => {
    await db.settings.put({ id: 1, look: { title: 'quest_30', frame: 'gold', text: 'large', add: ['scan'], goals: { year: 2027, items: [{ kind: 'workouts', target: 208 }] } } })
    const snapshot = await buildMySnapshot()
    expect(snapshot).toMatchObject({ title: 'quest_30', frame: 'gold' })
    expect(JSON.stringify(snapshot)).not.toMatch(/large|scan|goals|208/)
  })
})
