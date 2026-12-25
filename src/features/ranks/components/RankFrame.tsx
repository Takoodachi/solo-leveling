import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ink } from '@/lib/colors'
import type { Tier, TierKey } from '../tiers'

const TOP = 5 // where the ring crosses the top of the 100 by 100 artboard

/** A cut gem on the ring's top: this wide, reaching this far past the ring and into it. */
const gem = (half: number, out: number, into: number) => `M50 ${TOP - out} L${50 + half} ${TOP} L50 ${TOP + into} L${50 - half} ${TOP} Z`

/** Each tier's frame: how thick its ring is, how many pieces it's cut into with how many degrees between them, and the gems in those gaps (`small` in every other one). */
const FRAMES: Record<TierKey, { width: number; pieces?: number; gap?: number; gem?: string; small?: string; glow?: true }> = {
  wood: { width: 2 },
  bronze: { width: 3 },
  silver: { width: 4 },
  gold: { width: 5 },
  platinum: { width: 4.5, pieces: 4, gap: 20, gem: gem(5.5, 5.5, 6) },
  diamond: { width: 4.5, pieces: 4, gap: 40, gem: gem(6.5, 6.5, 7) },
  champion: { width: 4.5, pieces: 8, gap: 20, gem: gem(6.5, 8, 7), small: gem(3.5, 4, 4) },
  titan: { width: 5, pieces: 8, gap: 21, gem: gem(6.5, 12, 7), small: gem(4, 7, 5), glow: true },
  olympian: { width: 5, pieces: 8, gap: 22, gem: gem(7, 16, 8), small: gem(5, 11, 6), glow: true },
}

interface Props {
  /** Without one nothing is drawn but its room is kept, so photos with and without a frame stay in line. */
  tier: Tier | undefined
  /** The photo's size; the frame around it takes a quarter more. */
  size: number
  /** Marks it as one end of a morph (lib/morph.ts). */
  morph?: string
  className?: string
  children: ReactNode
}

/** A strength rank worn as a frame around a photo: plain rings at first, cut and set with gems the higher it goes. */
export default function RankFrame({ tier, size, morph, className, children }: Props) {
  const box = size * 1.25
  const f = tier && FRAMES[tier.key]
  const { pieces = 1, gap = 0 } = f ?? {}
  return (
    <span data-morph={morph} className={cn('relative flex shrink-0 items-center justify-center', className)} style={{ width: box, height: box }}>
      {f && (
        <svg
          viewBox="0 0 100 100"
          aria-hidden="true"
          className="absolute inset-0 size-full overflow-visible"
          // Halfway between the tier's colour and its ink: on a light theme text needs the ink, but a frame only turns muddy in it
          style={{ color: `color-mix(in oklab, ${tier.color}, ${ink(tier.color)})`, filter: f.glow && `drop-shadow(0 0 ${size / 14}px ${tier.color})` }}
        >
          {/* Measured in degrees, turned so a gap sits at the top */}
          <circle cx="50" cy="50" r={50 - TOP} fill="none" stroke="currentColor" strokeWidth={f.width} pathLength={360} strokeDasharray={gap ? `${360 / pieces - gap} ${gap}` : undefined} transform={`rotate(${gap / 2 - 90} 50 50)`} />
          {Array.from({ length: f.gem ? pieces : 0 }, (_, i) => (
            <path key={i} d={f.small && i % 2 ? f.small : f.gem} fill="currentColor" transform={`rotate(${(360 / pieces) * i} 50 50)`} />
          ))}
        </svg>
      )}
      {children}
    </span>
  )
}
