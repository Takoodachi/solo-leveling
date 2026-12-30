import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import Segmented from '@/components/Segmented'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { hasMediaKeys } from '@/lib/native'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { WORKOUT_PARTS, showPart, showsPart, updateLook, useLook } from '@/features/settings/look'
import { setWorkoutLayout, useWorkoutLayout, type Edge } from '../workoutLayout'

const EDGES: { value: Edge; label: string }[] = [{ value: 'top', label: 'Top' }, { value: 'bottom', label: 'Bottom' }]
const SIZES = [{ value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }] as const

const bar = 'rounded-full bg-foreground/25'

/** A small picture of the new screen: one big set, a line for everything else, the button at the bottom. */
const NewPicture = () => (
  <span aria-hidden="true" className="flex h-28 w-full flex-col gap-1.5 rounded-xl bg-background p-2.5">
    <span className="flex gap-1">{[3, 3, 4, 3].map((n, i) => <span key={i} className={cn('h-1 rounded-full', i ? 'bg-foreground/15' : 'bg-primary')} style={{ flex: n }} />)}</span>
    <span className={cn(bar, 'h-1 w-2/3')} />
    <span className="flex flex-1 items-center justify-center gap-3 rounded-lg bg-primary/10 font-heading text-base font-bold leading-none ring-1 ring-primary"><span>64</span><span>8</span></span>
    <span className="h-2 rounded bg-secondary" />
    <span className="h-3 rounded-full bg-primary" />
  </span>
)

/** And of Classic: a table of sets, each with its tick. */
const ClassicPicture = () => (
  <span aria-hidden="true" className="flex h-28 w-full flex-col gap-1.5 rounded-xl bg-background p-2.5">
    <span className={cn(bar, 'h-1.5 w-1/2')} />
    {[true, true, false, false].map((done, i) => (
      <span key={i} className="flex flex-1 gap-1">
        <span className="flex-1 rounded bg-secondary" /><span className="flex-1 rounded bg-secondary" /><span className={cn('w-4 rounded', done ? 'bg-primary' : 'bg-secondary')} />
      </span>
    ))}
  </span>
)

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 border-b border-foreground/[0.06] py-1.5 last:border-0 work:min-h-14 work:flex-wrap work:gap-x-4 work:gap-y-2 work:border-0">
      <span className="min-w-0 flex-1 work:min-w-[8.5rem]">
        <span className="block text-[0.9375rem] font-medium leading-tight work:text-base work:leading-tight">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground work:mt-0 work:text-sm">{hint}</span>}
      </span>
      {children}
    </div>
  )
}

/** Which workout screen, what it shows and where: in Settings → Workouts, and in the screen's own Customize sheet. */
export default function WorkoutScreenOptions() {
  const { settings, updateSettings } = useSettings()
  const look = useLook()
  const layout = useWorkoutLayout()
  const classic = look.workout === 'classic'

  const place = (label: string, value: Edge, onChange: (edge: Edge) => void) => (
    <Row label={label} hint="On this device"><Segmented size="sm" value={value} options={EDGES} onChange={onChange} className="w-40 shrink-0 bg-secondary work:bg-foreground/[0.07]" /></Row>
  )

  return (
    <div className="flex flex-col">
      <div className="mb-2 grid grid-cols-2 gap-3 work:gap-2" role="group" aria-label="Workout screen">
        {([['New', false, <NewPicture key="n" />], ['Classic', true, <ClassicPicture key="c" />]] as const).map(([label, isClassic, picture]) => (
          <button
            key={label}
            type="button"
            aria-pressed={classic === isClassic}
            onClick={() => void updateLook({ workout: isClassic ? 'classic' : undefined })}
            className={cn('press flex flex-col items-center gap-2 rounded-2xl bg-secondary p-2 pb-2.5 text-sm font-semibold work:bg-transparent', classic === isClassic && 'ring-2 ring-primary work:picked')}
          >
            {picture}
            <span className="flex items-center gap-1.5">{classic === isClassic && <Check size={14} strokeWidth={3.5} className="text-primary work:hidden" aria-hidden="true" />}{label}</span>
          </button>
        ))}
      </div>
      {!classic && (
        <Row label="Numbers" hint="Large adds − and + buttons">
          <Segmented size="sm" value={look.bigNumbers ? 'large' : 'normal'} options={SIZES} onChange={v => void updateLook({ bigNumbers: v === 'large' })} className="w-40 shrink-0 bg-secondary work:bg-foreground/[0.07]" />
        </Row>
      )}
      <Row label="Tips" hint={classic ? 'What to try today, and the reps for a new best' : 'What to try today, from your last session'}>
        <Switch checked={settings?.workoutTips !== false} onCheckedChange={v => void updateSettings({ workoutTips: v })} aria-label="Show tips during workouts" />
      </Row>
      {!classic && WORKOUT_PARTS.map(({ part, label, description }) => (
        <Row key={part} label={label} hint={description}>
          <Switch checked={showsPart(look, part)} onCheckedChange={on => void showPart(part, on)} aria-label={`Show ${label.toLowerCase()}`} />
        </Row>
      ))}
      {place('Rest timer', layout.rest, rest => setWorkoutLayout({ rest }))}
      {/* The music controls are the Android app's; the new screen has them beside its button */}
      {classic && hasMediaKeys() && place('Music controls', layout.music, music => setWorkoutLayout({ music }))}
    </div>
  )
}
