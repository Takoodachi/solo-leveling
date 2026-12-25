import type { ReactNode } from 'react'
import type { BlockCardProps } from './components/BlockCard'
import type { CardioCardProps } from './hooks/useCardioCard'
import type { LiftCardProps } from './hooks/useLiftCard'
import type { useRestTimer } from './hooks/useRestTimer'
import type { BlockDraft, WorkoutDraft } from './types'

/**
 * What the workout page (ActiveWorkoutPage: the workout's logic and its dialogs) hands to the screen
 * that draws it: the new one (SpotlightScreen) or Classic (ClassicScreen), by `Look.workout`.
 */
export interface WorkoutScreenProps {
  draft: WorkoutDraft
  doneSets: number
  totalSets: number
  rest: ReturnType<typeof useRestTimer>
  /** What an exercise's card is given on either screen; the screen adds what carries it (`hold`, `folded`). */
  cardFor: (block: BlockDraft, idx: number) => BlockCardProps
  /** And what a lift's card needs besides. */
  liftFor: (block: BlockDraft) => Omit<LiftCardProps, keyof BlockCardProps>
  cardio: Omit<CardioCardProps, keyof BlockCardProps>
  /** A workout of nothing but stretches: its guided player, in place of the cards. */
  stretches: ReactNode
  onClose: () => void
  onAdd: () => void
  onFinish: () => void
  onCustomize: () => void
}
