import { Link } from 'react-router-dom'
import { MUSCLE_GROUPS, type MuscleGroup } from '@/features/ranks/standards'
import { rankFor } from '@/features/ranks/tiers'
import RankBadge from '@/features/ranks/components/RankBadge'
import { groupRating, profileLink } from '../boards'
import type { LeaderboardEntry } from '../types'
import { ink } from '@/lib/colors'

type Territory = MuscleGroup | 'running'
const TERRITORIES: { key: Territory; label: string }[] = [
  ...MUSCLE_GROUPS.map(g => ({ key: g.key as Territory, label: g.label })),
  { key: 'running', label: 'Running' },
]

const ratingOf = (e: LeaderboardEntry, key: Territory) =>
  key === 'running' ? e.snapshot.running?.rating ?? 0 : groupRating(e.snapshot, key) ?? 0

/** Who holds the highest rank in each muscle group (and running) among friends. */
export default function MuscleCrowns({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ul className="rows rounded-3xl bg-card">
      {TERRITORIES.map(t => {
        const holder = entries.reduce<LeaderboardEntry | null>(
          (best, e) => (ratingOf(e, t.key) > (best ? ratingOf(best, t.key) : 0) ? e : best),
          null,
        )
        const rank = holder ? rankFor(ratingOf(holder, t.key)) : null
        const body = (
          <>
            <RankBadge tier={rank?.tier.key ?? 'wood'} size={32} locked={!rank} />
            <span className="min-w-0 flex-1 font-semibold">{t.label}</span>
            <span className="min-w-0 text-right">
              <span className="block truncate font-semibold">{holder ? (holder.me ? 'You' : holder.name) : 'Nobody yet'}</span>
              {rank && <span className="block text-sm font-medium" style={{ color: ink(rank.tier.color) }}>{rank.label}</span>}
            </span>
          </>
        )
        const row = 'flex min-h-14 items-center gap-3 py-1.5'
        return <li key={t.key}>{holder ? <Link to={profileLink(holder)} className={`press ${row}`}>{body}</Link> : <div className={`${row} text-muted-foreground`}>{body}</div>}</li>
      })}
    </ul>
  )
}
