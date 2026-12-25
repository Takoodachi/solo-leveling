import type { KeyboardEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import { sanitizeNumeric } from '../types'

interface Props {
  value: string
  unit: string
  keyboard: 'decimal' | 'numeric'
  onChange: (value: string) => void
  /** Large numbers, one under the other, with − and + by this much (`Look.bigNumbers`). */
  step?: number
  /** The last field of its set: the keyboard's key puts it away instead of going on to the next. */
  last: boolean
}

/** Smaller for a longer number, so "181.5" still fits beside its unit on a 360 px phone. */
const size = (chars: number, big: boolean) =>
  big ? (chars <= 3 ? 'min(4.5rem, 17vw)' : chars === 4 ? 'min(3.75rem, 14vw)' : 'min(2.875rem, 11vw)') : chars <= 4 ? '2.5rem' : '2rem'

/** One of the set's numbers, big: tap it to type. */
export default function SpotField({ value, unit, keyboard, onChange, step, last }: Props) {
  const big = step != null

  // Its own fields only, in their order: the keyboard's "next" isn't left to the browser, which may do nothing
  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    e.preventDefault()
    const fields = [...(e.currentTarget.closest('[data-spot]')?.querySelectorAll('input') ?? [])]
    const next = fields[fields.indexOf(e.currentTarget) + 1]
    if (next) next.focus()
    else e.currentTarget.blur()
  }

  const field = (
    <label className={big
      ? 'flex min-w-0 flex-1 cursor-text items-baseline justify-center gap-1.5 rounded-2xl py-1 focus-within:ring-2 focus-within:ring-primary'
      : 'flex h-[68px] min-w-0 flex-1 cursor-text items-baseline justify-center gap-1.5 rounded-2xl bg-secondary pt-2 focus-within:ring-2 focus-within:ring-primary'}
    >
      <input
        type="text"
        inputMode={keyboard}
        enterKeyHint={last ? 'done' : 'next'}
        aria-label={unit}
        placeholder="0"
        value={value}
        onChange={e => onChange(sanitizeNumeric(e.target.value))}
        onFocus={e => e.currentTarget.select()}
        onKeyDown={onKeyDown}
        // As wide as its number, so the unit sits right beside it (about, where a field can't size itself: Safari before 26.2)
        style={{ fontSize: size(value.length, big), width: `${Math.max(1, value.length) + 0.1}ch` }}
        className="min-w-0 bg-transparent supports-[field-sizing:content]:!w-auto supports-[field-sizing:content]:[field-sizing:content] text-center font-heading font-bold leading-none tabular-nums outline-none placeholder:text-foreground/25"
      />
      <span className={big ? 'text-lg text-muted-foreground' : 'text-sm text-muted-foreground'}>{unit}</span>
    </label>
  )
  if (!big) return field

  const by = (d: number) => onChange(String(Math.max(0, Math.round(((Number(value) || 0) + d) * 100) / 100)))
  const round = 'press flex size-14 shrink-0 items-center justify-center rounded-full bg-secondary'
  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={() => by(-step)} aria-label={`${unit}: ${step} less`} className={round}><Minus size={22} /></button>
      {field}
      <button type="button" onClick={() => by(step)} aria-label={`${unit}: ${step} more`} className={round}><Plus size={22} /></button>
    </div>
  )
}
