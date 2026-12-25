import { Dumbbell, Footprints, GlassWater, Moon, Pill, Scale, ScanBarcode, Utensils, type LucideIcon } from 'lucide-react'
import type { Look, QuickActionId } from '@/types'

interface QuickAction {
  label: string
  hint: string
  Icon: LucideIcon
  /** The page it opens; without one it's done on the spot (QuickAddSheet). */
  to?: string
}

/** Everything the + button can offer. Which ones and in what order is the user's (`settings.look.add`). */
export const QUICK_ACTIONS: Record<QuickActionId, QuickAction> = {
  workout: { label: 'Start workout', hint: 'Empty session or pick a routine', Icon: Dumbbell, to: '/workouts?start=1' },
  food: { label: 'Log food', hint: 'Add to today’s meals', Icon: Utensils, to: '/nutrition?add=1' },
  weight: { label: 'Log weight', hint: 'Track your body weight', Icon: Scale, to: '/analytics/weight' },
  steps: { label: 'Log steps', hint: 'Feeds your activity targets', Icon: Footprints },
  water: { label: 'Log water', hint: 'Add a glass or set today’s total', Icon: GlassWater },
  scan: { label: 'Scan a barcode', hint: 'Straight to the scanner', Icon: ScanBarcode, to: '/nutrition?add=1&scan=1' },
  creatine: { label: 'Tick creatine', hint: 'Done for today in one tap', Icon: Pill },
  magnesium: { label: 'Tick magnesium', hint: 'Done for today in one tap', Icon: Moon },
}
const ORDER = Object.keys(QUICK_ACTIONS) as QuickActionId[]
const DEFAULT: QuickActionId[] = ['workout', 'food', 'weight', 'steps', 'water']

/** What the + button offers, in order; the first five until something is chosen. */
export function quickActionsFrom(add: Look['add']): QuickActionId[] {
  return Array.isArray(add) ? [...new Set(add.filter(id => id in QUICK_ACTIONS))] : DEFAULT
}

/** All of them, the chosen ones first: what the list to change them starts from. */
export const allQuickActions = (chosen: QuickActionId[]): QuickActionId[] => [...new Set([...chosen, ...ORDER])]
