import { Link } from 'react-router-dom'
import RankBadge from '@/features/ranks/components/RankBadge'
import WornTitle from '@/features/settings/components/WornTitle'
import { profileLink, type Board, type Standing } from '../boards'
import Avatar from './Avatar'
import { useMorphLink } from '@/hooks/useMorphLink'

interface Props {
  rows: Standing[]
  /** How many are ahead of them, on the podium. */
  after: number
  board: Board
  weekStart: string
}

/** Everyone who isn't on the podium. */
export default function Standings({ rows, after, board, weekStart }: Props) {
  const morphLink = useMorphLink()
  return (
    <ul className="rows rounded-3xl bg-card">
      {rows.map(({ entry, score }, i) => {
        const tier = board.tier?.(entry.snapshot)
        return (
          <li key={entry.userId}>
            <Link to={profileLink(entry)} onClick={morphLink(profileLink(entry), `profile-avatar:${entry.userId}`)} className="press flex items-center gap-3 py-2.5">
              <span className="w-4 shrink-0 font-heading font-bold tabular-nums text-muted-foreground">{score != null ? after + i + 1 : '–'}</span>
              <Avatar name={entry.name} src={entry.snapshot.avatar} me={entry.me} size={36} flair={entry.snapshot} morph={`board-avatar:${entry.userId}`} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{entry.me ? `${entry.name} (you)` : entry.name}</span>
                <WornTitle flair={entry.snapshot} className="text-sm" />
                <span className="block text-balance text-sm text-muted-foreground">{board.detail(entry.snapshot, weekStart)}</span>
              </span>
              {tier && <RankBadge tier={tier} size={28} />}
              <span className="shrink-0 text-sm font-semibold tabular-nums">{board.value(entry.snapshot, weekStart)}</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
