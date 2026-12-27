import { cn } from '@/lib/utils'

/** "You are here": the top of the app's mark. */
export function Here({ className }: { className?: string }) {
  return (
    <svg width="16" height="8" viewBox="0 0 16 8" className={cn('text-primary', className)} aria-hidden="true">
      <path d="M8 0l8 8h-4L8 4 4 8H0z" fill="currentColor" />
    </svg>
  )
}

interface Props<T extends string> {
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

/** A screen's parts, by name; the mark stands under the one that's open. (A choice inside a form is `Segmented`.) */
export default function Tabs<T extends string>({ value, options, onChange, className }: Props<T>) {
  return (
    <div role="tablist" className={cn('no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-3', className)}>
      {options.map(o => {
        const active = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn('relative h-12 shrink-0 px-2.5 pb-2 font-semibold transition-colors duration-200', active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground/80')}
          >
            {o.label}
            <Here className={cn('absolute bottom-1 left-1/2 -translate-x-1/2 transition-[opacity,transform] duration-200 ease-out', !active && 'translate-y-1.5 opacity-0')} />
          </button>
        )
      })}
    </div>
  )
}
