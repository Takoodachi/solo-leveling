import { useEffect, useRef } from 'react'
import { useKeyboardUp } from '@/hooks/useKeyboardUp'

/** After the cards have folded and opened (Collapse, 0.3 s) and the dock has made room for the rest. */
const SETTLED_MS = 340
const MARGIN = 10

/**
 * Keeps the set being done (`key`) clear of the header and the dock: once the cards have stopped
 * moving, and again when the keyboard comes up, the page scrolls by the least that shows the whole
 * open card, or just the set's box where the card is taller than the room. The ref goes on what
 * holds the box (`data-spot`), inside the card (`data-spot-card`).
 */
export function useKeepInView(key: string | undefined) {
  const ref = useRef<HTMLDivElement>(null)
  const keyboard = useKeyboardUp()
  useEffect(() => {
    if (!key) return
    const settled = setTimeout(() => {
      const card = ref.current?.closest('[data-spot-card]')?.getBoundingClientRect()
      const box = ref.current?.querySelector('[data-spot]')?.getBoundingClientRect()
      if (!card || !box) return
      // The header, or the rest timer hanging under it when that's put at the top
      const over = [...document.querySelectorAll('[data-workout-header], [data-workout-header] [role=timer]')].map(e => e.getBoundingClientRect().bottom)
      const top = Math.max(window.visualViewport?.offsetTop ?? 0, ...over) + MARGIN
      const bottom = (document.querySelector('[data-dock]')?.getBoundingClientRect().top ?? window.innerHeight) - MARGIN
      const it = card.height <= bottom - top ? card : box
      const by = it.top < top ? it.top - top : it.bottom > bottom ? Math.min(it.bottom - bottom, it.top - top) : 0
      if (by) window.scrollBy({ top: by, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }, SETTLED_MS)
    return () => clearTimeout(settled)
  }, [key, keyboard])
  return ref
}
