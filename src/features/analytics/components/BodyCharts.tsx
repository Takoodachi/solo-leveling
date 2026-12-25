import { Link } from 'react-router-dom'
import AfterSlide from '@/components/AfterSlide'
import { ChevronRight } from 'lucide-react'
import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts'
import { formatShortDate } from '@/lib/date'
import { useBodyMetrics } from '@/features/bodyMetrics/useBodyMetrics'
import { withTrend } from '@/lib/weightTrend'
import { useSettings, DEFAULT_STEP_GOAL } from '@/features/settings/hooks/useSettings'
import { useStepsHistory } from '../hooks/useTrainingAnalytics'
import { tooltipStyle, axisTick, compactNumber, dayLabel, scrub, lineCursor, barCursor } from '../chartStyles'
import ChartCard from './ChartCard'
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
      subtitle={latest ? `${bodyText(latest.weightKg, unit)} · ${formatShortDate(latest.date)}${trend != null && data.length > 1 ? ` · trend ${inUnit(trend, unit).toFixed(1)} ${unit}` : ''}` : 'Not logged yet'}
      action={
        <Link to="/analytics/weight" className="-mr-2 flex items-center gap-0.5 rounded-full px-2 py-1 text-sm font-semibold text-primary">
          Log <ChevronRight size={16} />
        </Link>
      }
    >
      {data.length > 1 ? (
        <div className="h-36">
          <AfterSlide className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 6, right: 4, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="wFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                <YAxis domain={['auto', 'auto']} tick={axisTick} axisLine={false} tickLine={false} width={40} />
                <Tooltip {...scrub} cursor={lineCursor} contentStyle={tooltipStyle} labelFormatter={dayLabel} formatter={(v, key) => [`${v} ${unit}`, key === 'trend' ? 'Trend' : 'Weigh-in']} />
                <Area type="monotone" dataKey="trend" stroke="hsl(var(--primary))" strokeWidth={2} fill="url(#wFill)" />
                <Area type="monotone" dataKey="weight" stroke="none" fill="none" dot={{ r: 2.5, fill: 'hsl(var(--muted-foreground))', strokeWidth: 0 }} activeDot={{ r: 4 }} isAnimationActive={false} />
                {/* The goal, dashed; its label on the side facing the weigh-ins, clear of the dates and the top edge */}
                {goal != null && <ReferenceLine y={bodyWeight(goal, unit)} ifOverflow="extendDomain" stroke="hsl(var(--foreground))" strokeDasharray="4 4" label={{ value: `Goal ${bodyText(goal, unit)}`, position: goal < (trend ?? goal) ? 'insideBottomRight' : 'insideTopRight', fontSize: '0.625rem', fill: 'hsl(var(--foreground))' }} />}
              </AreaChart>
            </ResponsiveContainer>
          </AfterSlide>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted-foreground">Log your weight a couple of times to see the trend.</p>
      )}
    </ChartCard>
  )
}

export function StepsCard() {
  const history = useStepsHistory(14)
  const { settings } = useSettings()
  const goal = settings?.dailyStepGoal ?? DEFAULT_STEP_GOAL
  const data = (history ?? []).map(d => ({ ...d, label: formatShortDate(d.date), hit: d.steps >= goal }))
  const logged = data.filter(d => d.steps > 0)
  const avg = logged.length ? Math.round(logged.reduce((n, d) => n + d.steps, 0) / logged.length) : 0

  return (
    <ChartCard id="steps" title="Steps" subtitle={logged.length ? `Avg ${avg.toLocaleString()} on logged days · last 14 days` : 'Last 14 days'}>
      <div className="h-36">
        <AfterSlide className="h-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 0, left: -8, bottom: 0 }}>
              <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={3} />
              <YAxis tick={axisTick} axisLine={false} tickLine={false} width={40} tickFormatter={compactNumber} />
              <Tooltip {...scrub} cursor={barCursor} contentStyle={tooltipStyle} labelFormatter={dayLabel} formatter={v => [Number(v).toLocaleString(), 'Steps']} />
              <Bar dataKey="steps" radius={[6, 6, 6, 6]} maxBarSize={16} fill="hsl(var(--primary))" />
            </BarChart>
          </ResponsiveContainer>
        </AfterSlide>
      </div>
    </ChartCard>
  )
}
