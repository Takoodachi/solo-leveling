import { useState } from 'react'
import { useLocation, useNavigate, useRouteError } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import Logo from '@/components/Logo'
import SavedCopies from '@/features/settings/components/SavedCopies'

/**
 * What shows in the app's place when a screen can't be drawn (a bug, or a row it can't read).
 * Going anywhere else draws the app again; a saved copy to put back is for when nothing else
 * will. It comes with the first file loaded: what's needed to say something broke can't be fetched.
 */
export default function CrashScreen() {
  const error = useRouteError()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null)
  const [putting, setPutting] = useState(false)
  const elsewhere = pathname === '/home' ? { label: 'Open Settings', to: '/settings' } : { label: 'Go to Home', to: '/home' }
  const build = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').pop()
  const details = [error instanceof Error ? error.stack ?? error.message : String(error), pathname, build, navigator.userAgent].join('\n')
  const quiet = 'min-h-11 px-2 text-sm font-medium text-muted-foreground'

  return (
    <div role="alert" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 pb-safe pt-safe">
      <Logo size={48} className="-ml-1" />
      <div className="flex flex-col gap-2">
        <h1 className="font-heading text-2xl font-bold leading-tight">This screen stopped working</h1>
        <p className="text-muted-foreground">Everything you’ve logged is still saved. Try again, or go on from another screen.</p>
      </div>
      <div className="flex flex-col gap-2">
        <Button size="lg" onClick={() => window.location.reload()}>Try again</Button>
        <Button size="lg" variant="secondary" onClick={() => navigate(elsewhere.to, { replace: true })}>{elsewhere.label}</Button>
      </div>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">If it keeps happening:</p>
        <div className="-mx-2 flex flex-wrap">
          <button type="button" className={quiet} onClick={() => void navigator.clipboard.writeText(details).then(() => setCopied('yes'), () => setCopied('no'))}>
            {copied === 'yes' ? 'Details copied' : 'Copy the details'}
          </button>
          <button type="button" className={quiet} aria-expanded={putting} onClick={() => setPutting(!putting)}>Put back a saved copy</button>
        </div>
        {copied === 'no' && <pre className="max-h-40 select-text overflow-auto whitespace-pre-wrap rounded-2xl bg-secondary p-3 text-xs">{details}</pre>}
        {putting && <SavedCopies onDone={() => window.location.reload()} />}
      </div>
    </div>
  )
}
