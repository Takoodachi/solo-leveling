import type { SetMode } from '@/lib/workoutMath'

export type SetField = 'weight' | 'reps' | 'duration' | 'distanceKm'
export type SetRowMode = Exclude<SetMode, 'cardio'> // cardio is one entry, not set rows

/** Logger columns per set mode: [field, label, keyboard]. */
export const SET_COLUMNS: Record<SetRowMode, [SetField, string, 'decimal' | 'numeric'][]> = {
  load: [['weight', 'kg', 'decimal'], ['reps', 'reps', 'numeric']],
  time: [['duration', 'min', 'decimal']],
  stretch: [['duration', 'sec', 'numeric']],
}

/** Grid for header + rows: set #, previous, one cell per column, (a stretch's hold timer,) done. In px, so larger text (Settings → Theme) takes no room from Previous. */
export const SET_GRID: Record<SetRowMode, string> = {
  // Reps are two digits; the room goes to Previous, which reads "181.5×8" on a 360 px phone
  load: '24px minmax(0,1fr) 72px 56px 44px',
  time: '32px minmax(0,1fr) 152px 44px',
  stretch: '32px minmax(0,1fr) 80px 44px 44px',
}
