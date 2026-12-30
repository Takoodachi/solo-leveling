import { useCardioCard, type CardioCardProps } from '../hooks/useCardioCard'
import { useKeepInView } from '../hooks/useKeepInView'
import { parsePositive } from '../types'
import CardioEntry from './CardioEntry'
import DockButton from './DockButton'
import SpotCard, { type SpotProps } from './SpotCard'

/** Cardio in the new workout screen: its one entry, logged by the dock's button. */
export default function SpotCardioCard({ open, onOpen, slot, next, ...props }: CardioCardProps & SpotProps) {
  const { block, blockIdx } = props
  const { lastText, ranked, rank, handleLog } = useCardioCard(props)
  const at = block.sets.findIndex(s => !s.done)
  const minutes = parsePositive(block.sets[at]?.duration ?? '')
  const list = useKeepInView(open ? block.sets[at]?.uuid : undefined)

  return (
    <SpotCard {...props} open={open} onOpen={onOpen} rank={rank}>
      <div ref={list} className="flex flex-col gap-3">
        {lastText && <p className="text-[0.8125rem] text-muted-foreground">Last time {lastText}</p>}
        <div data-spot className="flex flex-col gap-3">
          {block.sets.map((set, i) => (
            // A logged entry keeps its own button, to take it back
            <CardioEntry key={set.uuid} block={block} blockIdx={blockIdx} setIdx={i} bodyKg={props.bodyKg} rated={!!ranked} onLog={set.done ? () => handleLog(i) : undefined} />
          ))}
        </div>
      </div>
      {at >= 0
        ? <DockButton slot={open ? slot : null} check disabled={!minutes} onClick={() => handleLog(at)}>{minutes ? `${minutes} min` : 'Log it'}</DockButton>
        : <DockButton slot={open ? slot : null} onClick={next.go}>{next.label}</DockButton>}
    </SpotCard>
  )
}
