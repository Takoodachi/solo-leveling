import { addDays } from 'date-fns'
import { db } from '@/db'
import { allSets, exercisesById, foodsById, setsOfWorkouts, workoutsById } from '@/db/read'
import type { Checkin, Workout, WorkoutSet } from '@/types'
import { est1RM, setVolume } from '@/lib/workoutMath'
import { loadStepBurns } from '@/lib/stepCalories'
import { computeRanks } from '@/features/ranks/computeRanks'
import { trainingDays } from '@/features/workouts/dayPlan'
import { gymKey, gymName, gymsOf, splitsByGym } from '@/features/workouts/gyms'
import type { RankInfo } from '@/features/ranks/tiers'
import { DEFAULT_STEP_GOAL, DEFAULT_WATER_GOAL_ML } from '@/features/settings/hooks/useSettings'
import { periodDates, periodStart, shiftPeriod, type RecapPeriod } from './period'

/**
 * A week, month or year in review: training, new bests, rank, steps, food and habits, each next
 * to the period before. Built on the device from what's logged; nothing is stored.
 */

export interface PeriodTraining {
  workouts: number
  activeMin: number
  sets: number
  volume: number
  cardioKm: number
}

export interface RecapBest {
  exerciseId: string
  name: string
  /** est. 1RM in kg for lifts, km for cardio. */
  from: number
  to: number
  kind: '1rm' | 'distance'
}

export interface Recap {
  period: RecapPeriod
  dates: string[]
  /** First day in the period with anything logged: per-day figures count from here, so a year that started in the app in September isn't averaged over January too. */
  since: string
  /** Nothing at all was logged in the period. */
  empty: boolean
  /** The days with a workout, in order. */
  trainedDays: string[]
  /** Minutes trained on each of `dates`. */
  dayMinutes: number[]
  training: PeriodTraining
  previous: PeriodTraining & { steps: number }
  /** The weekly workout goal, scaled to the period's days that weren't paused (0 for a paused week). */
  workoutGoal: number
  bests: RecapBest[]
  /** Overall strength rank going into the period and at its end (null while unranked). */
  rank: { from: RankInfo | null; to: RankInfo } | null
  steps: { total: number; goal: number; goalDays: number; best: { date: string; steps: number } | null }
  /** Days with food logged; net = eaten minus step calories, averaged over those days. */
  food: { days: number; avgNetKcal: number; targetKcal: number; avgProtein: number; proteinDays: number } | null
  /** The last weigh-in before the period (else the first in it) and the last one in it. */
  weight: { from: number; to: number } | null
  creatineDays: number
  magnesiumDays: number
  waterGoalDays: number
}

/** Monday of the week before the one containing `now`. */
export function lastWeekStart(now: Date): string {
  return periodStart('week', addDays(now, -7))
}

function trainingOf(workouts: Workout[], sets: WorkoutSet[], cardio: Set<string>, stretches: Set<string>): PeriodTraining {
  const lifts = sets.filter(s => !cardio.has(s.exerciseId) && !stretches.has(s.exerciseId))
  return {
    workouts: workouts.length,
    activeMin: workouts.reduce((n, w) => n + w.durationMin, 0),
    sets: lifts.filter(s => !s.kind).length, // a drop set, rest-pause or partials row is part of its set
    volume: lifts.reduce((n, s) => n + setVolume(s), 0),
    cardioKm: sets.reduce((n, s) => n + (cardio.has(s.exerciseId) ? (s.distanceKm ?? 0) : 0), 0),
  }
}

/**
 * Lifts and runs whose best from `first` to `last` beat everything logged before it, or, first done
 * in the period, beat their first session (which had nothing to beat): what the workouts' own
 * summaries call a new best, so a year someone started in has them too. One pass over every set,
 * which the ranks keep read (db/read.ts), so Home can count a year's in January.
 */
export async function bestsOf(first: string, last: string): Promise<RecapBest[]> {
  const [sets, workoutOf, exerciseOf, settings] = await Promise.all([allSets(), workoutsById(), exercisesById(), db.settings.get(1)])
  const gyms = gymsOf(settings)
  const kinds = new Map([...exerciseOf].map(([id, e]) => [id, { cardio: e.type === 'cardio', split: splitsByGym(e) }]))
  const marks = new Map<string, { exerciseId: string; gym?: string; cardio: boolean; before: number; to: number; debut: number; debutAt: number }>()
  for (const s of sets) {
    const workout = workoutOf.get(s.workoutId)
    if (!workout || workout.date > last) continue
    const { cardio = false, split = false } = kinds.get(s.exerciseId) ?? {}
    const value = cardio ? s.distanceKm ?? 0 : s.weight && s.reps && !s.kind ? est1RM(s.weight, s.reps) : 0
    if (value <= 0) continue
    // A machine's bests are its own at each gym (workouts/gyms.ts)
    const gym = split ? gymKey(workout) : undefined
    const key = `${s.exerciseId} ${gym ?? ''}`
    const mark = marks.get(key) ?? { exerciseId: s.exerciseId, gym, cardio, before: 0, to: 0, debut: 0, debutAt: Infinity }
    marks.set(key, mark)
    if (workout.date < first) {
      mark.before = Math.max(mark.before, value)
      continue
    }
    mark.to = Math.max(mark.to, value)
    if (workout.createdAt > mark.debutAt) continue
    mark.debut = workout.createdAt < mark.debutAt ? value : Math.max(mark.debut, value)
    mark.debutAt = workout.createdAt
  }
  return [...marks.values()]
    .map(m => ({ ...m, from: m.before || m.debut }))
    .filter(m => m.to > m.from)
    .sort((a, b) => b.to / b.from - a.to / a.from)
    .map(({ exerciseId, gym, cardio, from, to }) => ({
      exerciseId,
      name: `${exerciseOf.get(exerciseId)?.name ?? 'Exercise'}${gym && gyms.length > 1 ? `, ${gymName(gyms, gym)}` : ''}`,
      from: Math.round(from * 10) / 10,
      to: Math.round(to * 10) / 10,
      kind: cardio ? 'distance' : '1rm',
    }))
}

export async function buildRecap(period: RecapPeriod, start: string): Promise<Recap> {
  const dates = periodDates(period, start)
  const [first, last] = [dates[0], dates[dates.length - 1]]
  const prevFirst = shiftPeriod(period, first, -1)

  const [workouts, activity, logs, weighIns, checkins, settings, targets, routines] = await Promise.all([
    db.workouts.where('date').between(prevFirst, last, true, true).toArray(),
    db.dailyActivity.where('date').between(prevFirst, last, true, true).toArray(),
    db.foodLog.where('date').between(first, last, true, true).toArray(),
    db.bodyMetrics.orderBy('date').toArray(),
    db.checkins.where('date').between(first, last, true, true).toArray(),
    db.settings.get(1),
    db.targets.get(1),
    db.routines.toArray(),
  ])
  const [sets, exerciseOf, foodById] = await Promise.all([setsOfWorkouts(workouts.map(w => w.uuid)), exercisesById(), foodsById()])
  const cardio = new Set([...new Set(sets.map(s => s.exerciseId))].filter(id => exerciseOf.get(id)?.type === 'cardio'))
  const stretches = new Set([...new Set(sets.map(s => s.exerciseId))].filter(id => exerciseOf.get(id)?.type === 'flexibility'))

  const inPeriod = (w: Workout) => w.date >= first
  const current = workouts.filter(inPeriod)
  const earlier = workouts.filter(w => !inPeriod(w))
  const setsOf = (ws: Workout[]) => { const ids = new Set(ws.map(w => w.uuid)); return sets.filter(s => ids.has(s.workoutId)) }
  const periodSets = setsOf(current)

  const stepsByDay = new Map<string, number>()
  for (const a of activity) stepsByDay.set(a.date, Math.max(stepsByDay.get(a.date) ?? 0, a.steps))
  const periodSteps = dates.map(date => ({ date, steps: stepsByDay.get(date) ?? 0 }))
  const stepGoal = settings?.dailyStepGoal ?? DEFAULT_STEP_GOAL
  const bestDay = periodSteps.reduce((a, d) => (d.steps > a.steps ? d : a), periodSteps[0])
  const previousSteps = [...stepsByDay].reduce((n, [date, steps]) => n + (date < first ? steps : 0), 0)

  const eaten = new Map<string, { kcal: number; protein: number }>()
  for (const l of logs) {
    const f = foodById.get(l.foodId)
    if (!f) continue
    const day = eaten.get(l.date) ?? { kcal: 0, protein: 0 }
    eaten.set(l.date, { kcal: day.kcal + f.kcalPerServing * l.servings, protein: day.protein + f.protein * l.servings })
  }
  const burns = await loadStepBurns([...eaten.keys()])
  const foodDays = [...eaten].map(([date, e]) => ({ ...e, net: e.kcal - (burns.get(date)?.kcal ?? 0) }))
  const proteinTarget = targets?.dailyProtein ?? 0

  const during = weighIns.filter(m => m.date >= first && m.date <= last)
  const before = weighIns.filter(m => m.date < first).at(-1)

  // One after the other: the second is worked out from the sets the first has read
  const rankBefore = await computeRanks(w => w.date < first)
  const rankAfter = await computeRanks(w => w.date <= last)
  const waterGoal = settings?.waterGoalMl ?? DEFAULT_WATER_GOAL_ML
  const training = trainingOf(current, periodSets, cardio, stretches)
  // Skips, pauses and the targets check-in are about the plan, not something logged
  const notLogged = (c: Checkin) => c.key === 'skip' || c.key === 'pause' || c.key === 'targets'
  const paused = checkins.filter(c => c.key === 'pause' && c.done).length

  const logged = [
    ...current.map(w => w.date), ...periodSteps.filter(d => d.steps > 0).map(d => d.date), ...logs.map(l => l.date),
    ...checkins.filter(c => c.done && !notLogged(c)).map(c => c.date), ...during.map(m => m.date),
  ]
  return {
    period,
    dates,
    since: logged.length ? logged.reduce((a, d) => (d < a ? d : a)) : first,
    empty: current.length === 0 && logs.length === 0 && periodSteps.every(d => d.steps === 0) && during.length === 0 && checkins.every(c => !c.done || notLogged(c)),
    trainedDays: [...new Set(current.map(w => w.date))].sort(),
    dayMinutes: dates.map(date => current.reduce((min, w) => min + (w.date === date ? w.durationMin : 0), 0)),
    training,
    previous: { ...trainingOf(earlier, setsOf(earlier), cardio, stretches), steps: previousSteps },
    workoutGoal: Math.round(((settings?.weeklyWorkoutGoal ?? Math.max(3, trainingDays(routines).size)) * (dates.length - paused)) / 7),
    bests: await bestsOf(first, last),
    rank: rankAfter.overall ? { from: rankBefore.overall, to: rankAfter.overall } : null,
    steps: {
      total: periodSteps.reduce((n, d) => n + d.steps, 0),
      goal: stepGoal,
      goalDays: periodSteps.filter(d => d.steps >= stepGoal).length,
      best: bestDay.steps > 0 ? bestDay : null,
    },
    food: foodDays.length
      ? {
          days: foodDays.length,
          avgNetKcal: Math.round(foodDays.reduce((n, d) => n + d.net, 0) / foodDays.length),
          targetKcal: targets?.dailyKcal ?? 0,
          avgProtein: Math.round(foodDays.reduce((n, d) => n + d.protein, 0) / foodDays.length),
          proteinDays: proteinTarget > 0 ? foodDays.filter(d => d.protein >= proteinTarget).length : 0,
        }
      : null,
    weight: during.length ? { from: (before ?? during[0]).weightKg, to: during[during.length - 1].weightKg } : null,
    creatineDays: checkins.filter(c => c.key === 'creatine' && c.done).length,
    magnesiumDays: checkins.filter(c => c.key === 'magnesium' && c.done).length,
    waterGoalDays: checkins.filter(c => c.key === 'water' && (c.amount ?? 0) >= waterGoal).length,
  }
}

/**
 * The year's days for the grid of training, a row per month from the first one trained in (food may
 * have been logged for months before that, and those rows would only look like training missed):
 * true = trained, false = not, null = not drawn (before anything was logged, or still to come).
 */
export function trainedMonths({ dates, since, trainedDays }: Pick<Recap, 'dates' | 'since' | 'trainedDays'>, today: string): { month: string; days: (boolean | null)[] }[] {
  const trained = new Set(trainedDays)
  const firstMonth = (trainedDays[0] ?? since).slice(0, 7)
  const rows = new Map<string, (boolean | null)[]>()
  for (const date of dates) {
    const month = date.slice(0, 7)
    if (month < firstMonth || month > today.slice(0, 7)) continue
    const row = rows.get(month) ?? []
    rows.set(month, row)
    row.push(date < since || date > today ? null : trained.has(date))
  }
  return [...rows].map(([month, days]) => ({ month, days }))
}
