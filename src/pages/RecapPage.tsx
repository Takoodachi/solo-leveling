import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { parseISO } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import DatePicker from '@/components/DatePicker'
import FullScreen from '@/components/FullScreen'
import PageHeader from '@/components/PageHeader'
import Tabs from '@/components/Tabs'
import Vista from '@/components/Vista'
import { useNow } from '@/hooks/useNow'
import { toDateStr } from '@/lib/date'
import { cn } from '@/lib/utils'
import { buildRecap } from '@/features/recap/recap'
import { headline } from '@/features/recap/headline'
import { marksOf, PERIOD_SCENE, sceneOfPeriod } from '@/features/recap/periodRange'
import { defaultStart, isRecapPeriod, periodDates, periodLabel, periodStart, PERIODS, shiftPeriod, type RecapPeriod } from '@/features/recap/period'
import RecapStats from '@/features/recap/components/RecapStats'
import RecapHighlights from '@/features/recap/components/RecapHighlights'
import ShareRecapButton from '@/features/recap/components/ShareRecapButton'
import TrainedDays from '@/features/recap/components/TrainedDays'

const arrow = 'press flex h-11 w-9 items-center justify-center disabled:opacity-30'
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

/**
 * `/recap`: a week, month or year in review. Opens on the last finished week by default;
 * `?period=month|year` and `?start=YYYY-MM-DD` pick another (old `?week=` links still work).
 */
export default function RecapPage() {
  const now = useNow()
  const today = toDateStr(now)
  const [params, setParams] = useSearchParams()
  const asked = params.get('period')
  const period: RecapPeriod = isRecapPeriod(asked) ? asked : 'week'
  const askedStart = params.get('start') ?? params.get('week') ?? ''
  const start = ISO_DAY.test(askedStart) && askedStart <= today ? periodStart(period, parseISO(askedStart)) : defaultStart(period, now)

  const recap = useLiveQuery(() => buildRecap(period, start), [period, start])
  const current = start === periodStart(period, now)
  // Days so far, counted from the first one with anything logged
  const elapsedDays = recap ? recap.dates.filter(d => d >= recap.since && d <= today).length : 0
  const line = recap && headline(recap)
  const show = (p: RecapPeriod, s: string) => setParams({ period: p, start: s }, { replace: true })

  return (
    <FullScreen className="flex flex-col gap-9">
      <Vista
        height={PERIOD_SCENE}
        ranges={recap ? [sceneOfPeriod(period, recap.dayMinutes)] : []}
        over={marksOf(period, periodDates(period, start)).map(m => (
          <span key={m.x} aria-hidden="true" className={cn('absolute bottom-1 -translate-x-1/2 font-semibold', period === 'week' ? 'text-sm' : 'text-xs')} style={{ left: `${m.x * 100}%` }}>{m.label}</span>
        ))}
      >
        <PageHeader
          back="/home"
          title="Recap"
          sub={
            <div className="-ml-2.5 -mt-1 flex items-center text-foreground/85">
              <button type="button" className={arrow} onClick={() => show(period, shiftPeriod(period, start, -1))} aria-label={`The ${period} before`}><ChevronLeft size={18} /></button>
              {/* Any day: the week, month or year it falls in */}
              <DatePicker value={start} max={today} onChange={day => show(period, periodStart(period, parseISO(day)))} aria-label={`${periodLabel(period, start)}: pick another ${period}`} className="press flex h-11 items-center gap-1.5 px-0.5">
                {periodLabel(period, start)} <CalendarDays size={15} />
              </DatePicker>
              <button type="button" className={arrow} onClick={() => show(period, shiftPeriod(period, start, 1))} disabled={current} aria-label={`The ${period} after`}><ChevronRight size={18} /></button>
            </div>
          }
        />
        <Tabs value={period} options={PERIODS} onChange={p => show(p, defaultStart(p, now))} />
      </Vista>
      {recap && (
        <>
          <div className="-mt-3 flex flex-col items-start gap-4">
            <p className="text-balance font-heading text-2xl font-bold tracking-tight">{current && !recap.empty ? `So far: ${line}` : line}</p>
            {!recap.empty && <ShareRecapButton recap={recap} current={current} />}
          </div>
          {!recap.empty && (
            <>
              {period === 'year' && <TrainedDays recap={recap} today={today} />}
              <RecapHighlights recap={recap} />
              <RecapStats recap={recap} elapsedDays={elapsedDays} finished={!current} />
            </>
          )}
        </>
      )}
    </FullScreen>
  )
}
