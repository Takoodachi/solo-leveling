import { Fragment } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import type { HomeWidgetId, Routine } from '@/types'
import { useDailyLog } from '@/features/nutrition/hooks/useDailyLog'
import { useSettings, DEFAULT_STEP_GOAL } from '@/features/settings/hooks/useSettings'
import RankSummaryCard from '@/features/ranks/components/RankSummaryCard'
import LeaderboardCard from '@/features/leaderboard/components/LeaderboardCard'
import type { PlannedDay } from '@/features/workouts/dayPlan'
import SupplementCard from '@/features/checkins/components/SupplementCard'
import WaterCard from '@/features/checkins/components/WaterCard'
import QuestCard from '@/features/gamification/components/QuestCard'
import GoalsCard from '@/features/goals/components/GoalsCard'
import type { CalorieBudget } from '../hooks/useCalorieBudget'
import { homeRows, homeWidgetsFrom } from '../homeWidgets'
import TodayWorkoutCard, { type CompletedWorkout } from './TodayWorkoutCard'
import { StepsCard, CaloriesCard } from './ActivityCards'
import MacrosCard from './MacrosCard'
import StreakLevelCard from './StreakLevelCard'

interface Props {
  selected: string
  today: string
  steps: number
  budget: CalorieBudget
  plan: PlannedDay<Routine>
  stretchRoutine?: Routine
  completed: CompletedWorkout[]
  onCustomize: () => void
}

/** The day on show: what the user picked for Home, in their order (the small figures pair up two per row). */
export default function TodayWidgets({ selected, today, steps, budget, plan, stretchRoutine, completed, onCustomize }: Props) {
  const { settings } = useSettings()
  const { totals } = useDailyLog(selected)
  if (!settings) return null // wait for the saved layout instead of flashing the default one

  const ids = homeWidgetsFrom(settings)

  function render(id: HomeWidgetId) {
    switch (id) {
      case 'workout':
        return <TodayWorkoutCard date={selected} isToday={selected === today} isFuture={selected > today} plan={plan} stretchRoutine={stretchRoutine} completed={completed} />
      case 'quest':
        return <QuestCard date={selected} today={today} />
      case 'steps':
        return <StepsCard date={selected} steps={steps} goal={settings?.dailyStepGoal ?? DEFAULT_STEP_GOAL} />
      case 'calories':
        return <CaloriesCard eaten={totals.kcal} burned={budget.burn?.kcal ?? 0} target={budget.targets.kcal} />
      case 'water':
        return <WaterCard date={selected} today={today} />
      case 'creatine':
      case 'magnesium':
        return <SupplementCard kind={id} date={selected} today={today} />
      case 'macros':
        return <MacrosCard totals={totals} budget={budget} />
      case 'goals':
        return <GoalsCard today={today} />
      case 'rank':
        return <RankSummaryCard />
      case 'leaderboard':
        return <LeaderboardCard />
      case 'streak':
        return <StreakLevelCard />
    }
  }

  if (ids.length === 0) {
    return (
      <button type="button" onClick={onCustomize} className="press flex min-h-14 items-center gap-3 text-left">
        <SlidersHorizontal size={22} className="shrink-0 text-primary" /> Your Home is empty. Tap to choose what to show.
      </button>
    )
  }

  return (
    <>
      {homeRows(ids).map(row =>
        row.length === 2 ? (
          <div key={row.join('+')} className="grid grid-cols-2 gap-x-6">
            {render(row[0])}
            {render(row[1])}
          </div>
        ) : (
          <Fragment key={row[0]}>{render(row[0])}</Fragment>
        ),
      )}
      <button type="button" onClick={onCustomize} className="press -my-1 flex h-11 items-center gap-2 self-start font-semibold text-primary">
        <SlidersHorizontal size={18} /> Customize Home
      </button>
    </>
  )
}
