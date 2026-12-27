import { useLiveQuery } from 'dexie-react-hooks'
import Terrain from '@/components/Terrain'
import { useCalm } from '@/hooks/useCalm'
import type { RoutineExercise } from '@/types'
import { rowOfPeaks, routinePeaks } from '../routineRange'

/** A routine's peaks along the foot of its card. */
export default function RoutineRange({ exercises, height = 78, className }: { exercises: RoutineExercise[]; height?: number; className?: string }) {
  const calm = useCalm()
  const key = JSON.stringify(exercises.map(e => [e.exerciseId, e.sets, e.reps]))
  const peaks = useLiveQuery(() => routinePeaks(exercises), [key])
  if (calm || exercises.length === 0) return null
  // (its room is there from the start)
  if (peaks?.length !== exercises.length) return <div style={{ height }} className={className} />
  return <Terrain ranges={[rowOfPeaks(exercises, peaks, height)]} height={height} className={className} />
}
