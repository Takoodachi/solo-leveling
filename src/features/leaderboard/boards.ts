import { differenceInCalendarDays, parseISO } from 'date-fns'
import { REGION_LABEL, groupOfRegion, type MuscleGroup, type MuscleRegion } from '@/features/ranks/standards'
import { RUNNING_SOURCE, describeBest, describeRun, type RegionRank } from '@/features/ranks/computeRanks'
import { rankFor, type TierKey } from '@/features/ranks/tiers'
import { totalXp } from '@/lib/xp'
import type { WeightUnit } from '@/types'
import type { LeaderboardEntry, LeaderboardSnapshot, SharedSet } from './types'

export type BoardKey = 'strength' | 'running' | 'week' | 'level'

export interface Board {
  key: BoardKey
  label: string
  /** Higher is better; null = not on this board yet. */
  score: (s: LeaderboardSnapshot, weekStart: string) => number | null
  value: (s: LeaderboardSnapshot, weekStart: string) => string
  detail: (s: LeaderboardSnapshot, weekStart: string) => string
  /** Tier badge to show, for rank boards. */
  tier?: (s: LeaderboardSnapshot) => TierKey | null
  empty: string
}

const thisWeek = (s: LeaderboardSnapshot, weekStart: string) =>
  s.week?.start === weekStart ? s.week : { start: weekStart, workouts: 0, sets: 0, minutes: 0, runKm: 0 }

export const BOARDS: Board[] = [
  {
    key: 'strength', label: 'Strength',
    score: s => s.overall ?? null,
    value: s => (s.overall != null ? rankFor(s.overall).label : 'Unranked'),
    detail: s => (s.overall != null ? `${s.overall} points` : `${Object.keys(s.groups ?? {}).length}/3 groups ranked`),
    tier: s => (s.overall != null ? rankFor(s.overall).tier.key : null),
    empty: 'Overall ranks appear once three muscle groups are ranked.',
  },
  {
    key: 'running', label: 'Running',
    score: s => s.running?.rating ?? null,
    value: s => (s.running ? rankFor(s.running.rating).label : 'No run yet'),
    detail: s => (s.running ? `Best ${describeRun(s.running)}` : 'Run 5 km+ to rank'),
    tier: s => (s.running ? rankFor(s.running.rating).tier.key : null),
    empty: 'Log a run of 5 km or more to join this board.',
  },
  {
    key: 'week', label: 'This week',
    score: (s, w) => {
      const t = thisWeek(s, w)
      // Workouts first, then time trained (counts lifting and cardio alike).
      return t.workouts > 0 ? t.workouts * 10_000 + t.minutes : null
    },
    value: (s, w) => {
      const n = thisWeek(s, w).workouts
      return `${n} ${n === 1 ? 'workout' : 'workouts'}`
    },
    detail: (s, w) => {
      const t = thisWeek(s, w)
      return [`${t.minutes} min`, t.sets > 0 && `${t.sets} sets`, t.runKm > 0 && `${t.runKm} km run`].filter(Boolean).join(', ')
    },
    empty: 'Resets every Monday. Finish a workout to get on it.',
  },
  {
    key: 'level', label: 'Level',
    // The shared `xp` is only what's been earned inside the current level
    score: s => totalXp(s.level ?? 1, s.xp ?? 0),
    value: s => `Level ${s.level ?? 1}`,
    detail: s => `${totalXp(s.level ?? 1, s.xp ?? 0).toLocaleString()} XP, ${s.streak ?? 0}-day streak`,
    empty: '',
  },
]

export function boardOf(key: BoardKey): Board {
  return BOARDS.find(b => b.key === key)!
}

export interface Standing {
  entry: LeaderboardEntry
  score: number | null
}

/** Entries on a board, best first; those without a score follow, by name. */
export function standings(entries: LeaderboardEntry[], board: Board, weekStart: string): Standing[] {
  const scored = entries.map(e => ({ entry: e, score: board.score(e.snapshot, weekStart) }))
  return [
    ...scored.filter(x => x.score != null).sort((a, b) => b.score! - a.score!),
    ...scored.filter(x => x.score == null).sort((a, b) => a.entry.name.localeCompare(b.entry.name)),
  ]
}

/** A shared snapshot as Bodygraph regions. */
export function regionsOf(s: LeaderboardSnapshot): RegionRank[] {
  return (Object.keys(REGION_LABEL) as MuscleRegion[]).map(key => {
    const r = s.regions?.[key]
    return { key, label: REGION_LABEL[key], group: groupOfRegion(key), rank: r ? rankFor(r.r) : null, topLift: r?.by || null }
  })
}

/** The set behind a friend's muscle rank, when their snapshot has it: it carries their top lifts and best run only. */
export function sharedBest(s: LeaderboardSnapshot, region: RegionRank, unit: WeightUnit): { set: string; date: string } | null {
  if (region.topLift === RUNNING_SOURCE) return s.running ? { set: describeRun(s.running), date: s.running.date } : null
  const lift = s.lifts?.find(l => l.name === region.topLift)
  return lift ? { set: sharedSetText(lift.set, lift.best, unit), date: lift.date } : null
}

/** A number from a friend's snapshot, if it's one a set could have (it's their data, not ours). */
const plausible = (n: unknown, most: number) => (typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= most ? n : undefined)

/** A friend's best set in your unit, from its numbers; as their app wrote it (in kg) when it sent none. */
export function sharedSetText(set: SharedSet | undefined, written: string, unit: WeightUnit): string {
  const best = { weight: plausible(set?.w, 2000), reps: plausible(set?.r, 1000), duration: plausible(set?.d, 600) }
  return best.reps || best.duration ? describeBest(best, unit) : written
}

// The owner's call: a back extension or a hip thrust alone shouldn't take the back or the legs on the leaderboard
const NOT_IN_GROUP: MuscleRegion[] = ['lower-back', 'glutes']

/** A muscle group's rating on the leaderboard: its best region, the lower back and glutes left out. Ranks elsewhere count them. */
export function groupRating(s: LeaderboardSnapshot, group: MuscleGroup): number | null {
  if (!s.regions) return s.groups?.[group] ?? null
  const ratings = (Object.keys(s.regions) as MuscleRegion[])
    .filter(k => groupOfRegion(k) === group && !NOT_IN_GROUP.includes(k))
    .map(k => s.regions[k]!.r)
  return ratings.length ? Math.max(...ratings) : null
}

export const profileLink = (e: Pick<LeaderboardEntry, 'me' | 'userId'>) => `/leaderboard/${e.me ? 'me' : e.userId}`

/** "today", "yesterday", "3d ago", "2w ago". */
export function ago(date: string, now: Date): string {
  const days = differenceInCalendarDays(now, parseISO(date))
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return days < 14 ? `${days}d ago` : `${Math.floor(days / 7)}w ago`
}
