import Segmented from '@/components/Segmented'
import { updateLook, useLook } from '../look'

const CORNERS = [{ value: 'round', label: 'Round' }, { value: 'soft', label: 'Soft' }, { value: 'sharp', label: 'Sharp' }] as const
const SIZES = [{ value: 'small', label: 'Small' }, { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }] as const

/** Settings → Theme: how round the corners are and how big the text is, everywhere in the app. Synced with the account. */
export default function ShapeCard() {
  const corners = useLook(l => l.corners) ?? 'round'
  const text = useLook(l => l.text) ?? 'normal'
  return (
    <div id="theme--shape" className="flex flex-col gap-3 rounded-3xl bg-card px-5 py-4">
      {/* The label keeps its line and the choices give way: large text on a narrow phone leaves little room */}
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 font-medium">Corners</span>
        <Segmented size="sm" value={corners} options={CORNERS} onChange={v => void updateLook({ corners: v === 'round' ? undefined : v })} className="w-56 bg-secondary" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="shrink-0 font-medium">Text size</span>
        <Segmented size="sm" value={text} options={SIZES} onChange={v => void updateLook({ text: v === 'normal' ? undefined : v })} className="w-56 bg-secondary" />
      </div>
    </div>
  )
}
