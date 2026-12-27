import { Search } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import type { Exercise } from '@/types'
import ExerciseNote from './ExerciseNote'
import ExerciseHistory from './ExerciseHistory'

interface Props {
  exercise: Exercise | null
  onClose: () => void
}

export default function ExerciseInfoSheet({ exercise, onClose }: Props) {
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
            <h4 className="mb-1.5 mt-7 font-semibold">Your note</h4>
            <ExerciseNote key={exercise.uuid} exerciseId={exercise.uuid} cardio={exercise.type === 'cardio'} />
            <ExerciseHistory exercise={exercise} />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
