import { useState } from 'react'
import AfterSlide from '@/components/AfterSlide'
import { useSearchParams } from 'react-router-dom'
import { ResponsiveContainer, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts'
import { formatShortDate } from '@/lib/date'
import { formatVolume } from '@/lib/workoutMath'
import { shownWeight } from '@/features/workouts/units'
import { inUnit, useUnits } from '@/features/settings/units'
import { useWeeklyVolume, useLiftedExercises, useOneRmHistory } from '../hooks/useTrainingAnalytics'
import { tooltipStyle, axisTick, compactNumber, dayLabel, scrub, lineCursor, barCursor } from '../chartStyles'
import ChartCard from './ChartCard'
import LiftPicker from './LiftPicker'
import Segmented from '@/components/Segmented'

export function WeeklyVolumeCard() {
  const weeks = useWeeklyVolume(8)
  const total = weeks?.reduce((n, w) => n + w.workouts, 0) ?? 0
  const unit = useUnits(s => s.weight)

  return (
    <ChartCard id="training-volume" title="Training volume" subtitle={`Last 8 weeks · ${total} workouts`}>
      {!weeks || total === 0 ? (
        <p className="py-10 text-center text-sm text-muted-foreground">Finish a workout to see your weekly volume.</p>
      ) : (
        <div className="h-48">
          <AfterSlide className="h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeks.map(w => ({ ...w, kg: w.volume, volume: inUnit(w.volume, unit) }))} margin={{ top: 4, right: 0, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="volBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.35} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
                <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval={1} />
                <YAxis tick={axisTick} axisLine={false} tickLine={false} width={44} tickFormatter={compactNumber} />
                <Tooltip
                  {...scrub}
                  cursor={barCursor}
                  contentStyle={tooltipStyle}
                  labelFormatter={dayLabel}
                  formatter={(_v, _k, item) => {
                    const { workouts, kg } = item.payload as { workouts: number; kg: number }
                    return [`${formatVolume(kg, unit)} · ${workouts} ${workouts === 1 ? 'workout' : 'workouts'}`, 'Week']
                  }}
                />
                <Bar dataKey="volume" fill="url(#volBar)" radius={[8, 8, 8, 8]} maxBarSize={28} />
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
        <p className="py-10 text-center text-sm text-muted-foreground">Log weighted sets to track your strength.</p>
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
                <LineChart data={(points ?? []).map(p => ({ ...p, label: formatShortDate(p.date), est1RM: Math.round(inUnit(p.est1RM, unit) * 10) / 10, topWeight: shownWeight(p.topWeight, unit) }))} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="3 5" />
                  <XAxis dataKey="label" tick={axisTick} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                  <YAxis domain={['auto', 'auto']} tick={axisTick} axisLine={false} tickLine={false} width={40} />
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
                  <Line type="monotone" dataKey="est1RM" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 3, fill: 'hsl(var(--primary))' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </AfterSlide>
          </div>
        </>
      )}
    </ChartCard>
  )
}
