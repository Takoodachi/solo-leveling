import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { CheckCircle2, Moon, CirclePause, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Routine } from '@/types'
import { tickCheckin, toggleCheckin, useCheckin } from '@/features/checkins/useCheckins'
import { CATEGORY_META } from '@/features/workouts/categories'
import { plural } from '@/lib/format'
import RoutineArt from '@/features/workouts/components/RoutineArt'
import RoutineRange from '@/features/workouts/components/RoutineRange'
import { useActiveWorkout } from '@/features/workouts/hooks/useActiveWorkout'
import { useRoutineMinutes } from '@/features/workouts/hooks/useExercises'
import type { WorkoutSummary } from '@/features/workouts/hooks/useWorkoutHistory'
import { useWorkoutStore } from '@/features/workouts/store'
import type { PlannedDay } from '@/features/workouts/dayPlan'
import { usePausedUntil } from '@/features/workouts/pause'
import { PauseActions } from '@/features/workouts/components/PauseTraining'
import { toneStyle, usePhotoTone } from '@/features/workouts/photoTone'

/** A workout finished on the day on show. */
export type CompletedWorkout = Pick<WorkoutSummary, 'uuid' | 'name' | 'createdAt' | 'setCount' | 'stretchSetCount'>

interface Props {
  /** The day on show (YYYY-MM-DD): Skip applies to it. */
  date: string
  isToday: boolean
  isFuture: boolean
  /** What the day's plan holds: a workout, a stretch, both or neither. */
  plan: PlannedDay<Routine>
  /** What comes next once the day's workout is done: the day's stretch, else any stretching routine of theirs. */
  stretchRoutine?: Routine
  completed: CompletedWorkout[]
}

/** A session of nothing but stretches: it doesn't finish the day's workout. */
const stretchOnly = (w: CompletedWorkout) => w.setCount > 0 && w.stretchSetCount === w.setCount

/** Where "stretch?" goes for someone without a stretching routine: the stretching templates. */
const STRETCH_TEMPLATES = '/workouts?category=stretching'

export default function TodayWorkoutCard({ date, isToday, isFuture, plan, stretchRoutine, completed }: Props) {
  const navigate = useNavigate()
  const routine = plan.workout ?? plan.stretch
  const hasDraft = useWorkoutStore(s => !!s.draft)
  const skipped = useCheckin('skip', date)
  const pausedTill = usePausedUntil(date)
  const last = completed.filter(w => !stretchOnly(w)).sort((a, b) => a.createdAt - b.createdAt).at(-1)
  const stretched = completed.some(w => w.stretchSetCount > 0)
  // Trained today, and nothing stretched in any of today's workouts yet
  const stretchDue = isToday && !!last && !stretched
  // Only a stretch so far today with a workout still planned: a morning stretch doesn't finish the day
  const stillPlanned = isToday && !last && !!plan.workout && !skipped && !pausedTill

  if (completed.length > 0 && !stillPlanned) {
    if (stretchDue && last && stretchRoutine) {
      return (
        <div className="flex flex-col">
          <Completed rows={[last]} />
          <PlanCard routine={stretchRoutine} label="Stretch next" canStart={!hasDraft} />
        </div>
      )
    }
    return <Completed rows={completed} nudge={stretchDue ? last?.uuid : undefined} />
  }

  // Training paused: no plan on any of its days, until it comes back by itself (pause.ts)
  if (pausedTill) {
    return (
      <RestCard
        Icon={CirclePause}
        title="Training paused"
        note={`Back to your plan on ${format(parseISO(pausedTill), 'EEE, MMM d')}`}
        footer={(isToday || isFuture) && <PauseActions until={pausedTill} className="mt-4" />}
      />
    )
  }

  if (!routine) {
    return (
      <RestCard title={isToday ? 'Nothing planned today' : 'Rest day'} note={isToday ? 'Recover, or train anyway.' : 'No workout scheduled.'}>
        {isToday && !hasDraft && <Button size="sm" variant="secondary" onClick={() => navigate('/workouts?start=1')}>Train</Button>}
      </RestCard>
    )
  }

  const canStart = isToday && !hasDraft
  return (
    <div className="flex flex-col gap-2">
      {/* Skipped: the plan steps aside for the day (no peak on the week strip, no reminder) until undone */}
      {skipped ? (
        <RestCard title={`${routine.name} skipped`} note={isToday ? 'Rest up, or train anyway.' : 'A rest day instead.'}>
          <Button size="sm" variant="secondary" onClick={() => void toggleCheckin('skip', date)}>Undo</Button>
        </RestCard>
      ) : (
        <PlanCard
          routine={routine}
          canStart={canStart}
          onSkip={canStart || isFuture ? () => void tickCheckin('skip', date) : undefined}
        />
      )}
      {plan.workout && plan.stretch && !stretched && <StretchRow routine={plan.stretch} canStart={canStart} />}
      {completed.length > 0 && <Completed rows={completed} />}
    </div>
  )
}

/** The stretch planned beside the day's workout, to do before it or on its own; after the workout it's the card ("Stretch next"). */
function StretchRow({ routine, canStart }: { routine: Routine; canStart: boolean }) {
  const { startFromRoutine } = useActiveWorkout()
  const minutesFor = useRoutineMinutes()
  const { Icon } = CATEGORY_META[routine.category]
  return (
    <div className="flex min-h-14 items-center gap-3">
      <Icon size={22} className="shrink-0 text-primary" />
      <Link to={`/workouts/routine/${routine.uuid}`} className="min-w-0 flex-1 py-1.5">
        <span className="block truncate font-semibold">{routine.name}</span>
        <span className="block text-sm text-muted-foreground">Stretch, {minutesFor(routine)} min</span>
      </Link>
      {canStart && <Button size="sm" variant="secondary" onClick={() => void startFromRoutine(routine)}>Start</Button>}
    </div>
  )
}

/** A routine to do, over the ground it covers: the day's plan, or the stretch that follows it (`label` says so). */
function PlanCard({ routine, label, canStart, onSkip }: { routine: Routine; label?: string; canStart: boolean; onSkip?: () => void }) {
  const { startFromRoutine } = useActiveWorkout()
  const minutesFor = useRoutineMinutes()
  const tone = usePhotoTone(routine.image, 'left')
  return (
    <div className="relative overflow-hidden rounded-3xl bg-card text-foreground" style={toneStyle(tone)}>
      <RoutineArt image={routine.image} />
      <div className="relative flex items-start justify-between gap-3 px-5 pb-1 pt-4">
        <div className="min-w-0 flex-1">
          {label && <p className="text-sm font-semibold text-primary">{label}</p>}
          <Link to={`/workouts/routine/${routine.uuid}`} className="line-clamp-2 font-heading text-2xl font-bold tracking-tight">{routine.name}</Link>
          <p className="flex items-center gap-1 text-sm text-foreground/75">
            {plural(routine.exercises.length, 'exercise')}, {minutesFor(routine)} min
            {onSkip && <button type="button" onClick={onSkip} className="press -my-2 h-11 px-2 font-semibold text-primary">Skip</button>}
          </p>
        </div>
        {canStart && <Button size="lg" className="mt-1.5 h-12 shrink-0 px-7" onClick={() => void startFromRoutine(routine)}>Start</Button>}
      </div>
      <RoutineRange exercises={routine.exercises} className="relative" />
    </div>
  )
}

/** The day's finished workouts, each opening its summary; the one named by `nudge` asks "stretch?". */
function Completed({ rows, nudge }: { rows: CompletedWorkout[]; nudge?: string }) {
  return (
    <div className="flex flex-col">
      {rows.map(w => (
        <div key={w.uuid} className="press relative flex min-h-14 items-center gap-3">
          <CheckCircle2 size={24} className="shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            {/* The whole line opens the summary (the link's ::after covers it); "stretch?" sits above that */}
            <Link to={`/workouts/summary/${w.uuid}`} className="block truncate font-semibold after:absolute after:inset-0">
              {w.name ?? 'Workout'}
            </Link>
            <p className="text-sm text-muted-foreground">
              Done, see the summary
              {w.uuid === nudge && (
                <> or <Link to={STRETCH_TEMPLATES} className="relative z-10 py-3 font-semibold text-primary">stretch?</Link></>
              )}
            </p>
          </div>
        </div>
      ))}
    </div>
  )
}

/** A day without a workout to start: nothing planned, a rest day, a skipped one or training paused (`children` beside the text, `footer` under it). */
function RestCard({ Icon = Moon, title, note, children, footer }: { Icon?: LucideIcon; title: string; note: string; children?: ReactNode; footer?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-card px-5 py-4">
      <div className="flex items-center gap-4">
        <Icon size={24} className="shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="text-balance text-lg font-bold">{title}</p>
          <p className="text-sm text-muted-foreground">{note}</p>
        </div>
        {children}
      </div>
      {footer}
    </div>
  )
}
