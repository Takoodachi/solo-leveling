import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { plural } from '@/lib/format'
import { NewsFold } from '@/features/dashboard/components/NewsLine'
import { liftPlateaus, plateauWhy, showsPlateaus, type LiftPlateau } from '../plateau'

const SEEN_KEY = 'solo:plateausSeen'
const keyOf = (p: LiftPlateau) => `${p.exerciseId}:${p.since}`

function readSeen(): string[] {
  try {
    const seen: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]')
    return Array.isArray(seen) ? seen : []
  } catch {
    return []
  }
}

function writeSeen(keys: string[]) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(keys))
  } catch {
    // it just shows again next time
  }
}

/** Home's news: the lifts that have plateaued and the weight to reset to, until they move again or it's dismissed (plateau.ts). */
export default function PlateauLine({ today }: { today: string }) {
  // null while the tips are off or training is paused: nothing shows, and nothing dismissed is forgotten
  const plateaus = useLiveQuery(async () => ((await showsPlateaus(today)) ? liftPlateaus() : null), [today])
  const [seen, setSeen] = useState(readSeen)
  // A dismissed plateau that's over (the lift moved) is forgotten, so the next one on that lift shows
  useEffect(() => {
    if (!plateaus) return
    const stored = readSeen()
    const kept = stored.filter(k => plateaus.some(p => keyOf(p) === k))
    if (kept.length < stored.length) writeSeen(kept)
  }, [plateaus])
  const shown = plateaus?.filter(p => !seen.includes(keyOf(p))) ?? []
  if (!plateaus || shown.length === 0) return null

  // Dismissed until the next plateau: every one on show now
  const dismiss = () => {
    const keys = plateaus.map(keyOf)
    writeSeen(keys)
    setSeen(keys)
  }

  return (
    <NewsFold Icon={RotateCcw} title={`${plural(shown.length, 'lift')} ${shown.length === 1 ? 'is' : 'are'} due a reset`} detail={shown.map(p => p.name).join(', ')}>
      <ul className="flex flex-col gap-2 rounded-2xl bg-secondary px-4 py-3">
        {shown.map(p => (
          <li key={p.exerciseId} className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{p.name}</span>
            <span className="shrink-0 tabular-nums text-muted-foreground">{p.from} → <span className="font-semibold text-foreground">{p.to} {p.unit}</span></span>
          </li>
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-muted-foreground">{plateauWhy(shown)}</p>
      <Button variant="secondary" onClick={dismiss}>Got it</Button>
    </NewsFold>
  )
}
