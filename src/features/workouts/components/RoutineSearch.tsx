import { useRef } from 'react'
import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useScrollFill } from '@/features/search/useScrollFill'

interface Props {
  query: string
  onQuery: (query: string) => void
}

/**
 * The search over My routines on Workouts (November 2026, at the owner's request): the same strip as
 * Settings' search, clear until the routines go up under it. It holds the top only while they go by
 * (it's sticky inside their section), under the compact title bar that has the top on this page.
 */
export default function RoutineSearch({ query, onQuery }: Props) {
  const strip = useRef<HTMLDivElement>(null)
  useScrollFill(strip)
  return (
    <div ref={strip} className="sticky top-[calc(env(safe-area-inset-top)+2.75rem)] z-20 -mx-5 -my-2 px-5 py-2">
      {/* Its fill: as much as the page has gone up under it (useScrollFill sets --fill) */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-background/90 opacity-[var(--fill,0)] backdrop-blur-xl" />
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={e => onQuery(e.target.value)}
          placeholder="Search my routines"
          aria-label="Search my routines"
          enterKeyHint="search"
          autoComplete="off"
          className="bg-card px-11 [&::-webkit-search-cancel-button]:hidden"
          onKeyDown={e => {
            if (e.key === 'Escape') onQuery('')
            if (e.key === 'Enter') e.currentTarget.blur() // the keyboard goes, the routines found show
          }}
        />
        {query && (
          <button
            type="button"
            onClick={() => onQuery('')}
            className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground"
            aria-label="Clear search"
          >
            <X size={18} />
          </button>
        )}
      </div>
    </div>
  )
}
