import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { db } from '@/db'
import { useRise } from '@/hooks/useRise'
import { GOAL_KINDS, goalsFrom, goalViews, liveGoals, nextGoalYear, type GoalView } from '../yearGoals'
import GoalsInvite from './GoalsInvite'

function GoalRow({ goal: { kind, title, now, status, at, today }, id }: { goal: GoalView; id: string }) {
  const rise = useRise(id)
  const { Icon } = GOAL_KINDS[kind]
  return (
    <li className="rounded-3xl bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary"><Icon size={20} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-balance font-semibold leading-tight">{title}</p>
          <p className="text-[0.8125rem] tabular-nums text-muted-foreground">{now}</p>
        </div>
        <p className="max-w-[7.5rem] shrink-0 text-balance text-right text-[0.8125rem] font-semibold tabular-nums text-primary">{status}</p>
      </div>
      {/* The bar says nothing the text doesn't */}
      <div aria-hidden="true" className="mt-3.5">
        <div className="relative h-2 rounded-full bg-foreground/10">
          <span ref={rise} className="absolute inset-y-0 left-0 rounded-full bg-primary transition-[width] duration-700" style={{ width: `${at * 100}%` }} />
          {today != null && <span className="absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${today * 100}%` }} />}
        </div>
        {today != null && (
          <p className="relative mt-1.5 h-4 text-[0.6875rem] leading-4 text-muted-foreground">
            {/* Under the line, but never past the bar's ends */}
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
    <section id="goals" className="flex flex-col gap-3" aria-labelledby="goals-title">
      <h2 id="goals-title" className="text-lg font-semibold">Your {shown.year}</h2>
      <ul className="flex flex-col gap-3">
        {shown.views.map((goal, i) => <GoalRow key={i} id={`goal-${i}`} goal={goal} />)}
      </ul>
      <Link to="/home?goals=1" replace className="flex h-14 items-center justify-center gap-1 rounded-3xl bg-card font-semibold text-primary">
        Change goals <ChevronRight size={17} />
      </Link>
    </section>
  )
}
