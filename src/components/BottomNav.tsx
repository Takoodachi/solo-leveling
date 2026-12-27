import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNavTabs } from '@/hooks/useNavTabs'
import type { NavTab } from './navTabs'
import { Here } from './Tabs'
import QuickAddSheet from './QuickAddSheet'

function Tab({ to, label, Icon }: NavTab) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        cn(
          'relative flex h-full flex-col items-center justify-center gap-1 transition-[color,transform] active:scale-90',
          isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground/80',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon size={23} strokeWidth={isActive ? 2.3 : 1.8} />
          {/* px: five across a small phone, whatever the text size */}
          <span className="whitespace-nowrap text-[12px] font-semibold leading-none">{label}</span>
        </>
      )}
    </NavLink>
  )
}

export default function BottomNav() {
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  // Home, chosen, (+), chosen, Settings (the middle two are picked in Settings)
  const tabs = useNavTabs()
  const { pathname } = useLocation()
  const open = tabs.findIndex(t => pathname.startsWith(t.to))
  // The + takes the middle of the five columns
  const column = open < 2 ? open : open + 1

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 bg-background/85 pb-safe backdrop-blur-xl">
        <div className="relative mx-auto grid h-16 max-w-md grid-cols-5 items-center px-2">
          {/* One marker for the whole bar, so it slides from tab to tab (hidden on a screen that isn't one of them) */}
          <span
            aria-hidden="true"
            className={cn('pointer-events-none absolute left-2 top-0.5 flex w-[calc((100%-1rem)/5)] justify-center transition-[transform,opacity] duration-300 ease-out', open < 0 && 'opacity-0')}
            style={{ transform: `translateX(${Math.max(column, 0) * 100}%)` }}
          >
            <Here />
          </span>
          <Tab {...tabs[0]} />
          <Tab {...tabs[1]} />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickAddOpen(true)}
              aria-label="Quick add"
              className="summit flex h-[60px] w-14 -translate-y-2.5 items-center justify-center bg-foreground pt-2 text-background transition-[transform,background-color] active:scale-95 focus-visible:bg-primary focus-visible:outline-none"
            >
              <Plus size={28} strokeWidth={2.2} />
            </button>
          </div>
          <Tab {...tabs[2]} />
          <Tab {...tabs[3]} />
        </div>
      </nav>
      <QuickAddSheet open={quickAddOpen} onOpenChange={setQuickAddOpen} />
    </>
  )
}
