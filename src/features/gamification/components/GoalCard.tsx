import { Target } from 'lucide-react'
import { useUnits } from '@/features/settings/units'
import { describeAchievement, progressLabel } from '../achievements'
import type { AchievementView } from '../store'
import Slope from '@/components/Slope'

interface Props {
  achievement: AchievementView
  /** The number it counts so far; undefined while it's being read. */
  value: number | undefined
  onOpen: () => void
}

/** An achievement picked as a goal: what it takes and how far along it is. */
export default function GoalCard({ achievement: a, value, onOpen }: Props) {
  const pct = value === undefined ? 0 : Math.min(1, value / a.target)
  const unit = useUnits(s => s.weight)
  return (
    <button type="button" onClick={onOpen} className="press-row flex w-full items-center gap-4 py-3.5 text-left">
      <span className="text-2xl" aria-hidden="true">{a.icon}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <Target size={14} className="shrink-0 text-primary" aria-hidden="true" />
          <span className="truncate font-semibold">{a.title}</span>
        </span>
        <span className="block truncate text-sm text-muted-foreground">{describeAchievement(a, unit)}</span>
        <Slope at={pct} rise={`goal:${a.key}`} className="mt-1.5" />
        <span className="mt-1 block text-sm tabular-nums text-muted-foreground">{value === undefined ? ' ' : progressLabel(a, value, unit)}</span>
      </span>
    </button>
  )
}
