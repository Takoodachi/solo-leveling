import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { YearGoal } from '@/types'
import LiftPicker from '@/features/analytics/components/LiftPicker'
import { liftText } from '@/features/settings/units'
import { weightKg, weightText } from '@/features/workouts/units'
import { GOAL_KINDS, loadGoalSetup, MAX_YEAR_GOALS, paceOf, saveYearGoals, suggestedWeight, type GoalKind, type GoalSetup } from '../yearGoals'

/** A goal being set: its number as typed, a lift's in the unit that lift is logged in. */
interface Draft {
  kind: GoalKind
  text: string
  exerciseId?: string
  /** Its place in the list, whichever lift it's about: picking another mustn't start its search over. */
  key?: string
}

type Lift = GoalSetup['lifts'][number]

const keyed = (draft: Draft): Draft => ({ ...draft, key: crypto.randomUUID() })
const liftDraft = ({ exercise, best, unit }: Lift): Draft => ({ kind: 'lift', exerciseId: exercise.uuid, text: weightText(suggestedWeight(exercise.name, best, unit), unit) })

/** The goal typed, or null while its number is missing. */
function goalOf(draft: Draft, setup: GoalSetup): YearGoal | null {
  if (draft.kind !== 'lift') return Number(draft.text) > 0 ? { kind: draft.kind, target: Number(draft.text) } : null
  const lift = setup.lifts.find(l => l.exercise.uuid === draft.exerciseId)
  const target = weightKg(draft.text, lift?.unit)
  if (!lift || !target) return null
  // The way travelled counts from when the lift became a goal, not from the last time it was changed
  const set = setup.items.find(g => g.kind === 'lift' && g.exerciseId === lift.exercise.uuid)
  return { kind: 'lift', exerciseId: lift.exercise.uuid, target, from: set?.kind === 'lift' ? set.from : lift.best }
}

interface FieldProps {
  draft: Draft
  setup: GoalSetup
  /** The lifts it can be about: not the other goals'. */
  lifts: Lift[]
  onChange: (draft: Draft) => void
  onRemove: () => void
}

function GoalField({ draft, setup, lifts, onChange, onRemove }: FieldProps) {
  const { label, Icon } = GOAL_KINDS[draft.kind]
  const lift = lifts.find(l => l.exercise.uuid === draft.exerciseId)
  const goal = goalOf(draft, setup)
  const name = lift?.exercise.name ?? label
  const unit = lift?.unit ?? (draft.kind === 'distance' ? 'km' : draft.kind)

  let hint = 'Enter a number'
  if (lift) hint = `Your best is ${liftText(lift.best, lift.unit)}`
  else if (goal && goal.kind !== 'lift') {
    const { done } = setup.counted[goal.kind]
    const pace = paceOf(goal.kind, goal.target - done, setup.left)
    hint = done >= goal.target ? 'Reached already' : `${pace[0].toUpperCase()}${pace.slice(1)}`
  }

  return (
    <li className="border-b border-foreground/[0.06] pb-4 pt-2">
      <div className="flex items-center gap-3">
        <Icon size={18} className="shrink-0 text-primary" />
        <p className="min-w-0 flex-1 truncate font-semibold">{name}</p>
        <button type="button" onClick={onRemove} className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent" aria-label={`Remove ${name}`}>
          <X size={18} />
        </button>
      </div>
      {lift && (
        <LiftPicker
          lifts={lifts}
          selectedId={lift.exercise.uuid}
          onSelect={id => {
            const picked = lifts.find(l => l.exercise.uuid === id)
            if (picked && picked !== lift) onChange(liftDraft(picked))
          }}
        />
      )}
      <div className="flex items-center gap-3">
        <Input
          inputMode={lift ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          maxLength={8}
          value={draft.text}
          onChange={e => onChange({ ...draft, text: lift ? e.target.value : e.target.value.replace(/\D/g, '') })}
          aria-label={`${name} in ${setup.year}, ${unit}`}
          className="min-w-0 flex-1 text-lg font-semibold tabular-nums md:text-lg"
        />
        <span className="shrink-0 text-sm text-muted-foreground">{unit}</span>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
    </li>
  )
}

function GoalsForm({ setup }: { setup: GoalSetup }) {
  const navigate = useNavigate()
  const suggest = (kind: Exclude<GoalKind, 'lift'>): Draft => ({ kind, text: String(setup.counted[kind].suggested) })
  const [drafts, setDrafts] = useState<Draft[]>(() => {
    const saved = setup.items.flatMap((g): Draft[] => {
      if (g.kind !== 'lift') return [{ kind: g.kind, text: String(g.target) }]
      const lift = setup.lifts.find(l => l.exercise.uuid === g.exerciseId)
      return lift ? [{ kind: g.kind, exerciseId: g.exerciseId, text: weightText(g.target, lift.unit) }] : []
    })
    return (setup.items.length > 0 ? saved : [suggest('workouts')]).map(keyed)
  })
  const goals = drafts.map(d => goalOf(d, setup))
  const free = setup.lifts.filter(l => !drafts.some(d => d.exerciseId === l.exercise.uuid))
  const kinds = Object.keys(GOAL_KINDS) as GoalKind[]
  const offered = kinds.filter(kind => (kind === 'lift' ? free.length > 0 : !drafts.some(d => d.kind === kind)))

  async function save() {
    const items = goals.filter(g => g !== null)
    if (items.length < drafts.length) return
    await saveYearGoals(setup.year, items)
    toast.success(items.length > 0 ? `Goals for ${setup.year} saved` : `Goals for ${setup.year} removed`)
    navigate(items.length > 0 ? '/home#goals' : '/home', { replace: true })
  }

  return (
    <form onSubmit={e => { e.preventDefault(); void save() }}>
      <ul>
        {drafts.map((draft, i) => (
          <GoalField
            key={draft.key}
            draft={draft}
            setup={setup}
            lifts={setup.lifts.filter(l => l.exercise.uuid === draft.exerciseId || free.includes(l))}
            onChange={next => setDrafts(drafts.map((d, j) => (j === i ? { ...next, key: d.key } : d)))}
            onRemove={() => setDrafts(drafts.filter((_, j) => j !== i))}
          />
        ))}
      </ul>
      {drafts.length < MAX_YEAR_GOALS && (
        <div className="mt-4 flex flex-wrap gap-2">
          {offered.map(kind => (
            <Button key={kind} type="button" variant="secondary" onClick={() => setDrafts([...drafts, keyed(kind === 'lift' ? liftDraft(free[0]) : suggest(kind))])} className="px-4">
              <Plus /> {GOAL_KINDS[kind].label}
            </Button>
          ))}
        </div>
      )}
      <Button type="submit" size="lg" className="mt-5 w-full" disabled={goals.includes(null) || (drafts.length === 0 && setup.items.length === 0)}>
        {drafts.length === 0 && setup.items.length > 0 ? 'Remove goals' : 'Save goals'}
      </Button>
    </form>
  )
}

/** Setting or changing the year's goals (/home?goals=1). */
export default function GoalsSheet({ open, onOpenChange, today }: { open: boolean; onOpenChange: (open: boolean) => void; today: string }) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="px-5 outline-none"
        onOpenAutoFocus={e => { e.preventDefault(); (e.currentTarget as HTMLElement).focus() }}
        // Above an iPhone's keyboard, which covers the page instead of shrinking it (useVisibleViewport)
        style={{ bottom: 'calc(100dvh - var(--visible-top) - var(--visible-height))', maxHeight: 'calc(var(--visible-height) - env(safe-area-inset-top) - 0.5rem)' }}
      >
        <GoalsContent today={today} />
      </SheetContent>
    </Sheet>
  )
}

function GoalsContent({ today }: { today: string }) {
  const setup = useLiveQuery(() => loadGoalSetup(today), [today])
  return (
    <>
      <SheetHeader className="text-left">
        <SheetTitle className="text-xl">Goals{setup && ` for ${setup.year}`}</SheetTitle>
        <SheetDescription className="text-balance">Up to three goals for the year. They sit on Home, with your pace.</SheetDescription>
      </SheetHeader>
      {setup ? <GoalsForm setup={setup} /> : <div className="h-72" />}
    </>
  )
}
