import { Plus } from 'lucide-react'
import { useLiftCard, type LiftCardProps } from '../hooks/useLiftCard'
import { useWorkoutStore } from '../store'
import { isBarbell } from '../progression'
import EffortRow from './EffortRow'
import PlatesButton from './PlatesButton'
import SetMenu from './SetMenu'
import SpotCard, { type SpotProps } from './SpotCard'
import SpotSets from './SpotSets'
import { CHIP } from './spotChip'

/** A lift (or a hold, or a stretch) in the new workout screen. What it knows and does is useLiftCard's, as Classic's card. */
export default function SpotLiftCard({ open, onOpen, slot, next, ...props }: LiftCardProps & SpotProps) {
  const { block, blockIdx } = props
  const addSet = useWorkoutStore(s => s.addSet)
  const lift = useLiftCard(props)
  const { mode, effort } = lift
  // The plate calculator starts from the next set's weight
  const weight = (block.sets.find(s => !s.done) ?? block.sets[block.sets.length - 1])?.weight ?? ''

  return (
    <SpotCard
      {...props}
      open={open}
      onOpen={onOpen}
      rank={lift.rank}
      tag={effort.tag}
      onUnit={mode === 'load' ? lift.changeUnit : undefined}
      footer={effort.asks ? <EffortRow value={effort.value} onPick={effort.pick} onCarryOn={effort.carryOn} /> : undefined}
      chips={
        <>
          <button type="button" onClick={() => addSet(blockIdx)} className={CHIP}><Plus size={15} /> Set</button>
          {mode === 'load' && isBarbell(block.exercise.name) && <PlatesButton unit={block.unit ?? 'kg'} weight={weight} className={CHIP} />}
        </>
      }
    >
      <SpotSets lift={lift} block={block} blockIdx={blockIdx} slot={open ? slot : null} next={next} />
      <SetMenu {...lift.menu} />
    </SpotCard>
  )
}
