import { formatShortDate } from '@/lib/date'
import Figure from '@/components/Figure'
import RankBadge from '@/features/ranks/components/RankBadge'
import { rankFor } from '@/features/ranks/tiers'
import type { LeaderboardSnapshot } from '../types'
import { ink } from '@/lib/colors'
import { useUnits } from '@/features/settings/units'
import { sharedSetText } from '../boards'

/** Their strongest ranked lifts. */
export function TopLifts({ s }: { s: LeaderboardSnapshot }) {
  const unit = useUnits(state => state.weight)
  if (!s.lifts?.length) return <p className="text-muted-foreground">No ranked lifts yet.</p>
  return (
    <ul className="rows rounded-3xl bg-card">
      {s.lifts.map(l => {
        const rank = rankFor(l.rating)
        return (
          <li key={l.name} className="flex items-center gap-3 py-3">
            <RankBadge tier={rank.tier.key} division={rank.division} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{l.name}</span>
              <span className="block text-sm text-muted-foreground">{sharedSetText(l.set, l.best, unit)}, {formatShortDate(l.date)}</span>
            </span>
            <span className="shrink-0 text-sm font-semibold" style={{ color: ink(rank.tier.color) }}>{rank.label}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** This week's totals, or zeros once a new week starts without training. */
export function WeekTiles({ s, weekStart }: { s: LeaderboardSnapshot; weekStart: string }) {
  const w = s.week?.start === weekStart ? s.week : null
  const tiles = [
    { label: 'Workouts', value: w?.workouts ?? 0 },
    { label: 'Sets', value: w?.sets ?? 0 },
    { label: 'Minutes', value: w?.minutes ?? 0 },
    { label: 'Run km', value: w?.runKm ?? 0 },
  ]
  return (
    <div className="grid grid-cols-4 gap-3">
      {tiles.map(t => <Figure key={t.label} label={t.label} value={t.value} />)}
    </div>
  )
}
