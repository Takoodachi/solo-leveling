import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  title: string
  subtitle: string
  onAdd: () => void
  icon?: ReactNode
  /** A sibling control (e.g. delete); a button can't sit inside the row's button. */
  action?: ReactNode
  className?: string
}

/** Something to log in one tap: a title, what's in it, and a +. */
export default function MealOptionRow({ title, subtitle, onAdd, icon, action, className }: Props) {
  return (
    <div className={cn('flex items-center', className)}>
      <button type="button" onClick={onAdd} className="press flex min-h-14 min-w-0 flex-1 items-center gap-3 text-left">
        {icon}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{title}</span>
          <span className="block truncate text-sm text-muted-foreground">{subtitle}</span>
        </span>
        <span className="-mr-3 flex size-11 shrink-0 items-center justify-center text-primary"><Plus size={20} strokeWidth={2.5} /></span>
      </button>
      {action}
    </div>
  )
}
