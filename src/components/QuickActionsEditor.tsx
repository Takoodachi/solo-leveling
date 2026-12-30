import { useState } from 'react'
import { GripVertical } from 'lucide-react'
import type { QuickActionId } from '@/types'
import { cn, moved } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { useHoldToMove } from '@/features/workouts/hooks/useHoldToMove'
import { updateLook, useLook } from '@/features/settings/look'
import { QUICK_ACTIONS, allQuickActions, quickActionsFrom } from './quickActions'

/** What the + button offers and in what order: drag a row by its grip, switch off what isn't used. In the + sheet itself and in Settings → Bottom bar. */
export default function QuickActionsEditor() {
  const chosen = quickActionsFrom(useLook(l => l.add))
  // Kept as it opened: a row switched off stays where it is until the list is opened again
  const [order, setOrder] = useState(() => allQuickActions(chosen))

  const save = (ids: QuickActionId[], on: QuickActionId[]) => void updateLook({ add: ids.filter(id => on.includes(id)) })
  const toggle = (id: QuickActionId, on: boolean) => save(order, on ? [...chosen, id] : chosen.filter(x => x !== id))
  const { attach, handle, style, from } = useHoldToMove((a, b) => {
    const next = moved(order, a, b)
    setOrder(next)
    save(next, chosen)
  })

  return (
    <ul ref={attach} className="relative flex flex-col gap-2">
      {order.map((id, i) => {
        const { label, Icon } = QUICK_ACTIONS[id]
        const on = chosen.includes(id)
        return (
          <li key={id} style={style(i)} className={cn('flex h-14 items-center gap-3 rounded-2xl bg-secondary pr-3', from === i && 'shadow-xl ring-2 ring-primary')}>
            <button type="button" data-grip {...handle(i, true)} aria-label={`Move ${label} (Alt and the arrow keys)`} className="flex h-full w-10 shrink-0 cursor-grab touch-none items-center justify-center text-muted-foreground active:cursor-grabbing">
              <GripVertical size={18} />
            </button>
            <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', on ? 'bg-primary/15 text-primary' : 'bg-foreground/[0.06] text-muted-foreground')}><Icon size={18} /></span>
            <span className={cn('min-w-0 flex-1 truncate font-semibold', !on && 'text-muted-foreground')}>{label}</span>
            <Switch checked={on} onCheckedChange={v => toggle(id, v)} aria-label={`${label} on the + button`} />
          </li>
        )
      })}
    </ul>
  )
}
