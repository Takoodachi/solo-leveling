import Figure from '@/components/Figure'
import { formatVolume } from '@/lib/workoutMath'
import { useUnits } from '@/features/settings/units'
import type { DaySummary } from '../hooks/useWeekSummary'

interface Props {
  days: DaySummary[]
  /** Days up to and including today: averages leave out the ones still to come. */
  elapsedDays: number
  /** For the days training isn't paused; 0 shows the count alone. */
  workoutGoal: number
}

export default function WeeklyStatsGrid({ days, elapsedDays, workoutGoal }: Props) {
  const sum = (k: keyof Pick<DaySummary, 'workouts' | 'volume' | 'activeMin' | 'kcal' | 'steps' | 'protein'>) =>
    days.reduce((n, d) => n + d[k], 0)
  const loggedDays = days.filter(d => d.foodLogged).length
  const n = Math.max(1, elapsedDays)
  const unit = useUnits(s => s.weight)

  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-5">
      <Figure label="Workouts" value={sum('workouts')} of={workoutGoal > 0 ? `of ${workoutGoal}` : undefined} at={workoutGoal > 0 ? sum('workouts') / workoutGoal : undefined} rise="week" />
      <Figure label="Volume lifted" value={formatVolume(sum('volume'), unit)} />
      <Figure label="Time trained" value={Math.round(sum('activeMin'))} of="min" />
      <Figure label="Steps a day" value={Math.round(sum('steps') / n).toLocaleString()} />
      <Figure label="Calories a day" value={loggedDays ? Math.round(sum('kcal') / loggedDays).toLocaleString() : '–'} note={loggedDays ? 'On days with food logged' : undefined} />
      <Figure label="Protein a day" value={loggedDays ? Math.round(sum('protein') / loggedDays) : '–'} of={loggedDays ? 'g' : undefined} />
    </div>
  )
}
