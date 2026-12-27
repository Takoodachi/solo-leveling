import { useState } from 'react'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { useSettings, DEFAULT_WATER_GOAL_ML, DEFAULT_WATER_GLASS_ML } from '@/features/settings/hooks/useSettings'
import { setWater, useWater } from '../useCheckins'
import WaterSheet from './WaterSheet'
import CountUp from '@/components/CountUp'
import Figure from '@/components/Figure'

/** "1.25", "2.5", "3": litres as they're said. */
const litres = (l: number) => String(Math.round(l * 100) / 100)

/** Home: one tap on + adds a glass; tapping the figure opens the water sheet. */
export default function WaterCard({ date, today }: { date: string; today: string }) {
  const { settings } = useSettings()
  const goal = settings?.waterGoalMl ?? DEFAULT_WATER_GOAL_ML
  const glass = settings?.waterGlassMl ?? DEFAULT_WATER_GLASS_ML
  const ml = useWater(date)
  const [open, setOpen] = useState(false)
  const future = date > today

  async function addGlass() {
    const total = await setWater(date, current => current + glass)
    navigator.vibrate?.(10)
    if (total - glass < goal && total >= goal) toast.success('Water goal reached', { icon: '💧' })
  }

  return (
    <>
      <div className="relative min-w-0">
        <button type="button" onClick={() => setOpen(true)} className="press w-full text-left">
          <Figure label="Water" value={<CountUp value={ml / 1000} rise="day" format={litres} />} of={`of ${litres(goal / 1000)} L`} at={goal > 0 ? ml / goal : 0} rise="day" />
        </button>
        {/* (over the end of the figure's name, where nothing else is) */}
        <button
          type="button"
          onClick={() => void addGlass()}
          disabled={future}
          aria-label={`Add a glass of water (${glass} ml)`}
          className="press absolute -right-1 -top-1.5 flex size-11 items-center justify-center rounded-full bg-secondary text-primary disabled:opacity-40"
        >
          <Plus size={22} strokeWidth={2.4} />
        </button>
      </div>
      <WaterSheet open={open} onOpenChange={setOpen} date={date} today={today} />
    </>
  )
}
