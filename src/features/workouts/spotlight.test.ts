import { beforeEach, describe, expect, it } from 'vitest'
import type { Exercise } from '@/types'
import type { BlockDraft, SetDraft } from './types'
import { suggestProgress } from './progression'
import { blockLine, missingField, nextSet, openBlock } from './spotlight'
import { useWorkoutStore } from './store'

const ex = (name: string, over: Partial<Exercise> = {}) => ({ uuid: name, name, category: 'back', type: 'strength', defaultUnit: 'kg', isCustom: false, updatedAt: 0, ...over }) as Exercise
const set = (weight: string, reps: string, done = false, over: Partial<SetDraft> = {}): SetDraft => ({ uuid: Math.random().toString(36), weight, reps, duration: '', distanceKm: '', done, ...over })
const block = (name: string, sets: SetDraft[], over: Partial<BlockDraft> = {}): BlockDraft => ({ exercise: ex(name), restSec: 90, sets, ...over })
const done = (name: string, over: Partial<BlockDraft> = {}) => block(name, [set('60', '8', true)], over)
const todo = (name: string, over: Partial<BlockDraft> = {}) => block(name, [set('60', '8', true), set('60', '8')], over)

describe('which exercise is open, and which set is next', () => {
  it('is the unfolded one being worked on, wherever it is in the list', () => {
    const blocks = [todo('A', { collapsed: true }), todo('B'), todo('C')]
    expect(openBlock({ blocks })).toBe(1)
    expect(nextSet({ blocks })).toEqual({ blockIdx: 1, setIdx: 1 })
  })

  it('is a finished one opened for a look, while what’s next stays the first set to do', () => {
    const blocks = [done('A'), todo('B', { collapsed: true })]
    expect(openBlock({ blocks })).toBe(0)
    expect(nextSet({ blocks })).toEqual({ blockIdx: 1, setIdx: 1 })
  })

  it('goes back to one skipped earlier when all are folded, and to none once everything is done', () => {
    expect(openBlock({ blocks: [todo('A', { collapsed: true }), done('B', { collapsed: true })] })).toBe(0)
    const all = [done('A', { collapsed: true })]
    expect(openBlock({ blocks: all })).toBe(-1)
    expect(nextSet({ blocks: all })).toBeNull()
  })

  it('one opened folds the others', () => {
    useWorkoutStore.setState({ draft: { startedAt: 1, name: 'Upper', notes: '', blocks: [todo('A'), todo('B', { collapsed: true })] } })
    useWorkoutStore.getState().openOnly(1)
    expect(useWorkoutStore.getState().draft?.blocks.map(b => b.collapsed)).toEqual([true, false])
  })
})

describe('what a set needs before the big button logs it', () => {
  const lift = block('Bench Press', [])
  it('asks a weighted lift for its weight, then any set for its reps or time', () => {
    expect(missingField(set('', '8'), lift, 'load')).toBe('weight')
    expect(missingField(set('0', '8'), lift, 'load')).toBeNull()
    expect(missingField(set('45', '', false, { kind: 'drop' }), lift, 'load')).toBe('reps')
    expect(missingField(set('', ''), lift, 'stretch')).toBe('duration')
  })
  it('lets a bodyweight move, or a lift done without weight last time, go without', () => {
    expect(missingField(set('', '12'), { exercise: ex('Push-Up', { type: 'bodyweight' }) }, 'load')).toBeNull()
    expect(missingField(set('', '12'), { ...lift, lastSets: [{ reps: 12 }] }, 'load')).toBeNull()
  })
})

describe('a folded exercise’s line', () => {
  it('says what’s planned', () => {
    expect(blockLine(block('Row', [set('27', '10'), set('27', '10'), set('27', '10')]))).toBe('3 × 10 · 27 kg')
    expect(blockLine(block('Row', [set('60', '8'), set('62.5', '6')], { unit: 'lb' }))).toBe('2 sets · 60–62.5 lb')
    expect(blockLine(block('Dip', [set('', '12')]))).toBe('1 × 12')
    expect(blockLine({ ...block('Calf Stretch', [set('', '', false, { duration: '30' })]), exercise: ex('Calf Stretch', { type: 'flexibility', defaultUnit: 'min' }) })).toBe('1 × 30 s')
  })

  it('says what was done, without the drop set that carried it on', () => {
    expect(blockLine(block('Row', [set('64', '8', true), set('64', '7', true), set('51', '9', true, { kind: 'drop' })]))).toBe('64 kg × 8 · 7')
    expect(blockLine(block('Row', [set('64', '8', true), set('59', '9', true)]))).toBe('64×8 · 59×9')
    expect(blockLine(block('Dip', [set('', '12', true), set('', '10', true)]))).toBe('12 · 10 reps')
  })
})

describe('aims brought down by a short set', () => {
  const lat = { uuid: 'ex-lat-pulldown', name: 'Lat Pulldown', type: 'strength', defaultUnit: 'kg' } as const
  const last = [8, 8, 8].map(reps => ({ weight: 64, reps }))
  const hintFor = (sets: SetDraft[]) => suggestProgress({ exercise: lat, lastSets: last, trend: { gapDays: 7, flat: 1 }, targetReps: 10, sets })

  beforeEach(() => useWorkoutStore.setState({ draft: { startedAt: 1, name: 'Upper', notes: '', blocks: [block('Lat Pulldown', [set('64', '6', true, { typed: true }), set('64', '10'), set('64', '10')])] } }))

  it('are written into the sets still to do, but never over one put in by hand', () => {
    const { fillSets, updateSet } = useWorkoutStore.getState()
    updateSet(0, 2, 'reps', '9')
    const sets = () => useWorkoutStore.getState().draft?.blocks[0].sets ?? []
    const hint = hintFor(sets())
    expect(hint?.reaim).toBe('set 1 came in 3 under')
    fillSets(0, hint?.fill ?? {}, true)
    expect(sets().map(s => s.reps)).toEqual(['6', '6', '9'])
    fillSets(0, hint?.fill ?? {}) // "Use" is asked for, so it writes over both
    expect(sets().map(s => s.reps)).toEqual(['6', '6', '6'])
  })

  it('has nothing to bring down before a set is ticked, or when what the field said was done', () => {
    expect(hintFor([set('64', '10'), set('64', '10')])?.reaim).toBeUndefined()
    expect(hintFor([set('64', '8', true), set('64', '8')])?.reaim).toBeUndefined()
    // Set 2 did its lowered aim: the third keeps to it, neither lower nor back up
    expect(hintFor([set('64', '6', true, { typed: true }), set('64', '6', true), set('64', '6')])?.fill?.reps?.[2]).toBe(6)
  })
})
