import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Vista from '@/components/Vista'
import { useCalm } from '@/hooks/useCalm'
import { useMorphLink } from '@/hooks/useMorphLink'
import type { Range } from '@/lib/terrain'
import { clamp, cn } from '@/lib/utils'
import RankBadge from '@/features/ranks/components/RankBadge'
import WornTitle from '@/features/settings/components/WornTitle'
import { profileLink, type Board, type Standing } from '../boards'
import Avatar from './Avatar'

const HEIGHT = 272
const BASE = 216
const GROUND = 56
const TOP = 88
const Z = 0.38
/** Second at the left, first in the middle, third at the right: where each stands, how high at most beside the first, and its colour. */
const PLACES = [
  { x: 0.5, most: 1, r: 0.27, color: '#f5c84c', photo: 60 },
  { x: 0.19, most: 0.76, r: 0.24, color: '#d3dae4', photo: 46 },
  { x: 0.81, most: 0.56, r: 0.24, color: '#e0a07a', photo: 46 },
]

interface Props {
  rows: Standing[]
  board: Board
  weekStart: string
  children: ReactNode
}

/** The top three on three peaks, lower the further they are behind the first, under the screen's own header (`children`). */
export default function Podium({ rows, board, weekStart, children }: Props) {
  const calm = useCalm()
  const morphLink = useMorphLink()
  const height = (i: number) => TOP * Math.min(PLACES[i].most, clamp((rows[i].score ?? 0) / (rows[0].score || 1), [0.3, 1]))
  const ranges = rows.map((_, i): Range => ({
    summits: [{ x: PLACES[i].x, h: height(i), r: PLACES[i].r, z: Z }],
    base: BASE,
    ground: GROUND,
    kind: 'bands',
    bands: [{ from: 0, color: PLACES[i].color }],
    won: TOP,
    cols: 46,
    rows: 24,
    rough: 0.14,
    seed: 9 + i,
  }))

  const person = (i: number) => {
    const { entry } = rows[i]
    const tier = board.tier?.(entry.snapshot)
    return (
      <Link to={profileLink(entry)} onClick={morphLink(profileLink(entry), `profile-avatar:${entry.userId}`)} className="press flex min-w-0 flex-col items-center text-center">
        <span className="relative">
          <Avatar name={entry.name} src={entry.snapshot.avatar} me={entry.me} size={PLACES[i].photo} flair={entry.snapshot} morph={`board-avatar:${entry.userId}`} />
          {tier && <RankBadge tier={tier} size={24} className="absolute -bottom-1 -right-2" />}
        </span>
        <span className="mt-0.5 w-full truncate font-semibold"><span className="sr-only">{i + 1}. </span>{entry.me ? 'You' : entry.name}</span>
        <WornTitle flair={entry.snapshot} className="w-full text-xs" />
        <span className="w-full truncate text-sm tabular-nums text-foreground/80">{board.value(entry.snapshot, weekStart)}</span>
      </Link>
    )
  }

  return (
    <Vista
      height={rows.length ? HEIGHT : 0}
      ranges={[...ranges].reverse()}
      fade={0.8}
      over={rows.map((r, i) => (
        <div key={r.entry.userId}>
          <div className="absolute w-[29%] -translate-x-1/2" style={{ left: `${PLACES[i].x * 100}%`, bottom: HEIGHT - (BASE + GROUND * Z - height(i)) + 6 }}>{person(i)}</div>
          <span aria-hidden="true" className="absolute -translate-x-1/2 font-heading text-lg font-bold text-white [text-shadow:0_1px_6px_rgb(0_0_0/.55)]" style={{ left: `${PLACES[i].x * 100}%`, top: BASE + GROUND * Z - height(i) + Math.min(20, height(i) * 0.4) }}>{i + 1}</span>
        </div>
      ))}
    >
      {children}
      {calm && rows.length > 0 && (
        <ol className="mt-3 grid grid-cols-3 items-end gap-2">
          {[1, 0, 2].map(i => <li key={i} className={cn(i === 0 && 'pb-3')}>{rows[i] && person(i)}</li>)}
        </ol>
      )}
    </Vista>
  )
}
