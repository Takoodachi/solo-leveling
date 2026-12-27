import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import SectionHeader from '@/components/SectionHeader'
import { Button } from '@/components/ui/button'
import { ink } from '@/lib/colors'
import { plural } from '@/lib/format'
import RankBadge from '@/features/ranks/components/RankBadge'
import type { Recap } from '../recap'
import { shownWeight } from '@/features/workouts/units'
import { useUnits } from '@/features/settings/units'

/** How many bests are listed before "Show all": the biggest gains come first. */
const LISTED = 5

/** The period's wins: overall rank and anything that beat every earlier session. */
export default function RecapHighlights({ recap }: { recap: Recap }) {
  const { rank, bests } = recap
  const unit = useUnits(s => s.weight)
  const [all, setAll] = useState(false)
  const rankedUp = !!rank && (!rank.from || rank.to.step > rank.from.step)
  const gained = rank?.from ? rank.to.rating - rank.from.rating : 0
  if (!rank && bests.length === 0) return null

  return (
    <section className="flex flex-col gap-4">
      <SectionHeader>Highlights</SectionHeader>
      {rank && (
        <Link to="/ranks" className="press flex items-center gap-4">
          <RankBadge tier={rank.to.tier.key} division={rank.to.division} size={64} />
          <div className="min-w-0 flex-1">
            <p className="font-heading text-lg font-bold" style={{ color: ink(rank.to.tier.color) }}>{rank.to.label}</p>
            <p className="text-sm text-muted-foreground">
              {rankedUp
                ? rank.from ? `Overall rank, up from ${rank.from.label}` : 'Your first overall rank'
                : gained > 0 ? `Overall rank, +${gained} rating this ${recap.period}` : 'Overall rank held'}
            </p>
          </div>
          <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
        </Link>
      )}
      {bests.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-baseline justify-between gap-3 font-semibold">
            {plural(bests.length, 'new best')}
            <span className="text-sm font-normal text-muted-foreground">{bests.some(b => b.kind === '1rm') ? 'Est. 1RM' : 'Longest'}</span>
          </h3>
          <ul className="rows rounded-3xl bg-card">
            {(all ? bests : bests.slice(0, LISTED)).map(b => (
              <li key={b.name} className="flex min-h-14 items-center justify-between gap-4 py-2.5">
                <span className="min-w-0 font-medium leading-snug">{b.name}</span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                  {b.kind === '1rm' ? shownWeight(b.from, unit) : b.from} → <span className="text-base font-semibold text-foreground">{b.kind === '1rm' ? `${shownWeight(b.to, unit)} ${unit}` : `${b.to} km`}</span>
                </span>
              </li>
            ))}
          </ul>
          {!all && bests.length > LISTED && <Button variant="secondary" className="mt-3 w-full" onClick={() => setAll(true)}>Show all {bests.length}</Button>}
        </div>
      )}
    </section>
  )
}
