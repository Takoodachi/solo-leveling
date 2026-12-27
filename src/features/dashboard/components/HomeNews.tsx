import type { Settings } from '@/types'
import { toDateStr } from '@/lib/date'
import { extraOn } from '@/features/settings/extras'
import RecapLine from '@/features/recap/components/RecapLine'
import GoalsPrompt from '@/features/goals/components/GoalsPrompt'
import CheckInLine from '@/features/nutrition/components/CheckInLine'
import PlateauLine from '@/features/workouts/components/PlateauLine'

/** Home: what's new, a line each. Every line decides for itself whether it shows, and with none there's nothing here. */
export default function HomeNews({ now, settings }: { now: Date; settings: Settings }) {
  const today = toDateStr(now)
  return (
    // Three at most, so today's workout stays on the first screen: the next one shows once one above is opened or put away
    <ul className="empty:hidden [&>:nth-child(n+4)]:hidden" aria-label="News">
      {extraOn('recapBanner', settings.extras) && <RecapLine now={now} />}
      <GoalsPrompt settings={settings} today={today} />
      {extraOn('checkIn', settings.extras) && <CheckInLine today={today} />}
      <PlateauLine today={today} />
    </ul>
  )
}
