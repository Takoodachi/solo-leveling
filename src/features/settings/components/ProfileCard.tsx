import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { Check, ChevronRight, Pencil } from 'lucide-react'
import Figure from '@/components/Figure'
import PageHeader from '@/components/PageHeader'
import { Input } from '@/components/ui/input'
import { useGamification, xpForLevel } from '@/features/gamification/store'
import { useAuthStore } from '@/features/auth/authStore'
import YearRange from '@/features/dashboard/components/YearRange'
import { YEAR_HEIGHT } from '@/features/dashboard/yearRange'
import { useYearRange } from '@/features/dashboard/hooks/useYearRange'
import { useCalm } from '@/hooks/useCalm'
import { useIsNavTab } from '@/hooks/useNavTabs'
import { useNow } from '@/hooks/useNow'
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
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import CountUp from '@/components/CountUp'

/** A day that says how long it's been: smaller than a number, since it's one to read. */
const Since = ({ label, day }: { label: string; day: string }) => (
  <p className="min-w-0">
    <span className="block text-sm font-medium text-muted-foreground">{label}</span>
    <span className={cn('block', day ? 'font-heading text-lg font-bold tabular-nums' : 'text-sm text-foreground/75')}>{day ? format(parseISO(day), 'MMM d, yyyy') : 'Add it under Body & goals'}</span>
  </p>
)

/** The top of Profile: photo, name and title in front of the year's range, then the level, the streak and since when. */
export default function ProfileCard() {
  const { settings, updateSettings } = useSettings()
  const isTab = useIsNavTab('/profile')
  const now = useNow()
  const year = useYearRange(now, YEAR_HEIGHT)
  const calm = useCalm()
  const email = useAuthStore(s => s.session?.user.email)
  const { xp, level, currentStreak, longestStreak } = useGamification()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  const name = settings?.displayName?.trim() || email?.split('@')[0] || ''
  useUnsavedChanges('profile-name', editing && draft.trim() !== (settings?.displayName ?? '').trim(), 'your name')
  const needed = xpForLevel(level)
  const percent = clampPercent(xp, needed)
  const started = useStartDate()
  const look = useLook()
  const overall = useRanks()?.overall?.rating
  const [flairOpen, setFlairOpen] = useState(false)

  async function saveName() {
    await updateSettings({ displayName: draft.trim() || undefined })
    setEditing(false)
  }

  return (
    <div>
      <YearRange now={now} year={year}>
        <PageHeader back={isTab ? undefined : '/home'} title="Profile" />
        <div className="mt-2 flex items-center gap-4">
          <AvatarPicker name={name} src={settings?.avatar} size={72} frame={frameTier(look.frame)} />
          <div className="min-w-0 flex-1">
            {editing ? (
              <form onSubmit={e => { e.preventDefault(); void saveName() }} className="flex items-center gap-2">
                <Input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Your name" autoFocus className="h-11" />
                <button type="submit" className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground text-background" aria-label="Save name">
                  <Check size={18} />
                </button>
              </form>
            ) : (
              <button type="button" onClick={() => { setDraft(settings?.displayName ?? ''); setEditing(true) }} className="flex max-w-full items-center gap-2 text-left">
                <span className="truncate font-heading text-lg font-bold">{name || 'Add your name'}</span>
                <Pencil size={15} className="shrink-0 text-foreground/75" />
              </button>
            )}
            <button type="button" id="flair" onClick={() => setFlairOpen(true)} className="flex max-w-full items-center gap-1 py-1 text-left">
              {wornTitle(look) ? <WornTitle flair={{ ...look, overall }} /> : <span className="font-medium text-primary">Add a title and frame</span>}
              <ChevronRight size={16} className="shrink-0 text-foreground/75" />
            </button>
            {!email && <p className="text-sm text-foreground/75">Data stays on this device</p>}
          </div>
        </div>
      </YearRange>

      {/* (on the range's foot) */}
      <div className={cn('relative grid grid-cols-2 gap-x-6 gap-y-5', calm ? 'mt-5' : '-mt-8')}>
        <Figure
          className="col-span-2"
          label="Level"
          value={level}
          of={<><CountUp value={xp} rise="xp" /> of {needed.toLocaleString()} XP</>}
          at={percent / 100}
          rise="xp"
          fill={xpFill(percent)}
        />
        <Figure label="Streak" value={currentStreak} of={currentStreak === 1 ? 'day' : 'days'} />
        <Figure label="Best streak" value={longestStreak} of={longestStreak === 1 ? 'day' : 'days'} />
        {started && <Since label="Started leveling up" day={started} />}
        {/* The date Analytics takes the training level from (Body & goals → Training since) */}
        {settings && <Since label="Started working out" day={settings.trainingSince ?? ''} />}
      </div>
      <FlairSheet open={flairOpen} onOpenChange={setFlairOpen} name={name} avatar={settings?.avatar} overall={overall} />
    </div>
  )
}
