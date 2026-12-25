import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import type { Routine } from '@/types'
import { requestSync, deleteSynced } from '@/lib/sync'
import { getTemplate, type RoutineTemplate } from '@/data/routineTemplates'
import { isStretch, type PlannedDay } from '../dayPlan'

export function useRoutines(): Routine[] {
  const routines = useLiveQuery(() => db.routines.orderBy('name').toArray(), [])
  return routines ?? []
}

export type RoutineOrTemplate =
  | { kind: 'routine'; routine: Routine }
  | { kind: 'template'; routine: RoutineTemplate & { scheduleDays: number[] } }

/** A saved routine, or a built-in template when the id starts with "tpl-". undefined while loading, null if missing. */
export function useRoutineOrTemplate(uuid: string | undefined): RoutineOrTemplate | null | undefined {
  return useLiveQuery(async () => {
    if (!uuid) return null
    const tpl = getTemplate(uuid)
    if (tpl) return { kind: 'template' as const, routine: { ...tpl, scheduleDays: [] } }
    const routine = await db.routines.get(uuid)
    return routine ? { kind: 'routine' as const, routine } : null
  }, [uuid])
}

export async function saveRoutine(routine: Omit<Routine, 'updatedAt' | 'syncPending'>): Promise<void> {
  await db.routines.put({ ...routine, updatedAt: Date.now(), syncPending: true })
  requestSync()
}

export async function deleteRoutine(uuid: string): Promise<void> {
  await deleteSynced(db.routines, 'routines', [uuid])
}

/** Copy a built-in template into the user's own routines. Returns the new id. */
export async function copyTemplate(tpl: RoutineTemplate, scheduleDays: number[] = []): Promise<string> {
  const uuid = crypto.randomUUID()
  await saveRoutine({ ...tpl, uuid, scheduleDays })
  return uuid
}

const WEEK = [0, 1, 2, 3, 4, 5, 6]

/**
 * Give each weekday in `days` its workout and its stretch (one of each a day), by routine id or
 * null for none; whatever is left out stays as it is. Run it inside a transaction that has
 * `routines`; the caller requests the sync.
 */
export async function assignDays(days: Map<number, PlannedDay<string | null>>, now = Date.now()): Promise<void> {
  const all = await db.routines.toArray()
  for (const r of all) {
    const kind = isStretch(r) ? 'stretch' : 'workout'
    const scheduleDays = WEEK.filter(d => {
      const pick = days.get(d)?.[kind]
      return pick === undefined ? r.scheduleDays.includes(d) : pick === r.uuid
    })
    if (WEEK.every(d => scheduleDays.includes(d) === r.scheduleDays.includes(d))) continue
    await db.routines.put({ ...r, scheduleDays, updatedAt: now, syncPending: true })
  }
}

/** Set a weekday's workout or stretch (or both), or clear it with null. */
export async function setDayRoutine(day: number, pick: PlannedDay<string | null>): Promise<void> {
  await db.transaction('rw', db.routines, () => assignDays(new Map([[day, pick]])))
  requestSync()
}
