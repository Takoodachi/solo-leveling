import { Check, Plus, Minus, Trophy } from 'lucide-react'
import { formatClock } from '@/lib/cardio'
import { cn } from '@/lib/utils'
import { ink } from '@/lib/colors'
import RankBadge from '@/features/ranks/components/RankBadge'
import { useWorkoutStore } from '../store'
import { SET_COLUMNS, SET_GRID } from '../setColumns'
import { isBarbell } from '../progression'
import { useHoldToMove } from '../hooks/useHoldToMove'
import { useLiftCard, type LiftCardProps } from '../hooks/useLiftCard'
import SetRow from './SetRow'
import BlockCard from './BlockCard'
import ProgressHint from './ProgressHint'
import EffortRow from './EffortRow'
import SetMenu from './SetMenu'
import PlatesButton from './PlatesButton'
import UnitToggle from './UnitToggle'

/** A lift in the Classic workout screen: its sets as a table, each ticked on its row. */
export default function ExerciseLogCard(props: LiftCardProps) {
  const { block, blockIdx } = props
  const { addSet, removeSet, moveSet, updateSet } = useWorkoutStore()
  const { mode, live, done, rank, lastSets, autoPick, hint, useHint, paceFor, holding, handleToggle, toggleHold, copyLast, changeUnit, numbers, menu, openMenu, effort } = useLiftCard(props)
  // Hold a set (anywhere but its fields and its tick) to carry it to another place in the exercise
  const { attach, handle, style, from } = useHoldToMove((from, to) => moveSet(blockIdx, from, to))
  // The plate calculator starts from the next set's weight
  const nextSet = block.sets.find(s => !s.done) ?? block.sets[block.sets.length - 1]
  const nextIdx = block.sets.findIndex(s => !s.done && !s.kind)
  const pace = paceFor(nextIdx)

  return (
    <BlockCard
      {...props}
      footer={effort.asks ? <EffortRow value={effort.value} onPick={effort.pick} onCarryOn={effort.carryOn} /> : undefined}
      subtitle={
        <>
          {done === block.sets.length && <Check size={12} strokeWidth={3.5} className="text-primary" aria-label="All sets done" />}
          {done}/{block.sets.length} sets{(mode !== 'stretch' || block.restSec > 0) && <> · rest {autoPick ? `${formatClock(autoPick.seconds / 60)} auto` : `${block.restSec}s`}</>}
          {effort.tag && <> · {effort.tag}</>}
          {rank && (
            <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: ink(rank.tier.color) }}>
              <RankBadge tier={rank.tier.key} size={18} /> {rank.label}
            </span>
          )}
        </>
      }
    >
      {hint && <ProgressHint hint={hint} onUse={useHint} />}

      <div className="grid items-center gap-2 px-1 pb-1 text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground" style={{ gridTemplateColumns: SET_GRID[mode] }}>
        <span className="text-center">Set</span>
        <span className="truncate">Previous</span>
        {SET_COLUMNS[mode].map(([field, label]) => (
          field === 'weight'
            ? <UnitToggle key={field} unit={block.unit} onChange={changeUnit} />
            : <span key={field} className="text-center">{label}</span>
        ))}
        {mode === 'stretch' && <span />}
        <span className="text-center">✓</span>
      </div>

      <div ref={attach} className="relative flex flex-col gap-1">
        {block.sets.map((set, setIdx) => (
          <div
            key={set.uuid}
            {...handle(setIdx)}
            style={style(setIdx)}
            className={cn('rounded-2xl', from === setIdx && 'wallpaper-solid bg-card shadow-lg ring-1 ring-primary/50')}
          >
            <SetRow
              number={numbers[setIdx]}
              set={set}
              mode={mode}
              unit={block.unit}
              last={lastSets?.[setIdx]}
              onChange={(field, value) => updateSet(blockIdx, setIdx, field, value)}
              onToggleDone={() => handleToggle(setIdx)}
              onUseLast={() => copyLast(setIdx)}
              onMenu={openMenu && (() => openMenu(setIdx))}
              hold={holding?.setId === set.uuid ? holding : null}
              onHold={mode === 'stretch' && live ? () => toggleHold(setIdx) : undefined}
            />
            {pace && setIdx === nextIdx && (
              <p className="flex items-center gap-1.5 px-2 pb-1 pt-0.5 text-xs font-semibold text-primary">
                <Trophy size={13} aria-hidden="true" />{pace}
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => addSet(blockIdx)}
          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-secondary text-sm font-semibold hover:bg-accent"
        >
          <Plus size={16} /> Add set
        </button>
        {mode === 'load' && isBarbell(block.exercise.name) && <PlatesButton unit={block.unit ?? 'kg'} weight={nextSet?.weight ?? ''} />}
        <button
          type="button"
          onClick={() => removeSet(blockIdx, block.sets.length - 1)}
          disabled={block.sets.length <= 1}
          className="flex h-10 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground hover:bg-accent disabled:opacity-40"
          aria-label="Remove last set"
        >
          <Minus size={16} />
        </button>
      </div>
      <SetMenu {...menu} />
    </BlockCard>
  )
}
