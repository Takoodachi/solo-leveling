import { ChevronRight } from 'lucide-react'
import type { ResultGroup } from '../useSearch'
import type { SearchItem } from '../searchIndex'

interface Props {
  query: string
  groups: ResultGroup[]
  onPick: (item: SearchItem) => void
}

export default function SearchResults({ query, groups, onPick }: Props) {
  if (groups.length === 0) {
    return (
      <div className="flex animate-fade-in flex-col gap-1 py-6">
        <p className="font-semibold">Nothing found for “{query.trim()}”</p>
        <p className="text-sm text-muted-foreground">Try a page, a setting, an exercise, a food or a routine.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5" role="region" aria-label="Search results">
      {/* Each group drops in from under the field, one after the other; a group already there stays put while typing */}
      {groups.map((g, i) => (
        <section
          key={g.key}
          className="flex animate-in flex-col gap-2 duration-300 fade-in-0 slide-in-from-top-4 fill-mode-backwards"
          style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
        >
          <h2 className="font-semibold">{g.label}</h2>
          <div className="rows rounded-3xl bg-card">
            {g.items.map(item => (
              <button
                key={`${g.key}-${item.id}`}
                type="button"
                onClick={() => onPick(item)}
                className="press-row flex w-full items-center gap-4 py-3 text-left"
              >
                <item.Icon size={20} className="shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{item.title}</span>
                  {item.subtitle && <span className="block truncate text-sm text-muted-foreground">{item.subtitle}</span>}
                </span>
                <ChevronRight size={17} className="shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
