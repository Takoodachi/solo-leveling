import { useState, type ReactNode } from 'react'
import { Check, Lock } from 'lucide-react'
import Avatar from '@/components/Avatar'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { achievementXp, describeAchievement, progressLabel } from '@/features/gamification/achievements'
import { useGamification } from '@/features/gamification/store'
import { useAchievementProgress } from '@/features/gamification/useAchievementProgress'
import { TIERS } from '@/features/ranks/tiers'
import { cn } from '@/lib/utils'
import { frameTier } from '../flair'
import { updateSettings } from '../hooks/useSettings'
import { updateLook, useLook } from '../look'
import { useUnits } from '../units'
import WornTitle from './WornTitle'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  name: string
  avatar?: string
  /** The overall strength rating, once there is one. */
  overall?: number
}

/** How many earned titles show before "Show all", and how many of the closest still to earn. */
const TITLES = 5
const CLOSEST = 2

interface TitleRowProps {
  icon: string
  title: string
  how: string
  worn?: boolean
  /** Not there for one still to earn. */
  onPick?: () => void
  children: ReactNode
}

function TitleRow({ icon, title, how, worn, onPick, children }: TitleRowProps) {
  const Row = onPick ? 'button' : 'div'
  return (
    <Row onClick={onPick} aria-pressed={onPick && worn} className={cn('flex min-h-14 w-full items-center gap-3 py-2 text-left', onPick ? 'press-row' : 'opacity-50')}>
      <span className="w-7 shrink-0 text-center text-lg" aria-hidden="true">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold leading-tight">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{how}</span>
      </span>
      {children}
    </Row>
  )
}

/** The titles earned, the hardest first, and the closest ones still to earn. */
function Titles() {
  const worn = useLook(l => l.title)
  const unit = useUnits(u => u.weight)
  const { allAchievements } = useGamification()
  const [all, setAll] = useState(false)
  const earned = allAchievements.filter(a => a.unlocked).sort((a, b) => achievementXp(b) - achievementXp(a) || (b.unlockedAt ?? 0) - (a.unlockedAt ?? 0))
  const locked = allAchievements.filter(a => !a.unlocked)
  const progress = useAchievementProgress(locked.map(a => a.key))
  const along = (a: (typeof locked)[number]) => (progress?.[a.key] ?? 0) / a.target
  const closest = progress ? [...locked].sort((a, b) => along(b) - along(a)).slice(0, CLOSEST) : []

  return (
    <div className="rows -mx-5">
      {earned.filter((a, i) => all || i < TITLES || a.key === worn).map(a => (
        <TitleRow key={a.key} icon={a.icon} title={a.title} how={describeAchievement(a, unit)} worn={a.key === worn} onPick={() => void updateLook({ title: a.key === worn ? undefined : a.key })}>
          <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full', a.key === worn ? 'bg-primary text-primary-foreground' : 'ring-2 ring-inset ring-foreground/20')}>
            {a.key === worn && <Check size={14} strokeWidth={3.5} />}
          </span>
        </TitleRow>
      ))}
      {earned.length > TITLES && !all && (
        <button type="button" onClick={() => setAll(true)} className="press-row h-12 w-full text-left font-semibold text-primary">Show all {earned.length} you’ve earned</button>
      )}
      {closest.map(a => (
        <TitleRow key={a.key} icon={a.icon} title={a.title} how={progressLabel(a, progress?.[a.key] ?? 0, unit)}><Lock size={16} className="shrink-0 text-muted-foreground" /></TitleRow>
      ))}
    </div>
  )
}

/** The rank's frames so far, and the next one to reach. */
function Frames({ name, avatar, overall }: Pick<Props, 'name' | 'avatar' | 'overall'>) {
  const worn = useLook(l => l.frame)
  if (overall == null) return <p className="text-sm text-muted-foreground">Frames come with your strength rank. Log lifts for three muscle groups to get one.</p>
  const reached = TIERS.filter(t => overall >= t.min)
  return (
    <div className="grid grid-cols-3 gap-2">
      {TIERS.slice(0, reached.length + 1).map((t, i) => {
        const open = i < reached.length
        return (
          <button
            key={t.key}
            type="button"
            disabled={!open}
            aria-pressed={t.key === worn}
            onClick={() => void updateLook({ frame: t.key === worn ? undefined : t.key })}
            className={cn('press flex flex-col items-center gap-2 rounded-2xl py-4 text-sm font-semibold', t.key === worn && 'picked', !open && 'opacity-40')}
          >
            <Avatar name={name} src={avatar} size={48} frame={t} />
            <span className="flex items-center gap-1">{!open && <Lock size={12} />}{t.name}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Profile: the title worn under your name and the frame around your photo, on this device and on the leaderboard. */
export default function FlairSheet({ open, onOpenChange, name, avatar, overall }: Props) {
  const look = useLook()
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto">
        <SheetHeader className="items-center text-center">
          <Avatar name={name} src={avatar} size={72} frame={frameTier(look.frame)} />
          <SheetTitle>{name || 'You'}</SheetTitle>
          <WornTitle flair={{ ...look, overall }} className="-mt-1.5" />
          <SheetDescription>Friends see both on the leaderboard. Tap what you’re wearing to take it off.</SheetDescription>
          {avatar && <button type="button" onClick={() => void updateSettings({ avatar: undefined })} className="-my-1.5 h-11 px-3 text-sm font-semibold text-primary">Remove your photo</button>}
        </SheetHeader>
        <h3 className="mb-2 mt-4 text-lg font-bold">Your frame</h3>
        <Frames name={name} avatar={avatar} overall={overall} />
        <h3 className="mb-1 mt-6 text-lg font-bold">Your title</h3>
        <Titles />
      </SheetContent>
    </Sheet>
  )
}
