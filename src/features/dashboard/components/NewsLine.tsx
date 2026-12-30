import { useId, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronRight, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import Collapse from '@/components/Collapse'

interface Line {
  Icon: LucideIcon
  title: string
  detail: string
}

const ROW = 'press-row -mx-2 flex min-w-0 flex-1 items-center gap-3 rounded-2xl px-2 py-1.5 text-left'

function Face({ Icon, title, detail }: Line) {
  return (
    <>
      {/* The first line's icon is the bright one, whichever line that is today */}
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary group-first:bg-brand-gradient group-first:text-primary-foreground"><Icon size={18} /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.9375rem] font-semibold leading-tight">{title}</span>
        <span className="block truncate text-[0.8125rem] leading-snug tabular-nums text-muted-foreground">{detail}</span>
      </span>
    </>
  )
}

/** A line of Home's news that opens a screen; the X puts it away unopened. */
export function NewsLink({ to, replace, onOpen, onDismiss, ...line }: Line & { to: string; replace?: boolean; onOpen?: () => void; onDismiss: () => void }) {
  return (
    <li className="group flex items-center">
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
    <li className="group">
      <div className="flex">
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id} className={ROW}>
          <Face {...line} />
          <ChevronDown size={18} className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
        </button>
      </div>
      <Collapse open={open} id={id}>
        <div className="flex flex-col gap-3 pb-3 pt-1.5">{children}</div>
      </Collapse>
    </li>
  )
}
