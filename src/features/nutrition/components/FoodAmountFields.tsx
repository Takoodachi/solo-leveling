import { Label } from '@/components/ui/label'
import NumberStepper from '@/components/NumberStepper'
import Segmented from '@/components/Segmented'
import type { Food } from '@/types'
import { computeMacros, isQuickAdd, metricLabel, metricOf, ozLabel, ozOf, rememberUnit, servingsOf, usesGrams, usesOz, type AmountDraft } from '../foodAmount'

interface Props {
  food: Food
  draft: AmountDraft
  onChange: (draft: AmountDraft) => void
}

/** The food an amount is of. */
export function FoodName({ food }: { food: Food }) {
  return (
    <div>
      <p className="text-balance font-heading text-lg font-bold">{food.name}</p>
      <p className="text-sm text-muted-foreground">per {food.servingSize} {food.servingUnit}</p>
    </div>
  )
}

/** How much of a food: grams, ounces or servings, with what that comes to underneath. Used when adding and when correcting. */
export default function FoodAmountFields({ food, draft, onChange }: Props) {
  const macros = computeMacros(food, servingsOf(food, draft))
  // A portion food (a bowl) offers servings first, then its weight
  const modes = usesGrams(food) ? (['grams', 'oz', 'servings'] as const) : (['servings', 'grams', 'oz'] as const)

  return (
    <>
      <div className="flex flex-col gap-2">
        {usesOz(food) && (
          <Segmented
            size="sm"
            value={draft.mode}
            onChange={m => { rememberUnit(m); onChange({ ...draft, mode: m }) }}
            options={modes.map(m => ({ value: m, label: m === 'grams' ? metricLabel(food) : m === 'oz' ? ozLabel(food) : 'Servings' }))}
          />
        )}

        <Label>{isQuickAdd(food) ? 'Calories' : draft.mode === 'grams' ? `Amount (${metricLabel(food)})` : draft.mode === 'oz' ? `Amount (${ozLabel(food)})` : 'Servings'}</Label>

        {draft.mode === 'grams' ? (
          <NumberStepper
            value={draft.grams}
            onChange={grams => onChange({ ...draft, grams })}
            step={10}
            min={0}
            inputMode="decimal"
            placeholder={String(metricOf(food, 1))}
          />
        ) : draft.mode === 'oz' ? (
          <NumberStepper
            value={draft.oz}
            onChange={oz => onChange({ ...draft, oz })}
            step={0.5}
            min={0}
            inputMode="decimal"
            placeholder={String(ozOf(food, 1))}
          />
        ) : (
          <NumberStepper
            value={draft.servings}
            onChange={servings => onChange({ ...draft, servings })}
            step={0.5}
            min={0.1}
            inputMode="decimal"
            placeholder="1"
          />
        )}
      </div>

      <MacroTotals {...macros} />
    </>
  )
}

/** What an amount comes to: calories, then the three macros in their colours. */
export function MacroTotals({ kcal, protein, carbs, fat }: Record<'kcal' | 'protein' | 'carbs' | 'fat', number>) {
  const parts = [['Calories', kcal, 'text-muted-foreground'], ['Protein', `${protein} g`, 'text-primary'], ['Carbs', `${carbs} g`, 'text-carbs'], ['Fat', `${fat} g`, 'text-fat']] as const
  return (
    <dl className="grid grid-cols-4 gap-2">
      {parts.map(([name, value, color]) => (
        <div key={name} className="min-w-0">
          <dt className={`text-sm font-medium ${color}`}>{name}</dt>
          <dd className="whitespace-nowrap font-heading text-lg font-bold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}
