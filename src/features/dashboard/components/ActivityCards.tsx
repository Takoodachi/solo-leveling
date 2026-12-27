import { useState } from 'react'
import { Link } from 'react-router-dom'
import CountUp from '@/components/CountUp'
import Figure from '@/components/Figure'
import LogStepsSheet from './LogStepsSheet'

interface StepsProps {
  date: string
  steps: number
  goal: number
}

/** Steps against the day's goal; tap to log. */
export function StepsCard({ date, steps, goal }: StepsProps) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press min-w-0 text-left">
        <Figure label="Steps" value={<CountUp value={steps} rise="day" />} of={`of ${goal.toLocaleString()}`} at={goal > 0 ? steps / goal : 0} rise="day" />
      </button>
      <LogStepsSheet open={open} onOpenChange={setOpen} date={date} />
    </>
  )
}

interface CaloriesProps {
  eaten: number
  /** What steps burned (subtracted from what was eaten). */
  burned: number
  target: number
}

/** Net calories (eaten, less what steps burned) against the target; opens Nutrition, which says how it adds up. */
export function CaloriesCard({ eaten, burned, target }: CaloriesProps) {
  const net = eaten - burned
  return (
    <Link to="/nutrition" className="press min-w-0">
      <Figure label="Calories" value={<CountUp value={net} rise="day" />} of={`of ${target.toLocaleString()}`} at={target > 0 ? net / target : 0} rise="day" />
    </Link>
  )
}
