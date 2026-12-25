import { useEffect, useState } from 'react'

/** An on-screen keyboard takes at least this share of the screen; a browser's own bars coming and going don't. */
const KEYBOARD_SHARE = 0.2

/**
 * Whether the on-screen keyboard is up for a field. There's no event for it: the part of the page in
 * view gets much shorter while a field has the focus (the Android app shrinks the whole page, iPhones
 * and Chrome only the visual viewport). The focus alone won't do: Android's Back puts the keyboard
 * away and leaves the field focused.
 */
export function useKeyboardUp(): boolean {
  const [up, setUp] = useState(false)
  useEffect(() => {
    const viewport = window.visualViewport
    let width = 0
    let tallest = 0
    const check = () => {
      const height = viewport?.height ?? window.innerHeight
      if (window.innerWidth !== width) {
        width = window.innerWidth // turned on its side: measured afresh
        tallest = 0
      }
      tallest = Math.max(tallest, height)
      setUp(height < tallest * (1 - KEYBOARD_SHARE) && !!document.activeElement?.matches('input, textarea'))
    }
    check()
    const target = viewport ?? window
    target.addEventListener('resize', check)
    document.addEventListener('focusin', check)
    document.addEventListener('focusout', check)
    return () => {
      target.removeEventListener('resize', check)
      document.removeEventListener('focusin', check)
      document.removeEventListener('focusout', check)
    }
  }, [])
  return up
}
