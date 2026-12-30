import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Exercise, Routine } from '@/types'
import type { RoutineTemplate } from '@/data/routineTemplates'
import { cn } from '@/lib/utils'
import { routineAims } from '../aims'
import ExerciseInfoSheet from './ExerciseInfoSheet'
import RoutineExerciseCard from './RoutineExerciseCard'

interface Props {
  routine: Routine | RoutineTemplate
  isTemplate: boolean
  exerciseMap: Map<string, Exercise>
}

/** The routine's exercises on its page, each with last time and today's aim (aims.ts); a tap opens its info. */
export default function RoutineExercises({ routine, isTemplate, exerciseMap }: Props) {
  const [info, setInfo] = useState<Exercise | null>(null)
  // A failed read costs the numbers, not the page
  const read = useLiveQuery(() => routineAims(routine, isTemplate).catch(() => null), [routine, isTemplate])
  const loading = read === undefined

  return (
    <div className="flex flex-col gap-2.5">
      {/* Its room is kept until the numbers are in, so the list doesn't move */}
      {(loading || read?.aims.some(a => a?.tag)) && (
        <p className={cn('px-1 text-sm text-muted-foreground', loading && 'invisible')}>
          <span className="font-semibold text-foreground">Today’s aims</span> · {read?.gym ? `at ${read.gym}` : 'from your last session'}
        </p>
      )}
      {routine.exercises.map((item, i) => (
        <RoutineExerciseCard
          key={`${item.exerciseId}-${i}`}
          item={item}
          exercise={exerciseMap.get(item.exerciseId)}
          aim={read?.aims[i]}
          onOpen={() => setInfo(exerciseMap.get(item.exerciseId) ?? null)}
        />
      ))}
      <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />
    </div>
  )
}
