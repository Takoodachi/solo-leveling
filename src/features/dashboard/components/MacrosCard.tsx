import { useState } from 'react'
import { Info } from 'lucide-react'
import { Macros } from '@/features/nutrition/components/MacroBar'
import type { DailyNutrition } from '@/types'
import type { CalorieBudget } from '../hooks/useCalorieBudget'
import StepCaloriesSheet from './StepCaloriesSheet'

/** Home: protein, carbs and fat against their targets, and what the day's steps added to them. */
export default function MacrosCard({ totals, budget }: { totals: DailyNutrition; budget: CalorieBudget }) {
  const [open, setOpen] = useState(false)
  const { targets, burn } = budget
  return (
    <div>
      <Macros totals={totals} targets={targets} />
      {burn && (
        <button type="button" onClick={() => setOpen(true)} className="press -mb-3 flex h-11 items-center gap-1.5 text-sm text-muted-foreground">
          {burn.kcal} kcal more from your steps <Info size={14} />
        </button>
      )}
      {burn && <StepCaloriesSheet open={open} onClose={() => setOpen(false)} eaten={totals.kcal} burn={burn} target={targets.kcal} />}
    </div>
  )
}
