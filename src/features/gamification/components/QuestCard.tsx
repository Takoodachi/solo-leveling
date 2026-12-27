import { useState } from 'react'
import { Check } from 'lucide-react'
import Figure from '@/components/Figure'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { XP } from '@/lib/xp'
import { useQuest } from '../useDailyQuest'

/**
 * Home: the day's quest, and in its sheet each objective with where it stands. Today's says what XP
 * is on offer; a past day only says what was done (an unfinished one is just a day, not a miss).
 */
export default function QuestCard({ date, today }: { date: string; today: string }) {
  const quest = useQuest(date)
  const [open, setOpen] = useState(false)
  if (!quest || date > today) return null

  const done = quest.objectives.filter(o => o.done).length
  const all = quest.objectives.length
  const paid = quest.claimed || (date === today && quest.complete)
  const xp = `+${XP.DAILY_QUEST} XP`

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press min-w-0 text-left">
        <Figure
          label="Daily quest"
          value={quest.complete ? 'Done' : `${done} of ${all}`}
          of={(date === today || paid) && <span className={cn(paid && 'font-semibold text-primary')}>{xp}</span>}
          at={done / all}
          rise="day"
        />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetTitle>{quest.complete ? 'Quest complete' : 'Daily quest'}</SheetTitle>
            <SheetDescription>
              {paid ? `${xp} earned.` : date === today ? `Clear all ${all} today for ${xp}.` : `${done} of ${all} done that day.`}
            </SheetDescription>
          </SheetHeader>
          <ul className="mt-2 flex flex-col divide-y divide-foreground/[0.07]">
            {quest.objectives.map(o => (
              <li key={o.id} className="flex min-h-14 items-center gap-3 py-2">
                <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border-2', o.done ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/25')} aria-hidden="true">
                  {o.done && <Check size={14} strokeWidth={3.5} />}
                </span>
                <span className={cn('min-w-0 flex-1 font-medium', o.done && 'text-muted-foreground')}>
                  {o.label}
                  <span className="sr-only">{o.done ? ' (done)' : ' (not done yet)'}</span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{o.progress}</span>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </>
  )
}
