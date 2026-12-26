import { useEffect, type CSSProperties } from 'react'
import { isAndroidApp } from '@/lib/native'

/** The `style` of a bottom sheet with a field in it: over an iPhone's keyboard, which covers the page. */
export const aboveKeyboard: CSSProperties = {
  bottom: 'calc(100dvh - var(--visible-top) - var(--visible-height))',
  maxHeight: 'calc(var(--visible-height) - env(safe-area-inset-top) - 0.5rem)',
}

/**
 * Tells CSS which part of the page the on-screen keyboard leaves in view: `--visible-top` and
 * `--visible-height` on <html> (index.css has the defaults, the whole page), which dialogs sit
 * inside (ui/dialog.tsx). The Android app shrinks the page itself for the keyboard, so this stays
 * out of it (while the page resizes, the two disagree for a frame and a dialog was squeezed to a
 * sliver); iPhones and Chrome keep the page as it was and only shrink the visual viewport.
 */
export function useVisibleViewport(): void {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport || isAndroidApp()) return
    const style = document.documentElement.style

    const update = () => {
      // Pinch zoom shrinks the visual viewport too, and that's nothing to make room for
      const covered = Math.abs(viewport.scale - 1) < 0.01 && window.innerHeight - viewport.height > 1
      if (covered) {
        style.setProperty('--visible-top', `${viewport.offsetTop}px`)
        style.setProperty('--visible-height', `${viewport.height}px`)
      } else {
        style.removeProperty('--visible-top')
        style.removeProperty('--visible-height')
      }
    }

    update()
    viewport.addEventListener('resize', update)
    // iOS also slides the page under the keyboard to bring the field into view
    viewport.addEventListener('scroll', update)
    return () => {
      viewport.removeEventListener('resize', update)
      viewport.removeEventListener('scroll', update)
    }
  }, [])
}
