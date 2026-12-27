import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { ChevronRight } from 'lucide-react'
import Peak from '@/components/Peak'
import { formatKm } from '@/lib/cardio'
import type { WorkoutSummary } from '../hooks/useWorkoutHistory'

/** A past workout in a list (`.rows`), its peak as high as it was long. `showYear`: the date says "Oct '25" (lists that reach past this year). */
export default function WorkoutHistoryRow({ workout, showYear = false }: { workout: WorkoutSummary; showYear?: boolean }) {
  return (
    <Link to={`/workouts/summary/${workout.uuid}`} className="press-row flex items-center gap-3.5 py-3">
      <span className="flex w-11 shrink-0 flex-col items-center">
        <span className="flex h-7 items-end text-primary"><Peak height={11 + 17 * Math.min(1, workout.durationMin / 90)} /></span>
        <span className="mt-1 whitespace-nowrap text-xs font-semibold text-muted-foreground">{format(parseISO(workout.date), showYear ? "MMM ''yy" : 'd MMM')}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{workout.name ?? 'Workout'}</span>
        <span className="block truncate text-sm text-muted-foreground">
          {[
            workout.exerciseNames.length === 1 ? workout.exerciseNames[0] : `${workout.exerciseNames.length} exercises`,
            workout.liftSetCount > 0 ? `${workout.liftSetCount} sets` : null,
            workout.distanceKm > 0 ? formatKm(workout.distanceKm) : null,
            `${workout.durationMin} min`,
          ].filter(Boolean).join(', ')}
        </span>
      </span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </Link>
  )
}
