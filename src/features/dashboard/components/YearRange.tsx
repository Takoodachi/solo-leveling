import { useEffect, type ReactNode } from 'react'
import Terrain from '@/components/Terrain'
import Vista from '@/components/Vista'
import { useSeen } from '@/hooks/useSeen'
import { cn } from '@/lib/utils'
import { isDawn, placeOf, type YearScene } from '../yearRange'
import type { useYearRange } from '../hooks/useYearRange'

export const YEAR_HEIGHT = 150
const FADE = 0.62
/** How long this week's peak takes to rise (index.css `.peak-rise`), after a moment to look at it. */
const RISE_MS = 2200

function Flag({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  const left = x > 0.72 // no room on its right
  return (
    <span aria-hidden="true" className={cn('absolute flex items-start text-xs font-bold leading-none', left && '-translate-x-full flex-row-reverse')} style={{ left: `${x * 100}%`, top: y - 25 }}>
      <span className="h-[26px] w-0.5 bg-foreground" />
      <span className="whitespace-nowrap bg-foreground py-1 text-background" style={left ? { clipPath: 'polygon(0 0,100% 0,100% 100%,0 100%,5px 50%)', padding: '4px 6px 4px 11px' } : { clipPath: 'polygon(0 0,100% 0,calc(100% - 5px) 50%,100% 100%,0 100%)', padding: '4px 11px 4px 6px' }}>{children}</span>
    </span>
  )
}

function Sun({ x, y }: YearScene['sun']) {
  return (
    <div aria-hidden="true" className="absolute" style={{ left: `${x * 100}%`, top: y }}>
      <span className="absolute size-[460px] -translate-x-1/2 -translate-y-1/2" style={{ background: 'radial-gradient(closest-side, rgb(255 238 214 / .98), rgb(255 190 130 / .72) 22%, rgb(255 146 96 / .3) 52%, transparent)' }} />
      <span className="absolute size-[62px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: 'radial-gradient(circle, #fff 58%, #fff0da)', boxShadow: '0 0 34px 8px rgb(255 226 180 / .85)' }} />
    </div>
  )
}

/** The top of Home: the year's range under the header (`children`). After a workout this week's peak rises to its new height, once. */
export default function YearRange({ now, year, children }: { now: Date; year: ReturnType<typeof useYearRange>; children: ReactNode }) {
  const [seen, markSeen] = useSeen('solo:peak')
  const [week, minutes] = (seen ?? '').split(':')
  const before = year && week === year.key ? Number(minutes) : 0
  // Not the first time it's ever shown on this device: that would be a peak rising for old news
  const rising = !!year && seen !== null && year.minutes > before
  const mark = year && `${year.key}:${year.minutes}`
  useEffect(() => {
    if (!mark || mark === seen) return
    const timer = setTimeout(() => markSeen(mark), rising ? RISE_MS : 0)
    return () => clearTimeout(timer)
  }, [mark, seen, rising, markSeen])

  const scene = year?.scene()
  const dawn = isDawn(now)
  return (
    <Vista
      height={YEAR_HEIGHT}
      fade={FADE}
      dawn={dawn}
      ranges={scene ? (rising ? year!.scene(before).ranges : scene.ranges) : []}
      behind={dawn && scene && <Sun {...scene.sun} />}
      over={scene && (
        <>
          {rising && <Terrain ranges={scene.ranges} height={YEAR_HEIGHT} fade={FADE} className="range-ends peak-rise absolute inset-0" />}
          {!dawn && scene.last && <span className="absolute -translate-x-1/2 text-xs font-semibold text-foreground/55" style={{ left: `${scene.last.x * 100}%`, top: scene.last.y - 20 }}>{now.getFullYear() - 1}</span>}
          <Flag {...scene.flag}>{placeOf(now)}</Flag>
        </>
      )}
    >
      {children}
    </Vista>
  )
}
