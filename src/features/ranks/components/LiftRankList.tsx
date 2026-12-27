import { formatShortDate } from '@/lib/date'
import { describeBest, nextRankTarget, type RanksSnapshot } from '../computeRanks'
import RankBadge from './RankBadge'
import RankProgress from './RankProgress'
import { ink } from '@/lib/colors'
import { useUnits } from '@/features/settings/units'

/** Every ranked lift, strongest first, with what it takes to reach the next division. */
export default function LiftRankList({ ranks }: { ranks: RanksSnapshot }) {
  const unit = useUnits(s => s.weight)
  if (ranks.lifts.length === 0) {
    return <p className="text-muted-foreground">No ranked lifts yet. Finish a workout with a ranked exercise and it shows up here.</p>
  }

  return (
    <ul className="rows rounded-3xl bg-card">
      {ranks.lifts.map(l => {
        const target = ranks.sex && ranks.bodyKg ? nextRankTarget(l.exerciseId, l.rank, ranks.sex, ranks.bodyKg, unit) : null
        return (
          <li key={l.exerciseId} className="flex items-center gap-3.5 py-3.5">
            <RankBadge tier={l.rank.tier.key} division={l.rank.division} size={44} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-balance font-semibold leading-snug">{l.name}</p>
                <p className="shrink-0 text-sm font-semibold tabular-nums" style={{ color: ink(l.rank.tier.color) }}>{l.rank.label}</p>
              </div>
              <p className="text-sm text-muted-foreground">
                {describeBest(l.best, unit)} on {formatShortDate(l.best.date)}, {l.rank.rating}&nbsp;points
              </p>
              <RankProgress rank={l.rank} showLabel={false} className="mt-1.5" />
              {target && <p className="mt-1.5 text-sm text-muted-foreground"><span className="text-foreground">{l.rank.nextLabel}</span> at about <span className="whitespace-nowrap">{target}</span></p>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
