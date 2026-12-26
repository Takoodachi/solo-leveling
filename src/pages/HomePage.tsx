import { Suspense, useState } from 'react'
import Segmented from '@/components/Segmented'
import SectionHeader from '@/components/SectionHeader'
import { useNow } from '@/hooks/useNow'
import { formatDisplayDate, toDateStr, weekDates } from '@/lib/date'
import { parseISO } from 'date-fns'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronRight } from 'lucide-react'
import DatePicker from '@/components/DatePicker'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { useRoutines } from '@/features/workouts/hooks/useRoutines'
import { useCheckinDays } from '@/features/checkins/useCheckins'
import { useSupplementLink } from '@/features/checkins/useSupplementLink'
import { useWorkoutList } from '@/features/workouts/hooks/useWorkoutHistory'
import { dayPlan, isStretch, trainingDays } from '@/features/workouts/dayPlan'
import ResumeBanner from '@/features/workouts/components/ResumeBanner'
import PlateauCard from '@/features/workouts/components/PlateauCard'
import { netKcal, useCalorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import { useWeekSummary } from '@/features/dashboard/hooks/useWeekSummary'
import HomeHeader from '@/features/dashboard/components/HomeHeader'
import WeekStrip from '@/features/dashboard/components/WeekStrip'
import TodayWidgets from '@/features/dashboard/components/TodayWidgets'
import CustomizeHomeSheet from '@/features/dashboard/components/CustomizeHomeSheet'
import WeeklyStatsGrid from '@/features/dashboard/components/WeeklyStatsGrid'
import HomeSearch from '@/features/search/components/HomeSearch'
import RecapBanner from '@/features/recap/components/RecapBanner'
import YearBanner from '@/features/recap/components/YearBanner'
import GoalsPrompt from '@/features/goals/components/GoalsPrompt'
import GoalsSheet from '@/features/goals/components/GoalsSheet'
import WeeklyCheckInCard from '@/features/nutrition/components/WeeklyCheckInCard'
import LogStepsSheet from '@/features/dashboard/components/LogStepsSheet'
import WaterSheet from '@/features/checkins/components/WaterSheet'
import { lazyAhead } from '@/lib/lazyAhead'

// It draws a chart, and the chart library is a fifth of the app: not part of what Home needs to open
const WeeklyOverviewCard = lazyAhead(() => import('@/features/dashboard/components/WeeklyOverviewCard'))

type Tab = 'today' | 'week'
const TABS = [{ value: 'today', label: 'Today’s Plan' }, { value: 'week', label: 'Weekly Stats' }] as const

export default function HomePage() {
  const now = useNow()
  const todayStr = toDateStr(now)
  const [tab, setTab] = useState<Tab>('today')
  const [picked, setPicked] = useState<string | null>(null)
  const [customizing, setCustomizing] = useState(false)
  const [searching, setSearching] = useState(false)
  // /home?log=steps or ?log=water (a long-press shortcut on the app icon) opens that sheet
  const [params, setParams] = useSearchParams()
  const logging = params.get('log')
  const doneLogging = (open: boolean) => { if (!open) setParams({}, { replace: true }) }
  // …and ?log=creatine or ?log=magnesium (a tap on its reminder in the Android app) ticks it
  useSupplementLink(todayStr)
  // Any day can be on show (the calendar by the date) and the strip is that day's week; until
  // one is picked it follows the clock
  const selected = picked ?? todayStr
  const week = weekDates(parseISO(selected))
  const pick = (day: string) => setPicked(day === todayStr ? null : day)

  const days = useWeekSummary(week)
  const routines = useRoutines()
  const skipped = useCheckinDays('skip', week)
  const paused = useCheckinDays('pause', week)
  const completed = useWorkoutList(1000, selected) ?? []
  const { settings } = useSettings()
  const budget = useCalorieBudget(selected)

  const day = days?.find(d => d.date === selected)
  const weekday = parseISO(selected).getDay()
  const scheduled = new Set(routines.flatMap(r => r.scheduleDays))
  const plan = dayPlan(routines, weekday)
  // What comes after the day's workout: the stretch planned for the day, else any stretching routine of their own
  const stretchRoutine = plan.stretch ?? routines.find(isStretch)
  const showSearch = settings?.showSearch !== false
  const kcalProgress = budget.targets.kcal > 0 ? netKcal(day?.kcal ?? 0, budget.burn) / budget.targets.kcal : 0

  return (
    <div className="flex flex-col gap-5">
      <HomeHeader />
      {showSearch && (
        <HomeSearch open={searching} onOpenChange={setSearching} onCustomize={() => setCustomizing(true)} />
      )}
      <CustomizeHomeSheet open={customizing} onOpenChange={setCustomizing} />
      <LogStepsSheet open={logging === 'steps'} onOpenChange={doneLogging} />
      {/* …and /home?goals=1 the year's goals */}
      <GoalsSheet open={params.has('goals')} onOpenChange={doneLogging} today={todayStr} />
      <WaterSheet open={logging === 'water'} onOpenChange={doneLogging} date={todayStr} today={todayStr} />
      {!searching && (
        <div className="flex animate-fade-in flex-col gap-5">
          <Segmented value={tab} options={TABS} onChange={setTab} className={showSearch ? undefined : 'mt-2'} />

          {days && (
            <WeekStrip
              days={days}
              selected={selected}
              today={todayStr}
              kcalProgress={kcalProgress}
              scheduledWeekdays={scheduled}
              off={new Set([...skipped, ...paused])}
              onSelect={pick}
            />
          )}

          {tab === 'today' ? (
            <div key="today" className="flex animate-fade-in flex-col gap-5">
              <ResumeBanner />
              {settings && extraOn('recapBanner', settings.extras) && (
                <>
                  <YearBanner now={now} />
                  <RecapBanner now={now} />
                </>
              )}
              {settings && <GoalsPrompt settings={settings} today={todayStr} />}
              {settings && extraOn('checkIn', settings.extras) && <WeeklyCheckInCard today={todayStr} />}
              <PlateauCard today={todayStr} />
              <SectionHeader actionLabel="Customize" onAction={() => setCustomizing(true)}>
                <DatePicker
                  value={selected}
                  onChange={pick}
                  max={weekDates(now)[6]}
                  aria-label={`${formatDisplayDate(selected)}: pick another day`}
                  className="-my-2 -ml-2 flex h-11 items-center gap-2 rounded-full px-2 hover:bg-accent"
                >
                  {formatDisplayDate(selected)}
                  <CalendarDays size={18} className="text-muted-foreground" />
                </DatePicker>
              </SectionHeader>
              <TodayWidgets
                selected={selected}
                today={todayStr}
                steps={day?.steps ?? 0}
                budget={budget}
                plan={plan}
                stretchRoutine={stretchRoutine}
                completed={completed}
                onCustomize={() => setCustomizing(true)}
              />
            </div>
          ) : (
            days && (
              <div key="week" className="flex animate-fade-in flex-col gap-5">
                <Suspense fallback={<div className="h-72 rounded-3xl bg-card" />}>
                  <WeeklyOverviewCard days={days} today={todayStr} />
                </Suspense>
                <WeeklyStatsGrid
                  days={days}
                  elapsedDays={week.filter(d => d <= todayStr).length}
                  workoutGoal={Math.round(((settings?.weeklyWorkoutGoal ?? Math.max(3, trainingDays(routines).size)) * (7 - paused.size)) / 7)}
                />
                <Link to="/recap" className="flex items-center justify-between rounded-3xl bg-card px-5 py-4 font-medium hover:bg-accent">
                  Last week’s recap <ChevronRight size={18} className="text-muted-foreground" />
                </Link>
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}
