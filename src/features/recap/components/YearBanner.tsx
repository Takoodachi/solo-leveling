import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Table } from 'dexie'
import { Link } from 'react-router-dom'
import { ChevronRight, X } from 'lucide-react'
import { db } from '@/db'
import { useSeen } from '@/hooks/useSeen'
import { cn } from '@/lib/utils'
import { countBetween } from '@/features/goals/yearGoals'
import { plural } from '@/lib/format'
import { bestsOf } from '../recap'

/** Home is up by then and the ranks have read every set, which is what the new bests are counted from. */
const BESTS_AFTER_MS = 1000

/** The year's workouts and steps, or null when nothing at all was logged in it. */
async function loggedIn(first: string, last: string): Promise<{ workouts: number; steps: number } | null> {
  const [workouts, steps] = await Promise.all([countBetween('workouts', first, last), countBetween('steps', first, last)])
  const count = (table: Table) => table.where('date').between(first, last, true, true).count()
  const others = workouts || steps ? [] : await Promise.all([db.foodLog, db.bodyMetrics, db.checkins].map(table => count(table)))
  return workouts || steps || others.some(n => n > 0) ? { workouts, steps } : null
}

/** Home, all January: last year's recap, until it's opened or dismissed. */
export default function YearBanner({ now }: { now: Date }) {
  const year = String(now.getFullYear() - 1)
  const [seen, markSeen] = useSeen('solo:yearRecapSeen')
  const due = now.getMonth() === 0 && seen !== year
  const [first, last] = [`${year}-01-01`, `${year}-12-31`]
  const logged = useLiveQuery(() => (due ? loggedIn(first, last) : null), [due, first, last])
  const workouts = logged?.workouts ?? 0
  const [bests, setBests] = useState<number | null>(null)
  // Counted again when more of the year arrives (a new device's first sync)
  useEffect(() => {
    if (!workouts) return
    let left = false
    const timer = setTimeout(() => void bestsOf(first, last).then(b => { if (!left) setBests(b.length) }), BESTS_AFTER_MS)
    return () => {
      left = true
      clearTimeout(timer)
    }
  }, [workouts, first, last])
  if (!due || !logged) return null

  const counting = workouts > 0 && bests == null
  const more = bests ? plural(bests, 'new best') : !counting && logged.steps > 0 && `${logged.steps.toLocaleString()} steps`
  return (
    <div className="relative rounded-3xl bg-brand-gradient text-primary-foreground">
      <Link to={`/recap?period=year&start=${first}`} onClick={() => markSeen(year)} className="block p-5">
        <span className="eyebrow flex items-center gap-1 pr-10 opacity-80">Your {year} in review <ChevronRight size={14} className="shrink-0" /></span>
        {/* Already two lines tall while the bests are counted: they mustn't push Home down when they come */}
        <span className={cn('mt-1 block text-balance font-heading text-[1.75rem] font-bold leading-tight', counting && 'min-h-[2.5em]')}>
          {workouts > 0 && plural(workouts, 'workout')}
          {more && <span className="animate-fade-in">{workouts > 0 && ', and '}{more}</span>}
          {!workouts && !more && 'See how your year went'}
        </span>
      </Link>
      <button type="button" onClick={() => markSeen(year)} className="absolute right-2 top-2 flex h-11 w-11 items-center justify-center rounded-full opacity-80 hover:opacity-100" aria-label={`Dismiss your ${year} in review`}>
        <X size={18} />
      </button>
    </div>
  )
}
