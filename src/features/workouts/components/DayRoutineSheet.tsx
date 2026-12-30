import { Link } from 'react-router-dom'
import { Check, Moon } from 'lucide-react'
import Segmented from '@/components/Segmented'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import type { Routine } from '@/types'
import { cn } from '@/lib/utils'
import { CATEGORY_META } from '../categories'
import { dayPlan, isStretch, type PlanKind } from '../dayPlan'
import { setDayRoutine } from '../hooks/useRoutines'

const KINDS: { value: PlanKind; label: string }[] = [{ value: 'workout', label: 'Workout' }, { value: 'stretch', label: 'Stretch' }]

interface Props {
  day: number | null
  /** Which of the day's two is being picked. */
  kind: PlanKind
  dayLabel: string
  routines: Routine[]
  onKind: (kind: PlanKind) => void
  onClose: () => void
}

/** Pick a weekday's workout and its stretch: a day can hold one of each. */
export default function DayRoutineSheet({ day, kind, dayLabel, routines, onKind, onClose }: Props) {
  const current = day == null ? undefined : dayPlan(routines, day)[kind]
  const choices = routines.filter(r => isStretch(r) === (kind === 'stretch'))

  async function choose(uuid: string | null) {
    if (day == null) return
    await setDayRoutine(day, { [kind]: uuid })
    onClose()
  }

  const row = (active: boolean) =>
    cn('flex items-center gap-4 rounded-2xl px-4 py-3.5 text-left', active ? 'bg-foreground text-background' : 'bg-secondary hover:bg-accent')

  return (
    <Sheet open={day != null} onOpenChange={o => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto px-4">
        <SheetHeader className="mb-2 text-left">
          <SheetTitle className="text-xl">{dayLabel}</SheetTitle>
        </SheetHeader>
        <Segmented value={kind} options={KINDS} onChange={onKind} className="mb-3 bg-secondary" />
        <div className="flex flex-col gap-2">
          <button type="button" className={row(!current)} onClick={() => void choose(null)}>
            <Moon size={20} />
            <span className="flex-1 font-semibold">No {kind}</span>
            {!current && <Check size={18} />}
          </button>
          {choices.map(r => {
            const { Icon, label } = CATEGORY_META[r.category]
            const active = current?.uuid === r.uuid
            return (
              <button key={r.uuid} type="button" className={row(active)} onClick={() => void choose(r.uuid)}>
                <Icon size={20} className={active ? '' : 'text-primary'} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.name}</span>
                  <span className={cn('block text-xs', active ? 'text-background/70' : 'text-muted-foreground')}>{label} · {r.exercises.length} exercises</span>
                </span>
                {active && <Check size={18} />}
              </button>
            )
          })}
          {choices.length === 0 && (
            <p className="px-1 py-4 text-sm text-muted-foreground">
              {kind === 'workout'
                ? 'Create or save a routine first, then schedule it here.'
                : <>No stretching routines yet. <Link to="/workouts?category=stretching" className="font-semibold text-primary">See the templates</Link></>}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
