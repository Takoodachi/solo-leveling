import Figure from '@/components/Figure'
import type { WorkoutWithSets } from '@/types'
import { summaryStats } from '../summaryStats'
import { useUnits } from '@/features/settings/units'
import MusclesWorked from './MusclesWorked'

/** The summary's figures (summaryStats.ts) and the muscles the workout worked. */
export default function WorkoutSummaryCard({ workout }: { workout: WorkoutWithSets }) {
  const stats = summaryStats(workout, useUnits(s => s.weight))
  return (
    <>
      <div className="grid grid-cols-2 gap-x-6 gap-y-5">
        {stats.map(([label, value, of]) => <Figure key={label} label={label} value={value} of={of} />)}
      </div>
      <MusclesWorked sets={workout.sets} />
    </>
  )
}
