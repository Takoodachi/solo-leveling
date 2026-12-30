import { Button } from '@/components/ui/button'
import type { Food } from '@/types'
import type { AmountDraft } from '../foodAmount'
import { removeCustomFood } from '../hooks/useFoods'
import FoodAmountFields from './FoodAmountFields'

interface Props {
  food: Food
  amount: AmountDraft
  onChange: (amount: AmountDraft) => void
  onBack: () => void
  onAdd: () => void
}

/** How much of the food picked in the add-food sheet. Its buttons sit at the bottom, by the thumb or right over the keyboard. */
export default function FoodAmountStep({ food, amount, onChange, onBack, onAdd }: Props) {
  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pb-4">
        <div className="rounded-2xl bg-muted p-3">
          <p className="font-medium">{food.name}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">per {food.servingSize}{food.servingUnit}</p>
        </div>
        <FoodAmountFields food={food} draft={amount} onChange={onChange} />
        {food.isCustom && (
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => { void removeCustomFood(food); onBack() }}>
            Remove from my foods
          </Button>
        )}
      </div>
      <div className="flex shrink-0 gap-2 px-4">
        <Button variant="outline" className="flex-1" onClick={onBack}>Back</Button>
        <Button className="flex-1" onClick={onAdd}>Add</Button>
      </div>
    </>
  )
}
