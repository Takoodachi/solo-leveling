import Peak from '@/components/Peak'
import type { BlockDraft } from '../types'

/** How far through the workout, under its header: a peak for each exercise, as wide as its sets, that fills up as they're ticked. */
export default function SetsDone({ blocks, done, total }: { blocks: BlockDraft[]; done: number; total: number }) {
  if (blocks.length === 0) return null
  return (
    <div className="mx-auto flex max-w-md gap-0.5 px-4 pb-1.5 text-primary" role="progressbar" aria-label="Sets done" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total}>
      {blocks.map((b, i) => (
        <span key={i} className="min-w-0" style={{ flex: b.sets.length }}>
          <Peak height={14} part={b.sets.filter(s => s.done).length / b.sets.length} className="w-full" />
        </span>
      ))}
    </div>
  )
}
