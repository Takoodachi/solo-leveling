/** A chart's bar as a peak, one side in the light and one in the shade; side by side they make a range. (Recharts' `shape`.) */
export default function PeakBar({ x = 0, y = 0, width = 0, height = 0, fill }: { x?: number; y?: number; width?: number; height?: number; fill?: string }) {
  if (height <= 0) return null
  const mid = x + width / 2
  const foot = y + height
  return (
    <g fill={fill}>
      <path d={`M${x} ${foot}L${mid} ${y}V${foot}z`} />
      <path d={`M${mid} ${y}L${x + width} ${foot}H${mid}z`} opacity={0.55} />
    </g>
  )
}
