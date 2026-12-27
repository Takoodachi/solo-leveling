import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { hslToHex } from '@/features/settings/themes'

/** What a workout just finished opens with, over its range coming up: one burst of confetti as it gets there. */
export default function CompletionHero({ name, minutes, xp }: { name: string; minutes: number; xp: number }) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const t = setTimeout(() => {
      // In the theme's colours (confetti wants hex)
      const css = getComputedStyle(document.documentElement)
      const hex = (token: string) => hslToHex(css.getPropertyValue(token).trim())
      void confetti({ particleCount: 90, spread: 75, origin: { y: 0.36 }, colors: [hex('--brand-from'), hex('--primary'), hex('--foreground'), hex('--brand-to')] })
    }, 1100)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="pb-4 pt-6">
      <h1 className="text-balance font-heading text-4xl font-bold tracking-tight">Training complete</h1>
      <p className="mt-3 font-medium text-foreground/75">{name}, {minutes} min</p>
      {xp > 0 && <p className="mt-1 font-heading text-lg font-bold text-primary">+{xp.toLocaleString()} XP</p>}
    </div>
  )
}
