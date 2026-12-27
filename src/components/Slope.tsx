import type { CSSProperties } from 'react'
import { useRise } from '@/hooks/useRise'
import { clamp, cn } from '@/lib/utils'

interface Props {
  /** How far, 0–1. */
  at: number
  /** The bar's name on its page (`useRise`): it fills up when the app is opened, and bars that share a name rise together. */
  rise: string
  /** The fill, for something with a colour of its own (a macro, a rank); the accent otherwise. */
  fill?: CSSProperties
  className?: string
}

/** The one way progress is drawn: a slope that climbs to the right. What it says is always in words beside it. */
export default function Slope({ at, rise, fill, className }: Props) {
  const ref = useRise(rise)
  return (
    <div aria-hidden="true" className={cn('slope h-2.5', className)}>
      <div ref={ref} className="h-full bg-primary transition-[width] duration-700" style={{ ...fill, width: `${clamp(at, [0, 1]) * 100}%` }} />
    </div>
  )
}
