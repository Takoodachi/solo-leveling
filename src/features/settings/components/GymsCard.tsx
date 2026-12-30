import { useState, type FormEvent } from 'react'
import { ChevronRight, MapPin, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import type { Gym } from '@/types'
import { FIRST_GYM, addGym, gymName, gymsOf, rankGym, rankedGym, removeGym, renameGym, shownGyms } from '@/features/workouts/gyms'
import { changeSettings, useSettings } from '../hooks/useSettings'

/** Settings → Workouts → Gyms: where you train, each keeping its own weights for machines (workouts/gyms.ts). */
export default function GymsCard() {
  const { settings } = useSettings()
  const gyms = gymsOf(settings)
  const shown = shownGyms(gyms)
  const ranked = rankedGym(gyms)
  // The gym being changed; a new one starts with an empty name field. Opens once the list has it.
  const [open, setOpen] = useState<{ id: string; fresh?: boolean } | null>(null)
  const editing = open ? shown.find(g => g.id === open.id) : undefined

  async function add() {
    const id = crypto.randomUUID()
    await changeSettings(current => ({ gyms: addGym(gymsOf(current), id) }))
    setOpen({ id, fresh: true }) // straight to naming it
  }

  return (
    <div id="workouts--gyms" className="flex flex-col gap-3 rounded-3xl bg-card p-4">
      <div>
        <p className="font-medium">Gyms</p>
        <p className="text-xs text-muted-foreground">
          The same machine reads differently from gym to gym, so machines and cables keep their own weights at each, and one gym’s count for ranks. Free weights are the same everywhere.
        </p>
      </div>
      <div className="flex flex-col">
        {shown.map(g => (
          <button key={g.id} type="button" onClick={() => setOpen({ id: g.id })} className="press-row -mx-2 flex min-h-12 items-center gap-3 rounded-2xl px-2 text-left">
            <MapPin size={16} className="shrink-0 text-primary" />
            <span className="min-w-0 flex-1 truncate">{g.name}</span>
            {shown.length > 1 && g.id === ranked && <span className="shrink-0 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">Counts for ranks</span>}
            <ChevronRight size={16} className="shrink-0 text-muted-foreground" />
          </button>
        ))}
      </div>
      <Button type="button" variant="secondary" className="gap-2" onClick={() => void add()}>
        <Plus size={16} />
        Add a gym
      </Button>
      <Dialog open={!!editing} onOpenChange={o => !o && setOpen(null)}>
        <DialogContent className="max-w-sm">
          {/* Keyed so the field starts afresh for each gym */}
          {editing && <GymForm key={editing.id} gym={editing} fresh={!!open?.fresh} gyms={gyms} ranked={editing.id === ranked} onClose={() => setOpen(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

interface FormProps {
  gym: Gym
  /** Just added: the name field starts empty, its name the placeholder. */
  fresh: boolean
  gyms: Gym[]
  /** Its machines are the ones that count for ranks. */
  ranked: boolean
  onClose: () => void
}

/** Rename a gym, count its machines for ranks, or take it off the list (never the first). */
function GymForm({ gym, fresh, gyms, ranked, onClose }: FormProps) {
  const [name, setName] = useState(fresh ? '' : gym.name)
  const [ranks, setRanks] = useState(ranked)
  const several = shownGyms(gyms).length > 1

  async function save(e: FormEvent) {
    e.preventDefault()
    await changeSettings(current => {
      const named = renameGym(gymsOf(current), gym.id, name)
      return { gyms: ranks && !ranked ? rankGym(named, gym.id) : named }
    })
    onClose()
  }

  async function remove() {
    const before = gyms
    await changeSettings(current => ({ gyms: removeGym(gymsOf(current), gym.id) }))
    onClose()
    toast(`Removed “${gym.name}”`, {
      description: 'Its workouts stay in your history.',
      action: { label: 'Undo', onClick: () => void changeSettings(() => ({ gyms: before })) },
    })
  }

  return (
    <form onSubmit={e => void save(e)} className="flex flex-col gap-4">
      <DialogHeader className="text-left">
        <DialogTitle>{fresh ? 'New gym' : gym.name}</DialogTitle>
        <DialogDescription>
          {fresh
            ? 'Its machines start with no history here: the first time, the tip shows what you did at your other gym.'
            : gym.id === FIRST_GYM ? 'Your workouts from before you added gyms were here.' : 'Machines and cables keep their own weights here.'}
        </DialogDescription>
      </DialogHeader>
      <Input value={name} onChange={e => setName(e.target.value)} placeholder={gym.name} maxLength={40} enterKeyHint="done" aria-label="Gym name" />
      {several && (
        <label className="flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Its machines count for ranks</span>
            <span className="block text-xs text-muted-foreground">
              {ranked ? 'To rank another gym’s machines, turn this on there.' : `Instead of ${gymName(gyms, rankedGym(gyms))}’s. Your machine ranks are worked out again from this gym’s sets.`}
            </span>
          </span>
          <Switch checked={ranks} disabled={ranked} onCheckedChange={setRanks} aria-label="Its machines count for ranks" />
        </label>
      )}
      <div className="flex gap-2">
        {gym.id !== FIRST_GYM
          ? <Button type="button" variant="secondary" className="flex-1 text-destructive" onClick={() => void remove()}>Remove</Button>
          : <Button type="button" variant="secondary" className="flex-1" onClick={onClose}>Cancel</Button>}
        <Button type="submit" className="flex-1">Save</Button>
      </div>
    </form>
  )
}
