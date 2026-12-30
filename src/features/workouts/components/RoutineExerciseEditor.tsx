import { Link } from 'react-router-dom'
import { ArrowUp, ArrowDown, Info, X } from 'lucide-react'
import NumberStepper from '@/components/NumberStepper'
import type { Exercise, RoutineExercise } from '@/types'
import { setModeFor } from '@/lib/workoutMath'
import { cn } from '@/lib/utils'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import type { HoldHandle } from '../hooks/useHoldToMove'
import { RoutineNoteField } from './RoutineNote'

const REST_OPTIONS = [0, 30, 45, 60, 90, 120, 180]

interface Props {
  item: RoutineExercise
  exercise?: Exercise
  isFirst: boolean
  isLast: boolean
  /** A card is being carried: every card is down to its name and buttons. */
  folded?: boolean
  /** Goes on the name: hold it to carry the card to another place. */
  hold?: HoldHandle
  onShowInfo: (exercise: Exercise) => void
  onChange: (next: RoutineExercise) => void
  onMove: (delta: -1 | 1) => void
  onRemove: () => void
}

const toInt = (v: string) => Math.max(1, Math.round(Number(v) || 1))

export default function RoutineExerciseEditor({ item, exercise, isFirst, isLast, folded, hold, onShowInfo, onChange, onMove, onRemove }: Props) {
  const mode = exercise ? setModeFor(exercise) : 'load'
  const { settings } = useSettings()
  // Auto rest picks a lift's rest for each set (autoRest.ts): the routine's time isn't used while it's on
  const autoRested = mode !== 'stretch' && extraOn('autoRest', settings?.extras)
  const iconBtn = 'flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-accent disabled:opacity-30'

  const header = (
    <div className="flex items-center gap-1">
      {/* Tap for its info, hold to move it, as in the workout */}
      <button
        type="button"
        {...hold}
        onClick={() => exercise && onShowInfo(exercise)}
        className="flex min-h-9 min-w-0 flex-1 select-none items-center gap-1.5 text-left font-semibold [-webkit-touch-callout:none]"
      >
        <span className="truncate">{exercise?.name ?? 'Unknown exercise'}</span>
        {exercise && <Info size={14} className="shrink-0 text-muted-foreground" />}
      </button>
      <button type="button" className={iconBtn} disabled={isFirst} onClick={() => onMove(-1)} aria-label="Move up"><ArrowUp size={16} /></button>
      <button type="button" className={iconBtn} disabled={isLast} onClick={() => onMove(1)} aria-label="Move down"><ArrowDown size={16} /></button>
      <button type="button" className={iconBtn} onClick={onRemove} aria-label="Remove"><X size={16} /></button>
    </div>
  )
  if (folded) return <div className="rounded-3xl bg-card p-4">{header}</div>

  return (
    <div className="rounded-3xl bg-card p-4">
      {header}
      <div className="my-3">
        <RoutineNoteField value={item.note ?? ''} onChange={note => onChange({ ...item, note: note || undefined })} cardio={mode === 'cardio'} />
      </div>

      {mode === 'cardio' ? (
        // Cardio is one continuous entry: a target duration, no sets or rest.
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Duration (minutes)</p>
          <NumberStepper
            value={String(item.sets * item.reps)}
            onChange={v => onChange({ ...item, sets: 1, reps: toInt(v), restSec: 0 })}
            step={5}
            min={1}
            max={300}
            inputMode="numeric"
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="mb-1 text-xs text-muted-foreground">Sets</p>
              <NumberStepper value={String(item.sets)} onChange={v => onChange({ ...item, sets: toInt(v) })} min={1} max={20} inputMode="numeric" />
            </div>
            <div>
              <p className="mb-1 text-xs text-muted-foreground">{mode === 'time' ? 'Minutes' : mode === 'stretch' ? 'Hold (seconds)' : 'Reps'}</p>
              {mode === 'stretch'
                ? <NumberStepper value={String(item.reps)} onChange={v => onChange({ ...item, reps: toInt(v) })} step={5} min={5} max={300} inputMode="numeric" />
                : <NumberStepper value={String(item.reps)} onChange={v => onChange({ ...item, reps: toInt(v) })} min={1} max={200} inputMode="numeric" />}
            </div>
          </div>
          <p className="mb-1.5 mt-3 text-xs text-muted-foreground">Rest between sets</p>
          {autoRested ? (
            <p className="text-sm text-muted-foreground">
              Auto: picked for each set from the movement and how hard it was.{' '}
              <Link to="/settings#extras--autoRest" className="font-medium text-foreground underline underline-offset-2">Turn it off in Extras</Link> to set one here.
            </p>
          ) : (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
            {REST_OPTIONS.map(s => (
              <button
                key={s}
                type="button"
                onClick={() => onChange({ ...item, restSec: s })}
                className={cn(
                  'h-9 shrink-0 rounded-full px-3 text-sm font-medium',
                  item.restSec === s ? 'bg-foreground text-background' : 'bg-secondary text-foreground/80',
                )}
              >
                {s === 0 ? 'None' : s < 60 ? `${s}s` : `${s / 60}m`}
              </button>
            ))}
          </div>
          )}
        </>
      )}
    </div>
  )
}
