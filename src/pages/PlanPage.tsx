import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, ChevronRight, Share2 } from 'lucide-react'
import FullScreen from '@/components/FullScreen'
import PageHeader from '@/components/PageHeader'
import NumberStepper from '@/components/NumberStepper'
import SectionHeader from '@/components/SectionHeader'
import Vista from '@/components/Vista'
import { useRoutines } from '@/features/workouts/hooks/useRoutines'
import { useRoutineMinutes } from '@/features/workouts/hooks/useExercises'
import { useSettings, updateSettings, DEFAULT_REST_SECONDS } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { CATEGORY_META, WEEKDAY_SHORT, WEEK_ORDER } from '@/features/workouts/categories'
import DayRoutineSheet from '@/features/workouts/components/DayRoutineSheet'
import PauseTraining from '@/features/workouts/components/PauseTraining'
import SavedPlans from '@/features/workouts/components/SavedPlans'
import { dayPlan, type PlanKind } from '@/features/workouts/dayPlan'
import { sceneOfWeek, WEEK_SCENE } from '@/features/workouts/routineRange'
import { usePausedUntil } from '@/features/workouts/pause'
import { useNow } from '@/hooks/useNow'
import { toDateStr } from '@/lib/date'
import { plural } from '@/lib/format'
import { cn } from '@/lib/utils'
import { reminderPrefs } from '@/features/reminders/reminders'
import { useShareRoutineLink } from '@/features/leaderboard/useShareRoutineLink'
import type { Routine } from '@/types'

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export default function PlanPage() {
  const routines = useRoutines()
  const minutesFor = useRoutineMinutes()
  const { settings } = useSettings()
  const [editing, setEditing] = useState<{ day: number | null; kind: PlanKind }>({ day: null, kind: 'workout' })
  const shareLink = useShareRoutineLink()
  const today = toDateStr(useNow())
  const pausedTill = usePausedUntil(today)

  const week = WEEK_ORDER.map(day => ({ day, ...dayPlan(routines, day) }))
  const sessions = week.flatMap(({ workout, stretch }) => [workout, stretch].filter(r => !!r))
  const dayMinutes = week.map(({ workout, stretch }) => [workout, stretch].reduce((sum, r) => sum + (r ? minutesFor(r) : 0), 0))
  const weeklyMinutes = dayMinutes.reduce((a, b) => a + b, 0)
  // A stretch alone doesn't make a training day (dayPlan.ts)
  const trainingDays = week.filter(d => d.workout).map(d => d.day)
  const goal = settings?.weeklyWorkoutGoal ?? Math.max(trainingDays.length, 3)
  const workoutReminder = reminderPrefs(settings).workout
  const plans = settings?.weekPlans ?? []
  const inUse = plans.find(p => p.active)

  return (
    <FullScreen className="flex flex-col gap-6">
      <Vista
        height={WEEK_SCENE}
        ranges={[sceneOfWeek(dayMinutes)]}
        over={week.map(({ day }, i) => (
          <span key={day} aria-hidden="true" className="absolute bottom-1 -translate-x-1/2 text-sm font-semibold" style={{ left: `${((i + 0.5) / 7) * 100}%` }}>{WEEKDAY_SHORT[day]}</span>
        ))}
      >
        <PageHeader
          back="/workouts"
          title={inUse?.name ?? 'Your plan'}
          sub={sessions.length > 0 ? `${plural(sessions.length, 'session')}, about ${weeklyMinutes} min a week` : 'Nothing planned yet'}
          action={<button type="button" className="press on-sky" aria-label="Share plan" onClick={() => void shareLink({ title: 'My weekly plan' })}><Share2 size={19} /></button>}
        />
      </Vista>

      <section id="schedule" className="flex flex-col gap-3">
        <SectionHeader>Schedule</SectionHeader>
        {!week.some(d => d.stretch) && <p className="-mt-2 text-sm text-muted-foreground">Tap a day to give it a workout, a stretch or both.</p>}
        <div className="overflow-hidden rounded-3xl bg-card">
          {week.map(({ day, workout, stretch }) => (
            <div key={day} className="border-b border-foreground/[0.07] last:border-0">
              {(workout || !stretch) && <ScheduleLine day={day} routine={workout} minutes={workout && minutesFor(workout)} onClick={() => setEditing({ day, kind: 'workout' })} />}
              {stretch && <ScheduleLine day={day} routine={stretch} minutes={minutesFor(stretch)} second={!!workout} onClick={() => setEditing({ day, kind: 'stretch' })} />}
            </div>
          ))}
        </div>
        <div id="pause">
          {pausedTill !== undefined && <PauseTraining today={today} until={pausedTill} />}
        </div>
      </section>

      {settings && <SavedPlans plans={plans} routines={routines} />}

      <section id="frequency" className="flex flex-col gap-3">
        <SectionHeader>Weekly goal</SectionHeader>
        <NumberStepper value={String(goal)} min={1} max={14} inputMode="numeric" label="Workouts a week"
          onChange={v => void updateSettings({ weeklyWorkoutGoal: Math.max(1, Math.min(14, Math.round(Number(v) || 1))) })} />
        <p className="text-sm text-muted-foreground">
          Workouts a week. {trainingDays.length === 0 ? 'No days are planned yet.' : trainingDays.length === 7 ? 'Your plan has one every day.' : `Your plan has ${trainingDays.length}: ${trainingDays.map(d => WEEKDAY_SHORT[d]).join(', ')}.`}
        </p>
      </section>

      <section id="rest-timer" className="flex flex-col gap-3">
        <SectionHeader>Rest between sets</SectionHeader>
        <NumberStepper value={String(settings?.defaultRestSeconds ?? DEFAULT_REST_SECONDS)} step={15} min={0} max={600} inputMode="numeric" label="Rest between sets, in seconds"
          onChange={v => void updateSettings({ defaultRestSeconds: Math.max(0, Math.round(Number(v) || 0)) })} />
        <p className="text-sm text-muted-foreground">
          Seconds, where a routine doesn’t say.
          {extraOn('autoRest', settings?.extras) && (
            <> Auto rest is on, so lifts rest by the movement and how hard the set was; this is for when it’s off (<Link to="/settings#extras--autoRest" className="underline underline-offset-2">Extras</Link>).</>
          )}
        </p>
      </section>

      <section id="reminders">
        <Link to="/settings#reminders" className="press-row -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2">
          <Bell size={22} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold">Workout reminder</span>
            <span className="block text-sm text-muted-foreground">{!workoutReminder.on ? 'Off' : pausedTill ? 'Paused with your training' : `On at ${workoutReminder.time}`}, set it in Settings</span>
          </span>
          <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
        </Link>
      </section>

      <DayRoutineSheet
        day={editing.day}
        kind={editing.kind}
        dayLabel={editing.day == null ? '' : DAY_NAMES[editing.day]}
        routines={routines}
        onKind={kind => setEditing(e => ({ ...e, kind }))}
        onClose={() => setEditing(e => ({ ...e, day: null }))}
      />
    </FullScreen>
  )
}

/** One routine of a day on the schedule, or rest; the stretch under a workout (`second`) sits close to it, the day named once. */
function ScheduleLine({ day, routine, minutes, second, onClick }: { day: number; routine?: Routine; minutes?: number; second?: boolean; onClick: () => void }) {
  const Icon = routine && CATEGORY_META[routine.category].Icon
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${DAY_NAMES[day]}: ${routine?.name ?? 'Rest'}`}
      className={cn('press-row flex min-h-12 w-full items-center gap-3 px-5 py-2 text-left', second && '-mt-2')}
    >
      <span className="w-9 shrink-0 text-sm font-semibold text-muted-foreground">{!second && WEEKDAY_SHORT[day]}</span>
      {Icon && <Icon size={18} className="shrink-0 text-primary" />}
      <span className={cn('min-w-0 flex-1 truncate', routine ? 'font-semibold' : 'text-muted-foreground')}>{routine?.name ?? 'Rest'}</span>
      {minutes && <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{minutes} min</span>}
    </button>
  )
}
