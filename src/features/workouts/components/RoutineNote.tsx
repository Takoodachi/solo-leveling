import { useState } from 'react'
import { ClipboardList } from 'lucide-react'

/**
 * A routine's own note on one of its exercises (RoutineExercise.note), as the workout shows it:
 * outlined, so it reads apart from the exercise's own note (ExerciseNote), and changed in the routine.
 */
export default function RoutineNote({ text }: { text?: string }) {
  if (!text) return null
  return (
    <span className="flex items-start gap-2 rounded-2xl bg-secondary px-3 py-2 text-left text-sm ring-1 ring-inset ring-primary/45">
      <ClipboardList size={14} className="mt-0.5 shrink-0 text-primary" />
      <span className="min-w-0 flex-1 whitespace-pre-line [overflow-wrap:anywhere]"><span className="sr-only">Note for this routine: </span>{text}</span>
    </span>
  )
}

/** The routine editor's field for it: tap to write. It's part of the routine, saved with it. */
export function RoutineNoteField({ value, onChange, cardio }: { value: string; onChange: (text: string) => void; cardio?: boolean }) {
  const [editing, setEditing] = useState(false)

  if (editing) {
    return (
      <textarea
        autoFocus
        rows={2}
        maxLength={300}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setEditing(false)}
        aria-label="Note for this routine"
        placeholder={`For this routine: ${cardio ? 'route, incline, level' : 'seat, pin, grip'}, cues…`}
        className="block w-full resize-none rounded-2xl bg-secondary px-3 py-2 text-base outline-none focus:ring-2 focus:ring-primary"
      />
    )
  }
  return (
    <button type="button" onClick={() => setEditing(true)} className="block w-full">
      {value ? <RoutineNote text={value} /> : (
        <span className="flex min-h-9 items-center gap-2 text-sm text-muted-foreground">
          <ClipboardList size={14} className="shrink-0 text-primary" /> Add a note for this routine
        </span>
      )}
    </button>
  )
}
