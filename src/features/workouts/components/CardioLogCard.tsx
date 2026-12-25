import { ink } from '@/lib/colors'
import RankBadge from '@/features/ranks/components/RankBadge'
import { useCardioCard, type CardioCardProps } from '../hooks/useCardioCard'
import BlockCard from './BlockCard'
import CardioEntry from './CardioEntry'

/** Cardio in the Classic workout screen: its one entry, with the button that logs it. */
export default function CardioLogCard(props: CardioCardProps) {
  const { block, blockIdx } = props
  const { lastText, ranked, rank, handleLog } = useCardioCard(props)

  return (
    <BlockCard
      {...props}
      subtitle={
        <>
          Cardio{lastText && <> · last time {lastText}</>}
          {rank && (
            <span className="inline-flex items-center gap-0.5 font-semibold" style={{ color: ink(rank.tier.color) }}>
              <RankBadge tier={rank.tier.key} size={18} /> {rank.label}
            </span>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {block.sets.map((set, setIdx) => (
          <CardioEntry key={set.uuid} block={block} blockIdx={blockIdx} setIdx={setIdx} bodyKg={props.bodyKg} rated={!!ranked} onLog={() => handleLog(setIdx)} />
        ))}
      </div>
    </BlockCard>
  )
}
