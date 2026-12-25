import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import MusicButton from './MusicButton'
import WorkoutScreenOptions from './WorkoutScreenOptions'

/** The workout screen's own way to its options, without leaving the workout. */
export default function CustomizeWorkoutSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="px-5">
        <SheetHeader className="mb-4 text-left">
          <SheetTitle className="text-xl">Customize this screen</SheetTitle>
          <SheetDescription className="sr-only">Which workout screen, what it shows and where. Also in Settings, under Workouts.</SheetDescription>
        </SheetHeader>
        <WorkoutScreenOptions />
        <div className="pt-3"><MusicButton row /></div>
      </SheetContent>
    </Sheet>
  )
}
