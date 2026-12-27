import { formatDayDate } from '@/lib/date'

// Shared Recharts styling so every chart matches the dark theme.
export const tooltipStyle = {
  background: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: 'calc(12px * var(--round))',
  fontSize: '0.84375rem',
} as const

export const axisTick = { fontSize: '0.75rem', fill: 'hsl(var(--muted-foreground))' } as const

/** The room an axis needs for its labels: in rem, since they grow with the text size (Recharts takes px). */
export const axisWidth = (rem: number) => rem * parseFloat(getComputedStyle(document.documentElement).fontSize)

/** A line over time, drawn as a ridge: straight from point to point, and filled under it (Recharts' `Area`). */
export const ridge = { type: 'linear', stroke: 'hsl(var(--primary))', strokeWidth: 2.5, fill: 'hsl(var(--primary))', fillOpacity: 0.16 } as const

/**
 * Every chart's tooltip, so a finger can drag along a chart and read any day (November 2026, at
 * the owner's request): it stays at the top of the chart, where the finger doesn't cover it,
 * follows without sliding behind, and never takes the touch itself. The page lets a sideways drag
 * through to the chart instead of scrolling (`.recharts-wrapper` in index.css).
 */
export const scrub = { position: { y: 0 }, isAnimationActive: false, wrapperStyle: { pointerEvents: 'none', zIndex: 10 } } as const

/** The line down a line or area chart at the day being read (a bar chart lights up the bar's column instead). */
export const lineCursor = { stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1, strokeDasharray: '3 3' } as const
export const barCursor = { fill: 'hsl(var(--accent))' } as const

/**
 * A tooltip's heading for a chart over dates (`labelFormatter={dayLabel}`): the point's date
 * with its day of the week ("Monday, Oct 12"). The axis keeps the short "Oct 12"; the chart's
 * rows carry the day itself as `date` (YYYY-MM-DD).
 */
export function dayLabel(label: unknown, payload: readonly { payload?: unknown }[]): string {
  const date = (payload[0]?.payload as { date?: unknown } | undefined)?.date
  return typeof date === 'string' ? formatDayDate(date) : String(label)
}

/** Axis labels like 850, 1.4k, 12k (one decimal below 10k so ticks stay distinct). */
export function compactNumber(v: number): string {
  if (v < 1000) return String(Math.round(v))
  return v < 10_000 ? `${Number((v / 1000).toFixed(1))}k` : `${Math.round(v / 1000)}k`
}
