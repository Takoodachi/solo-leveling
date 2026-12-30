import { useState } from 'react'
import { toast } from 'sonner'
import { Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { NewsFold } from '@/features/dashboard/components/NewsLine'
import { answerCheckIn, useWeeklyCheckIn } from '../checkIn'

const signed = (n: number) => (n === 0 ? '' : ` (${n > 0 ? '+' : '−'}${Math.abs(n).toLocaleString()})`)

function paceText(pace: number): string {
  if (pace === 0) return 'Holding your weight steady'
  return `${pace < 0 ? 'Losing' : 'Gaining'} ${Math.round(Math.abs(pace) * 100) / 100}% of your weight a week`
}

/** Home's news: the week's new targets, from what the logs say is burned, to apply or keep (see checkIn.ts). */
export default function CheckInLine({ today }: { today: string }) {
  const [checkIn, setCheckIn] = useWeeklyCheckIn(today)
  const [busy, setBusy] = useState(false)
  if (!checkIn) return null
  const { next, current, workouts } = checkIn

  async function answer(apply: boolean) {
    if (!checkIn) return
    setBusy(true)
    await answerCheckIn(checkIn, apply)
    setCheckIn(null)
    if (apply) toast.success('This week’s targets are set')
  }

  return (
    <NewsFold Icon={Target} title="New targets for this week" detail={`${next.dailyKcal.toLocaleString()} kcal${signed(next.dailyKcal - current.dailyKcal)}`}>
      <p className="rounded-2xl bg-secondary px-4 py-3 text-sm font-semibold tabular-nums">
        Protein {next.dailyProtein} g · Carbs {next.dailyCarbs} g · Fat {next.dailyFat} g
      </p>
      <p className="text-xs leading-relaxed text-muted-foreground">
        From your logs you burn about {checkIn.burn.toLocaleString()} kcal a day. {paceText(checkIn.pace)}
        {checkIn.trimmed ? ', kept small while training is under half your plan.' : '.'}
        {checkIn.held && ' Changed by at most 150 kcal a week, so it settles in gently.'}
        {workouts && workouts.planned > 0 && ` You did ${workouts.done} of ${workouts.planned} planned workouts in the last four weeks.`}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" className="flex-1" disabled={busy} onClick={() => void answer(false)}>Keep mine</Button>
        <Button className="flex-1" disabled={busy} onClick={() => void answer(true)}>Apply</Button>
      </div>
    </NewsFold>
  )
}
