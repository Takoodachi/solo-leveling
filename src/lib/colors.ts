import type { CSSProperties } from 'react'

/**
 * Text in a vivid colour (a rank tier, a volume status): kept as-is on dark
 * themes, mixed toward the text colour on light ones so pale colours like
 * Silver or Gold stay readable. `--ink` is set per theme (features/settings/themes.ts).
 */
export function ink(color: string): string {
  return `color-mix(in oklab, ${color} var(--ink, 100%), hsl(var(--foreground)))`
}

/** A slope's fill (components/Slope) as a gradient: faint where it starts and full colour at its tip, so the tip is what the eye lands on. */
export const slopeFill = (from: string, tip: string): CSSProperties => ({ backgroundColor: 'transparent', backgroundImage: `linear-gradient(90deg, ${from}, ${tip})` })
