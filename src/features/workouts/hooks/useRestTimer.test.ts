import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/sound', () => ({ chime: vi.fn(), unlockSound: vi.fn() }))
vi.mock('@/lib/haptics', () => ({ buzz: vi.fn() }))

import { chime } from '@/lib/sound'
import { buzz } from '@/lib/haptics'
import { alertRestDone, restChimes } from './useRestTimer'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const ANDROID_APP = 'Mozilla/5.0 (Linux; Android 15; SM-S938U Build/AP3A.240905.015; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36'

describe('the end of a rest', () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllGlobals()
  })

  it('chimes wherever no buzz can be felt, and Android only buzzes', () => {
    expect(restChimes(IPHONE)).toBe(true)
    expect(restChimes(IPAD)).toBe(true) // an iPad asks for the desktop site
    expect(restChimes(ANDROID_APP)).toBe(false)
  })

  it('is told on time, and not when the app comes back long after the rest ran out', () => {
    vi.stubGlobal('navigator', { userAgent: IPHONE })
    alertRestDone(10_000, 10_040)
    expect(chime).toHaveBeenCalledTimes(1)
    expect(buzz).toHaveBeenCalledTimes(1)
    alertRestDone(10_000, 70_000) // the phone held the timer back while the app was in the background
    expect(chime).toHaveBeenCalledTimes(1)
    expect(buzz).toHaveBeenCalledTimes(1)
  })
})
