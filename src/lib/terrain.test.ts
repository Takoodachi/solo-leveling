import { describe, expect, it } from 'vitest'
import { meshOf, rgbOf, type Range } from './terrain'

const range: Range = { summits: [{ x: 0.2, r: 0.1, h: 90 }, { x: 0.7, r: 0.12, h: 40, z: 0.45 }], base: 100, ground: 40, kind: 'near' }

describe('mountains drawn from numbers', () => {
  it('stands each summit exactly where it belongs and as high as it is', () => {
    const points = meshOf(412, range).flat()
    for (const { x, h, z = 0.38 } of range.summits) expect(points).toContainEqual([x * 412, h, z])
    expect(Math.max(...points.map(p => p[1]))).toBe(90)
  })

  it('draws the same numbers the same way every time', () => {
    expect(meshOf(412, range)).toEqual(meshOf(412, range))
  })

  it('is level ground without a summit', () => {
    expect(meshOf(412, { ...range, summits: [] }).flat().every(p => p[1] === 0)).toBe(true)
  })

  it('reads a theme’s colours', () => {
    expect([rgbOf('0 0% 100%'), rgbOf('217 91% 60%')]).toEqual([[255, 255, 255], [60, 131, 246]])
  })
})
