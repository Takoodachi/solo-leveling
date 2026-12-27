import { differenceInCalendarDays, parseISO, startOfWeek } from 'date-fns'
import type { Workout } from '@/types'
import type { Range, Summit } from '@/lib/terrain'

/**
 * The year as a mountain range (the top of Home): a peak for every week trained, as high as the
 * week was long, with last year's range on the horizon behind it. A week without training is just
 * level ground.
 */

/** The weeks run from Monday, the first being the one with January 1 in it, so a year has up to 53. */
export const WEEKS = 53
/** How tall the picture is on Home and on Profile. */
export const YEAR_HEIGHT = 150
/** Until a week has more, this many minutes is a full peak: one short first week mustn't tower. */
const TALL_MIN = 200

/** Which week of its year a day is in (0 = January 1's). A leap year from a Sunday (2040) has a day over: it joins the last. */
export function weekOf(date: Date): number {
  return Math.min(WEEKS - 1, Math.floor(differenceInCalendarDays(date, startOfWeek(new Date(date.getFullYear(), 0, 1), { weekStartsOn: 1 })) / 7))
}

/** Minutes trained in each week of a year. */
export function weekMinutes(workouts: Iterable<Pick<Workout, 'date' | 'durationMin'>>, year: number): number[] {
  const weeks = Array<number>(WEEKS).fill(0)
  for (const w of workouts) if (w.date.startsWith(`${year}-`)) weeks[weekOf(parseISO(w.date))] += w.durationMin
  return weeks
}

/** Where on the range you are: the day in the year's first week, then the week. */
export function placeOf(now: Date): string {
  const day = differenceInCalendarDays(now, new Date(now.getFullYear(), 0, 1)) + 1
  return day <= 7 ? `Day ${day}` : `Week ${weekOf(now) + 1}`
}

/** The sun comes up over the year's first week. */
export const isDawn = (now: Date): boolean => now.getMonth() === 0 && now.getDate() <= 7

/** A week's place across the picture, as a share of its width. */
const at = (week: number) => 0.02 + (0.96 * (week + 0.5)) / WEEKS

export interface YearScene {
  ranges: Range[]
  /** Where the flag stands: a share of the width, and px from the top. */
  flag: { x: number; y: number }
  /** The sun, in the lowest dip of last year's range. */
  sun: { x: number; y: number }
  /** Where last year's range is named: above the highest part this year's hasn't reached. */
  last?: { x: number; y: number }
}

/** The picture for these weeks, `height` px tall. */
export function yearScene(mine: number[], last: number[], now: Date, height: number): YearScene {
  const week = weekOf(now)
  const most = Math.max(TALL_MIN, ...mine, ...last)
  const share = (min: number) => (min / most) ** 1.9
  const far = { base: height - 66, ground: 26 }
  const near = { base: height - 46, ground: 46 }

  const old = last.flatMap((min, i): Summit[] => (min ? [{ x: at(i), h: 12 + 74 * share(min), r: (20 + 26 * (min / most)) / 412, z: 0.3 + ((i * 7) % 5) * 0.05 }] : []))
  const peak = (i: number, min: number): Summit => ({ x: at(i), h: 12 + 92 * share(min), r: (21 + 27 * (min / most)) / 412, z: 0.32 + ((i * 3) % 4) * 0.07 })
  const peaks = mine.flatMap((min, i) => (min ? [peak(i, min)] : []))
  // This week always has a place to stand, trained or not yet
  const here = mine[week] ? peak(week, mine[week]) : { ...peak(week, 0), h: 14 }
  if (!mine[week]) peaks.push(here)

  // The sun comes up in a gap: the lowest stretch of last year's range around the middle
  const over = (i: number) => last.slice(i - 3, i + 4).reduce((sum, min) => sum + share(min), 0)
  let dip = 26
  for (let i = 18; i <= 34; i++) if (over(i) < over(dip) - 0.02) dip = i
  // The highest of last year's weeks still ahead, with room for this year's flag before it
  let ahead: number | undefined
  for (let i = week + 9; i < WEEKS - 3; i++) if (last[i] > (last[ahead ?? -1] ?? 0)) ahead = i

  return {
    ranges: [
      { ...far, kind: isDawn(now) ? 'dawn' : 'far', summits: old, sun: at(dip), rows: 24, depth: 120, seed: 5 },
      { ...near, kind: 'near', summits: peaks, rows: 30, depth: 130, seed: 9 },
    ],
    flag: { x: here.x, y: near.base + near.ground * here.z! - here.h },
    // A third of it still behind whatever stands there
    sun: { x: at(dip), y: last[dip] ? far.base - 6 - 56 * share(last[dip]) : near.base - 10 },
    last: ahead == null ? undefined : { x: at(ahead), y: far.base + 8 - (12 + 74 * share(last[ahead])) },
  }
}
