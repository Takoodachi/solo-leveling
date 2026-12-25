import { cn } from '@/lib/utils'
import { initials, safeAvatar } from '@/features/settings/avatar'
import { wornFrame, type Flair } from '@/features/settings/flair'
import RankFrame from '@/features/ranks/components/RankFrame'

interface Props {
  name: string
  /** The friend's profile photo from their snapshot (checked before drawing). */
  src?: string
  me?: boolean
  size?: number
  /** Their snapshot, for the frame they wear. */
  flair: Flair
  /** Marks it as one end of a morph (lib/morph.ts). */
  morph?: string
}

/** A friend's photo, else their initials, in the frame they wear; your own without one is ringed in the accent colour. Takes a quarter more than `size`, frame or not. */
export default function Avatar({ name, src, me = false, size = 40, flair, morph }: Props) {
  const photo = safeAvatar(src)
  const frame = wornFrame(flair)
  const classes = cn('flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold', me && !frame && 'ring-2 ring-primary')
  return (
    <RankFrame tier={frame} size={size} morph={morph}>
      {photo
        ? <img src={photo} alt="" className={cn(classes, 'object-cover')} style={{ width: size, height: size }} />
        : <span className={classes} style={{ width: size, height: size, fontSize: size * 0.36 }} aria-hidden="true">{initials(name)}</span>}
    </RankFrame>
  )
}
