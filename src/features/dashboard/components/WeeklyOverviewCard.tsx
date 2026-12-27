import { format, parseISO } from 'date-fns'
import { ResponsiveContainer, AreaChart, Area, XAxis, CartesianGrid, Tooltip } from 'recharts'
import { dayLabel, tooltipStyle, scrub, lineCursor } from '@/features/analytics/chartStyles'
import type { DaySummary } from '../hooks/useWeekSummary'
import { inUnit, useUnits } from '@/features/settings/units'

interface Props {
  days: DaySummary[]
  today: string
}

/** The week's training volume beside its calories, each measured against its own best day. */
export default function WeeklyOverviewCard({ days, today }: Props) {
  const maxVol = Math.max(1, ...days.map(d => d.volume))
  const unit = useUnits(s => s.weight)
  const maxKcal = Math.max(1, ...days.map(d => d.kcal))
  const data = days.map(d => ({
    date: d.date,
    day: format(parseISO(d.date), 'EEE'),
    volume: d.volume / maxVol,
    kcal: d.kcal / maxKcal,
    raw: d,
    isToday: d.date === today,
  }))

  return (
    <div>
      <p className="mb-2 flex gap-4 text-sm font-medium">
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-primary" />Volume lifted</span>
        <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-muted-foreground" />Calories</span>
      </p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id="wkVol" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.5} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="wkKcal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(var(--muted-foreground))" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical horizontal={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
            <XAxis dataKey="day" interval={0} padding={{ left: 12, right: 12 }} axisLine={false} tickLine={false} tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: '0.75rem' }} dy={6} />
            <Tooltip
              {...scrub}
              cursor={lineCursor}
              contentStyle={tooltipStyle}
              labelFormatter={dayLabel}
              formatter={(_, key, item) => {
                const raw = (item.payload as { raw: DaySummary }).raw
                return key === 'volume'
                  ? [`${Math.round(inUnit(raw.volume, unit)).toLocaleString()} ${unit}`, 'Volume']
                  : [`${Math.round(raw.kcal).toLocaleString()} kcal`, 'Calories']
              }}
            />
            <Area type="linear" dataKey="kcal" stroke="hsl(var(--muted-foreground))" strokeWidth={2} fill="url(#wkKcal)" dot={false} />
            <Area
              type="linear"
              dataKey="volume"
              stroke="hsl(var(--primary))"
              strokeWidth={2.5}
              fill="url(#wkVol)"
              dot={props => {
                const { cx, cy, payload, index } = props as { cx: number; cy: number; payload: { isToday: boolean }; index: number }
                return payload.isToday
                  ? <circle key={index} cx={cx} cy={cy} r={6} fill="hsl(var(--primary))" stroke="white" strokeWidth={2} />
                  : <g key={index} />
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
