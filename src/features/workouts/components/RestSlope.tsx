import { cn } from '@/lib/utils'

/** What's left of a rest, 0–1. Scaled, not resized: it moves the whole rest long, and a width would have the page laid out and painted again on every frame of it. */
export default function RestSlope({ left, className }: { left: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('slope h-2.5', className)}>
      <div className="h-full origin-left bg-primary transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${left})` }} />
    </div>
  )
}
