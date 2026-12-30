import { ChevronDown, Play, Square, Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'
import { showsPart, useLook } from '@/features/settings/look'
import type { useLiftCard } from '../hooks/useLiftCard'
import { useWorkoutStore } from '../store'
import type { BlockDraft } from '../types'
import { SET_COLUMNS } from '../setColumns'
import { kindLabel } from '../setKinds'
import { stepFor } from '../progression'
import { setText } from '../spotlight'
import HoldTimer from './HoldTimer'
import SpotField from './SpotField'
import { CompactHint } from './ProgressHint'

interface Props {
  lift: ReturnType<typeof useLiftCard>
  block: BlockDraft
  blockIdx: number
  setIdx: number
}

/** The set being done, big: its numbers, last time's, and what to try. The dock's button logs it. */
export default function SpotSetBox({ lift, block, blockIdx, setIdx }: Props) {
  const updateSet = useWorkoutStore(s => s.updateSet)
  const look = useLook()
  const { mode, numbers, openMenu, hint, holding } = lift
  const set = block.sets[setIdx]
  const unit = block.unit ?? 'kg'
  const last = showsPart(look, 'last') && !set.kind ? lift.lastSets?.[setIdx] : undefined
  const lastText = last && setText(last, mode, unit)
  const pace = lift.paceFor(setIdx)
  const hold = holding?.setId === set.uuid ? holding : null
  const title = `${set.kind ? kindLabel(set.kind) : `Set ${numbers[setIdx]} of ${Math.max(...numbers.map(n => n ?? 0))}`}${set.failure ? ' · to failure' : ''}`
  const steps = { weight: stepFor(block.exercise.name, Number(set.weight) || 0, unit === 'lb'), reps: 1, duration: mode === 'stretch' ? 5 : 0.5, distanceKm: 1 }

  return (
    <div data-spot className="my-2 rounded-2xl bg-primary/10 p-3 ring-2 ring-primary">
      <div className="mb-2 flex items-center justify-between gap-3 text-[0.8125rem]">
        <button
          type="button"
          onClick={() => openMenu?.(setIdx)}
          disabled={!openMenu}
          aria-haspopup="dialog"
          aria-label={`${title}: options`}
          className="relative flex min-w-0 select-none items-center gap-0.5 font-bold text-primary after:absolute after:-inset-x-3 after:-inset-y-3"
        >
          <span className="truncate">{title}</span>{openMenu && <ChevronDown size={14} className="shrink-0" aria-hidden="true" />}
        </button>
        {lastText && (
          <button type="button" onClick={() => lift.copyLast(setIdx)} aria-label={`Last time ${lastText}: use it`} className="relative shrink-0 select-none text-muted-foreground after:absolute after:-inset-x-3 after:-inset-y-3">
            last {lastText}
          </button>
        )}
      </div>

      <div className={cn('flex gap-2', look.bigNumbers && mode === 'load' && 'flex-col gap-1')}>
        {SET_COLUMNS[mode].map(([field, label, keyboard], i, all) => hold ? (
          <HoldTimer key={field} big endAt={hold.endAt} total={hold.total} />
        ) : (
          <div key={field} className="min-w-0 flex-1">
            <SpotField
              value={set[field]}
              unit={field === 'weight' ? unit : label}
              keyboard={keyboard}
              onChange={v => updateSet(blockIdx, setIdx, field, v)}
              step={look.bigNumbers ? steps[field] : undefined}
              last={i === all.length - 1}
            />
          </div>
        ))}
        {mode === 'stretch' && lift.live && (
          <button
            type="button"
            onClick={() => lift.toggleHold(setIdx)}
            aria-label={hold ? 'Stop the hold' : `Start a ${set.duration || 30} second hold`}
            className={cn('press flex size-[68px] shrink-0 items-center justify-center rounded-2xl', hold ? 'bg-primary/15 text-primary' : 'bg-secondary')}
          >
            {hold ? <Square size={20} className="fill-current" /> : <Play size={24} className="ml-0.5 fill-current" />}
          </button>
        )}
      </div>

      {hint && !set.done && !set.kind && <CompactHint hint={hint} onUse={lift.useHint} />}
      {pace && (
        <p className="mt-2 flex items-center gap-2 text-[0.8125rem] font-semibold text-primary">
          <Trophy size={14} className="shrink-0" aria-hidden="true" />{pace}
        </p>
      )}
    </div>
  )
}
