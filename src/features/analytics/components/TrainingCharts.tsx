import { useState } from 'react'
import AfterSlide from '@/components/AfterSlide'
import { useSearchParams } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, Cell, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { formatShortDate } from '@/lib/date'
import { formatVolume } from '@/lib/workoutMath'
import { shownWeight } from '@/features/workouts/units'
import { inUnit, useUnits } from '@/features/settings/units'
import { useWeeklyVolume, useLiftedExercises, useOneRmHistory } from '../hooks/useTrainingAnalytics'
import { axisTick, axisWidth, barCursor, compactNumber, dayLabel, lineCursor, ridge, scrub, tooltipStyle } from '../chartStyles'
import ChartCard from './ChartCard'
import PeakBar from './PeakBar'
import LiftPicker from './LiftPicker'
import Segmented from '@/components/Segmented'

export function WeeklyVolumeCard() {
  const weeks = useWeeklyVolume(8)
  const total = weeks?.reduce((n, w) => n + w.workouts, 0) ?? 0
  const unit = useUnits(s => s.weight)

  return (
    <ChartCard id="training-volume" title="Training volume" subtitle={`Last 8 weeks, ${total} workouts`}>
      {!weeks || total === 0 ? (
        <p className="text-muted-foreground">Finish a workout to see your weekly volume.</p>
      ) : (
        <div className="h-48">
          <AfterSlide className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks.map(w => ({ ...w, kg: w.volume, volume: inUnit(w.volume, unit) }))} margin={{ top: 4, right: 0, left: -8, bottom: 0 }} barCategoryGap={0}>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={1} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} width={axisWidth(2.75)} tickFormatter={compactNumber} />
                <Tooltip
                  {...scrub}
                  cursor={barCursor}
                  contentStyle={tooltipStyle}
                  labelFormatter={dayLabel}
                  formatter={(_v, _k, item) => {
                    const { workouts, kg } = item.payload as { workouts: number; kg: number }
                    return [`${formatVolume(kg, unit)}, ${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`, 'Week']
                  }}
                />
                {/* This week in the accent, like today in the week on Home */}
                <Bar dataKey="volume" shape={<PeakBar />}>
                  {weeks.map((w, i) => <Cell key={w.date} fill={i === weeks.length - 1 ? 'hsl(var(--primary))' : 'hsl(var(--foreground) / 0.6)'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </AfterSlide>
        </div>
      )}
    </ChartCard>
  )
}

export function OneRmCard() {
  const lifts = useLiftedExercises()
  // Search on Home links here with ?lift=<exercise id>
  const [params] = useSearchParams()
  const [picked, setPicked] = useState<string | null>(() => params.get('lift'))
  const exerciseId = picked && lifts?.some(l => l.exercise.uuid === picked) ? picked : lifts?.[0]?.exercise.uuid
  const lines = useOneRmHistory(exerciseId)
  // A machine at two gyms or more: one line each, the gym picked last kept from lift to lift
  const [gym, setGym] = useState<string>()
  const line = lines?.find(l => l.gym === gym) ?? lines?.[0]
  const points = line?.points
  const unit = useUnits(s => s.weight)

  return (
    <ChartCard id="strength-progress" title="Strength progress" subtitle="Best estimated 1RM per session">
      {!lifts || lifts.length === 0 || !exerciseId ? (
        <p className="text-muted-foreground">Log weighted sets to track your strength.</p>
      ) : (
        <>
          <LiftPicker lifts={lifts} selectedId={exerciseId} onSelect={setPicked} />
          {lines && lines.length > 1 && line?.gym && (
            <Segmented
              size="sm"
              value={line.gym}
              options={lines.flatMap(l => (l.gym ? [{ value: l.gym, label: l.name ?? '' }] : []))}
              onChange={setGym}
              className="mb-2"
            />
          )}
          <div className="h-48">
            <AfterSlide className="h-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={(points ?? []).map(p => ({ ...p, label: formatShortDate(p.date), est1RM: Math.round(inUnit(p.est1RM, unit) * 10) / 10, topWeight: shownWeight(p.topWeight, unit) }))} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis domain={['auto', 'auto']} tick={axisTick} axisLine={false} tickLine={false} width={axisWidth(2.5)} />
                  <Tooltip
                    {...scrub}
                    cursor={lineCursor}
                    contentStyle={tooltipStyle}
                    labelFormatter={dayLabel}
                    formatter={(v, _k, item) => {
                      const p = item.payload as { topWeight: number; topReps: number }
                      return [`${v} ${unit} (from ${p.topWeight}×${p.topReps})`, 'Est. 1RM']
                    }}
                  />
                  <Area {...ridge} dataKey="est1RM" dot={{ r: 3, fill: 'hsl(var(--primary))', fillOpacity: 1, strokeWidth: 0 }} activeDot={{ r: 5 }} />
                </AreaChart>
              </ResponsiveContainer>
            </AfterSlide>
          </div>
        </>
      )}
    </ChartCard>
  )
}
