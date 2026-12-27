import { useEffect, useRef } from 'react'
import { LayoutGrid } from 'lucide-react'
import type { RoutineCategory } from '@/types'
import { cn } from '@/lib/utils'
import { CATEGORIES, CATEGORY_META } from '../categories'

interface Props {
  value: RoutineCategory | null
  onChange: (value: RoutineCategory | null) => void
}

/** The kinds of routine as a row of chips; one narrows the lists under it. */
export default function CategoryChips({ value, onChange }: Props) {
  const picked = useRef<HTMLButtonElement>(null)
  // Opened on a category (Home's "stretch?" links to one), its chip comes into view: it can be past the screen's edge
  // (The row itself is scrolled: scrollIntoView moved the page sideways too, through an overflow-hidden parent)
  useEffect(() => {
    const chip = picked.current
    const row = chip?.parentElement
    if (!chip || !row) return
    const at = chip.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    row.scrollLeft += at.left - box.left - (box.width - at.width) / 2
  }, [])
  const items = [
    { key: null, label: 'All', Icon: LayoutGrid },
    ...CATEGORIES.map(c => ({ key: c, label: CATEGORY_META[c].label, Icon: CATEGORY_META[c].Icon })),
  ]
  return (
    <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-0.5">
      {items.map(({ key, label, Icon }) => {
        const active = value === key
        return (
          <button
            key={label}
            ref={active ? picked : undefined}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(key)}
            className={cn(
              'flex h-11 shrink-0 items-center gap-2 rounded-full pl-3.5 pr-4 text-sm font-semibold transition-colors',
              active ? 'picked' : 'bg-card',
            )}
          >
            <Icon size={18} className={active ? 'text-primary' : 'text-muted-foreground'} />
            {label}
          </button>
        )
      })}
    </div>
  )
}
