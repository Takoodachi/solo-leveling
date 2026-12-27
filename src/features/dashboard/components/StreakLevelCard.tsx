import { Link } from 'react-router-dom'
import { useGamification, xpForLevel } from '@/features/gamification/store'
import { clampPercent } from '@/lib/format'
import { xpFill } from '@/features/gamification/xpFill'
import CountUp from '@/components/CountUp'
import Figure from '@/components/Figure'

/** Home: the streak, and the level with its XP. */
export default function StreakLevelCard() {
  const { xp, level, currentStreak } = useGamification()
  const needed = xpForLevel(level)
  const pct = clampPercent(xp, needed)
  return (
    <Link to="/profile" className="press grid grid-cols-2 gap-6">
      <Figure label="Streak" value={currentStreak} of={currentStreak === 1 ? 'day' : 'days'} />
      <Figure label={<>Level {level}</>} value={<CountUp value={xp} rise="xp" />} of={`of ${needed.toLocaleString()} XP`} at={pct / 100} rise="xp" fill={xpFill(pct)} />
    </Link>
  )
}
