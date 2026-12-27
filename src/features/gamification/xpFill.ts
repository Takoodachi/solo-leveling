import { slopeFill } from '@/lib/colors'

/** The XP slope's fill, `percent` of the way to the next level: its tip moves through the theme's own gradient as the level fills. */
export const xpFill = (percent: number) =>
  slopeFill('hsl(var(--brand-from) / 0.35)', `color-mix(in srgb, hsl(var(--brand-from)) ${Math.round(100 - percent)}%, hsl(var(--brand-to)))`)
