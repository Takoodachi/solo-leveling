import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { plural } from '@/lib/format'
import { bestsOf } from '../recap'

/** Home is up by then and the ranks have read every set, which is what the new bests are counted from. */
const BESTS_AFTER_MS = 1000

/** How many new bests a year had, counted a moment after Home is up (undefined until then). */
function useBests(year: number | undefined, workouts: number): number | undefined {
  const [bests, setBests] = useState<{ year: number; count: number }>()
  // Counted again when more of the year arrives (a new device's first sync)
  useEffect(() => {
    if (!year || !workouts) return
    let left = false
    const timer = setTimeout(() => void bestsOf(`${year}-01-01`, `${year}-12-31`).then(b => { if (!left) setBests({ year, count: b.length }) }), BESTS_AFTER_MS)
    return () => {
      left = true
      clearTimeout(timer)
    }
  }, [year, workouts])
  return bests?.year === year ? bests?.count : undefined
}

/** Under the range on Home: the year so far, or all January the year that's just over. It opens that year's review. */
export default function YearLine({ now, workouts, last }: { now: Date; workouts: number; last: number }) {
  const review = now.getMonth() === 0 && last > 0
  const year = now.getFullYear() - (review ? 1 : 0)
  const bests = useBests(review ? year : undefined, last)
  return (
    <Link to={`/recap?period=year&start=${year}-01-01`} className="press flex h-11 min-w-0 items-center text-sm font-semibold">
      {/* One line high: where the bests don't fit (a narrow phone, large text) they wrap out of sight */}
      <span className="flex h-5 flex-wrap justify-end overflow-hidden whitespace-pre">
        <span>{review ? `Your ${year}: ${plural(last, 'workout')}` : workouts > 0 ? `${plural(workouts, 'workout')} this year` : `Your ${year}`}</span>
        {review && !!bests && <span className="animate-fade-in">, {plural(bests, 'new best')}</span>}
      </span>
      <ChevronRight size={16} className="ml-0.5 shrink-0" />
    </Link>
  )
}
