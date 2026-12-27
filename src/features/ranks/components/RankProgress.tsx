import { cn } from '@/lib/utils'
import { ink, slopeFill } from '@/lib/colors'
import Slope from '@/components/Slope'
import { DIVISIONS, TIERS, tierSpan, type RankInfo } from '../tiers'

/** The colour `at` (0–1) of the way from one colour to another: a slope's tip, which moves on with the progress. */
const between = (from: string, to: string, at: number) => `color-mix(in srgb, ${from} ${Math.round((1 - at) * 100)}%, ${to})`

/** Faint in the rank's colour where it starts, `tip` where it has got to. */
const fill = (color: string, tip: string) => slopeFill(`color-mix(in srgb, ${color} 35%, transparent)`, tip)

/** Progress through the current division: the tier's colour, running into the next tier's when that's what comes next. */
export default function RankProgress({ rank, showLabel = true, className }: { rank: RankInfo; showLabel?: boolean; className?: string }) {
  const at = Math.min(1, Math.max(0, rank.progress))
  const next = rank.division === DIVISIONS[DIVISIONS.length - 1] ? TIERS[TIERS.indexOf(rank.tier) + 1] ?? rank.tier : rank.tier
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Slope at={at} rise={`rank:${rank.label}:${rank.rating}`} fill={fill(rank.tier.color, between(rank.tier.color, next.color, at))} className="h-2" />
      {showLabel && <ToNext rank={rank} />}
    </div>
  )
}

export function ToNext({ rank, className }: { rank: RankInfo; className?: string }) {
  return (
    <p className={cn('text-sm text-muted-foreground tabular-nums', className)}>
      {rank.nextAt != null ? <>{rank.nextAt - rank.rating} more to {rank.nextLabel}</> : 'Top of the ladder'}
    </p>
  )
}

/**
 * The overall rank on its way through the whole tier, not just the division (Home, Profile; the
 * Ranks screen shows the mountain). It names both ends (this tier and the one after), marks where
 * each division starts, and is never drawn empty: what the research on progress bars agrees helps
 * (a goal in sight, small steps, a start already made).
 */
export function TierProgress({ rank, showLabel = true, className }: { rank: RankInfo; showLabel?: boolean; className?: string }) {
  const { lo, hi, next, divisions } = tierSpan(rank)
  // A little is always filled: right after a rank-up an empty slope reads as "nothing done"
  const at = Math.min(1, Math.max(0.04, (rank.rating - lo) / (hi - lo)))
  const to = next?.color ?? `color-mix(in srgb, ${rank.tier.color} 55%, hsl(var(--foreground)))`
  return (
    <div className={cn('flex flex-col', className)}>
      <div
        className="relative"
        role="progressbar"
        aria-valuemin={lo}
        aria-valuemax={hi}
        aria-valuenow={rank.rating}
        aria-label={`${rank.label}, on the way to ${next?.name ?? 'the top of the ladder'}`}
      >
        <Slope at={at} rise="tier" fill={fill(rank.tier.color, between(rank.tier.color, to, at))} className="h-3.5" />
        {/* Where each division starts */}
        {divisions.slice(1).map((d, i) => (
          <span key={d} className="absolute inset-y-0 w-0.5 bg-background/70" style={{ left: `${((i + 1) / divisions.length) * 100}%` }} />
        ))}
      </div>
      {showLabel && (
        <div className="mt-1 flex justify-between gap-3 text-sm">
          <ToNext rank={rank} />
          <span className="font-semibold" style={{ color: next ? ink(next.color) : undefined }}>{next?.name ?? 'Max'}</span>
        </div>
      )}
    </div>
  )
}
