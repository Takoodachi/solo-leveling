import { Check } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { musicAppsHere, type MusicApp } from '../music'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The app chosen now, ticked. */
  current: string | null
  onPick: (app: MusicApp) => void
}

/** Which music app the workout screen's music button opens, on this device. */
export default function MusicAppSheet({ open, onOpenChange, current, onPick }: Props) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto">
        <SheetHeader className="text-left">
          <SheetTitle>Your music app</SheetTitle>
          <SheetDescription>The music button on the workout screen opens it. Change it any time in Settings, under Workouts.</SheetDescription>
        </SheetHeader>
        <div className="rows -mx-5 mt-3">
          {musicAppsHere().map(app => (
            <button
              key={app.id}
              type="button"
              onClick={() => onPick(app)}
              aria-pressed={app.id === current}
              className="press-row flex min-h-14 w-full items-center justify-between text-left"
            >
              <span className="font-medium">{app.name}</span>
              {app.id === current && <Check size={18} className="text-primary" />}
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}
