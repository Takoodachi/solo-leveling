import { useState } from 'react'
import type { Exercise, Routine } from '@/types'
import type { RoutineTemplate } from '@/data/routineTemplates'
import SectionHeader from '@/components/SectionHeader'
import type { routineAims } from '../aims'
import ExerciseInfoSheet from './ExerciseInfoSheet'
import RoutineExerciseCard from './RoutineExerciseCard'

interface Props {
  routine: Routine | RoutineTemplate
  exerciseMap: Map<string, Exercise>
  /** Last times and today's aims: undefined while they're read, null when that failed (which costs the numbers, not the page). */
  read: Awaited<ReturnType<typeof routineAims>> | null | undefined
}

/** The routine's exercises on its page, each with last time and today's aim (aims.ts); a tap opens its info. */
export default function RoutineExercises({ routine, exerciseMap, read }: Props) {
  const [info, setInfo] = useState<Exercise | null>(null)
  const aims = read?.aims.some(a => a?.tag)
  return (
    <section className="flex flex-col gap-3">
      <SectionHeader action={aims && read?.gym && <span className="eyebrow text-primary">At {read.gym}</span>}>
        {/* (named once it's known, in room kept for it) */}
        {read === undefined ? '\u00a0' : aims ? 'Today’s aims' : 'Exercises'}
      </SectionHeader>
      <div className="rows rounded-3xl bg-card">
        {routine.exercises.map((item, i) => (
          <RoutineExerciseCard
            key={`${item.exerciseId}-${i}`}
            item={item}
            exercise={exerciseMap.get(item.exerciseId)}
            aim={read?.aims[i]}
            onOpen={() => setInfo(exerciseMap.get(item.exerciseId) ?? null)}
          />
        ))}
      </div>
      <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />
    </section>
  )
}
