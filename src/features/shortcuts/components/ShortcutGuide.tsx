import { useState, type ReactNode } from 'react'
import { ChevronDown, Copy } from 'lucide-react'
import Collapse from '@/components/Collapse'
import { cn } from '@/lib/utils'
import { APP_KEY, SHORTCUT_URL, copy } from '../shortcutKey'

function CopyChip({ text, label }: { text: string | null; label: string }) {
  return (
    <button type="button" onClick={() => copy(text, label)} className="mx-0.5 inline-flex h-9 items-center gap-1.5 rounded-full bg-background/60 px-3 align-middle text-xs font-semibold text-foreground">
      <Copy size={13} /> {label}
    </button>
  )
}

/** A name on screen in the Shortcuts app. */
const B = ({ children }: { children: ReactNode }) => <b className="font-semibold text-foreground">{children}</b>

function Part({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-secondary">
      <button type="button" onClick={onToggle} aria-expanded={open} className="press-row flex min-h-12 w-full items-center gap-2 rounded-2xl px-4 text-left text-sm font-semibold">
        <span className="flex-1">{title}</span>
        <ChevronDown size={18} className={cn('shrink-0 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>
      <Collapse open={open}>
        <ol className="flex list-decimal flex-col gap-2 pb-4 pl-9 pr-4 text-sm leading-relaxed text-muted-foreground">{children}</ol>
      </Collapse>
    </div>
  )
}

const PARTS = ['Water (make this one first)', 'Creatine and magnesium', 'Steps from Apple Health', 'Send steps by itself', 'Home Screen, Siri and Watch'] as const

/** How to build the shortcuts, written for someone doing it alone on their iPhone. */
export default function ShortcutGuide({ myKey }: { myKey: string | null }) {
  const [open, setOpen] = useState<number | null>(null)
  const part = (i: number, children: ReactNode) => (
    <Part key={i} title={`${i + 1} · ${PARTS[i]}`} open={open === i} onToggle={() => setOpen(open === i ? null : i)}>{children}</Part>
  )

  return (
    <div className="flex flex-col gap-2">
      {part(0, <>
        <li>Open <B>Shortcuts</B>, tap <B>+</B>, then tap the name at the top and call it <B>Solo water</B>.</li>
        <li>Add the action <B>Format Date</B> (it starts on Current Date). Tap the arrow beside it, set <B>Date Format</B> to <B>Custom</B> and type <B>yyyy-MM-dd</B> as the <B>Format String</B>.</li>
        <li>Add <B>Get Contents of URL</B>. Tap <B>URL</B> and paste the address <CopyChip text={SHORTCUT_URL} label="Address" /></li>
        <li>Tap its arrow. Set <B>Method</B> to <B>POST</B>. Under <B>Headers</B> tap <B>Add new header</B>: the key is <B>apikey</B> and the text is <CopyChip text={APP_KEY} label="App key" /></li>
        <li>Under <B>Request Body</B> (JSON), tap <B>Add new field</B> → <B>Text</B> three times: <B>token</B> = <CopyChip text={myKey} label="Your key" />, <B>kind</B> = <B>water</B>, <B>day</B> = <B>Formatted Date</B> (tap the field and pick it in the bar above the keyboard).</li>
        <li>Add <B>Get Dictionary Value</B> and type <B>message</B> as its key. Then add <B>Show Notification</B> and make its text the <B>Dictionary Value</B>.</li>
        <li>Tap ▶ to try it. The notification says the water you’ve had today, or what to fix.</li>
      </>)}
      {part(1, <>
        <li>In your shortcuts, press and hold <B>Solo water</B> and tap <B>Duplicate</B>.</li>
        <li>Open the copy, rename it <B>Solo creatine</B> and change <B>kind</B> from water to <B>creatine</B>.</li>
        <li>Do it once more for <B>Solo magnesium</B>, with <B>kind</B> = <B>magnesium</B>.</li>
      </>)}
      {part(2, <>
        <li>Duplicate <B>Solo water</B> again and name it <B>Solo steps</B>.</li>
        <li>Add <B>Find Health Samples</B> and drag it to the top. Set <B>Type</B> to <B>Steps</B>, <B>Start Date</B> to <B>is today</B> and <B>Group by</B> to <B>Day</B>.</li>
        <li>Right under it, add <B>Calculate Statistics</B> and change <B>Average</B> to <B>Sum</B> (of Health Samples).</li>
        <li>In <B>Get Contents of URL</B>, change <B>kind</B> to <B>steps</B> and add a <B>Number</B> field: key <B>value</B>, set to the result of <B>Calculate Statistics</B>.</li>
        <li>Tap ▶. The first time, let Shortcuts read <B>Steps</B>. The number should match today’s steps in the Health app.</li>
        <li>Then delete <B>Get Dictionary Value</B> and <B>Show Notification</B> from this one, so it runs quietly.</li>
      </>)}
      {part(3, <>
        <li>Open the <B>Automation</B> tab and tap <B>+</B>.</li>
        <li>Choose <B>App</B>, pick a few apps you open every day (Messages, Instagram…), keep <B>Is Opened</B>, choose <B>Run Immediately</B> and tap <B>Next</B>.</li>
        <li>Pick <B>Solo steps</B>. That’s it.</li>
        <li className="list-none -ml-5">An app and not a time of day: iPhones lock Apple Health while the screen is locked, so a timed run can find nothing. Each send only ever raises a day, so it can run as often as you like. Steps walked after the last send of a day don’t arrive: tap Solo steps before bed to catch them.</li>
      </>)}
      {part(4, <>
        <li>Home Screen: press and hold a shortcut, tap <B>Share</B>, then <B>Add to Home Screen</B>.</li>
        <li>Siri: say “Hey Siri, <B>Solo water</B>”, or any of their names.</li>
        <li>Apple Watch: shortcuts show in the Watch’s Shortcuts app. If one doesn’t, open it on the iPhone, tap <B>ⓘ</B> and turn on <B>Show on Apple Watch</B>.</li>
      </>)}
    </div>
  )
}
