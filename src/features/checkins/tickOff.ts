import { toast } from 'sonner'
import { formatDisplayDate } from '@/lib/date'
import { homeWidgetDef } from '@/features/dashboard/homeWidgets'
import { tickCheckin, toggleCheckin, type Supplement } from './useCheckins'

/** Ticks a day's creatine or magnesium and says so, with an Undo. Tick only: a second time says it was already ticked. */
export async function tickOff(kind: Supplement, date: string, today: string): Promise<void> {
  const name = homeWidgetDef(kind)?.label ?? kind
  const when = date === today ? '' : ` for ${formatDisplayDate(date).replace('Yesterday', 'yesterday')}`
  if (await tickCheckin(kind, date)) toast.success(`${name} ticked off${when}`, { action: { label: 'Undo', onClick: () => void toggleCheckin(kind, date) } })
  else toast(`${name} was already ticked off${when}`)
}
