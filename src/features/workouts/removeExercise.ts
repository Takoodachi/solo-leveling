import { toast } from 'sonner'
import { useWorkoutStore } from './store'

/** Takes an exercise out of the workout. Its logged sets go with it and it's one stray tap away, so it can be taken back. */
export function removeExercise(blockIdx: number): void {
  const { draft, removeBlock, restoreBlock } = useWorkoutStore.getState()
  const removed = removeBlock(blockIdx)
  if (!draft || !removed) return
  toast(`Removed ${removed.exercise.name}`, {
    duration: 7000,
    action: { label: 'Undo', onClick: () => restoreBlock(removed, blockIdx, draft.startedAt) },
  })
}
