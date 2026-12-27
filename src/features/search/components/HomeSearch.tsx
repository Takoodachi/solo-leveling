import { useRef, useState, type Ref } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, X } from 'lucide-react'
import type { Exercise } from '@/types'
import { useNow } from '@/hooks/useNow'
import { toDateStr } from '@/lib/date'
import LogStepsSheet from '@/features/dashboard/components/LogStepsSheet'
import WaterSheet from '@/features/checkins/components/WaterSheet'
import ExerciseInfoSheet from '@/features/workouts/components/ExerciseInfoSheet'
import { useSearch } from '../useSearch'
import type { SearchItem } from '../searchIndex'
import SearchResults from './SearchResults'
import { useScrollFill } from '../useScrollFill'
import { useCloseOnBack } from '@/hooks/useAndroidBack'

interface Props {
  /** While open, the search takes Home's place. */
  open: boolean
  onClose: () => void
  onCustomize: () => void
  /** The field, so the tap that opens the search can put the cursor in it (an iPhone's keyboard only comes up from inside a tap). */
  field: Ref<HTMLInputElement>
}

/** Search for anything in the app, opened from Home's header. What a result opens in place stays here, so it outlives the search. */
export default function HomeSearch({ open, onClose, onCustomize, field }: Props) {
  const [sheet, setSheet] = useState<'steps' | 'water' | null>(null)
  const [info, setInfo] = useState<Exercise | null>(null)
  const today = toDateStr(useNow())

  function act(item: SearchItem) {
    if (item.exercise) setInfo(item.exercise)
    else if (item.action === 'log-steps') setSheet('steps')
    else if (item.action === 'log-water') setSheet('water')
    else if (item.action === 'customize-home') onCustomize()
  }

  return (
    <>
      {open && <Finder field={field} onClose={onClose} onAct={act} />}
      <LogStepsSheet open={sheet === 'steps'} onOpenChange={o => setSheet(o ? 'steps' : null)} />
      <WaterSheet open={sheet === 'water'} onOpenChange={o => setSheet(o ? 'water' : null)} date={today} today={today} />
      <ExerciseInfoSheet exercise={info} onClose={() => setInfo(null)} />
    </>
  )
}

function Finder({ field, onClose, onAct }: { field: Ref<HTMLInputElement>; onClose: () => void; onAct: (item: SearchItem) => void }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const groups = useSearch(query, true)
  const stripRef = useRef<HTMLDivElement>(null)
  // Only a bar once the page is scrolling under it; before that it's a field on the page
  useScrollFill(stripRef)
  // Android's Back leaves the search before it leaves Home
  useCloseOnBack(true, onClose)

  function pick(item: SearchItem) {
    // (Home stays up for its own addresses, so its search has to go)
    if (!item.to || item.to.startsWith('/home')) onClose()
    if (item.to) navigate(item.to)
    else onAct(item)
  }

  return (
    <div className="flex animate-fade-in flex-col gap-4">
      <div ref={stripRef} className="sticky top-[env(safe-area-inset-top)] z-30 -mx-5 px-5 py-2">
        {/* Its fill: as much as the page has gone up under it (useScrollFill sets --fill) */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-background/90 opacity-[var(--fill,0)] backdrop-blur-xl" />
        <div className="flex items-center">
          {/* rounded-3xl on a field this tall is a pill, and it makes the field a card to the card styles (index.css) */}
          <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-3xl bg-card px-4 focus-within:ring-2 focus-within:ring-primary">
            <Search size={18} className="shrink-0 text-muted-foreground" />
            <input
              ref={field}
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') onClose()
                const first = groups[0]?.items[0]
                if (e.key === 'Enter' && query.trim() && first) pick(first)
              }}
              placeholder="Search workouts, foods, settings…"
              aria-label="Search the app"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                onClick={e => {
                  setQuery('')
                  e.currentTarget.closest('label')?.querySelector('input')?.focus()
                }}
                aria-label="Clear search"
                className="-mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
              >
                <X size={16} />
              </button>
            )}
          </label>
          <button type="button" onClick={onClose} className="press -mr-2 h-12 shrink-0 pl-3 pr-2 font-semibold text-primary">Cancel</button>
        </div>
      </div>
      <SearchResults query={query} groups={groups} onPick={pick} />
    </div>
  )
}
