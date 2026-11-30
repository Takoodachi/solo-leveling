import { db } from '@/db'
import type { Routine, WeekPlan } from '@/types'
import { requestSync } from '@/lib/sync'
import { assignDays } from './hooks/useRoutines'

/**
 * Saved weekly plans (November 2026, at the owner's request: "PPL on Mon/Tue/Wed + Upper/Lower on
 * Fri/Sat" and "PPL twice a week", saved, one of them in use). The week in use stays where it
 * always was, in the routines' `scheduleDays`, so Home, reminders, the quest, the carbs, the
 * check-in and the widgets read it as before. A plan is a named copy of a week
 * (`settings.weekPlans`): putting one in use writes its days onto the routines, after the week
 * in use is kept in the plan it belonged to. So whatever changes the week (the Schedule, a
 * friend's "Use their week", deleting a routine) changes the plan in use, with nothing to keep
 * in step. A routine deleted since a plan was saved is a rest day in it.
 */

const WEEK = [0, 1, 2, 3, 4, 5, 6]
export const PLAN_NAME_MAX = 40

/** The week in use, Sunday first: each day's routine (the first by name, as the Plan page shows it) or null for rest. */
export function weekOf(routines: Routine[]): (string | null)[] {
  return WEEK.map(d => routines.find(r => r.scheduleDays.includes(d))?.uuid ?? null)
}

/** A plan's days as they stand: the plan in use is the week in use; elsewhere a routine since deleted is rest. */
export function daysOf(plan: WeekPlan, routines: Routine[]): (string | null)[] {
  if (plan.active) return weekOf(routines)
  const ids = new Set(routines.map(r => r.uuid))
  return WEEK.map(d => {
    const id = plan.days[d]
    return id && ids.has(id) ? id : null
  })
}

/** Read the plans and the routines, change them, write them back together; `week` goes onto the routines. */
async function changePlans(
  change: (plans: WeekPlan[], routines: Routine[]) => { plans: WeekPlan[]; week?: (string | null)[] } | null,
): Promise<void> {
  const changed = await db.transaction('rw', db.routines, db.settings, async () => {
    const [settings, routines] = await Promise.all([db.settings.get(1), db.routines.orderBy('name').toArray()])
    const next = change(settings?.weekPlans ?? [], routines)
    if (!next) return false
    const now = Date.now()
    if (next.week) await assignDays(new Map(next.week.map((id, d) => [d, id])), now)
    await db.settings.put({ ...(settings ?? { id: 1 as const }), weekPlans: next.plans, updatedAt: now, syncPending: true })
    return true
  })
  if (changed) requestSync()
}

/** The plan in use goes back to being a saved copy of the week as it stands. */
const keepWeek = (p: WeekPlan, week: (string | null)[]): WeekPlan => (p.active ? { ...p, days: week, active: false } : p)

/** Save the week in use as a new plan and put it in use: nothing on the schedule moves, and the Schedule then edits it. */
export function createPlan(name: string): Promise<void> {
  return changePlans((plans, routines) => {
    const week = weekOf(routines)
    return { plans: [...plans.map(p => keepWeek(p, week)), { id: crypto.randomUUID(), name, days: week, active: true }] }
  })
}

/** Put a saved plan in use: the week in use is kept in its own plan, then this one's days go onto the routines. */
export function choosePlan(id: string): Promise<void> {
  return changePlans((plans, routines) => {
    const chosen = plans.find(p => p.id === id)
    if (!chosen || chosen.active) return null
    const week = weekOf(routines)
    return {
      plans: plans.map(p => (p.id === id ? { ...p, active: true } : keepWeek(p, week))),
      week: daysOf(chosen, routines),
    }
  })
}

export function renamePlan(id: string, name: string): Promise<void> {
  return changePlans(plans => ({ plans: plans.map(p => (p.id === id ? { ...p, name } : p)) }))
}

/**
 * Remove a plan. Removing the one in use leaves its week on the schedule, in no plan until it's
 * saved again. Hands back the plan as it stood (its days up to date) and its place, for Undo.
 */
export async function deletePlan(id: string): Promise<{ plan: WeekPlan; index: number } | null> {
  let removed: { plan: WeekPlan; index: number } | null = null
  await changePlans((plans, routines) => {
    const index = plans.findIndex(p => p.id === id)
    if (index < 0) return null
    removed = { plan: { ...plans[index], days: daysOf(plans[index], routines) }, index }
    return { plans: plans.filter(p => p.id !== id) }
  })
  return removed
}

/** Undo a removal: the plan goes back where it was, in use again only if no other plan has been put in use since. */
export function restorePlan(plan: WeekPlan, index: number): Promise<void> {
  return changePlans(plans => {
    if (plans.some(p => p.id === plan.id)) return null
    const back = plan.active && plans.some(p => p.active) ? { ...plan, active: false } : plan
    return { plans: [...plans.slice(0, index), back, ...plans.slice(index)] }
  })
}
