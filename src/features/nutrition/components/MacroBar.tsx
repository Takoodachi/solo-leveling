import { cn } from '@/lib/utils'
import { clampPercent } from '@/lib/format'
import CountUp from '@/components/CountUp'
import Slope from '@/components/Slope'

// The name and its slope in the macro's own colour, so the three read apart at a glance
const COLORS = {
  primary: ['text-primary', 'hsl(var(--primary))'],
  carbs: ['text-carbs', 'hsl(var(--carbs))'],
  fat: ['text-fat', 'hsl(var(--fat))'],
} as const

interface Props {
  label: string
  value: number
  target: number
  color: keyof typeof COLORS
}

/** One macro against its target, in grams. Past the target the slope is simply full: the numbers say by how much, with no warning colour. */
export default function MacroBar({ label, value, target, color }: Props) {
  const percent = clampPercent(value, target)
  const [text, fill] = COLORS[color]
  return (
    <div className="min-w-0" role="progressbar" aria-label={label} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${Math.round(value)} of ${target} g`}>
      <p className={cn('text-sm font-medium', text)}>{label}</p>
      <p className="flex items-baseline gap-1 whitespace-nowrap">
        <span className="font-heading text-lg font-bold tracking-tight"><CountUp value={value} rise="macro" /></span>
        <span className="min-w-0 truncate text-sm text-muted-foreground">of {target} g</span>
      </p>
      <Slope at={percent / 100} rise="macro" fill={{ backgroundColor: fill }} className="mt-1" />
    </div>
  )
}

export function Macros({ totals, targets }: { totals: Record<'protein' | 'carbs' | 'fat', number>; targets: Record<'protein' | 'carbs' | 'fat', number> }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      <MacroBar label="Protein" value={totals.protein} target={targets.protein} color="primary" />
      <MacroBar label="Carbs" value={totals.carbs} target={targets.carbs} color="carbs" />
      <MacroBar label="Fat" value={totals.fat} target={targets.fat} color="fat" />
    </div>
  )
}
