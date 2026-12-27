import type { WeightUnit, WorkoutSetWithExercise, WorkoutWithSets } from '@/types'
import { formatVolume, totalReps, totalVolume } from '@/lib/workoutMath'
import { formatClock, formatKm } from '@/lib/cardio'
import { kindLabel } from './setKinds'

/**
 * The figures at the top of a workout's summary as [label, value, what's added to it], for the
 * screen and the share image. Strength is measured in sets and volume; cardio in time and distance; stretches in holds and time.
 * `shared` (the share image) leaves out the heart rate and the calorie estimate: the owner's call.
 */
export function summaryStats(workout: WorkoutWithSets, unit: WeightUnit, { shared = false } = {}): [string, string, string?][] {
  const exerciseCount = new Set(workout.sets.map(s => s.exerciseId)).size
  const cardio = workout.sets.filter(s => s.exercise.type === 'cardio')
  const stretches = workout.sets.filter(s => s.exercise.type === 'flexibility')
  const lifts = workout.sets.filter(s => s.exercise.type !== 'cardio' && s.exercise.type !== 'flexibility')
  const volume = totalVolume(lifts)
  const cardioMin = Math.round(cardio.reduce((sum, s) => sum + (s.duration ?? 0), 0))
  const km = cardio.reduce((sum, s) => sum + (s.distanceKm ?? 0), 0)

  const stats: [string, string, string?][] = [['Duration', `${workout.durationMin} min`]]
  if (!shared) {
    if (workout.kcalEst) stats.push(['Burned (est.)', `${workout.kcalEst} kcal`])
    if (workout.avgHeartRate) stats.push(['Average heart rate', `${workout.avgHeartRate} bpm`])
  }
  stats.push(['Exercises', String(exerciseCount)])
  if (lifts.length > 0) {
    const extra = lifts.filter(s => s.kind)
    stats.push(['Sets', String(lifts.length - extra.length), extra.length ? carriedOn(extra) : undefined])
    stats.push(volume > 0 ? ['Lifted', formatVolume(volume, unit)] : ['Reps', String(totalReps(lifts))])
  }
  if (stretches.length > 0) {
    const minutes = stretches.reduce((sum, s) => sum + (s.duration ?? 0), 0)
    stats.push(['Stretches held', String(stretches.length)], ['Held for', formatClock(minutes)])
  }
  if (cardio.length > 0) {
    stats.push(['Cardio', `${cardioMin} min`])
    if (km > 0) stats.push(['Distance', formatKm(km)])
  }
  return stats
}

/** A workout's sets by exercise, in the order they were done in. */
export function groupByExercise(sets: WorkoutSetWithExercise[]): { name: string; sets: WorkoutSetWithExercise[] }[] {
  const groups: { name: string; sets: WorkoutSetWithExercise[] }[] = []
  for (const s of sets) {
    const g = groups.find(x => x.name === s.exercise.name)
    if (g) g.sets.push(s)
    else groups.push({ name: s.exercise.name, sets: [s] })
  }
  return groups
}

/** What carried the sets on: "+ 2 drop sets", "+ 3 more" for a mix (setKinds.ts). */
function carriedOn(extra: WorkoutWithSets['sets']): string {
  const kinds = new Set(extra.map(s => s.kind))
  const only = kinds.size === 1 ? extra[0].kind : null
  const what = only === 'drop' ? (extra.length === 1 ? 'drop set' : 'drop sets') : only ? kindLabel(only).toLowerCase() : 'more'
  return `+ ${extra.length} ${what}`
}
