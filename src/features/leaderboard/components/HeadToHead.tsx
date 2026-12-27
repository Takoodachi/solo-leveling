import Slope from '@/components/Slope'
import { MUSCLE_GROUPS } from '@/features/ranks/standards'
import { MAX_RATING, rankFor } from '@/features/ranks/tiers'
import { groupRating } from '../boards'
import type { LeaderboardSnapshot } from '../types'
import { ink } from '@/lib/colors'
import { cn } from '@/lib/utils'

interface Props {
  me: LeaderboardSnapshot
  them: LeaderboardSnapshot
  name: string
}

function Side({ rating, win, left }: { rating: number | null; win: boolean; left?: boolean }) {
  const rank = rating ? rankFor(rating) : null
  return (
    <div className={cn('min-w-0', left && 'text-right')}>
      <p className="truncate text-sm font-semibold" style={rank ? { color: ink(rank.tier.color) } : undefined}>
        {rank?.label ?? <span className="font-normal text-muted-foreground">Unranked</span>}
      </p>
      <Slope at={(rating ?? 0) / MAX_RATING} rise="head-to-head" fill={{ backgroundColor: rank?.tier.color, opacity: win ? 1 : 0.4 }} className={cn('mt-0.5', left && '-scale-x-100')} />
    </div>
  )
}

/** You and a friend: overall, each muscle group and running, on slopes that climb away from the middle. */
export default function HeadToHead({ me, them, name }: Props) {
  const rows = [
    { key: 'overall', label: 'Overall', a: me.overall, b: them.overall },
    ...MUSCLE_GROUPS.map(g => ({ key: g.key, label: g.label, a: groupRating(me, g.key), b: groupRating(them, g.key) })),
    { key: 'running', label: 'Running', a: me.running?.rating ?? null, b: them.running?.rating ?? null },
  ]
  const mine = rows.filter(r => (r.a ?? 0) > (r.b ?? 0)).length
  const theirs = rows.filter(r => (r.b ?? 0) > (r.a ?? 0)).length

  return (
    <div>
      <div className="mb-4 grid grid-cols-[1fr_auto_1fr] items-baseline gap-4">
        <p className="text-right font-semibold">You</p>
        <p className="font-heading text-2xl font-bold tabular-nums">{mine} – {theirs}</p>
        <p className="truncate font-semibold">{name}</p>
      </div>
      <ul className="flex flex-col gap-4">
        {rows.map(r => (
          <li key={r.key} className="grid grid-cols-[1fr_4.5rem_1fr] items-end gap-2">
            <Side rating={r.a} win={(r.a ?? 0) >= (r.b ?? 0)} left />
            <span className="text-center text-sm font-medium text-muted-foreground">{r.label}</span>
            <Side rating={r.b} win={(r.b ?? 0) >= (r.a ?? 0)} />
          </li>
        ))}
      </ul>
    </div>
  )
}
