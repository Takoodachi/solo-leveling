import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

type Size = 'sm' | 'lg'

interface Props {
  value: string
  onChange: (v: string) => void
  step?: number
  min?: number
  max?: number
  placeholder?: string
  inputMode?: 'numeric' | 'decimal'
  className?: string
  inputClassName?: string
  onBlur?: () => void
  size?: Size
  /** What the number is, for a screen reader, where nothing beside it is its label. */
  label?: string
}

const SIZE_CLASSES: Record<Size, {
  button: string
  input: string
  icon: number
}> = {
  sm: { button: 'h-11 w-11', input: 'h-11 text-base', icon: 16 },
  lg: { button: 'h-12 w-12', input: 'h-12 text-lg font-semibold', icon: 18 },
}

export default function NumberStepper({
  value,
  onChange,
  step = 1,
  min,
  max,
  placeholder = '0',
  inputMode = 'decimal',
  className,
  inputClassName,
  onBlur,
  size = 'sm',
  label,
}: Props) {
  const sz = SIZE_CLASSES[size]

  function adjust(delta: number) {
    const current = parseFloat(value) || 0
    let next = Math.round((current + delta) * 1000) / 1000
    if (min !== undefined) next = Math.max(min, next)
    if (max !== undefined) next = Math.min(max, next)
    onChange(String(next))
  }

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        onClick={() => adjust(-step)}
        className={cn(
          sz.button,
          'press flex flex-shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent',
        )}
        aria-label="Decrease"
      >
        <Minus size={sz.icon} />
      </button>
      <input
        type="number"
        inputMode={inputMode}
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={e => onChange(e.target.value)}
        onBlur={onBlur}
        className={cn(
          'min-w-0 flex-1 rounded-2xl border border-transparent bg-secondary text-center font-semibold tabular-nums',
          sz.input,
          'focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0',
          '[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none',
          inputClassName,
        )}
      />
      <button
        type="button"
        onClick={() => adjust(step)}
        className={cn(
          sz.button,
          'press flex flex-shrink-0 items-center justify-center rounded-full bg-secondary hover:bg-accent',
        )}
        aria-label="Increase"
      >
        <Plus size={sz.icon} />
      </button>
    </div>
  )
}
