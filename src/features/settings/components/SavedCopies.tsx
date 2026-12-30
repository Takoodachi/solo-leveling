import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { differenceInCalendarDays, format } from 'date-fns'
import { Check, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { copiesDb } from '@/db/copies'
import { useNow } from '@/hooks/useNow'
import { formatDayDate } from '@/lib/date'
import { plural } from '@/lib/format'
import { cn } from '@/lib/utils'
import { compareCopy, putBack, type CopyLine } from '../backup'

const titleOf = (key: string) => (key === 'before' ? 'Before you put a copy back' : formatDayDate(key))

/**
 * The copies of your data on this device (backup.ts). A tap on one lists what's gone and what's
 * changed since it was made, to tick what to put back. `onDone` runs once that's done.
 */
export default function SavedCopies({ onDone }: { onDone: () => void }) {
  const now = useNow()
  // The keys and dates only: a copy itself is everything you ever logged
  const copies = useLiveQuery(async () => {
    const newest = () => copiesDb.copies.orderBy('at').reverse()
    const [keys, dates] = await Promise.all([newest().primaryKeys(), newest().keys()])
    return keys.map((key, i) => ({ key, at: dates[i] as number }))
  }, [])
  const [opened, setOpened] = useState<{ key: string; lines: CopyLine[] } | null>(null)
  const [ticked, setTicked] = useState<CopyLine[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(work: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await work()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setBusy(false)
    }
  }
  const open = (key: string) => run(async () => {
    const copy = await copiesDb.copies.get(key)
    if (!copy) return
    setTicked([])
    setOpened({ key, lines: await compareCopy(copy) })
  })
  const restore = () => run(async () => {
    await putBack(ticked)
    setOpened(null)
    onDone()
  })
  const toggle = (line: CopyLine) => setTicked(ticked.includes(line) ? ticked.filter(l => l !== line) : [...ticked, line])

  const section = (title: string, lines: CopyLine[], note?: string) => lines.length > 0 && (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      {lines.map(line => {
        const on = ticked.includes(line)
        return (
          <button key={line.label} type="button" role="checkbox" aria-checked={on} onClick={() => toggle(line)} className="press-row flex min-h-14 items-center gap-3 rounded-2xl bg-secondary px-4 py-2.5 text-left">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{line.label}</span>
              {line.names && <span className="block text-xs text-muted-foreground">{line.names}</span>}
            </span>
            <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full border-2', on ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/25 text-transparent')}>
              <Check size={14} strokeWidth={3} />
            </span>
          </button>
        )
      })}
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
    </section>
  )

  const problem = error && <p role="alert" className="text-sm text-destructive">That didn’t work: {error}</p>
  if (!copies) return null
  if (copies.length === 0) return <p className="text-sm text-muted-foreground">There’s no copy on this device yet.</p>
  return (
    <>
      <ul className="flex flex-col gap-2">
        {copies.map(({ key, at }) => {
          const days = differenceInCalendarDays(now, at)
          return (
            <li key={key}>
              <button type="button" disabled={busy} onClick={() => void open(key)} className="press-row flex min-h-14 w-full items-center gap-3 rounded-2xl bg-secondary px-4 py-2.5 text-left">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{titleOf(key)}</span>
                  <span className="block text-xs text-muted-foreground">{key === 'before' ? format(at, 'EEE, MMM d, HH:mm') : days > 0 ? `${plural(days, 'day')} ago` : 'Today'}</span>
                </span>
                <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
              </button>
            </li>
          )
        })}
      </ul>
      {!opened && problem}

      <Dialog open={!!opened} onOpenChange={o => !o && setOpened(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-left">
            <DialogTitle className="pr-8 leading-snug">{opened && titleOf(opened.key)}</DialogTitle>
            <DialogDescription>{opened?.lines.length ? 'Tick what to put back. Everything else stays as it is now.' : 'Everything in this copy is still here, as it was.'}</DialogDescription>
          </DialogHeader>
          {!!opened?.lines.length && (
            <>
              {section('Gone since then', opened.lines.filter(l => l.gone))}
              {section('Changed since then', opened.lines.filter(l => !l.gone), 'These go back to how they were that day. How they are now is kept as a copy first.')}
              {problem}
              <Button disabled={busy || ticked.length === 0} onClick={() => void restore()}>Put back</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
