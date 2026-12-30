import { useEffect } from 'react'
import { Flag } from 'lucide-react'
import type { Settings } from '@/types'
import { useSeen } from '@/hooks/useSeen'
import { homeWidgetsFrom } from '@/features/dashboard/homeWidgets'
import { NewsLink } from '@/features/dashboard/components/NewsLine'
import { goalSeason, goalsFrom, liveGoals, nextGoalYear } from '../yearGoals'

/** Home's news, from December 26 through January: the offer to set goals for the year, gone for good on this device once there are some or it's dismissed. */
export default function GoalsPrompt({ settings, today }: { settings: Settings; today: string }) {
  const [seen, markSeen] = useSeen('solo:goalsPrompt')
  const set = liveGoals(settings, today)?.year
  useEffect(() => {
    if (set) markSeen(String(set))
  }, [set, markSeen])

  const year = nextGoalYear(today)
  // Switched on by hand before any were set, the goals card offers the same thing (GoalsCard)
  const cardOffers = homeWidgetsFrom(settings).includes('goals') && !goalsFrom(settings.look?.goals)
  if (!goalSeason(today) || set || seen === String(year) || cardOffers) return null
  return <NewsLink Icon={Flag} title={`Set goals for ${year}`} detail="Up to three, with your pace" to="/home?goals=1" replace onDismiss={() => markSeen(String(year))} />
}
