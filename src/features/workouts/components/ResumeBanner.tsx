import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { useWorkoutStore } from '../store'
import { useElapsed } from '../hooks/useElapsed'

/** Shown on Home/Workouts while a session (or an edit of a saved one) is in progress. */
export default function ResumeBanner() {
  const draft = useWorkoutStore(s => s.draft)
  const editing = draft?.editing
  const elapsed = useElapsed(draft && !editing ? draft.startedAt : null)
  if (!draft) return null

  const done = draft.blocks.reduce((n, b) => n + b.sets.filter(s => s.done).length, 0)
  return (
    <Link
      to="/workouts/active"
      className="press picked flex items-center gap-4 rounded-3xl py-3.5 pl-5 pr-3.5"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{draft.name}</p>
        <p className="text-sm text-foreground/75">
          {editing
            ? `Editing ${format(parseISO(editing.date), 'EEE d MMM')}, ${done} sets`
            : <><span className="tabular-nums">{elapsed.label}</span>, {done} sets done</>}
        </p>
      </div>
      <span className="flex h-11 items-center rounded-full bg-foreground px-5 font-semibold text-background">Resume</span>
    </Link>
  )
}
