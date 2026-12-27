import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Mail, ChevronLeft, AlertTriangle } from 'lucide-react'
import FirstSummit from '@/components/FirstSummit'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from './useAuth'
import { useAuthStore } from './authStore'

type Mode = 'password' | 'link' | 'link-sent'

/** `embedded`: opened from Settings while using the app locally (shows a back button, no "continue offline"). */
export default function LoginPage({ embedded = false }: { embedded?: boolean }) {
  const navigate = useNavigate()
  const { signInWithPassword, sendSignInLink, continueWithoutAccount } = useAuth()
  const [mode, setMode] = useState<Mode>('password')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const linkError = useAuthStore(s => s.linkError)
  const clearLinkError = useAuthStore(s => s.clearLinkError)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    clearLinkError()
    const { error } = mode === 'password' ? await signInWithPassword(email, password) : await sendSignInLink(email)
    setBusy(false)
    if (error) setError(error)
    else if (mode === 'link') setMode('link-sent')
    else if (embedded) navigate('/settings', { replace: true })
  }

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip bg-background pt-safe pb-safe pl-safe pr-safe">
      <FirstSummit />
      {embedded && (
        <button type="button" onClick={() => navigate(-1)} className="on-sky absolute left-3 top-[calc(env(safe-area-inset-top)+0.25rem)] z-10" aria-label="Back">
          <ChevronLeft size={24} />
        </button>
      )}
      <div className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-7 px-5 pb-10 pt-2">
        <div>
          <h1 className="text-2xl font-bold">Solo Leveling</h1>
          <p className="mt-1 text-muted-foreground">Sign in to sync across your devices</p>
        </div>

        {linkError && mode !== 'link-sent' && (
          <div role="alert" className="flex gap-3 text-sm">
            <AlertTriangle size={20} className="shrink-0 text-amber-600 dark:text-amber-400" />
            <p>{linkError}</p>
          </div>
        )}

        {mode === 'link-sent' ? (
          <div className="flex flex-col items-start gap-3">
            <Mail size={28} className="text-primary" />
            <p className="font-heading text-lg font-bold">Check your email</p>
            <p className="text-sm text-muted-foreground">
              We sent a sign-in link to <strong className="text-foreground">{email}</strong>. It works once and expires after about an hour.
              On iPhone it opens in Safari, not the home-screen app, so set a password in Settings afterwards and sign in with that in the app.
            </p>
            <Button variant="secondary" onClick={() => setMode('password')}>Back</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
            {mode === 'password' && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
            )}
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" size="lg" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'password' ? 'Sign in' : 'Email me a link'}
            </Button>
            <button
              type="button"
              onClick={() => { setError(null); setMode(mode === 'password' ? 'link' : 'password') }}
              className="min-h-11 text-sm font-semibold text-primary"
            >
              {mode === 'password' ? 'No password yet? Email me a sign-in link' : 'Use password instead'}
            </button>
          </form>
        )}

        {!embedded && (
          <div className="mt-auto flex flex-col gap-2 text-center">
            <Button variant="secondary" size="lg" onClick={continueWithoutAccount}>Continue without an account</Button>
            <p className="text-balance text-sm text-muted-foreground">Everything works offline. Your data stays on this device until you sign in.</p>
          </div>
        )}
      </div>
    </div>
  )
}
