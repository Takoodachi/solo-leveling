import { useElapsed } from '../hooks/useElapsed'

/** The session clock, on its own: its tick every second draws this again and not the whole workout. */
export default function SessionClock({ startedAt }: { startedAt: number }) {
  return <span className="tabular-nums">{useElapsed(startedAt).label}</span>
}
