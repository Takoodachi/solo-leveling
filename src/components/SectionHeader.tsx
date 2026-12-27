import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface Props {
  children: ReactNode
  /** A link at the right end, e.g. "View all". */
  actionLabel?: string
  to?: string
  onAction?: () => void
  action?: ReactNode
}

export default function SectionHeader({ children, actionLabel, to, onAction, action }: Props) {
  const linkClass = 'eyebrow -my-2 -mr-2 shrink-0 rounded-full p-2 text-primary hover:text-primary/80'
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="text-lg font-bold">{children}</h2>
      {action}
      {actionLabel && to && <Link to={to} className={linkClass}>{actionLabel}</Link>}
      {actionLabel && !to && onAction && (
        <button type="button" onClick={onAction} className={linkClass}>{actionLabel}</button>
      )}
    </div>
  )
}
