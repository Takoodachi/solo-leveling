import { useState } from 'react'
import Collapse from '@/components/Collapse'
import Peak from '@/components/Peak'
import { useUnits } from '@/features/settings/units'
import { ink } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { nextRankTarget, type RanksSnapshot } from '../computeRanks'
import type { MuscleRegion } from '../standards'
import RankBadge from './RankBadge'

interface Props {
  ranks: RanksSnapshot
  selected: MuscleRegion | null
  onSelect: (region: MuscleRegion) => void
}

/** The muscle groups as peaks, as high as their ratings and in their tiers' colours; one opens to each of its muscles. Under them, the group closest to moving up. */
export default function MuscleRankings({ ranks, selected, onSelect }: Props) {
  const [open, setOpen] = useState<string | null>(null)
  const unit = useUnits(s => s.weight)
  const { groups, sex, bodyKg } = ranks
  const shown = groups.find(g => g.key === open)
  const away = (g: typeof groups[number]) => (g.rank?.nextAt == null ? Infinity : g.rank.nextAt - g.rank.rating)
  const closest = groups.reduce((a, b) => (away(b) < away(a) ? b : a))
  const lift = ranks.lifts.find(l => l.name === closest.topLift)
  const target = lift && sex && bodyKg ? nextRankTarget(lift.exerciseId, lift.rank, sex, bodyKg, unit) : null

  return (
    <div>
      <div className="-mx-1 grid grid-cols-6">
        {groups.map(g => {
          const isOpen = g.key === open
          return (
            <button key={g.key} type="button" onClick={() => setOpen(isOpen ? null : g.key)} aria-expanded={isOpen} aria-label={`${g.label}: ${g.rank ? `${g.rank.label}, ${g.rank.rating}` : 'unranked'}`} className="press flex min-w-0 flex-col items-center">
              <span className="flex h-[6.75rem] w-full flex-col items-center justify-end border-b-[1.5px] border-foreground/25">
                {g.rank && <span className="font-heading text-sm font-bold tabular-nums">{g.rank.rating}</span>}
                <span className={cn(!g.rank && 'text-foreground/40')} style={g.rank ? { color: `color-mix(in oklab, ${g.rank.tier.color} var(--tier-fill, 100%), hsl(var(--foreground)))` } : undefined}>
                  <Peak width={54} height={g.rank ? Math.max(10, g.rank.rating * 0.082) : 26} plan={!g.rank} />
                </span>
              </span>
              <span className={cn('mt-1.5 whitespace-nowrap rounded-full px-1 text-[12px] font-semibold', isOpen && 'text-primary')}>{g.label}</span>
            </button>
          )
        })}
      </div>
      <Collapse open={!!shown}>
        <ul className="rows mt-3 rounded-3xl bg-card">
          {shown?.regions.map(r => (
            <li key={r.key} className={cn(selected === r.key && 'bg-primary/10')}>
              <button type="button" onClick={() => onSelect(r.key)} className="press flex min-h-14 w-full items-center gap-3 py-2 text-left">
                <RankBadge tier={r.rank?.tier.key ?? 'wood'} size={30} locked={!r.rank} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.label}</span>
                  <span className="block truncate text-sm text-muted-foreground">{r.topLift ?? 'Not trained yet'}</span>
                </span>
                <span className="shrink-0 text-sm font-semibold" style={r.rank ? { color: ink(r.rank.tier.color) } : undefined}>
                  {r.rank?.label ?? <span className="font-normal text-muted-foreground">Unranked</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Collapse>
      {closest.rank?.nextLabel && (
        <div className="mt-4 rounded-3xl bg-card px-5 py-3.5">
          <p className="font-semibold">Closest to moving up: {closest.label}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {away(closest)} more to {closest.rank.nextLabel}{target ? `, about ${target} on ${closest.topLift}` : closest.topLift ? `, by ${closest.topLift}` : ''}
          </p>
        </div>
      )}
    </div>
  )
}
