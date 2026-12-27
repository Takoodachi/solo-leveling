import type { ReactNode } from 'react'

interface Props {
  /** Anchor for search links (/analytics#id). */
  id?: string
  title: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
}

/** A chart and what it's called, on the page itself. */
export default function ChartCard({ id, title, subtitle, action, children }: Props) {
  return (
    <section id={id}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold">{title}</h2>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}
