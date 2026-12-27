import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { Switch } from '@/components/ui/switch'
import { HOME_WIDGETS, homeWidgetsFrom } from '@/features/dashboard/homeWidgets'
import CustomizeHomeSheet from '@/features/dashboard/components/CustomizeHomeSheet'
import { useSettings } from '../hooks/useSettings'

/** Settings: the search on Home and the entry point for choosing the Home cards. */
export default function HomeLayoutCard() {
  const { settings, updateSettings } = useSettings()
  const [open, setOpen] = useState(false)
  const shown = homeWidgetsFrom(settings).length

  return (
    <>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-medium">Search on Home</p>
          <p className="text-sm text-muted-foreground">The magnifier at the top finds anything in the app.</p>
        </div>
        <Switch
          checked={settings?.showSearch !== false}
          onCheckedChange={v => void updateSettings({ showSearch: v })}
          aria-label="Show the search on Home"
        />
      </div>
      <button type="button" onClick={() => setOpen(true)} className="press-row -mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Cards</span>
          <span className="block truncate text-sm text-muted-foreground">Pick them and their order: {shown} of {HOME_WIDGETS.length} shown</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </button>
      <CustomizeHomeSheet open={open} onOpenChange={setOpen} />
    </>
  )
}
