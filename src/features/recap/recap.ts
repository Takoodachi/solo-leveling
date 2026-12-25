import { addDays } from 'date-fns'
import { db } from '@/db'
import { exercisesById, foodsById, setsOfWorkouts, workoutsById } from '@/db/read'
import type { Checkin, Gym, Workout, WorkoutSet } from '@/types'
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

const best1RM = (sets: WorkoutSet[]) => Math.max(0, ...sets.filter(s => s.weight && s.reps && !s.kind).map(s => est1RM(s.weight ?? 0, s.reps ?? 0)))
const longest = (sets: WorkoutSet[]) => Math.max(0, ...sets.map(s => s.distanceKm ?? 0))

/** Lifts and runs whose best in the period beat everything logged before it. */
async function bestsOf(periodSets: WorkoutSet[], first: string, last: string, cardio: Set<string>, gyms: Gym[]): Promise<RecapBest[]> {
  const bests: RecapBest[] = []
  const [workoutOf, exerciseOf] = await Promise.all([workoutsById(), exercisesById()])
  for (const exerciseId of new Set(periodSets.map(s => s.exerciseId))) {
    const sets = await db.workoutSets.where('exerciseId').equals(exerciseId).toArray()
    const dateOf = (s: WorkoutSet) => workoutOf.get(s.workoutId)?.date
    const gymOf = (s: WorkoutSet) => gymKey(workoutOf.get(s.workoutId))
    const exercise = exerciseOf.get(exerciseId)
    const isCardio = cardio.has(exerciseId)
    // A machine's bests are its own at each gym (workouts/gyms.ts)
    const at = !isCardio && exercise && splitsByGym(exercise) ? [...new Set(sets.map(gymOf))] : [undefined]
    for (const gym of at) {
      const all = gym ? sets.filter(s => gymOf(s) === gym) : sets
      const before = all.filter(s => (dateOf(s) ?? last) < first)
      const during = all.filter(s => { const d = dateOf(s); return !!d && d >= first && d <= last })
      const [from, to] = isCardio ? [longest(before), longest(during)] : [best1RM(before), best1RM(during)]
      // A first-ever session has nothing to beat
      if (from <= 0 || to <= from) continue
      const name = `${exercise?.name ?? 'Exercise'}${gym && gyms.length > 1 ? ` · ${gymName(gyms, gym)}` : ''}`
      bests.push({ exerciseId, name, from: Math.round(from * 10) / 10, to: Math.round(to * 10) / 10, kind: isCardio ? 'distance' : '1rm' })
    }
  }
  return bests.sort((a, b) => b.to / b.from - a.to / a.from)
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
    training,
    previous: { ...trainingOf(earlier, setsOf(earlier), cardio, stretches), steps: previousSteps },
    workoutGoal: Math.round(((settings?.weeklyWorkoutGoal ?? Math.max(3, trainingDays(routines).size)) * (dates.length - paused)) / 7),
    bests: await bestsOf(periodSets, first, last, cardio, gymsOf(settings)),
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
