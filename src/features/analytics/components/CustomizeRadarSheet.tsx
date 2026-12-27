import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { DEFAULT_RADAR, MIN_RADAR_MUSCLES, VOLUME_MUSCLES, type VolumeMuscle } from '../volume'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  shown: readonly VolumeMuscle[]
  onChange: (muscles: VolumeMuscle[]) => void
}

/** Pick the muscles on the radar (at least three, so it stays a shape). */
export default function CustomizeRadarSheet({ open, onOpenChange, shown, onChange }: Props) {
  const toggle = (key: VolumeMuscle, on: boolean) =>
    // Keep radar order no matter the order they're switched on.
    onChange(VOLUME_MUSCLES.map(m => m.key).filter(k => (k === key ? on : shown.includes(k))))

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom">
        <SheetHeader className="text-left">
          <SheetTitle>Muscles on the chart</SheetTitle>
          <SheetDescription>At least {MIN_RADAR_MUSCLES}, so it stays a shape.</SheetDescription>
        </SheetHeader>
        <ul className="rows -mx-5 mt-3">
          {VOLUME_MUSCLES.map(m => {
            const on = shown.includes(m.key)
            return (
              <li key={m.key} className="flex min-h-[3.25rem] items-center gap-3">
                <span className="min-w-0 flex-1 font-semibold">{m.label}</span>
                <Switch
                  checked={on}
                  disabled={on && shown.length <= MIN_RADAR_MUSCLES}
                  onCheckedChange={v => toggle(m.key, v)}
                  aria-label={`Show ${m.label} on the radar`}
                />
              </li>
            )
          })}
        </ul>
        <Button variant="ghost" className="mt-3 w-full" onClick={() => onChange([...DEFAULT_RADAR])}>Reset to default</Button>
      </SheetContent>
    </Sheet>
  )
}
