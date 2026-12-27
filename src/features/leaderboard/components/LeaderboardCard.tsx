import { Link } from 'react-router-dom'
import { startOfWeek } from 'date-fns'
import { ChevronRight, Trophy } from 'lucide-react'
import { toDateStr } from '@/lib/date'
import { useNow } from '@/hooks/useNow'
import { boardOf, standings, type BoardKey } from '../boards'
import { useLeaderboardRows } from '../useLeaderboard'

/** Home / Profile entry point: where you stand among friends. */
export default function LeaderboardCard() {
  const now = useNow()
  const { signedIn, userId, rows } = useLeaderboardRows()
  const weekStart = toDateStr(startOfWeek(now, { weekStartsOn: 1 }))

  const place = (key: BoardKey) => {
    const list = standings(rows ?? [], boardOf(key), weekStart)
    const i = list.findIndex(r => r.entry.userId === userId && r.score != null)
    return i < 0 ? null : i + 1
  }
  const strength = place('strength')
  const week = place('week')
  const count = rows?.length ?? 0
  const friends = (rows ?? []).filter(r => r.userId !== userId).length

  let body: string
  if (!signedIn) body = 'Sign in to compare ranks with friends'
  else if (friends === 0) body = 'See how you stack up once friends join'
  else body = [strength && `#${strength} of ${count} in strength`, week && `#${week} this week`].filter(Boolean).join(', ') || `${friends} friends sharing`

  return (
    <Link to="/leaderboard" className="press-row -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-1.5">
      <Trophy size={22} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Leaderboard</span>
        <span className="block text-balance text-sm text-muted-foreground">{body}</span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </Link>
  )
}
