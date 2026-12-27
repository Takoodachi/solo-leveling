import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db'
import { Link, useSearchParams } from 'react-router-dom'
import { CalendarDays, ChevronDown, Plus } from 'lucide-react'
import PageHeader from '@/components/PageHeader'
import Collapse from '@/components/Collapse'
import { useEntryState } from '@/hooks/useEntryState'
import { cn } from '@/lib/utils'
import { useIsNavTab } from '@/hooks/useNavTabs'
import SectionHeader from '@/components/SectionHeader'
import { Button } from '@/components/ui/button'
import type { RoutineCategory } from '@/types'
import { ROUTINE_TEMPLATES } from '@/data/routineTemplates'
import { useRoutines } from '@/features/workouts/hooks/useRoutines'
import { useExerciseMap, useRoutineMinutes } from '@/features/workouts/hooks/useExercises'
import { useWorkoutList } from '@/features/workouts/hooks/useWorkoutHistory'
import { dayPlan } from '@/features/workouts/dayPlan'
import { CATEGORIES, CATEGORY_META, LEVEL_META, WEEKDAY_SHORT, WEEK_ORDER } from '@/features/workouts/categories'
import { matchScore } from '@/lib/search'
import CategoryChips from '@/features/workouts/components/CategoryChips'
import RoutineCard from '@/features/workouts/components/RoutineCard'
import RoutineSearch from '@/features/workouts/components/RoutineSearch'
import ResumeBanner from '@/features/workouts/components/ResumeBanner'
import StartWorkoutSheet from '@/features/workouts/components/StartWorkoutSheet'
import WorkoutHistoryRow from '@/features/workouts/components/WorkoutHistoryRow'

function scheduleLabel(days: number[]): string | undefined {
  if (days.length === 0) return undefined
  if (days.length === 7) return 'Every day'
  return WEEK_ORDER.filter(d => days.includes(d)).map(d => WEEKDAY_SHORT[d]).join(', ')
}

export default function WorkoutsPage() {
  const routines = useRoutines()
  const recent = useWorkoutList(3)
  const minutesFor = useRoutineMinutes()
  const [params, setParams] = useSearchParams()
  // A link can open a category (Home's "stretch?": ?category=stretching), its templates showing
  const linked = CATEGORIES.find(c => c === params.get('category')) ?? null
  const [category, setCategory] = useState<RoutineCategory | null>(linked)
  const startOpen = params.get('start') === '1'
  // Templates wait behind a button; open, they stay open for Back from one
  const [browsing, setBrowsing] = useEntryState('workouts-templates', !!linked)

  const [query, setQuery] = useEntryState('workouts-routine-search', '')
  const exerciseOf = useExerciseMap()

  const byCategory = <T extends { category: RoutineCategory }>(list: T[]) =>
    category ? list.filter(r => r.category === category) : list
  const q = query.trim()
  // Found by name first, then by kind or by an exercise in them ("squat")
  const myRoutines = !q ? byCategory(routines) : byCategory(routines)
    .map(r => ({ r, score: matchScore(q, r.name, `${CATEGORY_META[r.category].label} ${r.exercises.map(e => exerciseOf.get(e.exerciseId)?.name).join(' ')}`) }))
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(x => x.r)
  const templates = byCategory(ROUTINE_TEMPLATES)
  const isTab = useIsNavTab('/workouts')
  const { workout, stretch } = dayPlan(routines, new Date().getDay())
  // No routines of their own yet (known, not just still loading): the templates come first
  const newcomer = useLiveQuery(() => db.routines.count(), []) === 0

  const templatesButton = (
    <div>
      <button
        type="button"
        onClick={() => setBrowsing(!browsing)}
        aria-expanded={browsing}
        className="press-row -mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center gap-3 rounded-xl px-2 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold">Templates</span>
          <span className="block text-sm text-muted-foreground">
            {ROUTINE_TEMPLATES.length} ready-made routines to start from
          </span>
        </span>
        <ChevronDown size={20} className={cn('shrink-0 text-muted-foreground transition-transform duration-200', browsing && 'rotate-180')} />
      </button>
      <Collapse open={browsing}>
        <div className="flex flex-col gap-2.5 pt-3">
          {templates.length === 0 ? (
            <p className="text-sm text-muted-foreground">No templates of this kind.</p>
          ) : templates.map(t => <RoutineCard key={t.uuid} id={t.uuid} name={t.name} exercises={t.exercises} minutes={minutesFor(t)} first={LEVEL_META[t.level].label} />)}
        </div>
      </Collapse>
    </div>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        back={isTab ? undefined : '/home'}
        title="Workouts"
        action={
          <Link to="/workouts/plan" className="press flex h-11 items-center gap-2 rounded-full bg-secondary px-4 text-sm font-semibold" aria-label="Weekly plan">
            <CalendarDays size={18} /> Plan
          </Link>
        }
      />

      <ResumeBanner />

      <Button size="lg" className="gap-2" onClick={() => setParams({ start: '1' })}>
        <Plus size={20} /> Start a workout
      </Button>

      {newcomer && templatesButton}

      <section id="routines" className="flex flex-col gap-3">
        <SectionHeader actionLabel="New routine" to="/workouts/routine/new">My routines</SectionHeader>
        {routines.length > 0 && <RoutineSearch query={query} onQuery={setQuery} />}
        <CategoryChips value={category} onChange={setCategory} />
        {myRoutines.length === 0 ? (
          <p className="py-2 text-sm text-muted-foreground">
            {routines.length === 0
              ? 'No routines yet. Build your own, or start from a template above.'
              : q ? `None of your routines${category ? ' of this kind' : ''} match “${q}”.` : 'No routines of this kind.'}
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {myRoutines.map(r => (
              <RoutineCard key={r.uuid} id={r.uuid} name={r.name} exercises={r.exercises} minutes={minutesFor(r)} first={scheduleLabel(r.scheduleDays)} image={r.image} />
            ))}
          </div>
        )}
      </section>

      {recent && recent.length > 0 && (
        <section className="flex flex-col gap-3">
          <SectionHeader actionLabel="All workouts" to="/workouts/history">History</SectionHeader>
          <div className="rows rounded-3xl bg-card">
            {recent.map(w => <WorkoutHistoryRow key={w.uuid} workout={w} />)}
          </div>
        </section>
      )}

      {!newcomer && templatesButton}

      <StartWorkoutSheet
        open={startOpen}
        onOpenChange={o => setParams(o ? { start: '1' } : {}, { replace: true })}
        routines={routines}
        today={[workout, stretch].filter(r => !!r)}
      />
    </div>
  )
}
