import { toast } from 'sonner'
import { formatKm } from '@/lib/cardio'
import { tap } from '@/lib/haptics'
import type { RankInfo } from '@/features/ranks/tiers'
import type { Sex } from '@/features/ranks/standards'
import { isRunExercise, liveRunRank, rateRun } from '@/features/ranks/running'
import RankBadge from '@/features/ranks/components/RankBadge'
import { useWorkoutStore } from '../store'
import { parsePositive } from '../types'
import type { BlockCardProps } from '../components/BlockCard'

export interface CardioCardProps extends BlockCardProps {
  bodyKg?: number
  /** Running only: the best running rank so far, and the runner's sex for rating. */
  runRank?: RankInfo
  sex?: Sex
}

/** What a cardio exercise's card knows and does, whichever screen draws it (as useLiftCard is for a lift). */
export function useCardioCard({ block, blockIdx, runRank, sex }: CardioCardProps) {
  const { toggleDone, foldWhenDone } = useWorkoutStore()
  const last = block.lastSets?.[0]
  const lastText = [last?.duration && `${last.duration} min`, last?.distanceKm && formatKm(last.distanceKm)].filter(Boolean).join(' · ')
  const ranked = sex && isRunExercise(block.exercise.uuid) ? sex : null
  const entries = block.sets.map(s => ({ duration: parsePositive(s.duration), distanceKm: parsePositive(s.distanceKm) }))
  const rank = ranked
    ? entries.filter((_, i) => block.sets[i].done).reduce<RankInfo | undefined>((r, e) => liveRunRank(ranked, e, r), runRank)
    : undefined

  function handleLog(setIdx: number) {
    if (!toggleDone(blockIdx, setIdx)) return
    tap()
    foldWhenDone(blockIdx) // logged: the card folds away, like a lift's after its last set
    if (!ranked) return
    const rating = rateRun(ranked, entries[setIdx].distanceKm, entries[setIdx].duration)
    const before = entries.filter((_, i) => i !== setIdx && block.sets[i].done).reduce<RankInfo | undefined>((r, e) => liveRunRank(ranked, e, r), runRank)
    const to = liveRunRank(ranked, entries[setIdx], before)
    if (rating <= 0 || !to || (before && to.step <= before.step)) return
    toast(before ? `Rank up! ${to.label}` : `Ranked ${to.label}`, {
      description: before ? `Running · was ${before.label}` : 'Running',
      icon: <RankBadge tier={to.tier.key} size={28} />,
    })
  }

  return { lastText, ranked, rank, handleLog }
}
