import { cn } from '@/lib/utils'
import { ink } from '@/lib/colors'
import { rankFor } from '@/features/ranks/tiers'
import { wornTitle, type Flair } from '../flair'

/** The title someone wears under their name, in the colour of their strength rank. Nothing without one. */
export default function WornTitle({ flair, className }: { flair: Flair; className?: string }) {
  const title = wornTitle(flair)
  if (!title) return null
  return (
    <span className={cn('block truncate font-medium', className)} style={flair.overall != null ? { color: ink(rankFor(flair.overall).tier.color) } : undefined}>
      {title.title}
    </span>
  )
}
