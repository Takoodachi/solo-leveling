import { differenceInCalendarDays, parseISO, subDays } from 'date-fns'
import { Dumbbell, Footprints, Route, Target, type LucideIcon } from 'lucide-react'
import { db } from '@/db'
import { allSets, exercisesById, workoutsById } from '@/db/read'
import { toDateStr } from '@/lib/date'
import { round1 } from '@/lib/format'
import { clamp } from '@/lib/utils'
import type { Exercise, Settings, WeightUnit, WorkoutSet, YearGoal, YearGoals } from '@/types'
import { homeWidgetsFrom, withCard } from '@/features/dashboard/homeWidgets'
import { changeSettings, DEFAULT_STEP_GOAL } from '@/features/settings/hooks/useSettings'
import { liftText } from '@/features/settings/units'
import { trainingDays } from '@/features/workouts/dayPlan'
import { gymKey, gymsOf, rankedGym, splitsByGym } from '@/features/workouts/gyms'
import { exerciseUnit } from '@/features/workouts/hooks/useExerciseNote'
import { stepFor } from '@/features/workouts/progression'
import { fromKg, stepFromKg, toKg } from '@/features/workouts/units'

/**
 * Goals for a year (December 2026, picked by the owner from drawn options): up to three, kept in
 * `settings.look.goals` (synced, private: never on the leaderboard) and shown on Home with the pace.
 * Workouts, steps and cardio distance count from January 1, by the recap's rules; a lift is the
 * heaviest ordinary set ever, so it has no pace. Nothing about eating or body weight, and being
 * behind only says what gets there from here.
 */

export type GoalKind = YearGoal['kind']
export type CountedKind = Exclude<GoalKind, 'lift'>

export const MAX_YEAR_GOALS = 3

/** How a counted goal reads ("200 workouts", "52 done"), the days its pace is told over, and what a pace is rounded to. */
const COUNTED: Record<CountedKind, { label: string; Icon: LucideIcon; of: string; unit: string; so: string; per: 1 | 7; round: number }> = {
  workouts: { label: 'Workouts', Icon: Dumbbell, of: 'workouts', unit: '', so: 'done', per: 7, round: 1 },
  steps: { label: 'Steps', Icon: Footprints, of: 'steps', unit: '', so: 'so far', per: 1, round: 100 },
  distance: { label: 'Cardio distance', Icon: Route, of: 'km of cardio', unit: ' km', so: 'so far', per: 7, round: 1 },
}

/** Every kind, in the order they're offered. */
export const GOAL_KINDS: Record<GoalKind, { label: string; Icon: LucideIcon }> = {
  workouts: COUNTED.workouts,
  lift: { label: 'A lift', Icon: Target },
  steps: COUNTED.steps,
  distance: COUNTED.distance,
}

const positive = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0

function goalFrom(item: unknown): YearGoal | null {
  if (!item || typeof item !== 'object') return null
  const { kind, target, exerciseId, from } = item as Record<string, unknown>
  if (!positive(target)) return null
  if (kind === 'workouts' || kind === 'steps' || kind === 'distance') return { kind, target }
  if (kind === 'lift' && typeof exerciseId === 'string' && exerciseId) return { kind, exerciseId, target, from: positive(from) ? from : 0 }
  return null
}

/** The saved goals, whatever year they're for. What isn't one is dropped (they may come from another version of the app), and so is a second one for the same thing. */
export function goalsFrom(saved: unknown): YearGoals | undefined {
  if (!saved || typeof saved !== 'object') return undefined
  const { year, items } = saved as Record<string, unknown>
  if (typeof year !== 'number' || !Array.isArray(items)) return undefined
  const byThing = new Map<string, YearGoal>()
  for (const goal of items.map(goalFrom)) {
    const thing = goal?.kind === 'lift' ? goal.exerciseId : goal?.kind
    if (goal && thing && !byThing.has(thing)) byThing.set(thing, goal)
  }
  return byThing.size > 0 ? { year, items: [...byThing.values()].slice(0, MAX_YEAR_GOALS) } : undefined
}

const yearOf = (day: string) => Number(day.slice(0, 4))

/** The goals to show: they leave with their year. Next year's show as soon as they're set. */
export function liveGoals(settings: Pick<Settings, 'look'> | undefined, today: string): YearGoals | undefined {
  const goals = goalsFrom(settings?.look?.goals)
  return goals && goals.year >= yearOf(today) ? goals : undefined
}

/** The year new goals are for: this one, or in December the next. */
export const nextGoalYear = (today: string): number => yearOf(today) + (today.slice(5, 7) === '12' ? 1 : 0)

/** Home offers to set goals from December 26 through January. */
export const goalSeason = (today: string): boolean => today.slice(5) >= '12-26' || today.slice(5, 7) === '01'

/** How long a year is, how many of its days have come (today is one, none before it starts), and how many there are to go, today's included. */
function daysOf(year: number, today: string): { days: number; gone: number; left: number } {
  const first = parseISO(`${year}-01-01`)
  const days = differenceInCalendarDays(parseISO(`${year + 1}-01-01`), first)
  const gone = clamp(differenceInCalendarDays(parseISO(today), first) + 1, [0, days])
  return { days, gone, left: gone > 0 ? days - gone + 1 : days }
}

const every = (kind: CountedKind) => `${COUNTED[kind].unit} a ${COUNTED[kind].per === 7 ? 'week' : 'day'}`

/** What `amount` comes to over `days`: "about 4 a week", "about 8,200 a day". */
export function paceOf(kind: CountedKind, amount: number, days: number): string {
  const { per, round } = COUNTED[kind]
  const n = Math.round(((amount / days) * per) / round) * round
  return `${n > 0 ? 'about' : 'less than'} ${(n || round).toLocaleString()}${every(kind)}`
}

export interface GoalView {
  kind: GoalKind
  title: string
  /** Under the title: where it stands. */
  now: string
  /** Beside it: the pace, what's left, or that it's reached. */
  status: string
  /** How far the bar is filled, 0–1. */
  at: number
  /** Where today is along the bar, 0–1: only for what counts up over the year, while it's under way. */
  today?: number
}

/** A goal counted over its year, with `done` of it done. */
export function countedView({ kind, target }: { kind: CountedKind; target: number }, done: number, year: number, today: string): GoalView {
  const { of, unit, so, per, round } = COUNTED[kind]
  const { days, gone, left } = daysOf(year, today)
  const text = (n: number) => `${n.toLocaleString()}${unit}`
  const view = { kind, title: `${target.toLocaleString()} ${of}`, now: `${text(done)} ${so}`, at: Math.min(1, done / target) }
  if (gone === 0) return { ...view, now: paceOf(kind, target, days), status: 'starts January 1' }
  if (done >= target) return { ...view, status: 'reached' }
  const ahead = done - (target * gone) / days
  // Within a hundredth of the goal (three or four days of the year), or one workout, is on pace
  const close = Math.max(target / 100, 1)
  const need = ((target - done) / left) * per
  // In the last days, or past twice the pace it started with, a rate is no help any more: what's left is
  const helps = left >= per && need <= 2 * (target / days) * per
  const status =
    ahead > close ? `${text(Math.round(ahead / round) * round)} ahead of pace`
    : !helps ? `${text(round1(target - done))} to go`
    : ahead >= -close ? 'on pace'
    : `${(Math.ceil(need / round) * round).toLocaleString()}${every(kind)} gets there`
  return { ...view, status, today: gone / days }
}

/** A lift goal: `best` is the heaviest set so far (kg, 0 = none), and the bar the way travelled since it was set. */
export function liftView({ target, from }: { target: number; from: number }, best: number, name: string, unit: WeightUnit): GoalView {
  const reached = best >= target
  // Sets deleted, or another gym made the one that counts, can leave the best under where it was
  const start = Math.min(from, best)
  return {
    kind: 'lift',
    title: `${name} ${liftText(target, unit)}`,
    now: best > 0 ? `best ${liftText(best, unit)}` : 'no set yet',
    status: reached ? 'reached' : `${stepFromKg(Math.round((target - best) * 100) / 100, unit)} ${unit} to go`,
    at: reached ? 1 : (best - start) / (target - start),
  }
}

/** What was done from `first` to `last`, by the recap's rules (recap/recap.ts). */
export async function countBetween(kind: CountedKind, first: string, last: string): Promise<number> {
  if (kind === 'workouts') return db.workouts.where('date').between(first, last, true, true).count()
  if (kind === 'steps') {
    const byDay = new Map<string, number>()
    for (const a of await db.dailyActivity.where('date').between(first, last, true, true).toArray()) byDay.set(a.date, Math.max(byDay.get(a.date) ?? 0, a.steps))
    return [...byDay.values()].reduce((sum, steps) => sum + steps, 0)
  }
  const [sets, workoutOf, exerciseOf] = await Promise.all([allSets(), workoutsById(), exercisesById()])
  let km = 0
  for (const s of sets) {
    const date = s.distanceKm ? workoutOf.get(s.workoutId)?.date : undefined
    if (date && date >= first && date <= last && exerciseOf.get(s.exerciseId)?.type === 'cardio') km += s.distanceKm ?? 0
  }
  return round1(km)
}

export interface LiftBest {
  exercise: Exercise
  /** kg; 0 = nothing at the gym that counts. */
  best: number
  sessions: number
}

/**
 * Every lift's heaviest ordinary set ever, most trained first; one lift's alone with `only` (a
 * request of its own, so Home doesn't read every set for it). A machine's is the one at the gym
 * that counts for ranks (workouts/gyms.ts), and an assisted move is left out: its weight is help.
 */
export async function liftBests(only?: string): Promise<LiftBest[]> {
  const [sets, workoutOf, exerciseOf, settings] = await Promise.all([
    only ? db.workoutSets.where('exerciseId').equals(only).toArray() : allSets(),
    workoutsById(),
    exercisesById(),
    db.settings.get(1),
  ])
  const byLift = new Map<string, WorkoutSet[]>()
  for (const s of sets) {
    if (s.kind || !s.weight || !s.reps) continue
    const lift = byLift.get(s.exerciseId)
    if (lift) lift.push(s)
    else byLift.set(s.exerciseId, [s])
  }
  const ranked = rankedGym(gymsOf(settings))
  return [...byLift]
    .flatMap(([id, all]) => {
      const exercise = exerciseOf.get(id)
      if (!exercise || /assisted/i.test(exercise.name)) return []
      const counted = splitsByGym(exercise) ? all.filter(s => gymKey(workoutOf.get(s.workoutId)) === ranked) : all
      return [{ exercise, best: Math.max(0, ...counted.map(s => s.weight ?? 0)), sessions: new Set(counted.map(s => s.workoutId)).size }]
    })
    .sort((a, b) => b.sessions - a.sessions)
}

/** Every goal with where it stands today. */
export function goalViews({ year, items }: YearGoals, today: string): Promise<GoalView[]> {
  return Promise.all(items.map(async goal => {
    if (goal.kind !== 'lift') return countedView(goal, await countBetween(goal.kind, `${year}-01-01`, `${year}-12-31`), year, today)
    const [[lift], unit, exerciseOf] = await Promise.all([liftBests(goal.exerciseId), exerciseUnit(goal.exerciseId), exercisesById()])
    return liftView(goal, lift?.best ?? 0, exerciseOf.get(goal.exerciseId)?.name ?? 'Lift', unit)
  }))
}

/** A distance to suggest goes by the last twelve weeks: most accounts have no year behind them yet. */
const RECENT_DAYS = 84
/** …and with no distance logged, by about 5 km a week. */
const FIRST_KM_A_DAY = 0.7

export type GoalSetup = Awaited<ReturnType<typeof loadGoalSetup>>

/** What setting goals starts from: the ones there are for the year, the days left in it, and for each kind what's done and what to suggest (the user's own rate, carried through those days). */
export async function loadGoalSetup(today: string) {
  const settings = await db.settings.get(1)
  const live = liveGoals(settings, today)
  const items = live?.items ?? []
  const year = live?.year ?? nextGoalYear(today)
  const { left } = daysOf(year, today)
  const inYear = (kind: CountedKind) => countBetween(kind, `${year}-01-01`, `${year}-12-31`)
  const [routines, workouts, steps, km, recentKm, bests] = await Promise.all([
    db.routines.toArray(), inYear('workouts'), inYear('steps'), inYear('distance'),
    countBetween('distance', toDateStr(subDays(parseISO(today), RECENT_DAYS - 1)), today),
    liftBests(),
  ])
  const weekly = settings?.weeklyWorkoutGoal ?? Math.max(3, trainingDays(routines).size)
  const lifts = bests.filter(l => l.best > 0 || items.some(g => g.kind === 'lift' && g.exerciseId === l.exercise.uuid))
  return {
    year,
    items,
    left,
    lifts: await Promise.all(lifts.map(async l => ({ ...l, unit: await exerciseUnit(l.exercise.uuid) }))),
    counted: {
      workouts: { done: workouts, suggested: workouts + weekly * Math.round(left / 7) },
      steps: { done: steps, suggested: Math.round((steps + (settings?.dailyStepGoal ?? DEFAULT_STEP_GOAL) * left) / 10_000) * 10_000 },
      distance: { done: km, suggested: Math.ceil((km + (recentKm / RECENT_DAYS || FIRST_KM_A_DAY) * left) / 10) * 10 },
    } satisfies Record<CountedKind, unknown>,
  }
}

/** A weight to aim for over a year (kg): about a tenth over the best, at one the lift goes up by. */
export function suggestedWeight(name: string, bestKg: number, unit: WeightUnit): number {
  const best = fromKg(bestKg, unit)
  const step = stepFor(name, best, unit === 'lb')
  return toKg(Math.ceil((best * 1.1) / step - 1e-9) * step, unit)
}

/** Saves the goals. The first ones for a year put their card on Home; with none left it comes off. */
export const saveYearGoals = (year: number, items: YearGoal[]): Promise<void> =>
  changeSettings(s => {
    const look = { ...s?.look, goals: items.length > 0 ? { year, items } : undefined }
    const cards = homeWidgetsFrom(s)
    if (items.length === 0) return { look, homeWidgets: cards.filter(id => id !== 'goals') }
    // Changing goals already set for the year: if their card isn't on Home, it was taken off on purpose
    return goalsFrom(s?.look?.goals)?.year === year ? { look } : { look, homeWidgets: withCard(cards, 'goals') }
  })
