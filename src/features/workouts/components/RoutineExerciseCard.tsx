import { Clock, Dumbbell, Play } from 'lucide-react'
import type { Exercise, RoutineExercise } from '@/types'
import { exerciseMinutes, setModeFor } from '@/lib/workoutMath'
import RoutineNote from './RoutineNote'

interface Props {
  index: number
  item: RoutineExercise
  exercise?: Exercise
  onOpen: () => void
}

/** Exercise row on the routine detail screen, with the routine's note on it and a media placeholder thumbnail. */
export default function RoutineExerciseCard({ index, item, exercise, onOpen }: Props) {
  const minutes = Math.max(1, Math.round(exerciseMinutes(item, exercise)))
  const mode = exercise ? setModeFor(exercise) : 'load'
  const target = mode === 'cardio' ? 'Cardio' : `${item.reps}${mode === 'time' ? ' min' : mode === 'stretch' ? ' s' : ''}×${item.sets}`
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 rounded-3xl bg-card p-4 text-left"
    >
      <div className="min-w-0 flex-1">
        <span className="inline-block rounded-lg bg-secondary px-2.5 py-1 text-xs font-medium">Exercise {index + 1}</span>
        <p className="mt-3 truncate text-base font-semibold">{exercise?.name ?? 'Unknown exercise'}</p>
        <div className="mt-2 flex items-center gap-4 text-sm text-foreground/85">
          <span className="flex items-center gap-1.5"><Clock size={16} className="text-foreground/70" /> {minutes} min</span>
          <span className="flex items-center gap-1.5"><Dumbbell size={16} className="text-foreground/70" /> {target}</span>
        </div>
        {item.note && <span className="mt-3 block"><RoutineNote text={item.note} /></span>}
      </div>
      {/* Media placeholder — exercise videos aren't bundled (keeps the app free and offline). */}
      <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-secondary to-foreground/25 dark:to-black">
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,hsl(var(--primary)/0.35),transparent_60%)]" />
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white text-black shadow-lg">
          <Play size={18} className="ml-0.5 fill-black" />
        </span>
      </div>
    </button>
  )
}
