import { useLiveQuery } from 'dexie-react-hooks'
import { Search } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import type { Exercise } from '@/types'
import { exerciseHistory } from '../exerciseHistory'
import ExerciseNote from './ExerciseNote'

const heading = 'mb-1.5 mt-7 font-semibold'

/** An exercise's past: the best it has seen and the latest sessions, set by set. */
function History({ exercise }: { exercise: Exercise }) {
  const history = useLiveQuery(() => exerciseHistory(exercise), [exercise.uuid])
  if (!history) return null

  if (history.total === 0) {
    return (
      <>
        <h4 className={heading}>History</h4>
        <p className="text-sm text-muted-foreground">Not logged yet. Your sessions will show here.</p>
      </>
    )
  }

  const weighted = exercise.type !== 'cardio' && history.sessions.some(s => s.sets.some(text => text.includes('×')))
  return (
    <>
      {history.bests.length > 0 && (
        <>
          <h4 className={heading}>Best</h4>
          <ul className="flex flex-col gap-2">
            {history.bests.map((b, i) => (
              <li key={i}>
                <p className="font-heading text-lg font-bold">{b.value.replace(' · ', ', ')}</p>
                <p className="text-sm text-muted-foreground">{[b.label, b.day, b.gym].filter(Boolean).join(', ')}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <h4 className={heading}>
        Last sessions{weighted && <span className="text-sm font-normal text-muted-foreground"> in {history.unit} × reps</span>}
      </h4>
      <ul className="flex flex-col divide-y divide-foreground/[0.07]">
        {history.sessions.map(s => (
          <li key={s.workoutId} className="flex gap-3 py-2 text-sm first:pt-0 last:pb-0">
            <span className="w-20 shrink-0 text-muted-foreground">
              {s.day}
              {s.gym && <span className="block truncate text-sm">{s.gym}</span>}
            </span>
            <span className="min-w-0 flex-1 font-medium">{s.sets.join(', ')}</span>
          </li>
        ))}
      </ul>
      {history.total > history.sessions.length && (
        <p className="mt-2 text-sm text-muted-foreground">{history.total} sessions in all.</p>
      )}
    </>
  )
}

/** What the exercise info sheet (ExerciseInfoSheet) says, as the workout screen draws it. */
export default function WorkoutInfoSheet({ exercise, onClose }: { exercise: Exercise | null; onClose: () => void }) {
  return (
    <Sheet open={!!exercise} onOpenChange={o => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
        {exercise && (
          <>
            <SheetHeader className="mb-4 text-left">
              <SheetTitle className="pr-8">{exercise.name}</SheetTitle>
              {/* "Chest", or what it works: "Chest, helped by triceps and front delts" */}
              <SheetDescription>
                <span className="font-semibold text-foreground">{exercise.muscles?.join(', ') || exercise.category}</span>
                {!!exercise.musclesSecondary?.length && `, helped by ${exercise.musclesSecondary.join(', ').toLowerCase()}`}
              </SheetDescription>
            </SheetHeader>
            <p className="text-sm leading-relaxed text-foreground/85">
              {exercise.instructions ?? 'No instructions for this exercise yet.'}
            </p>
            {/* A new tab in a browser; the Android app hands any outside address to the phone's browser */}
            <Button asChild variant="secondary" className="mt-4 w-full gap-2">
              <a href={`https://www.google.com/search?q=${encodeURIComponent(`how to do ${exercise.name}`)}`} target="_blank" rel="noopener noreferrer">
                <Search size={16} /> How to do it on Google
              </a>
            </Button>
            <h4 className={heading}>Your note</h4>
            <ExerciseNote key={exercise.uuid} exerciseId={exercise.uuid} cardio={exercise.type === 'cardio'} />
            <History exercise={exercise} />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
