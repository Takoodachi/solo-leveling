import { UserRound } from 'lucide-react'
import { cn } from '@/lib/utils'
import { initials, safeAvatar } from '@/features/settings/avatar'
import RankFrame from '@/features/ranks/components/RankFrame'
import type { Tier } from '@/features/ranks/tiers'

interface Props {
  name: string
  /** Profile photo (data URL); initials when absent. */
  src?: string
  size?: number
  /** The rank worn around it, which takes a quarter more than `size`. */
  frame?: Tier
  className?: string
}

export default function Avatar({ name, src, size = 56, frame, className }: Props) {
  const photo = safeAvatar(src)
  if (frame) return <RankFrame tier={frame} size={size}><Avatar name={name} src={src} size={size} className={className} /></RankFrame>
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        className={cn('shrink-0 rounded-full object-cover shadow-lg shadow-primary/20', className)}
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className={cn('bg-brand-gradient flex shrink-0 items-center justify-center rounded-full font-heading font-bold text-primary-foreground shadow-lg shadow-primary/20', className)}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden="true"
    >
      {name.trim() ? initials(name) : <UserRound size={size * 0.45} strokeWidth={2.2} />}
    </div>
  )
}
