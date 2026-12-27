import Segmented from '@/components/Segmented'
import { Switch } from '@/components/ui/switch'
import { updateLook, useLook } from '../look'

const CORNERS = [{ value: 'round', label: 'Round' }, { value: 'soft', label: 'Soft' }, { value: 'sharp', label: 'Sharp' }] as const
const SIZES = [{ value: 'small', label: 'Small' }, { value: 'normal', label: 'Normal' }, { value: 'large', label: 'Large' }] as const

/** Settings → Theme: the mountains or a plainer app, how round the corners are and how big the text is, everywhere. Synced with the account. */
export default function ShapeCard() {
  const calm = useLook(l => !!l.calm)
  const corners = useLook(l => l.corners) ?? 'round'
  const text = useLook(l => l.text) ?? 'normal'
  return (
    <>
      <label id="theme--mountains" className="flex items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Mountains</span>
          <span className="block text-sm text-muted-foreground">Drawn from your own numbers at the top of the main screens. Off, the app is plainer and everything else stays.</span>
        </span>
        <Switch checked={!calm} onCheckedChange={on => void updateLook({ calm: on ? undefined : true })} aria-label="Mountains" />
      </label>
      <div id="theme--shape" className="flex flex-col gap-3">
        {/* The label keeps its line and the choices give way: large text on a narrow phone leaves little room */}
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 font-medium">Corners</span>
          <Segmented size="sm" value={corners} options={CORNERS} onChange={v => void updateLook({ corners: v === 'round' ? undefined : v })} className="w-56" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="shrink-0 font-medium">Text size</span>
          <Segmented size="sm" value={text} options={SIZES} onChange={v => void updateLook({ text: v === 'normal' ? undefined : v })} className="w-56" />
        </div>
      </div>
    </>
  )
}
