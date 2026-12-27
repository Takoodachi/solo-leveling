import { cn } from '@/lib/utils'

interface Props {
  width?: number
  height?: number
  /** plan: only its outline, for what is still to come. */
  plan?: boolean
  /** How much of it stands, 0–1 (the sets of an exercise done so far); the rest is faint. */
  part?: number
  className?: string
}

/** A small mountain, one side in the light and one in the shade, in the text's colour. */
export default function Peak({ width = 38, height = 24, plan, part = 1, className }: Props) {
  const mid = width / 2
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className={cn('block shrink-0 overflow-visible', className)} aria-hidden="true">
      {plan ? (
        <path d={`M1 ${height}L${mid} 1L${width - 1} ${height}`} fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" strokeDasharray="3 3" />
      ) : (
        <>
          {part < 1 && <path d={`M0 ${height}L${mid} 0L${width} ${height}z`} fill="currentColor" opacity={0.18} />}
          {part > 0 && (
            // Cut off flat at the height it has got to
            <g style={{ clipPath: part < 1 ? `inset(${(1 - part) * 100}% 0 0 0)` : undefined, transition: 'clip-path 0.4s ease-out' }}>
              <path d={`M0 ${height}L${mid} 0V${height}z`} fill="currentColor" />
              <path d={`M${mid} 0L${width} ${height}H${mid}z`} fill="currentColor" opacity={0.55} />
            </g>
          )}
        </>
      )}
    </svg>
  )
}
