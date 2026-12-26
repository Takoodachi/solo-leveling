import { useCallback } from 'react'
import { differenceInCalendarDays, format, isValid, parseISO } from 'date-fns'
import { db } from '@/db'
import { forgetCatalog } from '@/db/seed'
import { copiesDb, type BackupData, type BackupRow, type SavedCopy } from '@/db/copies'
import { useAuthStore } from '@/features/auth/authStore'
import { useRefreshOnReturn } from '@/hooks/useRefreshOnReturn'
import { today } from '@/lib/date'
import { plural } from '@/lib/format'
import { requestSync, syncService } from '@/lib/sync'
import { totalXp } from '@/lib/xp'

/** What a backup holds: every table of the user's own, by its name in the database, and what one of its rows is called. */
const TABLES = {
  workouts: 'workout', workoutSets: 'set', routines: 'routine', foodLog: 'logged food', savedMeals: 'saved meal', foods: 'food',
  exercises: 'custom exercise', exerciseNotes: 'exercise note', bodyMetrics: 'weigh-in', dailyActivity: 'step count', checkins: 'daily tick',
  achievements: 'achievement', challenges: 'challenge', settings: 'Your settings', targets: 'Your daily targets', userStats: 'Your level',
}
export const BACKUP_TABLES = Object.keys(TABLES) as (keyof typeof TABLES)[]

/** Read in one go, so a workout being saved is in it whole or not at all. */
async function readTables(): Promise<BackupData> {
  const tables = BACKUP_TABLES.map(name => db.table<BackupRow>(name))
  const rows = await db.transaction('r', tables, () => Promise.all(tables.map(table => table.toArray())))
  return Object.fromEntries(BACKUP_TABLES.map((name, i) => [name, rows[i]]))
}

/** Everything of the user's, as it is now. Built-in foods and exercises stay out: they come with the app. */
export async function readBackup(): Promise<BackupData> {
  const data = await readTables()
  return { ...data, foods: data.foods.filter(f => f.isCustom || f.isFavorite), exercises: data.exercises.filter(e => e.isCustom) }
}

const KEEP = 4
const EVERY_DAYS = 7

async function keepCopy(key: string): Promise<void> {
  const data = await readBackup()
  // Nothing logged yet: not worth a place
  if (!data.workouts.length && !data.foodLog.length && !data.routines.length) return
  await copiesDb.copies.put({ key, at: Date.now(), data })
}

/** One copy a week, the last four kept. */
export async function keepWeeklyCopy(): Promise<void> {
  const userId = useAuthStore.getState().userId
  if (userId && !syncService.hasPulled(userId)) return // just signed in: only part of the account may be here yet
  const days = async () => (await copiesDb.copies.toCollection().primaryKeys()).filter(key => key !== 'before') // oldest first
  const last = (await days()).at(-1)
  if (last && differenceInCalendarDays(new Date(), parseISO(last)) < EVERY_DAYS) return
  await keepCopy(today())
  await copiesDb.copies.bulkDelete((await days()).slice(0, -KEEP))
}

/** Mount once (App). A while after the app has come up, so it isn't in the way of anything. */
export function useWeeklyCopy(ready: boolean): void {
  useRefreshOnReturn(useCallback(() => {
    if (ready) setTimeout(() => void keepWeeklyCopy().catch(err => console.error('[copy] failed:', err)), 15_000)
  }, [ready]))
}

/** What only grows stays at the higher figure: the copy's would lose what came after it. */
const GROWS: Partial<Record<string, (row: BackupRow) => number>> = {
  userStats: r => totalXp(Number(r.level), Number(r.xp)),
  dailyActivity: r => Number(r.steps),
  checkins: r => Number(r.amount ?? 0),
}

const keyOf = (row: BackupRow) => (row.uuid ?? row.id) as string | number
/** What a row says, whatever order its fields are in: one that came back from the server has them in the server's. */
const content = (row: BackupRow) => JSON.stringify(row, (key, value: unknown) =>
  value == null || key === 'updatedAt' || key === 'syncPending' ? undefined
    : typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value)

/** One kind of thing that a copy has and this device hasn't, or no longer has as it was. */
export interface CopyLine {
  /** Not here any more; otherwise it's here, but changed since. */
  gone: boolean
  /** "1 workout, 19 sets" */
  label: string
  /** Which ones, the newest first: "Leg day (Dec 21), Push day (Dec 19)". */
  names: string
  rows: BackupData
}

function namesOf(rows: BackupRow[]): string {
  const day = (date: unknown) => { const d = parseISO(String(date)); return isValid(d) ? format(d, 'MMM d') : String(date) }
  const names = [...new Set([...rows]
    .sort((a, b) => String(b.date ?? '').localeCompare(String(a.date ?? '')))
    .map(r => (r.name && r.date ? `${r.name} (${day(r.date)})` : r.name ?? r.title ?? (r.date && day(r.date))))
    .filter(Boolean))]
  return names.slice(0, 3).join(', ') + (names.length > 3 ? ` and ${names.length - 3} more` : '')
}

const linesOf = (data: BackupData, gone: boolean): CopyLine[] =>
  BACKUP_TABLES
    .map(name => (name === 'workoutSets' ? [] : name === 'workouts' ? [name, 'workoutSets' as const] : [name]).filter(n => data[n])) // a workout goes with its sets
    .filter(names => names.length > 0)
    .map(names => ({
      gone,
      label: names.map(n => (TABLES[n].startsWith('Your') ? TABLES[n] : plural(data[n].length, TABLES[n]))).join(', '),
      names: namesOf(data[names[0]]),
      rows: Object.fromEntries(names.map(n => [n, data[n]])),
    }))

/** What the copy has that isn't here any more, then what is here but no longer as it was. */
export async function compareCopy(copy: SavedCopy): Promise<CopyLine[]> {
  const now = await readTables()
  const gone: BackupData = {}, changed: BackupData = {}
  for (const name of BACKUP_TABLES) {
    const here = new Map(now[name].map(row => [keyOf(row), row]))
    const grows = GROWS[name]
    for (const row of copy.data[name] ?? []) {
      const current = here.get(keyOf(row))
      if (!current) (gone[name] ??= []).push(row)
      else if (current.updatedAt !== row.updatedAt && (grows ? !(grows(current) >= grows(row)) : content(current) !== content(row))) (changed[name] ??= []).push(row)
    }
  }
  return [...linesOf(gone, true), ...linesOf(changed, false)]
}

/**
 * Puts these back. They count as written now, so they win over what the server and the other
 * devices have (a deletion included). Where that overwrites something, how everything is at this
 * moment is kept first, as the copy 'before'.
 */
export async function putBack(lines: CopyLine[]): Promise<void> {
  if (lines.some(line => !line.gone)) await keepCopy('before')
  const updatedAt = Date.now()
  await db.transaction('rw', [...BACKUP_TABLES.map(name => db.table(name)), db.pendingDeletes], async () => {
    const back = new Set<unknown>()
    for (const [name, rows] of lines.flatMap(line => Object.entries(line.rows))) {
      await db.table(name).bulkPut(rows.map(row => ({ ...row, updatedAt, syncPending: true })))
      for (const row of rows) back.add(row.uuid)
    }
    // Their deletion may not have gone out yet: it mustn't follow them
    await db.pendingDeletes.bulkDelete((await db.pendingDeletes.toArray()).filter(p => back.has(p.uuid)).map(p => p.key))
  })
  if (lines.some(line => line.rows.foods)) forgetCatalog() // a favourite of the app's own came back as it was then
  requestSync()
}
