import { describe, expect, it } from 'vitest'
import { WEEKS, placeOf, weekMinutes, weekOf, yearScene } from './yearRange'

const none = Array<number>(WEEKS).fill(0)
const weeks = (some: Record<number, number>) => none.map((_, i) => some[i] ?? 0)

describe('the year as a range', () => {
  it('counts weeks from Monday, the first being January 1’s', () => {
    // January 1, 2027 is a Friday
    expect(['2027-01-01', '2027-01-03', '2027-01-04', '2027-12-31'].map(d => weekOf(new Date(`${d}T12:00`)))).toEqual([0, 0, 1, 52])
    // The one kind of year with a 54th Monday
    expect(weekOf(new Date('2040-12-31T12:00'))).toBe(52)
  })

  it('names the first week by its days', () => {
    expect(['2027-01-01', '2027-01-07', '2027-01-08'].map(d => placeOf(new Date(`${d}T00:10`)))).toEqual(['Day 1', 'Day 7', 'Week 2'])
  })

  it('adds up a week’s minutes, of its own year only', () => {
    const w = (date: string, durationMin: number) => ({ date, durationMin })
    expect(weekMinutes([w('2026-12-31', 90), w('2027-01-02', 40), w('2027-01-03', 20), w('2027-01-04', 60)], 2027)).toEqual(weeks({ 0: 60, 1: 60 }))
  })

  it('has a peak per week trained, higher the longer it was, last year’s behind', () => {
    const [far, near] = yearScene(weeks({ 2: 60, 4: 180, 5: 120 }), weeks({ 3: 100, 30: 200 }), new Date('2027-02-02T12:00'), 150).ranges
    expect([far.kind, far.summits.length, near.summits.length]).toEqual(['far', 2, 3])
    const [short, long, middle] = near.summits.map(s => s.h)
    expect(short).toBeLessThan(middle)
    expect(middle).toBeLessThan(long)
  })

  it('gives this week a place to stand before it’s trained, on an empty first day too', () => {
    const scene = yearScene(none, none, new Date('2027-01-01T08:00'), 150)
    expect([scene.ranges[0].kind, scene.ranges[1].summits.length, scene.last]).toEqual(['dawn', 1, undefined])
    expect(scene.flag.x).toBe(scene.ranges[1].summits[0].x)
    expect(Object.values({ ...scene.flag, ...scene.sun }).every(Number.isFinite)).toBe(true)
  })
})
