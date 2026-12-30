import { parseISO } from 'date-fns'
import { CalendarCheck } from 'lucide-react'
import { useSeen } from '@/hooks/useSeen'
import { weekDates } from '@/lib/date'
import { plural } from '@/lib/format'
import { NewsLink } from '@/features/dashboard/components/NewsLine'
import { useWeekSummary } from '@/features/dashboard/hooks/useWeekSummary'
import { lastWeekStart } from '../recap'

/** Home's news: last week's recap, from Monday until it's opened or dismissed. */
export default function RecapLine({ now }: { now: Date }) {
  const week = lastWeekStart(now)
  const [seen, markSeen] = useSeen('solo:recapSeen')
  const due = seen !== week
  const days = useWeekSummary(due ? weekDates(parseISO(week)) : [])
  if (!due || !days?.length) return null

  const workouts = days.reduce((n, d) => n + d.workouts, 0)
  const steps = days.reduce((n, d) => n + d.steps, 0)
  if (workouts === 0 && steps === 0 && !days.some(d => d.foodLogged)) return null

  const summary = [
    workouts > 0 && plural(workouts, 'workout'),
    steps > 0 && `${steps.toLocaleString()} steps`,
  ].filter(Boolean).join(' · ')

  return (
    <NewsLink
      Icon={CalendarCheck}
      title="Your week in review"
      detail={summary || 'See how last week went'}
      to={`/recap?week=${week}`}
      onOpen={() => markSeen(week)}
      onDismiss={() => markSeen(week)}
    />
  )
}
