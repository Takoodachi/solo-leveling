import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'
import Slope from './Slope'

export interface FigureProps {
  label: ReactNode
  value: ReactNode
  /** After the number, small: what it's out of, or its unit. */
  of?: ReactNode
  /** How far along it is, 0–1: its slope. `rise` names it (`useRise`), `fill` gives it a colour of its own. */
  at?: number
  rise?: string
  fill?: CSSProperties
  /** A line under it. */
  note?: ReactNode
  className?: string
}

/** A figure: its name, the number, and how far along it is. It has no box, so several read as one group. */
export default function Figure({ label, value, of, at, rise = 'figure', fill, note, className }: FigureProps) {
  return (
    <span className={cn('block min-w-0', className)}>
      <span className="block truncate text-sm font-medium text-muted-foreground">{label}</span>
      {/* (what it's out of goes under the number where there's no room beside it) */}
      <span className="flex flex-wrap items-baseline gap-x-1.5 whitespace-nowrap">
        <span className="font-heading text-2xl font-bold tracking-tight">{value}</span>
        {of != null && <span className="text-sm text-muted-foreground">{of}</span>}
      </span>
      {at != null && <Slope at={at} rise={rise} fill={fill} className="mt-1" />}
      {note && <span className="mt-1 block text-sm text-muted-foreground">{note}</span>}
    </span>
  )
}
