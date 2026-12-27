import { motion } from 'framer-motion'
import { Play } from 'lucide-react'
import SectionHeader from '@/components/SectionHeader'
import type { RankUp } from '../computeRanks'
import RankBadge from './RankBadge'
import { ink } from '@/lib/colors'

interface Props {
  ups: RankUp[]
  animate?: boolean
  /** Tapping a row plays its rank-up scene again. */
  onReplay?: (up: RankUp) => void
}

/** "Rank ups" block on the workout summary; badges pop in when celebrating. */
export default function RankUpsSection({ ups, animate = false, onReplay }: Props) {
  if (ups.length === 0) return null

  return (
    <section className="flex flex-col gap-3">
      <SectionHeader>Rank ups</SectionHeader>
      <ul className="rows rounded-3xl bg-card">
        {ups.map((u, i) => {
          const delay = 0.45 + i * 0.12
          const newTier = !u.from || u.from.tier.key !== u.to.tier.key
          return (
            <motion.li
              key={u.id}
              initial={animate ? { opacity: 0, y: 8 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay }}
              className="relative flex items-center gap-4 py-3"
            >
              <motion.div
                initial={animate ? { scale: 0.3, rotate: -15 } : false}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', damping: 9, stiffness: 220, delay }}
              >
                <RankBadge tier={u.to.tier.key} division={u.to.division} size={u.id === 'overall' ? 60 : 46} />
              </motion.div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{u.id === 'overall' ? 'Overall rank' : u.name}</p>
                <p className="text-sm text-muted-foreground">
                  {u.from ? <>{u.from.label} → </> : 'Ranked '}
                  <span className="font-semibold" style={{ color: ink(u.to.tier.color) }}>{u.to.label}</span>
                  {newTier && u.from && ', a new tier'}
                </p>
              </div>
              {onReplay && (
                // Covers the row, so the whole of it is the tap target
                <button
                  type="button"
                  onClick={() => onReplay(u)}
                  aria-label={`Replay the rank-up for ${u.id === 'overall' ? 'your overall rank' : u.name}`}
                  className="flex h-11 w-6 shrink-0 items-center justify-center text-muted-foreground after:absolute after:inset-0"
                >
                  <Play size={18} />
                </button>
              )}
            </motion.li>
          )
        })}
      </ul>
    </section>
  )
}
