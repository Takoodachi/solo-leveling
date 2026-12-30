import { Check } from 'lucide-react'
import Segmented from '@/components/Segmented'
import { cn } from '@/lib/utils'
import { INTENSITIES, cardioKcal, formatPace, rpeFor, showsDistance } from '@/lib/cardio'
import { resolveBodyKg } from '@/lib/workoutMath'
import { describeRunScore } from '@/features/ranks/running'
import { useWorkoutStore } from '../store'
import { parsePositive, sanitizeNumeric, type BlockDraft } from '../types'

function Field({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-0 flex-col gap-1">
      <span className="px-1 text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        placeholder="–"
        value={value}
        onChange={e => onChange(sanitizeNumeric(e.target.value))}
        onFocus={e => e.currentTarget.select()}
        className="h-12 w-full min-w-0 rounded-xl bg-secondary text-center text-lg font-semibold outline-none focus:ring-2 focus:ring-primary"
      />
    </label>
  )
}

interface Props {
  block: BlockDraft
  blockIdx: number
  setIdx: number
  bodyKg?: number
  /** A run that is rated: past 5 km, the line says what it's worth. */
  rated: boolean
  /** The button that logs it (or takes that back); left out where the screen has one of its own. */
  onLog?: () => void
}

/** Cardio is one entry: time, optional distance, effort. Pace and calories update as you type. */
export default function CardioEntry({ block, blockIdx, setIdx, bodyKg, rated, onLog }: Props) {
  const updateSet = useWorkoutStore(s => s.updateSet)
  const id = block.exercise.uuid
  const set = block.sets[setIdx]
  const distance = showsDistance(id)
  const entry = { duration: parsePositive(set.duration), distanceKm: parsePositive(set.distanceKm), rpe: rpeFor(set.intensity ?? 'moderate') }
  const pace = formatPace(id, entry)
  const kcal = Math.round(cardioKcal(id, entry, resolveBodyKg(bodyKg)))
  const score = rated && entry.distanceKm && entry.duration && entry.distanceKm > 5.05 ? describeRunScore(entry.distanceKm, entry.duration) : null

  return (
    <div className={cn('flex flex-col gap-3 rounded-2xl transition-colors', set.done && '-m-2 bg-primary/10 p-2')}>
      <div className={cn('grid gap-2', distance ? 'grid-cols-2' : 'grid-cols-1')}>
        <Field label="Time (min)" value={set.duration} onChange={v => updateSet(blockIdx, setIdx, 'duration', v)} />
        {distance && <Field label="Distance (km)" value={set.distanceKm} onChange={v => updateSet(blockIdx, setIdx, 'distanceKm', v)} />}
      </div>
      <Segmented
        size="sm"
        value={set.intensity ?? 'moderate'}
        options={INTENSITIES}
        onChange={v => updateSet(blockIdx, setIdx, 'intensity', v)}
        className="bg-secondary"
      />
      <div className="flex items-center gap-3">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground">
          {[pace, kcal > 0 ? `≈ ${kcal} kcal` : null].filter(Boolean).join(' · ') || 'Enter your time to see calories'}
          {score && <span className="block text-xs">{score}</span>}
        </p>
        {onLog && (
          <button
            type="button"
            onClick={onLog}
            disabled={!entry.duration && !set.done}
            aria-pressed={set.done}
            className={cn(
              'flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-semibold transition-all active:scale-95 disabled:opacity-40',
              set.done ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30' : 'bg-secondary',
            )}
          >
            <Check size={18} strokeWidth={3} /> {set.done ? 'Logged' : 'Log it'}
          </button>
        )}
      </div>
    </div>
  )
}
