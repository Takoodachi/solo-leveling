import type { Exercise, RoutineExercise } from '@/types'
import { setModeFor } from '@/lib/workoutMath'
import type { ExerciseAim } from '../aims'
import RoutineNote from './RoutineNote'

interface Props {
  item: RoutineExercise
  exercise?: Exercise
  /** Last time and today's aim, once they've been read. */
  aim?: ExerciseAim
  onOpen: () => void
}

/** An exercise on the routine's page: the plan and last time in a line, today's aim beside it, and the routine's note on it. */
export default function RoutineExerciseCard({ item, exercise, aim, onOpen }: Props) {
  const mode = exercise ? setModeFor(exercise) : 'load'
  const plan = mode === 'cardio' ? `${item.sets * item.reps} min` : `${item.sets} × ${item.reps}${mode === 'time' ? ' min' : mode === 'stretch' ? ' s' : ''}`
  const last = aim?.last ? `last ${aim.last}` : aim?.newHere && 'first time here'
  return (
    <button type="button" onClick={onOpen} className="press-row block w-full py-3 text-left">
      <span className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block text-balance font-semibold">{exercise?.name ?? 'Unknown exercise'}</span>
          {/* Where the two don't fit on a line, last time goes under the plan whole */}
          <span className="block text-sm text-muted-foreground">{plan}{last && <>, <span className="inline-block">{last}</span></>}</span>
        </span>
        {aim?.tag && (
          <span className="shrink-0 animate-fade-in text-right">
            {aim.tag.weight && <span className="block font-heading text-lg font-bold tabular-nums">{aim.tag.weight}</span>}
            <span className="block text-sm font-medium text-primary first-letter:uppercase">{aim.tag.says}</span>
          </span>
        )}
      </span>
      {item.note && <span className="mb-1 mt-2 block"><RoutineNote text={item.note} /></span>}
    </button>
  )
}
