import { expect, it } from 'vitest'
import type { QuickActionId } from '@/types'
import { QUICK_ACTIONS, allQuickActions, quickActionsFrom } from './quickActions'

it('offers the usual five until something is chosen, then what was chosen, even nothing', () => {
  expect(quickActionsFrom(undefined)).toEqual(['workout', 'food', 'weight', 'steps', 'water'])
  expect(quickActionsFrom(['scan', 'food'])).toEqual(['scan', 'food'])
  expect(quickActionsFrom([])).toEqual([])
})

it('drops what it doesn’t know and what comes twice, as another version of the app might have saved it', () => {
  expect(quickActionsFrom(['food', 'sleep' as QuickActionId, 'food', 'water'])).toEqual(['food', 'water'])
})

it('lists every action once to choose from, the chosen ones first', () => {
  const all = allQuickActions(['water', 'scan'])
  expect(all.slice(0, 3)).toEqual(['water', 'scan', 'workout'])
  expect([...all].sort()).toEqual(Object.keys(QUICK_ACTIONS).sort())
})
