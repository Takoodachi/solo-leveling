import { Suspense, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useNow } from '@/hooks/useNow'
import { toDateStr, weekDates } from '@/lib/date'
import { parseISO } from 'date-fns'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCalm } from '@/hooks/useCalm'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { extraOn } from '@/features/settings/extras'
import { useRoutines } from '@/features/workouts/hooks/useRoutines'
import { useCheckinDays } from '@/features/checkins/useCheckins'
import { useSupplementLink } from '@/features/checkins/useSupplementLink'
import { useWorkoutList } from '@/features/workouts/hooks/useWorkoutHistory'
import { dayPlan, isStretch, trainingDays } from '@/features/workouts/dayPlan'
import ResumeBanner from '@/features/workouts/components/ResumeBanner'
import { useCalorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import { useWeekSummary } from '@/features/dashboard/hooks/useWeekSummary'
import { useYearRange } from '@/features/dashboard/hooks/useYearRange'
import YearRange from '@/features/dashboard/components/YearRange'
import { YEAR_HEIGHT } from '@/features/dashboard/yearRange'
import HomeHeader from '@/features/dashboard/components/HomeHeader'
import HomeNews from '@/features/dashboard/components/HomeNews'
import WeekStrip from '@/features/dashboard/components/WeekStrip'
import TodayWidgets from '@/features/dashboard/components/TodayWidgets'
import CustomizeHomeSheet from '@/features/dashboard/components/CustomizeHomeSheet'
import WeeklyStatsGrid from '@/features/dashboard/components/WeeklyStatsGrid'
import HomeSearch from '@/features/search/components/HomeSearch'
import GoalsSheet from '@/features/goals/components/GoalsSheet'
import YearLine from '@/features/recap/components/YearLine'
import LogStepsSheet from '@/features/dashboard/components/LogStepsSheet'
import WaterSheet from '@/features/checkins/components/WaterSheet'
import { useAuthStore } from '@/features/auth/authStore'
import { useLeaderboardStore } from '@/features/leaderboard/store'
import { lazyAhead } from '@/lib/lazyAhead'

// It draws a chart, and the chart library is a fifth of the app: not part of what Home needs to open
const WeeklyOverviewCard = lazyAhead(() => import('@/features/dashboard/components/WeeklyOverviewCard'))

export default function HomePage() {
  const now = useNow()
  const todayStr = toDateStr(now)
  const [stats, setStats] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [customizing, setCustomizing] = useState(false)
  const [searching, setSearching] = useState(false)
  const field = useRef<HTMLInputElement>(null)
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

  const year = useYearRange(now, YEAR_HEIGHT)
  const calm = useCalm()
  const days = useWeekSummary(week)
  const routines = useRoutines()
  const skipped = useCheckinDays('skip', week)
  const paused = useCheckinDays('pause', week)
  const completed = useWorkoutList(1000, selected) ?? []
  const { settings } = useSettings()
  const budget = useCalorieBudget(selected)
  const userId = useAuthStore(s => s.userId)
  const loadFriends = useLeaderboardStore(s => s.load)

  const day = days?.find(d => d.date === selected)
  const scheduled = new Set(routines.flatMap(r => r.scheduleDays))
  const plan = dayPlan(routines, parseISO(selected).getDay())
  // What comes after the day's workout: the stretch planned for the day, else any stretching routine of their own
  const stretchRoutine = plan.stretch ?? routines.find(isStretch)

  function openSearch() {
    // On screen before this tap is over, so the cursor can go in it from here
    flushSync(() => setSearching(true))
    field.current?.focus()
    window.scrollTo(0, 0)
    if (userId) void loadFriends(userId)
  }

  return (
    <>
      <HomeSearch open={searching} onClose={() => setSearching(false)} onCustomize={() => setCustomizing(true)} field={field} />
      <CustomizeHomeSheet open={customizing} onOpenChange={setCustomizing} />
      <LogStepsSheet open={logging === 'steps'} onOpenChange={doneLogging} />
      {/* …and /home?goals=1 the year's goals */}
      <GoalsSheet open={params.has('goals')} onOpenChange={doneLogging} today={todayStr} />
      <WaterSheet open={logging === 'water'} onOpenChange={doneLogging} date={todayStr} today={todayStr} />
      {!searching && (
        <>
          <YearRange now={now} year={year}>
            <HomeHeader selected={selected} onPick={pick} onSearch={settings?.showSearch !== false ? openSearch : undefined} />
          </YearRange>
          {/* On the range's foot */}
          <div className={cn('relative flex h-11 items-center justify-between gap-2', calm ? 'mt-1' : '-mt-12')}>
            <button type="button" onClick={() => setStats(!stats)} aria-expanded={stats} aria-controls="week" className="press flex h-11 shrink-0 items-center gap-0.5 text-sm font-semibold">
              This week <ChevronDown size={16} className={cn('transition-transform', !stats && '-rotate-90')} />
            </button>
            {year && <YearLine now={now} workouts={year.workouts} last={extraOn('recapBanner', settings?.extras) ? year.lastWorkouts : 0} />}
          </div>

          {days && <WeekStrip days={days} selected={selected} today={todayStr} scheduledWeekdays={scheduled} off={new Set([...skipped, ...paused])} onSelect={pick} />}

          {stats ? (
            days && (
              <section key="week" id="week" aria-label="This week" className="mt-6 flex animate-fade-in flex-col gap-6">
                <Suspense fallback={<div className="h-56" />}>
                  <WeeklyOverviewCard days={days} today={todayStr} />
                </Suspense>
                <WeeklyStatsGrid
                  days={days}
                  elapsedDays={week.filter(d => d <= todayStr).length}
                  workoutGoal={Math.round(((settings?.weeklyWorkoutGoal ?? Math.max(3, trainingDays(routines).size)) * (7 - paused.size)) / 7)}
                />
                <Link to="/recap" className="press-row -mx-2 flex h-12 items-center justify-between rounded-xl px-2 font-semibold">
                  Last week’s recap <ChevronRight size={18} className="text-muted-foreground" />
                </Link>
              </section>
            )
          ) : (
            <div key="today" className="mt-2.5 flex animate-fade-in flex-col gap-5">
              <div className="flex flex-col gap-2 empty:hidden">
                <ResumeBanner />
                {settings && <HomeNews now={now} settings={settings} />}
              </div>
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
          )}
        </>
      )}
    </>
  )
}
