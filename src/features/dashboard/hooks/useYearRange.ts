import { useMemo } from 'react'
import { parseISO } from 'date-fns'
import { useLiveQuery } from 'dexie-react-hooks'
import { workoutsById } from '@/db/read'
import { toDateStr } from '@/lib/date'
import { weekMinutes, weekOf, yearScene } from '../yearRange'

/** The top of Home: minutes trained in each week of this year and last, and how many workouts each year had. */
export function useYearRange(now: Date, height: number) {
  const day = toDateStr(now)
  const year = now.getFullYear()
  const weeks = useLiveQuery(async () => {
    const all = [...(await workoutsById()).values()]
    const count = (y: number) => all.reduce((n, w) => n + (w.date.startsWith(`${y}-`) ? 1 : 0), 0)
    return { mine: weekMinutes(all, year), last: weekMinutes(all, year - 1), workouts: count(year), lastWorkouts: count(year - 1) }
  }, [year])

  return useMemo(() => {
    if (!weeks) return undefined
    const today = parseISO(day) // (`now` is new every minute, the picture only every day)
    const week = weekOf(today)
    return { ...weeks, key: `${year}-${week}`, minutes: weeks.mine[week], scene: (minutes = weeks.mine[week]) => yearScene(weeks.mine.map((m, i) => (i === week ? minutes : m)), weeks.last, today, height) }
  }, [weeks, day, year, height])
}
