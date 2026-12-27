import type { ReactNode } from 'react'
import Vista from '@/components/Vista'
import { useCalm } from '@/hooks/useCalm'
import type { Range } from '@/lib/terrain'
import { cn } from '@/lib/utils'
import { MIN_GROUPS_FOR_OVERALL, type RanksSnapshot } from '../computeRanks'
import { MAX_RATING, TIERS } from '../tiers'
import RankBadge from './RankBadge'
import { TierProgress, ToNext } from './RankProgress'

/** The scene, and how high the full 1000 points stand in it. */
const HEIGHT = 440
const TOP = 346
const BASE = HEIGHT - 58
/** Where its summit is across the screen: the helmet stands on that line. */
const SUMMIT = 0.7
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

/**
 * The overall rank at the top of Ranks: one mountain with a stretch for each of the nine tiers, in
 * their colours up to where you stand, and your helmet there. The other tabs show just the header
 * (`children`), which is the same one, so nothing jumps when they change.
 */
export default function RankMountain({ ranks, show, children }: { ranks?: RanksSnapshot; show: boolean; children: ReactNode }) {
  const calm = useCalm()
  const overall = ranks?.overall ?? null
  const here = overall?.tier ?? null
  const ranked = ranks?.groups.filter(g => g.rank).length ?? 0
  const drawn = show && !calm

  const words = show && ranks && (
    <div className={cn(drawn && 'max-w-[13rem]')}>
      <h2 className="text-[2.125rem] font-bold leading-none">{overall?.label ?? 'Unranked'}</h2>
      {overall ? (
        <div className="mt-2 text-sm text-foreground/75 tabular-nums">
          {overall.rating} of {MAX_RATING.toLocaleString()}
          <ToNext rank={overall} className="text-foreground/75" />
        </div>
      ) : (
        <p className="mt-2 text-sm text-foreground/75">
          Rank lifts in {MIN_GROUPS_FOR_OVERALL} muscle groups for an overall rank ({ranked} so far).
        </p>
      )}
    </div>
  )

  return (
    <Vista
      height={drawn ? HEIGHT : 0}
      fade={0.86}
      ranges={drawn && ranks ? [mountain(overall?.rating ?? 0)] : []}
      over={drawn && ranks && (
        <>
          {/* A veil the names read on */}
          <span className="tier-veil absolute right-0 top-0 h-[20.5rem] w-32" />
          <ol aria-hidden="true" className="text-xs font-semibold">
            {TIERS.slice(1).map(t => (
              <li key={t.key} className={cn('absolute right-5 flex -translate-y-1/2 items-center gap-2', t === here ? 'text-foreground' : 'text-foreground/70')} style={{ top: topOf(t.min) }}>
                {t.name}<span className="h-px w-3 bg-foreground/50" />
              </li>
            ))}
          </ol>
          <span className="absolute -translate-x-1/2" style={{ left: `${SUMMIT * 100}%`, top: Math.max(-8, topOf(overall?.rating ?? 40) - HELMET + 6) }}>
            <RankBadge tier={here?.key ?? 'wood'} division={overall?.division} size={HELMET} locked={!overall} />
          </span>
        </>
      )}
    >
      <div className={cn('z-10', drawn ? 'absolute inset-x-0 top-0' : 'relative')}>
        {children}
        {words && (drawn ? <div className="mt-1.5">{words}</div> : (
          <div className="mt-3">
            <div className="flex items-center gap-5">
              <RankBadge tier={here?.key ?? 'wood'} division={overall?.division} size={104} locked={!overall} />
              {words}
            </div>
            {overall && <TierProgress rank={overall} className="mt-4" />}
          </div>
        ))}
      </div>
    </Vista>
  )
}
