import { describe, expect, it } from 'vitest'
import { marksOf, sceneOfPeriod } from './periodRange'

const dates = (first: string, n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(`${first}T12:00Z`) + i * 864e5).toISOString().slice(0, 10))

describe('a period as a range', () => {
  it('has a peak on each day of a week trained, over that day’s name', () => {
    const days = dates('2026-12-14', 7)
    const { summits } = sceneOfPeriod('week', [70, 0, 45, 0, 0, 0, 0])
    const marks = marksOf('week', days)
    expect(marks.map(m => m.label).join(' ')).toBe('Mon Tue Wed Thu Fri Sat Sun')
    expect(summits.map(s => s.x)).toEqual([marks[0].x, marks[2].x])
    expect(summits[0].h).toBeGreaterThan(summits[1].h)
  })

  it('takes a year week by week', () => {
    const { summits } = sceneOfPeriod('year', Array.from({ length: 365 }, (_, i) => (i < 9 ? 30 : 0)))
    expect(summits).toHaveLength(2) // the first seven days, then the two after them
    expect(marksOf('year', dates('2026-01-01', 365)).map(m => m.label).join('')).toBe('JFMAMJJASOND')
  })
})
