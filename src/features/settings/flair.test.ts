import { describe, expect, it } from 'vitest'
import { wornFrame, wornTitle } from './flair'

describe('what a friend wears', () => {
  it('names a title it knows, and nothing for one it doesn’t', () => {
    expect(wornTitle({ title: 'quest_30' })?.title).toBe('Quest Hunter')
    expect(wornTitle({ title: 'made-up' })).toBeUndefined()
    expect(wornTitle({ title: { nested: true } })).toBeUndefined()
    expect(wornTitle({})).toBeUndefined()
  })

  it('draws a frame up to the rank that came with it', () => {
    expect(wornFrame({ frame: 'gold', overall: 520 })?.key).toBe('gold')
    expect(wornFrame({ frame: 'platinum', overall: 500 })?.key).toBe('platinum')
    expect(wornFrame({ frame: 'diamond', overall: 520 })).toBeUndefined()
    expect(wornFrame({ frame: 'gold', overall: null })).toBeUndefined()
    expect(wornFrame({ frame: 'tinfoil', overall: 900 })).toBeUndefined()
  })
})
