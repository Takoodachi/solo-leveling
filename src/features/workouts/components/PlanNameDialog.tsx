import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { WeekPlan } from '@/types'
import { createPlan, deletePlan, renamePlan, restorePlan, PLAN_NAME_MAX } from '../plans'

interface Props {
  /** A plan to rename or delete; null for a new one; undefined when closed. */
  plan: WeekPlan | null | undefined
  /** The plan in use, which a new plan is copied from and takes over from. */
  inUse?: WeekPlan
  /** The name a new plan gets when none is typed. */
  fallbackName: string
  onClose: () => void
}

/** Name a new plan (a copy of the week in use, put in use), or rename or delete a saved one. */
export default function PlanNameDialog({ plan, inUse, fallbackName, onClose }: Props) {
  return (
    <Dialog open={plan !== undefined} onOpenChange={o => !o && onClose()}>
      <DialogContent className="max-w-sm">
        {/* Keyed so the field starts afresh for each plan */}
        {plan !== undefined && <PlanNameForm key={plan?.id ?? 'new'} plan={plan} inUse={inUse} fallbackName={fallbackName} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  )
}

function PlanNameForm({ plan, inUse, fallbackName, onClose }: Props & { plan: WeekPlan | null }) {
  const [name, setName] = useState(plan?.name ?? '')

  async function save(e: FormEvent) {
    e.preventDefault()
    const typed = name.trim()
    if (plan) await renamePlan(plan.id, typed || plan.name)
    else await createPlan(typed || fallbackName)
    onClose()
  }

  async function remove(p: WeekPlan) {
    const removed = await deletePlan(p.id)
    onClose()
    if (removed) toast(`Deleted “${p.name}”`, { action: { label: 'Undo', onClick: () => void restorePlan(removed.plan, removed.index) } })
  }

  return (
    <form onSubmit={e => void save(e)} className="flex flex-col gap-4">
      <DialogHeader className="text-left">
        <DialogTitle>{plan ? 'Edit plan' : inUse ? 'New plan' : 'Save this week as a plan'}</DialogTitle>
        <DialogDescription>
          {plan
            ? plan.active ? 'Rename it, or delete it: its days stay on your schedule.' : 'Rename it, or delete it.'
            : inUse
              ? `It starts as a copy of “${inUse.name}” and is put in use: change its days in the Schedule. “${inUse.name}” keeps its week.`
              : 'Your schedule as it is, under a name. Save more plans to switch between them.'}
        </DialogDescription>
      </DialogHeader>
      <Input value={name} onChange={e => setName(e.target.value)} placeholder={plan?.name ?? fallbackName} maxLength={PLAN_NAME_MAX} enterKeyHint="done" aria-label="Plan name" />
      <div className="flex gap-2">
        {plan
          ? <Button type="button" variant="secondary" className="flex-1 text-destructive" onClick={() => void remove(plan)}>Delete</Button>
          : <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>}
        <Button type="submit" className="flex-1">Save</Button>
      </div>
    </form>
  )
}
