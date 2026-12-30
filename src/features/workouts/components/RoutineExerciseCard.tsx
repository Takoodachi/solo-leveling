import type { Exercise, RoutineExercise } from '@/types'
import { setModeFor } from '@/lib/workoutMath'
import type { ExerciseAim } from '../aims'
import { HintIcon } from './ProgressHint'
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
    <button type="button" onClick={onOpen} className="block w-full rounded-3xl bg-card px-4 py-3.5 text-left">
      <span className="flex items-center gap-3">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-tight">{exercise?.name ?? 'Unknown exercise'}</span>
          {/* Where the two don't fit on a line, last time goes under the plan whole */}
          <span className="mt-0.5 block text-[0.8125rem] text-muted-foreground">{plan}{last && <> · <span className="inline-block">{last}</span></>}</span>
        </span>
        {aim?.tag && (
          <span className="shrink-0 animate-fade-in text-right">
            {aim.tag.weight && <span className="block font-heading text-lg font-bold leading-tight tabular-nums">{aim.tag.weight}</span>}
            <span className="flex items-center justify-end gap-1 text-xs font-medium text-primary"><HintIcon kind={aim.tag.kind} size={12} />{aim.tag.says}</span>
          </span>
        )}
      </span>
      {item.note && <span className="mt-3 block"><RoutineNote text={item.note} /></span>}
    </button>
  )
}
