import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'

/** A second press this soon is a finger's bounce: the button stays put while the set under it has already moved on. */
const BOUNCE_MS = 600
let pressedAt = 0

interface Props {
  /** The dock's place for it (WorkoutDock), or null: nothing is drawn. */
  slot: HTMLElement | null
  onClick: () => void
  disabled?: boolean
  /** Ticks something off, rather than going somewhere. */
  check?: boolean
  children: ReactNode
}

/** The dock's big button. The open exercise's card draws it there, since it knows the set ("✓ 64 × 6"). */
export default function DockButton({ slot, onClick, disabled, check, children }: Props) {
  if (!slot) return null
  return createPortal(
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (Date.now() - pressedAt < BOUNCE_MS) return
        pressedAt = Date.now()
        onClick()
      }}
      className="press flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-lg font-bold text-primary-foreground shadow-lg shadow-primary/30 disabled:opacity-40"
    >
      {check && <Check size={22} strokeWidth={3} className="shrink-0" aria-hidden="true" />}
      <span className="truncate tabular-nums">{children}</span>
    </button>,
    slot,
  )
}
