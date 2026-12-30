import { useState } from 'react'
import { Check, ChevronDown, MapPin } from 'lucide-react'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { db } from '@/db'
import { cn } from '@/lib/utils'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { useWorkoutStore } from '../store'
import type { BlockHistory } from '../types'
import { gymKey, gymName, gymsOf, rankedGym, splitsByGym } from '../gyms'
import { blockHistory, lastSessionSets } from '../hooks/useWorkoutHistory'

/** The gym the workout is at, in the logger's subtitle, with two gyms or more (gyms.ts). A tap changes it. `plain`: without the pill's fill. */
export default function GymPill({ plain = false }: { plain?: boolean }) {
  const { settings } = useSettings()
  const draft = useWorkoutStore(s => s.draft)
  const [open, setOpen] = useState(false)
  const gyms = gymsOf(settings)
  if (!draft || gyms.length < 2) return null
  const current = gymKey(draft)
  const ranked = rankedGym(gyms)

  async function pick(gym: string) {
    setOpen(false)
    const d = useWorkoutStore.getState().draft
    if (!d || gym === gymKey(d)) return
    // Only machines read differently from one gym to another: the rest keep their history
    const lifts = [...new Set(d.blocks.filter(b => splitsByGym(b.exercise)).map(b => b.exercise.uuid))]
    // Correcting a past workout: the "Previous" column is the session before it, at that gym
    const editedAt = d.editing ? (await db.workouts.get(d.editing.workoutId))?.createdAt : undefined
    const histories = await Promise.all(lifts.map(async (id): Promise<[string, BlockHistory]> =>
      [id, d.editing ? { lastSets: await lastSessionSets(id, editedAt, gym) } : await blockHistory(id, gym)]))
    useWorkoutStore.getState().setGym(gym, new Map(histories))
  }

  return (
    <>
      <span aria-hidden>·</span>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn('relative flex min-w-0 items-center gap-0.5 rounded-full font-medium text-foreground after:absolute after:-inset-x-1 after:-inset-y-3', !plain && 'bg-secondary px-2 py-0.5')}
        aria-label={`Gym: ${gymName(gyms, current)}. Change gym`}
      >
        <MapPin size={11} className="shrink-0 text-primary" />
        <span className="max-w-[7rem] truncate">{gymName(gyms, current)}</span>
        <ChevronDown size={11} className="shrink-0" />
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto px-4">
          <SheetHeader className="text-left">
            <SheetTitle className="text-xl">Which gym?</SheetTitle>
            <SheetDescription>
              Machines and cables keep their own weights at each gym, so their numbers come from your last session there. Free weights are the same everywhere.
            </SheetDescription>
          </SheetHeader>
          <div className="flex flex-col gap-1 pb-safe pt-3">
            {gyms.map(g => (
              <button
                key={g.id}
                type="button"
                onClick={() => void pick(g.id)}
                className={cn('flex min-h-12 items-center justify-between gap-3 rounded-2xl px-4 text-left transition-colors hover:bg-accent', g.id === current && 'bg-accent')}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium">{g.name}</span>
                  {g.id === ranked && <span className="block text-xs text-muted-foreground">Its machines count for ranks</span>}
                </span>
                {g.id === current && <Check size={18} className="shrink-0 text-primary" />}
              </button>
            ))}
            <p className="px-4 pt-2 text-xs text-muted-foreground">Add, rename or remove gyms in Settings → Workouts.</p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
