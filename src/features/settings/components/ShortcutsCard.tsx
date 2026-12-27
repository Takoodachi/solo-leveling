import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { NAV_CHOICES, NAV_ORDER } from '@/components/navTabs'
import { useNavTabs } from '@/hooks/useNavTabs'

/** Profile: the pages that aren't in the bottom bar, so none is ever out of reach (ranks and the leaderboard have lines of their own above these). */
export default function ShortcutsCard() {
  const inBar = new Set(useNavTabs().map(t => t.to))
  const pages = NAV_ORDER.filter(id => id !== 'profile' && id !== 'strength' && id !== 'leaderboard').map(id => NAV_CHOICES[id]).filter(p => !inBar.has(p.to))

  return pages.map(p => (
    <Link key={p.to} to={p.to} className="press-row -mx-2 flex min-h-12 items-center gap-3 rounded-xl px-2 font-semibold">
      <p.Icon size={22} className="shrink-0 text-primary" />
      <span className="min-w-0 flex-1 truncate">{p.label}</span>
      <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
    </Link>
  ))
}
