import { Timer } from 'lucide-react'
import Collapse from '@/components/Collapse'
import { formatClock } from '@/lib/cardio'
import type { useRestTimer } from '../hooks/useRestTimer'
import { useRestLeft } from '../hooks/useRestLeft'
import { useMusicKeys } from '../music'
import MusicButton from './MusicButton'
import MusicControls from './MusicControls'

type Rest = ReturnType<typeof useRestTimer>

const R = 23
const AROUND = 2 * Math.PI * R
const pill = 'press h-11 shrink-0 rounded-full bg-secondary text-sm font-semibold'

/** The rest counting down, with its ring. It ticks in here (useRestLeft). */
function RestRow({ rest }: { rest: Rest }) {
  const left = useRestLeft(rest.endAt, rest.totalSeconds) ?? 0
  const share = rest.totalSeconds > 0 ? left / rest.totalSeconds : 0
  return (
    <div role="timer" className="flex items-center gap-2 px-1 pb-3">
      <span className="relative flex size-[52px] shrink-0 items-center justify-center">
        <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="26" cy="26" r={R} fill="none" strokeWidth="5" className="stroke-foreground/10" />
          <circle
            cx="26" cy="26" r={R} fill="none" strokeWidth="5" strokeLinecap="round"
            strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - share)}
            className="stroke-primary transition-[stroke-dashoffset] duration-300 ease-linear"
          />
        </svg>
        <Timer size={18} className="text-primary" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1 pl-1">
        <p className="font-heading text-[1.75rem] font-bold leading-none tabular-nums">{formatClock(left / 60)}</p>
        {/* "Rest · compound"; "Compound" on a narrow phone, and with failure after it, where the word has no room */}
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {!rest.why || rest.why.includes(' · ') ? rest.why || 'Rest' : <><span className="min-[400px]:hidden">{rest.why}</span><span className="max-[399px]:hidden">Rest · {rest.why.toLowerCase()}</span></>}
        </p>
      </div>
      <button type="button" onClick={() => rest.addSeconds(-15)} className={`${pill} px-3`}>−15</button>
      <button type="button" onClick={() => rest.addSeconds(15)} className={`${pill} px-3`}>+15</button>
      <button type="button" onClick={rest.stop} className={`${pill} px-4`}>Skip</button>
    </div>
  )
}

interface Props {
  /** Null where the rest timer sits at the top instead (workoutLayout.ts). */
  rest: Rest | null
  music: boolean
  /** The on-screen keyboard is up: only the button stays, on top of it. */
  small: boolean
  /** Where the open exercise puts its button (DockButton). */
  slotRef: (el: HTMLElement | null) => void
}

/** What the new workout screen keeps under the thumb: the rest, the music, and the one button that logs the set. */
export default function WorkoutDock({ rest, music, small, slotRef }: Props) {
  const keys = useMusicKeys()
  return (
    <div
      data-dock
      className="fixed inset-x-0 z-40 mx-auto max-w-md rounded-t-[calc(1.75rem*var(--round))] border-t border-foreground/10 bg-popover px-4 pb-[calc(env(safe-area-inset-bottom)+0.875rem)] pt-3.5 shadow-2xl"
      // On top of the keyboard where the page itself doesn't shrink for it (useVisibleViewport)
      style={{ bottom: 'calc(100dvh - var(--visible-top) - var(--visible-height))' }}
    >
      {rest && !small && <Collapse open={rest.endAt != null}><RestRow rest={rest} /></Collapse>}
      <div className="flex items-center gap-3">
        {music && !small && (keys ? <MusicControls bare /> : <span className="-ml-2 -mr-1"><MusicButton /></span>)}
        <div ref={slotRef} className="flex min-h-14 min-w-0 flex-1" />
      </div>
    </div>
  )
}
