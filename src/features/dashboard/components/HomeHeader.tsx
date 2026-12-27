import { Link } from 'react-router-dom'
import { format, parseISO } from 'date-fns'
import { CalendarDays, Search } from 'lucide-react'
import Avatar from '@/components/Avatar'
import DatePicker from '@/components/DatePicker'
import { useNow } from '@/hooks/useNow'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { useLook } from '@/features/settings/look'
import { frameTier } from '@/features/settings/flair'
import { useAuthStore } from '@/features/auth/authStore'
import { toDateStr, weekDates } from '@/lib/date'
import { greetingFor } from '../greetings'

interface Props {
  /** The day on show, and picking another. */
  selected: string
  onPick: (day: string) => void
  /** Opens the search; left out when it's switched off in Settings. */
  onSearch?: () => void
}

/** The top of Home: the greeting, the day on show (tap it for another), search and your profile. */
export default function HomeHeader({ selected, onPick, onSearch }: Props) {
  const { settings } = useSettings()
  const email = useAuthStore(s => s.session?.user.email)
  const now = useNow()
  const name = settings?.displayName?.trim() || email?.split('@')[0] || ''
  const frame = frameTier(useLook(l => l.frame))
  const greeting = greetingFor(toDateStr(now), name.split(/\s+/)[0])


  return (
    <header className="flex items-start gap-2 pt-1.5">
      <div className="min-w-0 flex-1">
        <h1 className="line-clamp-3 text-balance text-2xl font-bold">
          {greeting.text}{greeting.emoji && <> <span aria-hidden="true">{greeting.emoji}</span></>}
        </h1>
        <DatePicker
          value={selected}
          onChange={onPick}
          max={weekDates(now)[6]}
          aria-label={`${format(parseISO(selected), 'EEEE d MMMM')}: pick another day`}
          className="-mb-3 -ml-2 -mt-2 flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-foreground/75"
        >
          {format(parseISO(selected), 'EEEE d MMMM')}
          <CalendarDays size={15} />
        </DatePicker>
      </div>
      {onSearch && (
        <button type="button" onClick={onSearch} aria-label="Search the app" className="press on-sky">
          <Search size={20} />
        </button>
      )}
      <Link to="/profile" aria-label="Profile" className="press shrink-0 rounded-full">
        <Avatar name={name} src={settings?.avatar} size={frame ? 36 : 44} frame={frame} className="shadow-none" />
      </Link>
    </header>
  )
}
