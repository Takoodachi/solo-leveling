import { useCallback, useState } from 'react'
import { formatDistance } from 'date-fns'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/authStore'
import { useNow } from '@/hooks/useNow'
import { useRefreshOnReturn } from '@/hooks/useRefreshOnReturn'
import { copy, isCurrent, keyInfo, makeKey, savedKey, type KeyInfo } from '../shortcutKey'
import ShortcutGuide from './ShortcutGuide'

/**
 * Settings (iPhone or iPad, signed in): the key the Shortcuts app sends steps, water, creatine and
 * magnesium with, and how to build the shortcuts. The server side is shortcut_log (supabase/migrations).
 */
export default function AppleHealthCard() {
  const userId = useAuthStore(s => s.userId)
  const online = useAuthStore(s => !!s.session)
  const [saved, setSaved] = useState(() => (userId ? savedKey(userId) : null))
  const [info, setInfo] = useState<KeyInfo | null | undefined>(undefined) // undefined: not known (yet)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const now = useNow()

  // Coming back from the Shortcuts app after a try, "last used" has moved on
  const refresh = useCallback(() => { if (online) keyInfo().then(setInfo, () => setInfo(undefined)) }, [online])
  useRefreshOnReturn(refresh)

  if (!userId) return null
  // A newer key made on another device replaced this one: copying it again would only fail
  const key = saved && isCurrent(saved, info) ? saved.key : null
  const elsewhere = !key && !!info
  const used = info?.lastUsedAt
    ? `Last used ${new Date(info.lastUsedAt).getTime() >= now.getTime() - 60_000 ? 'just now' : formatDistance(new Date(info.lastUsedAt), now, { addSuffix: true })}`
    : info ? 'Not used yet' : null

  const make = async () => {
    setBusy(true)
    try {
      const made = await makeKey(userId)
      setSaved(made.saved)
      setInfo(made.info ?? undefined)
      setConfirming(false)
      toast.success('Your key is ready', { description: 'The steps below say where it goes.' })
    } catch {
      toast.error('Couldn’t make a key', { description: online ? 'Try again in a moment.' : 'It needs a connection.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-5">
      <p className="text-sm text-muted-foreground">
        An iPhone doesn’t let web apps read Apple Health, but the Shortcuts app can: it sends your steps here, and logs water, creatine
        or magnesium from your Home Screen, Siri or Apple Watch. Build the shortcuts once with the steps below.
      </p>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold text-muted-foreground">Your key</p>
        {key && (
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 select-all truncate rounded-xl bg-secondary px-3 py-2.5 font-mono text-sm">{key}</code>
            <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => copy(key, 'Your key')}><Copy /> Copy</Button>
          </div>
        )}
        {elsewhere && (
          <p className="text-sm text-muted-foreground">Your key was made on another device and can’t be shown again. Make a new one here and put it in your shortcuts: the old one stops working.</p>
        )}
        <p className="text-xs text-muted-foreground">
          {used && `${used}. `}It can add steps, water and ticks to your account, and can’t read anything. Keep it to yourself.
        </p>
        {!key && !elsewhere ? (
          <Button disabled={busy} onClick={() => void make()}>Make my key</Button>
        ) : confirming ? (
          <div className="flex flex-col gap-2 rounded-2xl bg-secondary p-3">
            <p className="text-sm">Your shortcuts stop working until they have the new key.</p>
            <div className="flex gap-2">
              <Button size="sm" className="flex-1" disabled={busy} onClick={() => void make()}>Make a new key</Button>
              <Button size="sm" variant="ghost" className="flex-1" onClick={() => setConfirming(false)}>Keep this one</Button>
            </div>
          </div>
        ) : (
          <Button variant="secondary" onClick={() => (elsewhere ? void make() : setConfirming(true))}>Make a new key</Button>
        )}
      </div>
      <ShortcutGuide myKey={key} />
    </div>
  )
}
