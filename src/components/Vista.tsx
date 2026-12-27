import type { ReactNode } from 'react'
import { useCalm } from '@/hooks/useCalm'
import type { Range } from '@/lib/terrain'
import { cn } from '@/lib/utils'
import Terrain from './Terrain'

interface Props {
  /** The range at the scene's foot, back to front, and how tall that part is (px). */
  ranges: Range[]
  height: number
  fade?: number
  /** The sun is coming up (the first week of January). */
  dawn?: boolean
  /** A photo of the user's own in the sky's place. */
  photo?: string
  /** Behind the range: the sun. */
  behind?: ReactNode
  /** What stands in the range (labels, flags), placed by shares of its width. */
  over?: ReactNode
  /** The range comes up out of the ground, and what stands on it once it has. */
  rise?: boolean
  /** What a card grows into (lib/morph.ts). */
  morph?: string
  /** The screen's own header, in front of the sky. */
  children?: ReactNode
  className?: string
}

/** From edge to edge, and up behind the clock. */
const BACK = 'pointer-events-none absolute bottom-0 left-1/2 top-[calc(-1*env(safe-area-inset-top))] -z-10 w-screen -translate-x-1/2'

/**
 * The top of a screen: its header against the sky and, under it, a range drawn from the user's own
 * numbers. With the mountains switched off there is just the header (over the photo, if it has one).
 */
export default function Vista({ ranges, height, fade = 0.72, dawn, photo, behind, over, rise, morph, children, className }: Props) {
  const calm = useCalm()
  // Only a picture of the device's own making (a data URL) is drawn
  const image = photo?.startsWith('data:image/') ? photo : undefined
  return (
    <div className={cn('relative', className)} data-morph={morph}>
      {image
        ? <img src={image} alt="" decoding="async" className={cn(BACK, 'vista-photo h-[calc(100%+env(safe-area-inset-top))] max-w-none object-cover')} />
        : !calm && height > 0 && <div aria-hidden="true" className={cn(BACK, 'sky', dawn && 'dawn')} />}
      {/* Beside the sky and not inside the range, which lies over the header: its light falls behind the words */}
      {!calm && behind && <div className={cn(BACK, 'top-auto max-w-[44rem]')} style={{ height }}>{behind}</div>}
      {children}
      {calm ? image && <div className="h-24" /> : (
        // On a wide screen it stays a phone and a half wide, and its ends fade
        <div className="relative left-1/2 w-screen max-w-[44rem] -translate-x-1/2" style={{ height }}>
          {ranges.length > 0 && <Terrain ranges={ranges} height={height} fade={fade} className={cn('range-ends absolute inset-0', rise && 'peak-rise')} />}
          {rise ? <div className="risen">{over}</div> : over}
        </div>
      )}
    </div>
  )
}

/** A few characters on top of one of a range's summits. */
export function OnTop({ range, at, children }: { range: Range; at: number; children: ReactNode }) {
  const { x, h, z = 0.38 } = range.summits[at]
  return (
    <span className="absolute -translate-x-1/2 animate-fade-in whitespace-nowrap font-heading text-base font-bold tabular-nums leading-6" style={{ left: `${x * 100}%`, top: range.base + range.ground * z - h - 27 }}>
      {children}
    </span>
  )
}
