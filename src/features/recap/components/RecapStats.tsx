import type { ReactNode } from 'react'
import { format, parseISO } from 'date-fns'
import Figure from '@/components/Figure'
import SectionHeader from '@/components/SectionHeader'
import { formatDurationMin, plural } from '@/lib/format'
import { formatVolume } from '@/lib/workoutMath'
import { bodyText, inUnit, useUnits } from '@/features/settings/units'
import type { Recap } from '../recap'

/** "12% more than the week before", stated the same way up or down (no red for a quieter week). */
function versus(now: number, before: number, period: string): string | null {
  if (before <= 0 || now <= 0) return null
  const change = Math.round((now / before - 1) * 100)
  if (change === 0) return `Same as the ${period} before`
  return `${Math.abs(change)}% ${change > 0 ? 'more' : 'less'} than the ${period} before`
}

const signed = (n: number, unit: string) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(1)} ${unit}`

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="flex flex-col gap-4">
    <SectionHeader>{title}</SectionHeader>
    <div className="grid grid-cols-2 gap-x-6 gap-y-6">{children}</div>
  </section>
)

interface Props {
  recap: Recap
  /** Days of the period so far, counted from the first one with anything logged. */
  elapsedDays: number
  /** The period is over. One still going isn't set against the whole one before it. */
  finished: boolean
}

export default function RecapStats({ recap, elapsedDays, finished }: Props) {
  const { training, previous, steps, food, weight, period } = recap
  const unit = useUnits(s => s.weight)
  const more = training.workouts - previous.workouts
  const than = (now: number, before: number) => (finished ? versus(now, before, period) : null)
  // A month or year only partly logged (or still going) gets its share of the goal; with training
  // paused throughout there's none. shortcut: paused days come off the whole period before that
  // share is taken, so a pause plus a late start in one month lowers the goal a little too much;
  // count the paused days inside the share if that ever reads wrong.
  const goal = period === 'week' || recap.workoutGoal === 0 ? recap.workoutGoal : Math.max(1, Math.round((recap.workoutGoal * elapsedDays) / recap.dates.length))
  const perDay = Math.round(steps.total / Math.max(1, elapsedDays))
  /** A habit: on how many of the days. */
  const days = (label: string, count: number) => count > 0 && <Figure label={label} value={count} of={`of ${plural(elapsedDays, 'day')}`} at={count / elapsedDays} rise="recap" />

  return (
    <>
      <Group title="Training">
        <Figure
          label="Workouts"
          value={training.workouts}
          of={goal > 0 ? `of ${goal}` : undefined}
          at={goal > 0 ? training.workouts / goal : undefined}
          rise="recap"
          note={finished && previous.workouts > 0 ? (more === 0 ? `Same as the ${period} before` : `${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} than the ${period} before`) : null}
        />
        <Figure label="Training time" value={formatDurationMin(Math.round(training.activeMin))} note={than(training.activeMin, previous.activeMin)} />
        {training.sets > 0 && <Figure label={`Lifted in ${plural(training.sets, 'set')}`} value={formatVolume(training.volume, unit)} note={than(training.volume, previous.volume)} />}
        {training.cardioKm > 0 && <Figure label="Cardio" value={training.cardioKm.toFixed(1)} of="km" note={than(training.cardioKm, previous.cardioKm)} />}
      </Group>
      {steps.total > 0 && (
        <Group title="Steps">
          <Figure label="A day" value={perDay.toLocaleString()} of={`of ${steps.goal.toLocaleString()}`} at={perDay / steps.goal} rise="recap" note={than(steps.total, previous.steps)} />
          <Figure
            label="Days at your goal"
            value={steps.goalDays}
            of={`of ${elapsedDays}`}
            at={steps.goalDays / Math.max(1, elapsedDays)}
            rise="recap"
            note={steps.best && `Most: ${steps.best.steps.toLocaleString()} on ${format(parseISO(steps.best.date), period === 'week' ? 'EEEE' : 'EEE d MMM')}`}
          />
        </Group>
      )}
      {(food || weight) && (
        <Group title={food ? (weight ? 'Food and weight' : 'Food') : 'Body weight'}>
          {food && (
            <>
              <Figure label="Calories a day" value={food.avgNetKcal.toLocaleString()} of={food.targetKcal > 0 ? `of ${food.targetKcal.toLocaleString()}` : undefined} note={`${plural(food.days, 'day')} logged`} />
              <Figure label="Protein a day" value={`${food.avgProtein} g`} note={`Target reached on ${food.proteinDays} of ${food.days}`} />
            </>
          )}
          {weight && <Figure label="Body weight" value={bodyText(weight.to, unit)} note={weight.to === weight.from ? null : `${signed(inUnit(weight.to - weight.from, unit), unit)} over the ${period}`} />}
        </Group>
      )}
      {recap.creatineDays + recap.magnesiumDays + recap.waterGoalDays > 0 && (
        <Group title="Habits">
          {days('Creatine', recap.creatineDays)}
          {days('Magnesium', recap.magnesiumDays)}
          {days('Water goal', recap.waterGoalDays)}
        </Group>
      )}
    </>
  )
}
