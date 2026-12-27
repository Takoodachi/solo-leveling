import Figure from '@/components/Figure'
import { ink } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { STATUS, formatSets, type VolumeMuscle } from '../volume'
import type { RadarAxis } from './VolumeRadar'

interface Props {
  axes: (RadarAxis & { name: string })[]
  active: VolumeMuscle | null
  onActive: (key: VolumeMuscle | null) => void
}

/** Each muscle's sets on a slope in its status's colour, up to its MRV; the two ticks are where the sweet spot starts and ends. */
export default function VolumeBreakdown({ axes, active, onActive }: Props) {
  return (
    <ul className="grid grid-cols-2 gap-x-5 gap-y-5">
      {axes.map(a => {
        const scale = Math.max(a.t.mrv, a.sets)
        const s = STATUS[a.status]
        return (
          <li key={a.key} className="min-w-0">
            <button type="button" onClick={() => onActive(a.key === active ? null : a.key)} aria-pressed={a.key === active} className={cn('press block w-full text-left transition-opacity', active && a.key !== active && 'opacity-55')}>
              <span className="relative block">
                <Figure label={a.name} value={formatSets(a.sets)} of={a.sets === 1 ? 'set' : 'sets'} at={a.sets / scale} rise="volume" fill={{ backgroundColor: s.color }} />
                {[a.t.mavLow, a.t.mavHigh].map(v => (
                  <span key={v} aria-hidden="true" className="absolute bottom-0 h-2.5 w-0.5 bg-background/80" style={{ left: `${(v / scale) * 100}%` }} />
                ))}
              </span>
              <span className="mt-1 block text-sm font-medium" style={{ color: ink(s.color) }}>{s.label}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
