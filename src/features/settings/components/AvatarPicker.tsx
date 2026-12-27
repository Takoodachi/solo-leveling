import { useRef, useState, type ChangeEvent } from 'react'
import { Camera } from 'lucide-react'
import { toast } from 'sonner'
import Avatar from '@/components/Avatar'
import type { Tier } from '@/features/ranks/tiers'
import { avatarFromFile } from '../avatar'
import { updateSettings } from '../hooks/useSettings'

interface Props {
  name: string
  src?: string
  size?: number
  frame?: Tier
  /** Given the photo instead of it being saved to the profile (the first-run setup saves everything at the end). */
  onPick?: (avatar: string) => void
}

/** Tap the avatar to pick a photo; it's cropped square and shrunk before saving. */
export default function AvatarPicker({ name, src, size = 72, frame, onPick }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // picking the same file again still fires
    if (!file) return
    setBusy(true)
    try {
      const avatar = await avatarFromFile(file)
      if (onPick) return onPick(avatar)
      await updateSettings({ avatar })
      toast.success('Photo updated')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Couldn’t use that image')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative shrink-0">
      <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={src ? 'Change photo' : 'Add a photo'} className="block rounded-full">
        <Avatar name={name} src={src} size={size} frame={frame} className={busy ? 'opacity-60' : undefined} />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background ring-2 ring-background">
          <Camera size={14} />
        </span>
      </button>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={e => void onFile(e)} />
    </div>
  )
}
