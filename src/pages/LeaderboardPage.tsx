import { useState } from 'react'
import { Link } from 'react-router-dom'
import { startOfWeek } from 'date-fns'
import { RefreshCw } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import { useIsNavTab } from '@/hooks/useNavTabs'
import SectionHeader from '@/components/SectionHeader'
import Tabs from '@/components/Tabs'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { toDateStr } from '@/lib/date'
import { useNow } from '@/hooks/useNow'
import { updateSettings } from '@/features/settings/hooks/useSettings'
import { useLeaderboard } from '@/features/leaderboard/useLeaderboard'
import { BOARDS, boardOf, standings, type BoardKey } from '@/features/leaderboard/boards'
import Podium from '@/features/leaderboard/components/Podium'
import Standings from '@/features/leaderboard/components/Standings'
import MuscleCrowns from '@/features/leaderboard/components/MuscleCrowns'
import Highlights from '@/features/leaderboard/components/Highlights'

const BOARD_OPTIONS = BOARDS.map(b => ({ value: b.key, label: b.label }))

export default function LeaderboardPage() {
  const now = useNow()
  const weekStart = toDateStr(startOfWeek(now, { weekStartsOn: 1 }))
  const [picked, setPicked] = useState<BoardKey>('strength')
  const board = boardOf(picked)
  const lb = useLeaderboard()
  const isTab = useIsNavTab('/leaderboard')
  const friends = lb.entries.filter(e => !e.me).length
  const rows = lb.signedIn ? standings(lb.entries, board, weekStart) : []
  const podium = rows.filter(r => r.score != null).slice(0, 3)
  const rest = rows.slice(podium.length)

  const refresh = (
    <button
      type="button"
      onClick={() => void lb.refresh()}
      className="press on-sky"
      aria-label="Refresh"
    >
      <RefreshCw size={20} className={cn(lb.loading && 'animate-spin')} />
    </button>
  )

  return (
    <div className="flex flex-col gap-8">
      <Podium rows={podium} board={board} weekStart={weekStart}>
        <PageHeader back={isTab ? undefined : '/home'} title="Leaderboard" action={lb.signedIn ? refresh : undefined} />
        {lb.signedIn && <Tabs value={picked} options={BOARD_OPTIONS} onChange={setPicked} />}
      </Podium>

      {!lb.signedIn ? (
        <div>
          <p className="text-muted-foreground">The leaderboard needs an account. Sign in to see your friends’ ranks, bodygraphs and weeks.</p>
          <Button asChild className="mt-4"><Link to="/login">Sign in</Link></Button>
        </div>
      ) : (
        <>
          {!lb.sharing && (
            <div className="flex items-center gap-3">
              <p className="min-w-0 flex-1 text-muted-foreground">You’re hidden, so friends can’t see you here.</p>
              <Button size="sm" onClick={() => void updateSettings({ shareOnLeaderboard: true })}>Share</Button>
            </div>
          )}

          {podium.length === 0 && board.empty && <p className="text-muted-foreground">{board.empty}</p>}
          {rest.length > 0 && <Standings rows={rest} after={podium.length} board={board} weekStart={weekStart} />}
          {lb.ready && friends === 0 && (
            <p className="text-muted-foreground">
              No friends here yet. Everyone with an account shows up after they next open the app.
            </p>
          )}
          {lb.error && !lb.rows && <p className="text-destructive">Couldn’t load the leaderboard: {lb.error}</p>}

          <section className="flex flex-col gap-3">
            <div>
              <SectionHeader>Muscle crowns</SectionHeader>
              <p className="text-sm text-muted-foreground">The highest rank in each muscle group holds the crown.</p>
            </div>
            <MuscleCrowns entries={lb.entries} />
          </section>

          <section id="highlights" className="flex flex-col gap-3">
            <div>
              <SectionHeader>Recent highlights</SectionHeader>
              <p className="text-sm text-muted-foreground">New bests from the last two weeks. Tap the hand to high-five a friend’s.</p>
            </div>
            <Highlights entries={lb.entries} canHighFive={lb.sharing} />
          </section>
        </>
      )}
    </div>
  )
}
