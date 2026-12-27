import type { ReactNode } from 'react'
import { useCalm } from '@/hooks/useCalm'
import type { Range } from '@/lib/terrain'
import { cn } from '@/lib/utils'
import Logo from './Logo'
import Vista from './Vista'

const HEIGHT = 230

// Drawn before there is anything of the user's own to draw: one summit ahead, the mark over it
const RANGES: Range[] = [
  { kind: 'far', base: HEIGHT - 84, ground: 30, seed: 5, summits: [[0.04, 46], [0.17, 70], [0.3, 38], [0.71, 52], [0.85, 78], [0.97, 44]].map(([x, h]) => ({ x, h, r: 0.13, z: 0.35 })) },
  { kind: 'near', base: HEIGHT - 58, ground: 58, seed: 9, rows: 30, top: 118, summits: [{ x: 0.5, h: 118, r: 0.25, z: 0.36 }, { x: 0.27, h: 58, r: 0.17, z: 0.5 }, { x: 0.75, h: 66, r: 0.19, z: 0.46 }, { x: 0.09, h: 34, r: 0.13, z: 0.6 }, { x: 0.93, h: 38, r: 0.13, z: 0.58 }] },
]

/** The picture for someone who has nothing logged yet: the sign-in screen and the first setup question, under their header (`children`). */
export default function FirstSummit({ children }: { children?: ReactNode }) {
  const calm = useCalm()
  return (
    <Vista ranges={RANGES} height={HEIGHT} fade={0.76}>
      {children}
      <Logo size={48} className={cn('relative z-10 mx-auto', calm ? 'mb-5 mt-9' : '-mb-12 mt-3')} />
    </Vista>
  )
}
