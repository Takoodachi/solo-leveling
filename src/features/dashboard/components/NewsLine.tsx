import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import Collapse from '@/components/Collapse'

interface Line {
  Icon: LucideIcon
  title: string
  /** A few characters more ("4 workouts"); it's left out where there's no room for it. */
  detail?: string
}

const ROW = 'press-row -ml-2 flex h-11 min-w-0 flex-1 items-center gap-3 rounded-xl pl-2 text-left'

function Face({ Icon, title, detail }: Line) {
  return (
    <>
      <Icon size={20} className="shrink-0 text-primary" />
      {/* One line high: a detail that doesn't fit beside the title wraps under it, out of sight */}
      <span className="flex h-6 min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3 overflow-hidden leading-6">
        <span className="max-w-full truncate font-semibold">{title}</span>
        {detail && <span className="text-sm leading-6 tabular-nums text-muted-foreground">{detail}</span>}
      </span>
    </>
  )
}

/** A line of Home's news that opens a screen; the X puts it away unopened. */
export function NewsLink({ to, replace, onOpen, onDismiss, ...line }: Line & { to: string; replace?: boolean; onOpen?: () => void; onDismiss: () => void }) {
  return (
    <li className="flex items-center">
      <Link to={to} replace={replace} onClick={onOpen} className={ROW}>
        <Face {...line} />
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </Link>
      <button type="button" onClick={onDismiss} className="-mr-3 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent" aria-label={`Dismiss: ${line.title}`}>
        <X size={18} />
      </button>
    </li>
  )
}

/** A line of Home's news that opens in place. */
export function NewsFold({ children, ...line }: Line & { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <li>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className={cn(ROW, 'w-[calc(100%+0.5rem)]')}>
        <Face {...line} />
        <ChevronDown size={18} className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      <Collapse open={open} id={id}>
        <div className="flex flex-col gap-3 pb-3 pt-1">{children}</div>
      </Collapse>
    </li>
  )
}
