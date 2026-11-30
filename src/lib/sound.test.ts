import { describe, expect, it, vi } from 'vitest'
import { unlockSound } from './sound'

// Stand-ins for Web Audio and the page's visibility, which Node doesn't have
const made: FakeContext[] = []
class FakeContext {
  state = 'running'
  close = vi.fn(async () => {})
  suspend = vi.fn(async () => {})
  resume = vi.fn(async () => {})
  constructor() {
    made.push(this)
  }
}
let visibility = 'visible'
const listeners = new Set<() => void>()
vi.stubGlobal('AudioContext', FakeContext)
vi.stubGlobal('document', {
  get visibilityState() { return visibility },
  addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
})
const show = (state: 'hidden' | 'visible') => {
  visibility = state
  listeners.forEach(listener => listener())
}

describe('unlocking sound', () => {
  it('keeps one context while the app stays in front, and makes a new one on the first tap after it was away', () => {
    unlockSound()
    unlockSound()
    expect(made).toHaveLength(1)
    show('hidden')
    show('visible')
    expect(made[0].suspend).toHaveBeenCalled() // woken (suspend, then resume) for a rest that ends before the next tap
    unlockSound() // iOS can leave the old one silent: this tap's is the one sure to be heard
    expect(made).toHaveLength(2)
    expect(made[0].close).toHaveBeenCalled()
    unlockSound()
    expect(made).toHaveLength(2)
  })
})
