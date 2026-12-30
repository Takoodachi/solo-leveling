import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarCheck, Check, ChevronRight, Dumbbell, Flame, Pencil, Star } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useGamification, xpForLevel } from '@/features/gamification/store'
import { useAuthStore } from '@/features/auth/authStore'
import { clampPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useSettings } from '../hooks/useSettings'
import { useLook } from '../look'
import { frameTier, wornTitle } from '../flair'
import { useRanks } from '@/features/ranks/useRanks'
import { xpFill } from '@/features/gamification/xpFill'
import { useStartDate } from '@/features/gamification/startDate'
import AvatarPicker from './AvatarPicker'
import FlairSheet from './FlairSheet'
import WornTitle from './WornTitle'
import { useRise } from '@/hooks/useRise'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import CountUp from '@/components/CountUp'

export default function ProfileCard() {
  const { settings, updateSettings } = useSettings()
  const email = useAuthStore(s => s.session?.user.email)
  const { xp, level, currentStreak, longestStreak } = useGamification()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const name = settings?.displayName?.trim() || email?.split('@')[0] || ''
  useUnsavedChanges('profile-name', editing && draft.trim() !== (settings?.displayName ?? '').trim(), 'your name')
  const needed = xpForLevel(level)
  const rise = useRise('xp')
  const started = useStartDate()
  const look = useLook()
  const overall = useRanks()?.overall?.rating
  const [flairOpen, setFlairOpen] = useState(false)

  async function saveName() {
    await updateSettings({ displayName: draft.trim() || undefined })
    setEditing(false)
  }

  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center gap-4">
        <AvatarPicker name={name} src={settings?.avatar} size={72} frame={frameTier(look.frame)} />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form onSubmit={e => { e.preventDefault(); void saveName() }} className="flex items-center gap-2">
              <Input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Your name" autoFocus className="h-10" />
              <button type="submit" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-foreground text-background" aria-label="Save name">
                <Check size={18} />
              </button>
            </form>
          ) : (
            <button type="button" onClick={() => { setDraft(settings?.displayName ?? ''); setEditing(true) }} className="flex max-w-full items-center gap-2 text-left">
              <span className="truncate font-heading text-2xl font-bold">{name || 'Add your name'}</span>
              <Pencil size={15} className="shrink-0 text-muted-foreground" />
            </button>
          )}
          <button type="button" id="flair" onClick={() => setFlairOpen(true)} className="flex max-w-full items-center gap-1 rounded-lg py-1 text-left text-sm">
            {wornTitle(look) ? <WornTitle flair={{ ...look, overall }} /> : <span className="font-medium text-primary">Add a title and frame</span>}
            <ChevronRight size={14} className="shrink-0 text-muted-foreground" />
          </button>
          <p className="truncate text-sm text-muted-foreground">{email ?? 'Data stays on this device'}</p>
          {settings?.avatar && (
            <button type="button" onClick={() => void updateSettings({ avatar: undefined })} className="-my-1 py-1 text-xs text-muted-foreground hover:text-foreground">
              Remove photo
            </button>
          )}
        </div>
      </div>

      {started && (
        <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarCheck size={16} className="shrink-0 text-primary" />
          <span>Started leveling up since: <b className="font-semibold text-foreground">{format(parseISO(started), 'MMM d, yyyy')}</b></span>
        </p>
      )}
      {/* The date Analytics takes the training level from (Body & goals → Training since) */}
      <p className={cn('flex items-center gap-2 text-sm text-muted-foreground', started ? 'mt-2' : 'mt-4')}>
        <Dumbbell size={16} className="shrink-0 text-primary" />
        {settings?.trainingSince ? (
          <span>Started working out since: <b className="font-semibold text-foreground">{format(parseISO(settings.trainingSince), 'MMM d, yyyy')}</b></span>
        ) : (
          <span>Started working out since: add it under Body &amp; goals</span>
        )}
      </p>

      <div className="mt-5">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 font-semibold"><Star size={15} className="fill-amber-400 text-amber-500 dark:fill-amber-300 dark:text-amber-300" />Level {level}</span>
          <span className="text-xs text-muted-foreground tabular-nums"><CountUp value={xp} rise="xp" /> / {needed.toLocaleString()} XP</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
          <div ref={rise} className="bar-fill h-full rounded-full transition-[width] duration-700" style={xpFill(clampPercent(xp, needed))} />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-2xl bg-secondary py-3">
          <Flame size={18} className="mx-auto fill-primary text-primary" />
          <p className="mt-1 font-semibold">{currentStreak}</p>
          <p className="text-[0.6875rem] text-muted-foreground">Streak</p>
        </div>
        <div className="rounded-2xl bg-secondary py-3">
          <Flame size={18} className="mx-auto text-muted-foreground" />
          <p className="mt-1 font-semibold">{longestStreak}</p>
          <p className="text-[0.6875rem] text-muted-foreground">Best</p>
        </div>
      </div>
      <FlairSheet open={flairOpen} onOpenChange={setFlairOpen} name={name} avatar={settings?.avatar} overall={overall} />
    </section>
  )
}
