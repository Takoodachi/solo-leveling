import type { Exercise, RoutineCategory, SetKind, WeightUnit } from '@/types'
import { intensityFromRpe, type Intensity } from '@/lib/cardio'
import type { Effort } from './effort'

/** One set row in the live logger. Inputs are strings while editing. */
export type SetDraft = {
  uuid: string
  weight: string
  reps: string
  duration: string // minutes; a stretch's hold in seconds (units.ts)
  distanceKm: string
  /** Cardio effort (saved as rpe). */
  intensity?: Intensity
  done: boolean
  /** A drop set, rest-pause or partials, carrying on the set before it (setKinds.ts). */
  kind?: SetKind
  /** Taken to failure (saved as rpe 10, effort.ts's "None" left); on an ordinary lift set. */
  failure?: boolean
  /** Its numbers were put in by hand: the tips never write over them unasked. */
  typed?: boolean
}

/** A set from the previous session of the same exercise ("Previous" column). */
export type LastSet = {
  weight?: number
  reps?: number
  duration?: number
  distanceKm?: number
  rpe?: number
  kind?: SetKind | null
}

/** One earlier session of an exercise: when it was logged and its sets in order. */
export type PastSession = { at: number; sets: LastSet[] }

/** What the progression hint uses besides the last session's sets (see progression.ts). */
export type LiftTrend = {
  /** Days since the last session. */
  gapDays: number
  /** Smallest gap between the working weights of earlier sessions: the real jump on this equipment. */
  step?: number
  /** Sessions in a row, counting the last, at the same working weight without more reps. */
  flat: number
}

/**
 * What came before an exercise in a workout (fatigue.ts): the work on the muscles it uses, in sets,
 * the exercises that came from, most first, and every set before it, whatever the muscle (unknown
 * on a card made before that was kept).
 */
export type Preload = { sets: number; after: string[]; total?: number }

/** Work on an exercise's muscles in the two days before a workout, in sets, and the workouts it came from, most first (fatigue.ts). */
export type Recent = { sets: number; after: string[] }

/** How much stronger (or weaker) a machine lift got at another gym since it was last done at this one (gyms.ts). */
export type Transfer = { ratio: number; from: string }

/** A machine lift's last session at another gym, when it was never done at this one (gyms.ts). */
export type Elsewhere = { from: string; sets: LastSet[] }

export type BlockDraft = {
  exercise: Exercise
  restSec: number
  targetReps?: number
  /** Weight fields are text in the block's `unit`; everything else here is kg. */
  sets: SetDraft[]
  lastSets?: LastSet[]
  trend?: LiftTrend
  /** The best est. 1RM ever logged on it, in kg (the live PR line, prPace.ts); 0 or unset with none. */
  best?: number
  /** What came before this exercise in the last workout that had it, so the tips can weigh today's order against it. */
  lastPreload?: Preload
  /** How rested its muscles are: the work they got in the two days before today, and before the last workout that had it. */
  recovery?: { today: Recent; last: Recent }
  /** How many reps were left after its last set today (effort.ts): asked once it's done, saved on that set. */
  effort?: Effort
  /** The unit this exercise is logged in (unset = kg), from its saved choice. See units.ts. */
  unit?: WeightUnit
  /** Folded away in the logger: only its header shows. */
  collapsed?: boolean
  /** The note the routine the workout was started from has on this exercise (RoutineExercise.note). */
  routineNote?: string
  /** A machine lift: how it moved at another gym since it was last done at this one (gyms.ts). */
  transfer?: Transfer
  /** A machine lift never done at this gym: its last session at another (gyms.ts). */
  elsewhere?: Elsewhere
}

/** What a new logger card takes from history (blockHistory). */
export type BlockHistory = Pick<BlockDraft, 'lastSets' | 'trend' | 'best' | 'unit' | 'lastPreload' | 'recovery' | 'transfer' | 'elsewhere'>

/** A saved workout being edited in the logger (instead of a live session). */
export type EditingInfo = {
  workoutId: string
  date: string // YYYY-MM-DD
  durationMin: number
  avgHeartRate?: number
  /** Sets loaded into the editor; only these can be deleted on save. */
  setIds: string[]
}

export type WorkoutDraft = {
  startedAt: number
  name: string
  routineId?: string
  category?: RoutineCategory
  notes: string
  blocks: BlockDraft[]
  editing?: EditingInfo
  /** The exercise whose last set was ticked most recently: its card asks how many reps were left. */
  justDone?: string
  /** The gym it's at (unset = the first gym; gyms.ts). */
  gym?: string
}

export function emptySet(prefill?: Partial<SetDraft>): SetDraft {
  return { uuid: crypto.randomUUID(), weight: '', reps: '', duration: '', distanceKm: '', done: false, ...prefill }
}

/** A stored number as a field's text (nothing stored = an empty field). */
export const numText = (n: number | undefined) => (n != null ? String(n) : '')

/** Cardio's one entry (time, distance, effort), starting from last time's. */
export function cardioSet(last: LastSet | undefined): SetDraft {
  return emptySet({ duration: numText(last?.duration), distanceKm: numText(last?.distanceKm), intensity: intensityFromRpe(last?.rpe) })
}

/** Accept "12", "12.5" and "12,5" while typing. */
export function sanitizeNumeric(v: string): string {
  const cleaned = v.replace(',', '.').replace(/[^\d.]/g, '')
  const [int, ...rest] = cleaned.split('.')
  return rest.length ? `${int}.${rest.join('')}` : int
}

/** Parse a draft field; undefined when empty or not positive. */
export function parsePositive(v: string): number | undefined {
  const n = Number(v.replace(',', '.'))
  return v.trim() !== '' && Number.isFinite(n) && n > 0 ? n : undefined
}

export function setHasValue(s: SetDraft): boolean {
  return [s.weight, s.reps, s.duration, s.distanceKm].some(v => v.trim() !== '' && Number(v) > 0)
}
