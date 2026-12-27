import { format, parseISO } from 'date-fns'
import type { Range } from '@/lib/terrain'
import type { RecapPeriod } from './period'

/** How tall the period at the top of its recap is. */
export const PERIOD_SCENE = 150

/** Half a peak's width, as a share of the picture's: a week has room for wide ones. */
const REACH: Record<RecapPeriod, number> = { week: 0.105, month: 0.075, year: 0.1 }

/** The period as a range: a peak on each day trained (in a year, for each week), as high as it was long. */
export function sceneOfPeriod(period: RecapPeriod, dayMinutes: number[]): Range {
  const slots = period === 'year' ? dayMinutes.reduce<number[]>((weeks, min, i) => { weeks[Math.floor(i / 7)] = (weeks[Math.floor(i / 7)] ?? 0) + min; return weeks }, []) : dayMinutes
  // One short session mustn't tower
  const most = Math.max(period === 'year' ? 200 : 60, ...slots)
  return {
    summits: slots.flatMap((min, i) => (min ? [{ x: 0.02 + (0.96 * (i + 0.5)) / slots.length, h: 18 + 82 * (min / most) ** 1.5, r: REACH[period] * (0.55 + 0.45 * (min / most)), z: 0.3 + ((i * 3) % 4) * 0.07 }] : [])),
    base: PERIOD_SCENE - 66,
    ground: 42,
    kind: 'near',
    top: 100,
    rows: 28,
    depth: 130,
    seed: 7,
  }
}

/** What its foot is marked with: the days of a week, a month's dates, a year's months. */
export function marksOf(period: RecapPeriod, dates: string[]): { x: number; label: string }[] {
  const at = (i: number) => 0.02 + (0.96 * (i + 0.5)) / dates.length
  if (period === 'week') return dates.map((d, i) => ({ x: at(i), label: format(parseISO(d), 'EEE') }))
  if (period === 'month') return dates.flatMap((d, i) => (i % 7 === 0 ? [{ x: at(i), label: format(parseISO(d), 'd') }] : []))
  return dates.flatMap((d, i) => (d.endsWith('-15') ? [{ x: at(i), label: format(parseISO(d), 'MMMMM') }] : []))
}
