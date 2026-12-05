import { db } from '@/db'
import { workoutsById } from '@/db/read'
import { clamp } from '@/lib/utils'
import { est1RM, setModeFor, type ExerciseKind } from '@/lib/workoutMath'
import type { Exercise, Gym, Settings, Workout } from '@/types'
import { onMachine, trendOf } from './progression'
import type { Elsewhere, LastSet, LiftTrend, PastSession, Transfer } from './types'

/**
 * Gyms (Settings → Workouts → Gyms): the same machine reads differently from one gym to another, so
 * a lift on a machine, a cable or a Smith machine keeps its numbers apart at each, and only one gym's
 * count for ranks. Free weights and bodyweight weigh the same anywhere and stay one history.
 * Progress still carries over: what a lift gained at another gym since it was last done at this one
 * (its est. 1RM there, against that gym's own session before) moves the tip's reps here (`transfer`).
 */

/** The gym every workout logged without one was at; it can't be removed. */
export const FIRST_GYM = 'gym-1'

/** The account's gyms, from the synced settings (checked: it may come from another device). None until a second is added. */
export function gymsOf(settings: Pick<Settings, 'gyms'> | null | undefined): Gym[] {
  const raw: unknown = settings?.gyms
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  return raw.flatMap((g: unknown) => {
    if (!g || typeof g !== 'object') return []
    const { id, name, ranked } = g as Record<string, unknown>
    if (typeof id !== 'string' || !id || seen.has(id) || typeof name !== 'string') return []
    seen.add(id)
    return [{ id, name: name.trim().slice(0, 40) || 'Gym', ...(ranked === true ? { ranked: true } : {}) }]
  })
}

/** The gym a workout (or a draft) was at. */
export const gymKey = (w: { gym?: string | null } | null | undefined): string => w?.gym || FIRST_GYM

/** The gym whose machines count for ranks. */
export const rankedGym = (gyms: Gym[]): string => gyms.find(g => g.ranked)?.id ?? FIRST_GYM

/** Keeps its numbers apart at each gym: a weighted lift on a machine, a cable or a Smith machine. */
export const splitsByGym = (exercise: ExerciseKind & Pick<Exercise, 'name'>): boolean =>
  setModeFor(exercise) === 'load' && onMachine(exercise.name)

/** A gym's name; a removed gym's workouts keep its id and read as another gym. */
export const gymName = (gyms: Gym[], id: string): string =>
  gyms.find(g => g.id === id)?.name ?? (id === FIRST_GYM ? 'Gym 1' : 'another gym')

/** A lift's session, with the gym it was at. */
export type GymSession = PastSession & { gym: string }

/** A lift's history as one gym sees it (`historyAt`). */
export type GymView<S> = { past: S[]; trend?: LiftTrend; transfer?: Transfer; elsewhere?: Elsewhere }

/** The sessions the tip reads (as `pastSessions`). */
const READ = 8
const DAY_MS = 86_400_000
/** The most progress elsewhere moves the numbers here, either way: past that, something else changed. */
const MOST = 0.15
/** Less than this is the difference between two days. */
const LEAST = 0.01

/** A session's best est. 1RM (kg), from its sets themselves (not the drop sets and the like after them). */
const topOf = (sets: LastSet[]) => Math.max(0, ...sets.map(s => (s.kind ? 0 : est1RM(s.weight ?? 0, s.reps ?? 0))))

/**
 * How much a lift moved at another gym since `last` here: its newest session there since, against
 * that gym's own last session before it, so each gym's numbers are only set against its own.
 * `all` is every session of the lift, newest first.
 */
export function transferOf(all: GymSession[], last: GymSession, gyms: Gym[]): Transfer | undefined {
  const latest = all.find(s => s.gym !== last.gym && s.at > last.at)
  const base = latest && all.find(s => s.gym === latest.gym && s.at <= last.at)
  const from = base ? topOf(base.sets) : 0
  const to = latest ? topOf(latest.sets) : 0
  if (!latest || from <= 0 || to <= 0) return undefined
  const ratio = clamp(to / from, [1 - MOST, 1 + MOST])
  return Math.abs(ratio - 1) < LEAST ? undefined : { ratio, from: gymName(gyms, latest.gym) }
}

/**
 * A machine lift's history as one gym sees it: its sessions there (the "Previous" column and the
 * tip's facts), what it gained at the others since (`transfer`) and, never done here, its last
 * session elsewhere, to find a weight by (`elsewhere`). `all` is every session, newest first.
 */
export function historyAt<S extends GymSession>(all: S[], gym: string, gyms: Gym[], now: number): GymView<S> {
  const past = all.filter(s => s.gym === gym).slice(0, READ)
  if (past.length === 0) return { past, elsewhere: all[0] && { from: gymName(gyms, all[0].gym), sets: all[0].sets } }
  const transfer = transferOf(all, past[0], gyms)
  const trend = trendOf(past, now)!
  return {
    past,
    transfer,
    trend: {
      ...trend,
      // Away from the lift is away from it at every gym
      gapDays: Math.max(0, Math.floor((now - all[0].at) / DAY_MS)),
      // Stronger at another gym since: the sessions here without more reps aren't a plateau
      flat: transfer && transfer.ratio > 1 ? 1 : trend.flat,
    },
  }
}

const newest = (ws: Workout[]) => ws.reduce<Workout | undefined>((a, w) => (!a || w.createdAt > a.createdAt ? w : a), undefined)

/** Where a new workout starts: where this routine was done last, else the last workout's gym. Unset with fewer than two gyms. */
export async function startingGym(routineId?: string): Promise<string | undefined> {
  const gyms = gymsOf(await db.settings.get(1))
  if (gyms.length < 2) return undefined
  const workouts = [...(await workoutsById()).values()]
  const last = (routineId ? newest(workouts.filter(w => w.routineId === routineId)) : undefined) ?? newest(workouts)
  const gym = gymKey(last)
  return gyms.some(g => g.id === gym) ? gym : FIRST_GYM
}

/** The list the Gyms card shows: the first gym on its own until another is added. */
export const shownGyms = (gyms: Gym[]): Gym[] => (gyms.length > 0 ? gyms : [{ id: FIRST_GYM, name: 'Gym 1', ranked: true }])

/** Another gym at the end of the list (from none: the first, which counts for ranks, and this one). */
export function addGym(gyms: Gym[], id: string = crypto.randomUUID()): Gym[] {
  const list = shownGyms(gyms)
  return [...list, { id, name: `Gym ${list.length + 1}` }]
}

export const renameGym = (gyms: Gym[], id: string, name: string): Gym[] =>
  shownGyms(gyms).map(g => (g.id === id ? { ...g, name: name.trim().slice(0, 40) || g.name } : g))

/** This gym's machines count for ranks, no other's. */
export const rankGym = (gyms: Gym[], id: string): Gym[] =>
  shownGyms(gyms).map(g => ({ id: g.id, name: g.name, ...(g.id === id ? { ranked: true } : {}) }))

/** Off the list (never the first); its workouts keep its id. Ranks go back to the first gym if it was the one. */
export function removeGym(gyms: Gym[], id: string): Gym[] {
  if (id === FIRST_GYM) return gyms
  const left = shownGyms(gyms).filter(g => g.id !== id)
  return left.some(g => g.ranked) ? left : rankGym(left, FIRST_GYM)
}
