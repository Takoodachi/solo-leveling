import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { ChevronDown, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import Collapse from '@/components/Collapse'

interface Props {
  /** The anchor search results link to (`/settings#theme`, or a row inside: `#extras--haptics`); arriving on it opens the section. */
  id: string
  title: string
  /** What's set right now, shown while it's closed ("Ember", "2 on"). */
  summary?: string
  Icon: LucideIcon
  children: ReactNode
}

/** Sections left open stay open while the app runs, so coming back to Settings looks the same. */
const opened = new Set<string>()

/** One row of a list of settings (`.rows`): tap it to show what's inside, tap again to put it away. */
export default function SettingsSection({ id, title, summary, Icon, children }: Props) {
  const { hash } = useLocation()
  const linked = (h: string) => h === `#${id}` || h.startsWith(`#${id}--`)
  const [open, setOpen] = useState(() => opened.has(id) || linked(hash))
  // A search on this page lands on it while it's on screen: open it then too
  const [lastHash, setLastHash] = useState(hash)
  if (hash !== lastHash) {
    setLastHash(hash)
    if (linked(hash)) setOpen(true)
  }

  function toggle() {
    if (open) opened.delete(id)
    else opened.add(id)
    setOpen(!open)
  }

  return (
    <section id={id}>
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls={`${id}-panel`} className="press-row -mx-5 flex min-h-16 w-[calc(100%+2.5rem)] items-center gap-4 px-5 py-2.5 text-left">
        <Icon size={22} className="shrink-0 text-primary" />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          {summary && <span className="block truncate text-sm text-muted-foreground">{summary}</span>}
        </span>
        <ChevronDown size={20} className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      <Collapse open={open} id={`${id}-panel`}>
        <div className="flex flex-col gap-7 pb-6 pt-2">{children}</div>
      </Collapse>
    </section>
  )
}
