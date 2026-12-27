import { useState } from 'react'
import { Info } from 'lucide-react'
import { formatKcal } from '@/lib/format'
import type { DailyNutrition } from '@/types'
import type { CalorieBudget } from '@/features/dashboard/hooks/useCalorieBudget'
import StepCaloriesSheet from '@/features/dashboard/components/StepCaloriesSheet'
import CountUp from '@/components/CountUp'
import Slope from '@/components/Slope'
import { Macros } from './MacroBar'

interface Props {
  totals: DailyNutrition
  budget: CalorieBudget
}

/** Net calories (eaten, less what steps burned) against the target, and the three macros. */
export default function CalorieSummary({ totals, budget }: Props) {
  const [open, setOpen] = useState(false)
  const { targets, burn } = budget
  const net = totals.kcal - (burn?.kcal ?? 0)

  return (
    <section aria-label="Calories" className="flex flex-col gap-4">
      <div>
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-heading text-4xl font-bold tracking-tight tabular-nums"><CountUp value={net} rise="kcal" /></span>
          <span className="font-medium text-muted-foreground">of {formatKcal(targets.kcal)} kcal</span>
        </p>
        <Slope at={targets.kcal > 0 ? net / targets.kcal : 0} rise="kcal" className="mt-1.5 h-3.5" />
        {burn && (
          <button type="button" onClick={() => setOpen(true)} className="-mb-2 flex min-h-11 items-center gap-1.5 text-left text-sm tabular-nums text-muted-foreground hover:text-foreground">
            {formatKcal(totals.kcal)} eaten, less {formatKcal(burn.kcal)} from {burn.steps.toLocaleString()} steps
            <Info size={14} className="shrink-0" />
          </button>
        )}
      </div>
      <Macros totals={totals} targets={targets} />
      {burn && <StepCaloriesSheet open={open} onClose={() => setOpen(false)} eaten={totals.kcal} burn={burn} target={targets.kcal} />}
    </section>
  )
}
