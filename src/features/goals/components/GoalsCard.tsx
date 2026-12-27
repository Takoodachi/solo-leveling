import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '@/db'
import SectionHeader from '@/components/SectionHeader'
import Slope from '@/components/Slope'
import { GOAL_KINDS, goalsFrom, goalViews, liveGoals, nextGoalYear, type GoalView } from '../yearGoals'
import GoalsInvite from './GoalsInvite'

function GoalRow({ goal: { kind, title, now, status, at, today }, id }: { goal: GoalView; id: string }) {
  const { Icon } = GOAL_KINDS[kind]
  return (
    <li>
      <div className="flex items-end gap-3">
        <Icon size={22} className="mb-2.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-balance font-semibold">{title}</p>
          <p className="text-sm tabular-nums text-muted-foreground">{now}</p>
        </div>
        <p className="max-w-[7.5rem] shrink-0 text-balance text-right text-sm font-semibold tabular-nums text-primary">{status}</p>
      </div>
      {/* The slope says nothing the text doesn't; the pole on it is today */}
      <div aria-hidden="true" className="relative mt-2">
        <Slope at={at} rise={id} className="h-3" />
        {today != null && <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 bg-foreground" style={{ left: `${today * 100}%` }} />}
        {today != null && (
          <p className="relative mt-1.5 h-4 text-xs leading-4 text-muted-foreground">
            {/* Under the pole, but never past the slope's ends */}
            <span className="absolute -translate-x-1/2" style={{ left: `clamp(1rem, ${today * 100}%, 100% - 1rem)` }}>today</span>
          </p>
        )}
      </div>
    </li>
  )
}

/** Home card: the year's goals and where each one stands; until some are set, the offer to. */
export default function GoalsCard({ today }: { today: string }) {
  const shown = useLiveQuery(async () => {
    const settings = await db.settings.get(1)
    const goals = liveGoals(settings, today)
    if (goals) return { year: goals.year, views: await goalViews(goals, today) }
    // Goals whose year is over just leave (GoalsPrompt offers the next)
    return goalsFrom(settings?.look?.goals) ? null : { year: nextGoalYear(today), views: [] }
  }, [today])
  if (!shown) return null
  if (shown.views.length === 0) return <GoalsInvite year={shown.year} />

  return (
    <section id="goals" aria-label={`Your goals for ${shown.year}`}>
      <SectionHeader action={<Link to="/home?goals=1" replace className="eyebrow -my-2 -mr-2 p-2 text-primary">Change</Link>}>Your {shown.year}</SectionHeader>
      <ul className="mt-3 flex flex-col gap-4">
        {shown.views.map((goal, i) => <GoalRow key={i} id={`goal-${i}`} goal={goal} />)}
      </ul>
    </section>
  )
}
