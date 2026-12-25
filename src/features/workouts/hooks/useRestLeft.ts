import { useEffect, useState } from 'react'

/**
 * The whole seconds left of the rest that ends at `endAt`; null without one. It ticks in here, so
 * it's what shows them that is drawn again four times a second and not the workout screen around it.
 * Derived from endAt, so a throttled or hidden tab catches up at once.
 */
export function useRestLeft(endAt: number | null, totalSeconds: number): number | null {
  const [now, setNow] = useState(() => Date.now())
  const running = endAt != null
  useEffect(() => {
    if (!running) return
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [running])
  // `now` is the last tick, which can be from before this rest began: never earlier than its start
  return endAt == null ? null : Math.max(0, Math.ceil((endAt - Math.max(now, endAt - totalSeconds * 1000)) / 1000))
}
