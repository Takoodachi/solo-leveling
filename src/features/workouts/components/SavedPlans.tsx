import { useState } from 'react'
import { Ellipsis, Plus } from 'lucide-react'
import { toast } from 'sonner'
import Peak from '@/components/Peak'
import SectionHeader from '@/components/SectionHeader'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { Routine, WeekPlan } from '@/types'
import { CATEGORY_META, WEEKDAY_SHORT, WEEK_ORDER } from '../categories'
import { choosePlan, daysOf } from '../plans'
import PlanNameDialog from './PlanNameDialog'

interface Props {
  plans: WeekPlan[]
  routines: Routine[]
}

/**
 * The saved weekly plans on the Plan page (the owner's pick of three drawn layouts): a card each,
 * with its training days as peaks (a day's stretch as its icon), "In use" on the one the schedule
 * holds and Use on the others.
 */
export default function SavedPlans({ plans, routines }: Props) {
  const [editing, setEditing] = useState<WeekPlan | null>()
  const inUse = plans.find(p => p.active)
  const StretchIcon = CATEGORY_META.stretching.Icon

  async function use(plan: WeekPlan) {
    await choosePlan(plan.id)
    toast(`Now using “${plan.name}”`)
  }

  return (
    <section id="plans" className="flex flex-col gap-3">
      <SectionHeader>Your plans</SectionHeader>
      {plans.map(p => {
        const days = daysOf(p, routines)
        const names = (d: number) => [days[d].workout, days[d].stretch].flatMap(id => routines.find(r => r.uuid === id)?.name ?? []).join(' and ') || 'rest'
        return (
          <div key={p.id} className={cn('rounded-3xl bg-card px-5 pb-4 pt-3', p.active && 'ring-2 ring-primary')}>
            <div className="flex items-center gap-2">
              <p className="min-w-0 flex-1 truncate font-semibold">{p.name}</p>
              {p.active
                ? <span className="eyebrow text-primary">In use</span>
                : <Button className="h-10 px-4" onClick={() => void use(p)} aria-label={`Use ${p.name}`}>Use</Button>}
              <button type="button" onClick={() => setEditing(p)} aria-label={`Edit ${p.name}`} className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent">
                <Ellipsis size={18} />
              </button>
            </div>
            <p className="sr-only">{WEEK_ORDER.map(d => `${WEEKDAY_SHORT[d]} ${names(d)}`).join(', ')}</p>
            <div aria-hidden="true" className="mt-1 grid grid-cols-7">
              {WEEK_ORDER.map(d => (
                <span key={d} className="flex flex-col items-center text-sm text-muted-foreground">
                  <span className="flex h-5 w-full items-end justify-center border-b-[1.5px] border-foreground/20 text-primary">{days[d].workout && <Peak width={28} height={16} />}</span>
                  <span className="mt-1">{WEEKDAY_SHORT[d][0]}</span>
                  {days[d].stretch && <StretchIcon size={14} className="mt-0.5 text-primary" />}
                </span>
              ))}
            </div>
          </div>
        )
      })}
      <button type="button" onClick={() => setEditing(null)} className="press -my-1 flex h-11 items-center gap-2 self-start font-semibold text-primary">
        <Plus size={18} /> {plans.length === 0 ? 'Save this week as a plan' : 'New plan'}
      </button>
      {plans.length === 0 && (
        <p className="-mt-1 text-sm text-muted-foreground">Save a few weeks (a split, a lighter week) and switch between them: Home, reminders and the quest follow the plan in use.</p>
      )}
      <PlanNameDialog plan={editing} inUse={inUse} fallbackName={plans.length === 0 ? 'My plan' : `Plan ${plans.length + 1}`} onClose={() => setEditing(undefined)} />
    </section>
  )
}
