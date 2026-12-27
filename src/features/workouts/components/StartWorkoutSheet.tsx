import { Plus } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/format'
import type { Routine } from '@/types'
import { useActiveWorkout } from '../hooks/useActiveWorkout'
import { useRoutineMinutes } from '../hooks/useExercises'
import RoutineRange from './RoutineRange'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  routines: Routine[]
  /** Today's plan (the workout, the stretch), listed first. */
  today: Routine[]
}

export default function StartWorkoutSheet({ open, onOpenChange, routines, today }: Props) {
  const { startEmpty, startFromRoutine } = useActiveWorkout()
  const minutesFor = useRoutineMinutes()
  const ordered = [...today, ...routines.filter(r => !today.includes(r))]

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto">
        <SheetHeader className="mb-4 text-left">
          <SheetTitle>Start a workout</SheetTitle>
          <SheetDescription>Pick a routine or start from scratch.</SheetDescription>
        </SheetHeader>
        <Button size="lg" className="w-full gap-2" onClick={() => { onOpenChange(false); startEmpty() }}>
          <Plus size={20} /> Empty workout
        </Button>
        <div className="-mb-2 mt-2 flex flex-col divide-y divide-foreground/[0.07]">
          {ordered.map(r => (
            <button
              key={r.uuid}
              type="button"
              onClick={() => { onOpenChange(false); void startFromRoutine(r) }}
              className="press-row relative -mx-6 flex min-h-[4.25rem] items-center px-6 py-2.5 text-left"
            >
              <RoutineRange exercises={r.exercises} height={48} className="absolute bottom-0 right-6 w-[38%] opacity-90 [mask-image:linear-gradient(90deg,transparent,#000_28%)]" />
              <span className="relative block w-[66%]">
                <span className="block text-balance font-semibold">{r.name}</span>
                <span className="block text-sm text-muted-foreground">
                  {today.includes(r) && <span className="font-semibold text-primary">Today, </span>}{plural(r.exercises.length, 'exercise')}, {minutesFor(r)} min
                </span>
              </span>
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
