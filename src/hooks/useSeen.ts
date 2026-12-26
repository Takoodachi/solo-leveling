import { useCallback, useState } from 'react'

/** What was last marked seen on this device under `key` (the week or year of a card on Home), and how to mark it. */
export function useSeen(key: string): [string | null, (what: string) => void] {
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(key)
    } catch {
      return null
    }
  })
  const markSeen = useCallback(
    (what: string) => {
      try {
        localStorage.setItem(key, what)
      } catch {
        // it just shows again next time
      }
      setSeen(what)
    },
    [key],
  )
  return [seen, markSeen]
}
