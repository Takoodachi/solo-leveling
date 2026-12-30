import type { Settings } from '@/types'
import { toDateStr } from '@/lib/date'
import { extraOn } from '@/features/settings/extras'
import RecapLine from '@/features/recap/components/RecapLine'
import YearBanner from '@/features/recap/components/YearBanner'
import GoalsPrompt from '@/features/goals/components/GoalsPrompt'
import CheckInLine from '@/features/nutrition/components/CheckInLine'
import PlateauLine from '@/features/workouts/components/PlateauLine'

/** Home: what's new, in one card with a line each. Every line decides for itself whether it shows, and a card without any isn't there. */
export default function HomeNews({ now, settings }: { now: Date; settings: Settings }) {
  const today = toDateStr(now)
  const recaps = extraOn('recapBanner', settings.extras)
  return (
    <>
      {/* Once a year, and gone once it's opened: this one keeps its big card */}
      {recaps && <YearBanner now={now} />}
      {/* Three at most, so today's workout stays on the first screen: the next one shows once one above is opened or put away */}
      <ul className="divide-y divide-foreground/5 rounded-3xl bg-card px-4 py-1.5 empty:hidden [&>:nth-child(n+4)]:hidden" aria-label="News">
        {recaps && <RecapLine now={now} />}
        <GoalsPrompt settings={settings} today={today} />
        {extraOn('checkIn', settings.extras) && <CheckInLine today={today} />}
        <PlateauLine today={today} />
      </ul>
    </>
  )
}
