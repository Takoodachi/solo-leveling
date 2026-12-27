import { useLayoutEffect, useRef } from 'react'
import { activeTheme, type Theme } from '@/features/settings/themes'
import { useActiveTheme } from '@/features/settings/hooks/useTheme'
import { drawRange, rgbOf, type Paint, type Range } from '@/lib/terrain'
import { cn } from '@/lib/utils'

export const paintOf = ({ mode, vars }: Theme = activeTheme()): Paint => ({
  dark: mode === 'dark',
  bg: rgbOf(vars.background),
  fg: rgbOf(vars.foreground),
  accent: rgbOf(vars.primary),
})

// Flat facets look the same at a phone's full 3.5, for half the pixels
const MAX_SCALE = 2.5
const KEEP = 24
/** The pictures drawn since the app started, the last ones used at the end: going back to a screen shows its own at once. */
const kept = new Map<string, HTMLCanvasElement>()

function keep(key: string, picture: HTMLCanvasElement): HTMLCanvasElement {
  kept.delete(key)
  kept.set(key, picture)
  if (kept.size > KEEP) kept.delete(kept.keys().next().value!)
  return picture
}

function draw(width: number, height: number, scale: number, { ranges, fade }: Scene, paint: Paint): HTMLCanvasElement {
  const picture = document.createElement('canvas')
  picture.width = Math.round(width * scale)
  picture.height = Math.round(height * scale)
  const ctx = picture.getContext('2d')
  if (!ctx) return picture
  ctx.scale(scale, scale)
  for (const range of ranges) drawRange(ctx, width, range, paint)
  if (fade != null) {
    // Its foot runs out into the page, whatever that is made of
    const out = ctx.createLinearGradient(0, height * fade, 0, height)
    out.addColorStop(0, 'transparent')
    out.addColorStop(1, '#000')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = out
    ctx.fillRect(0, height * fade, width, height * (1 - fade))
  }
  return picture
}

const afterPaint = (run: () => void) => {
  if (!('requestIdleCallback' in window)) { const t = setTimeout(run, 30); return () => clearTimeout(t) } // Safari
  const id = window.requestIdleCallback(run, { timeout: 250 })
  return () => window.cancelIdleCallback(id)
}

interface Scene {
  /** Back to front. */
  ranges: Range[]
  height: number
  /** From this share of its height down, the picture fades out. */
  fade?: number
}

/**
 * A mountain range (lib/terrain) as wide as its box. Drawn once for each width and theme, after the
 * screen it's on is up, and then kept, so it costs nothing to scroll past or come back to.
 */
export default function Terrain({ ranges, height, fade, className }: Scene & { className?: string }) {
  const theme = useActiveTheme()
  const canvas = useRef<HTMLCanvasElement>(null)
  // As text: the same numbers are the same picture, whichever render they come from
  const scene = JSON.stringify({ ranges, height, fade } satisfies Scene)

  useLayoutEffect(() => {
    const el = canvas.current
    if (!el) return
    let cancel = () => {}
    const show = () => {
      cancel()
      const width = el.clientWidth
      if (!width) return
      const scale = Math.min(MAX_SCALE, window.devicePixelRatio || 1)
      const { background, foreground, primary } = theme.vars
      const key = [width, scale, theme.mode, background, foreground, primary, scene].join('|')
      const put = (picture: HTMLCanvasElement) => {
        el.width = picture.width
        el.height = picture.height
        el.getContext('2d')?.drawImage(picture, 0, 0)
      }
      const had = kept.get(key)
      if (had) return put(keep(key, had))
      cancel = afterPaint(() => {
        const parts = JSON.parse(scene) as Scene
        put(keep(key, draw(width, parts.height, scale, parts, paintOf(theme))))
        el.animate([{ opacity: 0 }, {}], { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400, easing: 'ease-out' })
      })
    }
    const watch = new ResizeObserver(show) // (it also runs once right away)
    watch.observe(el)
    return () => {
      watch.disconnect()
      cancel()
    }
  }, [scene, theme])

  return <canvas ref={canvas} aria-hidden="true" className={cn('pointer-events-none block w-full', className)} style={{ height }} />
}
