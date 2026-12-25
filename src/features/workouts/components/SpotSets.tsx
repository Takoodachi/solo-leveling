import { useState } from 'react'
import { cn } from '@/lib/utils'
import { showsPart, useLook } from '@/features/settings/look'
import { useHoldToMove } from '../hooks/useHoldToMove'
import { useKeepInView } from '../hooks/useKeepInView'
import type { useLiftCard } from '../hooks/useLiftCard'
import { useWorkoutStore } from '../store'
import type { BlockDraft } from '../types'
import { SET_COLUMNS } from '../setColumns'
import { missingField, setText } from '../spotlight'
import DockButton from './DockButton'
import SpotSetBox from './SpotSetBox'
import SpotSetLine from './SpotSetLine'
import type { SpotProps } from './SpotCard'

interface Props extends Pick<SpotProps, 'slot' | 'next'> {
  lift: ReturnType<typeof useLiftCard>
  block: BlockDraft
  blockIdx: number
}

/** The open lift's sets: the one being done in its box, the others a line each. A tap on a line puts the spotlight on that set; a hold moves it. */
export default function SpotSets({ lift, block, blockIdx, slot, next }: Props) {
  const moveSet = useWorkoutStore(s => s.moveSet)
  const look = useLook()
  const { attach, handle, style, from } = useHoldToMove((a, b) => moveSet(blockIdx, a, b))
  // A set chosen by hand (by id, so one moved meanwhile keeps it), else the first still to do
  const [picked, setPicked] = useState<string | null>(null)
  const chosen = block.sets.findIndex(s => s.uuid === picked)
  const at = chosen >= 0 ? chosen : block.sets.findIndex(s => !s.done)
  const set = block.sets[at]
  const list = useKeepInView(set?.uuid)
  const missing = set && !set.done ? missingField(set, block, lift.mode) : null

  function log() {
    // Something to put in first: to its field
    if (missing) return list.current?.querySelectorAll<HTMLInputElement>('[data-spot] input')[SET_COLUMNS[lift.mode].findIndex(([field]) => field === missing)]?.focus()
    setPicked(null)
    if (!set.done) lift.handleToggle(at)
  }

  return (
    <div ref={list}>
      <div ref={attach} className="relative flex flex-col">
        {block.sets.map((s, i) => (
          <div key={s.uuid} {...handle(i)} style={style(i)} className={cn('rounded-2xl', from === i && 'wallpaper-solid bg-card px-2 shadow-lg ring-1 ring-primary/50')}>
            {i === at ? (
              <SpotSetBox lift={lift} block={block} blockIdx={blockIdx} setIdx={i} />
            ) : (
              <SpotSetLine
                number={lift.numbers[i]}
                set={s}
                mode={lift.mode}
                unit={block.unit}
                last={showsPart(look, 'last') ? lift.lastSets?.[i] : undefined}
                onToggleDone={() => lift.handleToggle(i)}
                onPick={() => setPicked(s.uuid)}
              />
            )}
          </div>
        ))}
      </div>
      {set
        ? <DockButton slot={slot} check={!missing} onClick={log}>{missing ? `Enter ${missing === 'duration' ? 'the time' : missing}` : set.done ? 'Done' : <><span className="sr-only">Log </span>{setText(set, lift.mode, block.unit)}</>}</DockButton>
        : <DockButton slot={slot} onClick={next.go}>{next.label}</DockButton>}
    </div>
  )
}
