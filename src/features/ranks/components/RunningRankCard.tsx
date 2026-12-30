import { formatShortDate } from '@/lib/date'
import { formatClock, formatKm } from '@/lib/cardio'
import type { Sex } from '../standards'
import { RUNNING_SOURCE, type RegionRank } from '../computeRanks'
import { TIERS } from '../tiers'
import { MIN_RUN_KM, describeRunScore, fiveKTimeFor, timeFor, type RunRank } from '../running'
import RankBadge from './RankBadge'
import RankProgress from './RankProgress'
import { ink } from '@/lib/colors'

interface Props {
  running: RunRank | null
  sex: Sex
  regions: RegionRank[]
}

/** Running rank (best run as a 5K-equivalent), what the next division takes, the leg muscles it ranks, and the 5K time for each tier. */
export default function RunningRankCard({ running, sex, regions }: Props) {
  const rank = running?.rank
  const next = rank?.nextAt ?? null
  const legs = regions.filter(r => r.topLift === RUNNING_SOURCE && r.rank)

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-4">
      <div className="flex items-center gap-3">
        <RankBadge tier={rank?.tier.key ?? 'wood'} division={rank?.division} size={56} locked={!rank} />
        <div className="min-w-0 flex-1">
          <p className="flex items-baseline justify-between gap-2">
            <span className="font-semibold">Running</span>
            {rank && <span className="shrink-0 text-sm font-semibold" style={{ color: ink(rank.tier.color) }}>{rank.label}</span>}
          </p>
          {running && rank ? (
            <>
              <p className="text-xs text-muted-foreground">
                Best {formatKm(running.best.distanceKm)} in {formatClock(running.best.duration)} · {formatShortDate(running.best.date)}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {describeRunScore(running.best.distanceKm, running.best.duration)} · {rank.rating} pts
              </p>
              <RankProgress rank={rank} showLabel={false} className="mt-2" />
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Log a run of {Math.round(MIN_RUN_KM)} km or more, with its distance, to get ranked.</p>
          )}
        </div>
      </div>

      {legs.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Also ranks your legs:{' '}
          {legs.map((r, i) => (
            <span key={r.key}>
              {i > 0 && ' · '}
              {r.label} <span className="font-semibold" style={{ color: ink(r.rank!.tier.color) }}>{r.rank!.label}</span>
            </span>
          ))}
        </p>
      )}

      {rank && next != null && (
        <p className="text-xs text-muted-foreground">
          Next: <span className="text-foreground">{rank.nextLabel}</span> at a {formatClock(timeFor(sex, next, 5))} 5K, {formatClock(timeFor(sex, next, 10))} 10K
          or {formatClock(timeFor(sex, next, 21.1))} half marathon
        </p>
      )}

      {/* The 5K time where each tier starts */}
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        {TIERS.slice(1).map(t => {
          const reached = !!rank && rank.rating >= t.min
          return (
            <div key={t.key} className="flex w-16 shrink-0 flex-col items-center gap-0.5 rounded-2xl bg-secondary/60 py-2">
              <RankBadge tier={t.key} size={30} locked={!reached} />
              <span className="text-[0.625rem] font-bold uppercase" style={{ color: ink(t.color) }}>{t.name}</span>
              <span className="text-xs tabular-nums">{formatClock(fiveKTimeFor(sex, t.min))}</span>
            </div>
          )
        })}
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        5K time where each tier starts. Longer runs score their pace (as a 5K) plus a distance bonus: +90 for 10K, +187 for a half, +250 for a marathon.
      </p>
    </div>
  )
}
