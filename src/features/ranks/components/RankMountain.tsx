import type { ReactNode } from 'react'
import Vista from '@/components/Vista'
import { useCalm } from '@/hooks/useCalm'
import type { Range } from '@/lib/terrain'
import { cn } from '@/lib/utils'
import { MAX_RATING, TIERS, type RankInfo } from '../tiers'
import RankBadge from './RankBadge'
import { TierProgress } from './RankProgress'

/** The scene, and how high the full 1000 points stand in it. */
const HEIGHT = 440
const TOP = 346
const BASE = HEIGHT - 58
/** Where its summit is across the screen: the helmet stands on that line. */
const SUMMIT = 0.68
const HELMET = 112

const high = (rating: number) => (rating / MAX_RATING) * TOP
/** From the scene's top to a rating's height on the mountain. */
const topOf = (rating: number) => BASE + 14 - high(rating)

const mountain = (rating: number): Range => ({
  summits: [
    { x: SUMMIT, h: TOP, r: 0.573, z: 0.2 },
    { x: 0.097, h: 120, r: 0.461, z: 0.3 },
    { x: 0.98, h: 170, r: 0.461, z: 0.3 },
    { x: 0.432, h: 158, r: 0.485, z: 0.26 },
    { x: 0.825, h: 256, r: 0.437, z: 0.22 },
  ],
  base: BASE,
  ground: 58,
  kind: 'bands',
  bands: TIERS.map(t => ({ from: t === TIERS[0] ? 0 : high(t.min), color: t.color })),
  won: high(rating),
  cols: 37,
  rows: 40,
  depth: 330,
  rough: 0.1,
  seed: 31,
})

interface Props {
  rank: RankInfo | null
  /** Off, there is just the header (`children`): the same one, so nothing jumps when a screen's tabs change. */
  show?: boolean
  /** What stands beside the mountain, at its left, over the sky. */
  words: ReactNode
  children: ReactNode
}

/**
 * An overall rank at the top of a screen: one mountain with a stretch for each of the nine tiers, in
 * their colours up to where the rating is, and the helmet there. With the mountains switched off,
 * the helmet beside the words and the way through the tier as a slope.
 */
export default function RankMountain({ rank, show = true, words, children }: Props) {
  const calm = useCalm()
  const drawn = show && !calm
  const helmet = (size: number) => <RankBadge tier={rank?.tier.key ?? 'wood'} division={rank?.division} size={size} locked={!rank} />

  return (
    <Vista
      height={drawn ? HEIGHT : 0}
      fade={0.86}
      ranges={drawn ? [mountain(rank?.rating ?? 0)] : []}
      over={drawn && (
        <>
          {/* A veil the names read on */}
          <span className="tier-veil absolute right-0 top-0 h-[20.5rem] w-32" />
          <span className="absolute origin-bottom -translate-x-1/2 max-[399px]:scale-[0.82]" style={{ left: `${SUMMIT * 100}%`, top: Math.max(-8, topOf(rank?.rating ?? 40) - HELMET + 6) }}>{helmet(HELMET)}</span>
          <ol aria-hidden="true" className="text-[12px] font-semibold">
            {TIERS.slice(1).map(t => (
              <li key={t.key} className={cn('absolute right-1.5 flex -translate-y-1/2 items-center gap-1.5 min-[400px]:right-3 min-[400px]:gap-2', t === rank?.tier ? 'text-foreground' : 'text-foreground/70')} style={{ top: topOf(t.min) }}>
                {t.name}<span className="h-px w-1.5 bg-foreground/50 min-[400px]:w-2.5" />
              </li>
            ))}
          </ol>
        </>
      )}
    >
      <div className={cn('z-10', drawn ? 'absolute inset-x-0 top-0' : 'relative')}>
        {children}
        {drawn && <div className="mt-1.5 max-w-[13rem]">{words}</div>}
        {show && calm && (
          <div className="mt-3">
            <div className="flex items-center gap-5">{helmet(104)}<div className="min-w-0">{words}</div></div>
            {rank && <TierProgress rank={rank} showLabel={false} className="mt-4" />}
          </div>
        )}
      </div>
    </Vista>
  )
}
