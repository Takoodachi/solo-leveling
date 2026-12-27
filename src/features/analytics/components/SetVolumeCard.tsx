import { useState } from 'react'
import { addDays, differenceInCalendarWeeks, format, parseISO, startOfWeek, subWeeks } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, Info } from 'lucide-react'
import SectionHeader from '@/components/SectionHeader'
import Segmented from '@/components/Segmented'
import DatePicker from '@/components/DatePicker'
import { useNow } from '@/hooks/useNow'
import { parseDate, toDateStr } from '@/lib/date'
import { plural } from '@/lib/format'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { useMuscleVolume } from '../hooks/useMuscleVolume'
import {
  DEFAULT_RADAR, MIN_RADAR_MUSCLES, OFF_CHART, STATUS, radarMax, TRAINING_LEVELS, VOLUME_MUSCLES, formatSets, landmarksOf, levelSince, statusOf, thresholdsFor,
  type TrainingLevel, type VolumeMuscle,
} from '../volume'
import VolumeRadar from './VolumeRadar'
import AfterSlide from '@/components/AfterSlide'
import VolumeBreakdown from './VolumeBreakdown'
import VolumeGuidelinesSheet from './VolumeGuidelinesSheet'
import CustomizeRadarSheet from './CustomizeRadarSheet'
import { ink } from '@/lib/colors'

const step = 'press flex h-11 w-9 items-center justify-center disabled:opacity-30'

/** Weekly analysis: sets per muscle on a radar, coloured by where they sit against MEV / MAV / MRV. */
export default function SetVolumeCard() {
  const now = useNow()
  const { settings, updateSettings } = useSettings()
  const [weeksBack, setWeeksBack] = useState(0)
  const [active, setActive] = useState<VolumeMuscle | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [customizeOpen, setCustomizeOpen] = useState(false)

  const start = subWeeks(startOfWeek(now, { weekStartsOn: 1 }), weeksBack)
  const volume = useMuscleVolume(toDateStr(start))
  // When they started training says the level, once it's been given (Profile); until then it's picked here
  const since = settings?.trainingSince
  const sinceLevel = levelSince(since, now)
  const level: TrainingLevel = sinceLevel ?? settings?.trainingLevel ?? 'intermediate'
  const saved = (settings?.radarMuscles ?? []).filter(k => VOLUME_MUSCLES.some(m => m.key === k))
  const shown = saved.length >= MIN_RADAR_MUSCLES ? saved : [...DEFAULT_RADAR]

  const axes = shown.map(key => {
    const m = landmarksOf(key)
    const sets = Math.round((volume?.sets.get(key) ?? 0) * 2) / 2
    const t = thresholdsFor(key, level)
    return { key, label: m.short ?? m.label, name: m.label, sets, t, status: statusOf(sets, t) }
  })
  const focus = axes.find(a => a.key === active)

  return (
    <section id="set-volume">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Set volume</h2>
          <div className="-ml-2.5 -mt-1 flex items-center text-sm font-medium tabular-nums text-foreground/85">
            <button type="button" className={step} onClick={() => setWeeksBack(w => w + 1)} aria-label="Previous week"><ChevronLeft size={18} /></button>
            <DatePicker
              value={toDateStr(start)}
              max={toDateStr(now)}
              onChange={day => setWeeksBack(differenceInCalendarWeeks(now, parseISO(day), { weekStartsOn: 1 }))}
              aria-label={`Week of ${format(start, 'MMMM d')}: pick another week`}
              className="press flex h-11 items-center gap-1.5 px-0.5"
            >
              {format(start, 'MMM d')} – {format(addDays(start, 6), 'MMM d')} <CalendarDays size={15} />
            </DatePicker>
            <button type="button" className={step} disabled={weeksBack === 0} onClick={() => setWeeksBack(w => w - 1)} aria-label="Next week"><ChevronRight size={18} /></button>
          </div>
        </div>
        <button type="button" onClick={() => setGuideOpen(true)} className="press on-sky -mt-1.5" aria-label="Volume guidelines"><Info size={20} /></button>
      </div>

      <div className="-mx-3">
        <AfterSlide className="aspect-[360/316]">
          <VolumeRadar axes={axes} active={active} onActive={setActive} />
        </AfterSlide>
      </div>

      <div className="flex min-h-11 flex-col justify-center text-center text-sm">
        {focus ? (
          <>
            <p><b>{focus.name}</b>: {plural(focus.sets, 'set')}, <span className="font-semibold" style={{ color: ink(STATUS[focus.status].color) }}>{STATUS[focus.status].label}</span></p>
            <p className="text-muted-foreground tabular-nums">MEV {focus.t.mev}, MAV {focus.t.mavLow}–{focus.t.mavHigh}, MRV {focus.t.mrv} sets a week</p>
          </>
        ) : volume && volume.totalSets > 0 ? (
          <p className="text-muted-foreground">
            {formatSets(volume.totalSets)} working sets in {plural(volume.workouts, 'workout')}. Tap a muscle for its targets.
          </p>
        ) : (
          <p className="text-muted-foreground">No sets logged this week yet.</p>
        )}
      </div>

      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
        {[...Object.values(STATUS), ...(axes.some(a => a.sets > radarMax(axes.map(x => x.t))) ? [{ label: 'Past the chart’s edge', color: OFF_CHART }] : [])].map(s => (
          <li key={s.label} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} /> {s.label}
          </li>
        ))}
      </ul>

      <div className="mb-3 mt-8">
        <SectionHeader actionLabel="Choose muscles" onAction={() => setCustomizeOpen(true)}>By muscle</SectionHeader>
      </div>
      <VolumeBreakdown axes={axes} active={active} onActive={setActive} />

      <div className="mt-8">
        <SectionHeader actionLabel={since && sinceLevel ? 'Change' : undefined} to="/profile#body-goals">Your level</SectionHeader>
        {since && sinceLevel ? (
          <p className="mt-1">{TRAINING_LEVELS.find(l => l.value === level)?.label}, training since {format(parseDate(since), 'MMMM yyyy')}</p>
        ) : (
          <Segmented size="sm" value={level} options={TRAINING_LEVELS} onChange={v => void updateSettings({ trainingLevel: v })} className="mt-3" />
        )}
        <p className="mt-1 text-sm text-muted-foreground">{TRAINING_LEVELS.find(l => l.value === level)?.blurb}</p>
      </div>

      <VolumeGuidelinesSheet open={guideOpen} onOpenChange={setGuideOpen} />
      <CustomizeRadarSheet
        open={customizeOpen}
        onOpenChange={setCustomizeOpen}
        shown={shown}
        onChange={muscles => void updateSettings({ radarMuscles: muscles })}
      />
    </section>
  )
}
