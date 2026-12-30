import { AnimatePresence, motion } from 'framer-motion'
import { formatClock } from '@/lib/cardio'
import type { Edge } from '../workoutLayout'
import { useRestLeft } from '../hooks/useRestLeft'
import RestSlope from './RestSlope'

interface Props {
  /** When the running rest ends; null with none running. */
  endAt: number | null
  totalSeconds: number
  /** What Auto rest picked it from ("Heavy lift, failure"), under the clock. */
  why?: string
  onAdjust: (delta: number) => void
  onSkip: () => void
  /** Where the page put it (workoutLayout.ts): it slides in from that edge. */
  edge: Edge
}

/** The rest countdown as a floating card; the workout screen places it under its header or at the bottom. */
export default function RestBanner({ endAt, totalSeconds, why, onAdjust, onSkip, edge }: Props) {
  const secondsLeft = useRestLeft(endAt, totalSeconds)
  const visible = secondsLeft != null && secondsLeft > 0
  const pct = visible && totalSeconds > 0 ? secondsLeft / totalSeconds : 0
  const away = edge === 'top' ? -24 : 120

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: away, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: away, opacity: 0 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="pointer-events-auto mx-auto w-full max-w-md overflow-hidden rounded-3xl border border-foreground/10 bg-popover/95 shadow-2xl backdrop-blur-xl"
          role="timer"
          aria-live="polite"
        >
          <RestSlope left={pct} className="mx-4 mt-3" />
          <div className="flex items-center gap-2 px-4 pb-3 pt-2">
            <div className="min-w-0 flex-1">
              <p className="font-heading text-[2.125rem] font-bold leading-none tracking-tight tabular-nums">{formatClock(secondsLeft / 60)}</p>
              <p className="mt-1 truncate text-sm text-muted-foreground">{why || 'Rest'}</p>
            </div>
            <button type="button" onClick={() => onAdjust(-15)} className="press h-11 rounded-full bg-secondary px-3 text-sm font-semibold">−15</button>
            <button type="button" onClick={() => onAdjust(15)} className="press h-11 rounded-full bg-secondary px-3 text-sm font-semibold">+15</button>
            <button type="button" onClick={onSkip} className="press h-11 rounded-full bg-secondary px-4 text-sm font-semibold">Skip</button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
