import { Link } from 'react-router-dom'
import AfterSlide from '@/components/AfterSlide'
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts'
import { formatShortDate } from '@/lib/date'
import { useBodyMetrics } from '@/features/bodyMetrics/useBodyMetrics'
import { withTrend } from '@/lib/weightTrend'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { useStepsHistory } from '../hooks/useTrainingAnalytics'
import { axisTick, axisWidth, barCursor, compactNumber, dayLabel, lineCursor, ridge, scrub, tooltipStyle } from '../chartStyles'
import ChartCard from './ChartCard'
import PeakBar from './PeakBar'
import { bodyText, bodyWeight, inUnit, useUnits } from '@/features/settings/units'

export function WeightTrendCard() {
  const { metrics } = useBodyMetrics(30)
  const unit = useUnits(s => s.weight)
  const goal = useSettings().settings?.goalWeightKg
  // The weigh-ins as dots; the line is the trend, with the day-to-day swings smoothed out
  const points = withTrend([...metrics].sort((a, b) => a.date.localeCompare(b.date)))
  const data = points.map(m => ({ date: m.date, label: formatShortDate(m.date), weight: bodyWeight(m.weightKg, unit), trend: bodyWeight(m.trend, unit) }))
  const latest = metrics[0]
  const trend = points.at(-1)?.trend

  return (
    <ChartCard
      id="body-weight"
      title="Body weight"
      subtitle={latest ? `${bodyText(latest.weightKg, unit)}, ${formatShortDate(latest.date)}${trend != null && data.length > 1 ? `, trend ${inUnit(trend, unit).toFixed(1)} ${unit}` : ''}` : 'Not logged yet'}
      action={
        <Link to="/analytics/weight" className="eyebrow -my-2 -mr-2 rounded-full p-2 text-primary">Log weight</Link>
      }
    >
      {data.length > 1 ? (
        <div className="h-44">
          <AfterSlide className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 6, right: 4, left: -8, bottom: 0 }}>
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis domain={['auto', 'auto']} tick={axisTick} axisLine={false} tickLine={false} width={axisWidth(2.5)} />
                <Tooltip {...scrub} cursor={lineCursor} contentStyle={tooltipStyle} labelFormatter={dayLabel} formatter={(v, key) => [`${v} ${unit}`, key === 'trend' ? 'Trend' : 'Weigh-in']} />
                <Area {...ridge} dataKey="trend" />
                <Area dataKey="weight" stroke="none" fill="none" dot={{ r: 2.5, fill: 'hsl(var(--muted-foreground))', fillOpacity: 1, strokeWidth: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                {/* The goal, dashed; its label on the side facing the weigh-ins, clear of the dates and the top edge */}
                {goal != null && <ReferenceLine y={bodyWeight(goal, unit)} ifOverflow="extendDomain" stroke="hsl(var(--foreground))" strokeDasharray="4 4" label={{ value: `Goal ${bodyText(goal, unit)}`, position: goal < (trend ?? goal) ? 'insideBottomRight' : 'insideTopRight', fontSize: '0.75rem', fill: 'hsl(var(--foreground))' }} />}
              </AreaChart>
            </ResponsiveContainer>
          </AfterSlide>
        </div>
      ) : (
        <p className="text-muted-foreground">Log your weight a couple of times to see the trend.</p>
      )}
    </ChartCard>
  )
}

export function StepsCard() {
  const history = useStepsHistory(14)
  const data = (history ?? []).map(d => ({ ...d, label: formatShortDate(d.date) }))
  const logged = data.filter(d => d.steps > 0)
  const avg = logged.length ? Math.round(logged.reduce((n, d) => n + d.steps, 0) / logged.length) : 0

  return (
    <ChartCard id="steps" title="Steps" subtitle={logged.length ? `${avg.toLocaleString()} a day on average, last 14 days` : 'Last 14 days'}>
      <div className="h-44">
        <AfterSlide className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 0, left: -8, bottom: 0 }} barCategoryGap={0}>
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} width={axisWidth(2.5)} tickFormatter={compactNumber} />
              <Tooltip {...scrub} cursor={barCursor} contentStyle={tooltipStyle} labelFormatter={dayLabel} formatter={v => [Number(v).toLocaleString(), 'Steps']} />
              <Bar dataKey="steps" shape={<PeakBar />}>
                {data.map((d, i) => <Cell key={d.date} fill={i === data.length - 1 ? 'hsl(var(--primary))' : 'hsl(var(--foreground) / 0.6)'} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </AfterSlide>
      </div>
    </ChartCard>
  )
}
