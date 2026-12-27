import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check, ChevronRight } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import type { QuickActionId } from '@/types'
import LogStepsSheet from '@/features/dashboard/components/LogStepsSheet'
import WaterSheet from '@/features/checkins/components/WaterSheet'
import { isSupplement, useCheckin } from '@/features/checkins/useCheckins'
import { tickOff } from '@/features/checkins/tickOff'
import { useLook } from '@/features/settings/look'
import { useNow } from '@/hooks/useNow'
import { toDateStr } from '@/lib/date'
import { tap } from '@/lib/haptics'
import { useWorkoutStore } from '@/features/workouts/store'
import { QUICK_ACTIONS, quickActionsFrom } from './quickActions'
import QuickActionsEditor from './QuickActionsEditor'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** What the + button opens: the user's own list of things to log (quickActions.ts), changed right here with Customize. */
export default function QuickAddSheet({ open, onOpenChange }: Props) {
  const navigate = useNavigate()
  const [stepsOpen, setStepsOpen] = useState(false)
  const [waterOpen, setWaterOpen] = useState(false)
  const [customizing, setCustomizing] = useState(false)
  const todayStr = toDateStr(useNow())
  const ids = quickActionsFrom(useLook(l => l.add))
  const hasDraft = useWorkoutStore(s => !!s.draft)
  const editing = useWorkoutStore(s => !!s.draft?.editing)
  const taken = { creatine: useCheckin('creatine', todayStr), magnesium: useCheckin('magnesium', todayStr) }

  // A workout already open is picked up again instead of starting another
  const about = (id: QuickActionId) => ({
    ...QUICK_ACTIONS[id],
    ...(id === 'workout' && hasDraft && { label: editing ? 'Resume editing' : 'Resume workout', hint: editing ? 'Finish editing a saved workout' : 'Pick up where you left off', to: '/workouts/active' }),
    ...(isSupplement(id) && taken[id] && { hint: 'Ticked off today', Icon: Check }),
  })

  function run(id: QuickActionId) {
    const { to } = about(id)
    if (to) return navigate(to)
    if (id === 'steps') return setStepsOpen(true)
    if (id === 'water') return setWaterOpen(true)
    if (!isSupplement(id)) return
    tap() // inside the tap: iPhones only tick from a touch
    void tickOff(id, todayStr, todayStr)
  }

  function change(next: boolean) {
    if (next) setCustomizing(false) // opened again, it's the list to use
    onOpenChange(next)
  }

  return (
    <>
      <Sheet open={open} onOpenChange={change}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto px-4">
          <SheetHeader className="mb-2 text-left">
            <SheetTitle className="text-lg">{customizing ? 'Your + button' : 'Quick add'}</SheetTitle>
            <div className="flex items-center justify-between gap-3">
              <SheetDescription>{customizing ? 'Drag to reorder, switch off what you don’t use.' : 'What do you want to log?'}</SheetDescription>
              <button type="button" onClick={() => setCustomizing(!customizing)} className="eyebrow -my-3 shrink-0 py-3 pl-2 text-primary">{customizing ? 'Done' : 'Customize'}</button>
            </div>
          </SheetHeader>
          {customizing ? <QuickActionsEditor /> : (
            <div className="flex flex-col gap-2">
              {!ids.length && <p className="rounded-2xl bg-secondary px-4 py-5 text-sm text-muted-foreground">Nothing here yet. Tap Customize to pick what the + button offers.</p>}
              {ids.map(id => {
                const { label, hint, Icon } = about(id)
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => { onOpenChange(false); run(id) }}
                    className="press flex items-center gap-4 rounded-2xl bg-secondary px-4 py-3.5 text-left hover:bg-accent"
                  >
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                      <Icon size={22} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{label}</span>
                      <span className="block text-sm text-muted-foreground">{hint}</span>
                    </span>
                    {!isSupplement(id) && <ChevronRight size={18} className="text-muted-foreground" />}
                  </button>
                )
              })}
            </div>
          )}
        </SheetContent>
      </Sheet>
      <LogStepsSheet open={stepsOpen} onOpenChange={setStepsOpen} />
      <WaterSheet open={waterOpen} onOpenChange={setWaterOpen} date={todayStr} today={todayStr} />
    </>
  )
}
