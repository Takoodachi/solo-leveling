import { cn } from '@/lib/utils'

interface Props {
  /** The routine's own photo; without one there's nothing here. */
  image?: string
  className?: string
}

/** A routine's photo behind its card, under a veil that keeps the text on the left readable. Purely decorative. */
export default function RoutineArt({ image, className }: Props) {
  // Only a picture of the device's own making (a data URL) is drawn
  if (!image?.startsWith('data:image/')) return null
  return (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <img src={image} alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-card/90 via-card/55 to-card/10" />
    </div>
  )
}
