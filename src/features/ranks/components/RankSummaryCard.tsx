import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useRanks } from '../useRanks'
import { MIN_GROUPS_FOR_OVERALL } from '../computeRanks'
import RankBadge from './RankBadge'
import { TierProgress } from './RankProgress'

/** Home / Profile entry point to the ranks screen. */
export default function RankSummaryCard() {
  const ranks = useRanks()
  if (!ranks) return null

  const top = ranks.lifts[0]
  const rankedGroups = ranks.groups.filter(g => g.rank).length
  const shown = ranks.overall ?? top?.rank ?? null

  let title = 'Strength rank'
  let body: ReactNode
  if (ranks.status !== 'ready') {
    body = `Set your ${ranks.status === 'needs-sex' ? 'sex' : 'body weight'} to unlock ranks from Wood to Olympian.`
  } else if (!shown) {
    body = 'Log a strength set (bench, squat, rows, curls…) to earn your first rank.'
  } else {
    title = shown.label
    if (!ranks.overall) body = `Your best lift, ${top.name}. The overall rank comes with ${MIN_GROUPS_FOR_OVERALL} ranked muscle groups (${rankedGroups} so far).`
  }

  return (
    <Link to="/ranks" className="press grid grid-cols-[auto_1fr] items-center gap-4">
      <RankBadge tier={shown?.tier.key ?? 'wood'} division={shown?.division} size={64} locked={!shown} />
      <div className="min-w-0">
        <p className="flex items-baseline justify-between gap-2">
          <span className="truncate font-heading text-lg font-bold">{title}</span>
          {shown && <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{shown.rating} of 1,000</span>}
        </p>
        {body && <p className="text-sm text-muted-foreground">{body}</p>}
        {shown && <TierProgress rank={shown} className="mt-1.5" />}
      </div>
    </Link>
  )
}
