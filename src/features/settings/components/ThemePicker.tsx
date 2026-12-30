import { useState } from 'react'
import { Check, Pencil, Plus } from 'lucide-react'
import type { CustomTheme, Look, Settings } from '@/types'
import Segmented from '@/components/Segmented'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { CUSTOM_THEME, THEMES, customTheme, dayAndNight, nearestPreset, phoneDark, themeNow, type Theme } from '../themes'
import { DEFAULT_CUSTOM, cleanCustomTheme } from '../themeBuilder'
import { paintTheme } from '../hooks/useTheme'
import { changeSettings, useSettings } from '../hooks/useSettings'
import CustomThemeEditor from './CustomThemeEditor'

const hsl = (v: string) => `hsl(${v})`

/** A tiny mock of the app drawn in the theme's own colours. */
export function Swatch({ theme, active, onPick }: { theme: Theme; active: boolean; onPick: () => void }) {
  const v = theme.vars
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      aria-label={`${theme.name} theme`}
      className={cn('flex min-w-0 flex-col gap-1.5 rounded-2xl p-1.5 text-left ring-2 transition-colors', active ? 'ring-primary' : 'ring-transparent hover:ring-border')}
    >
      <span className="relative block h-16 overflow-hidden rounded-xl border" style={{ background: hsl(v.background), borderColor: hsl(v.border) }}>
        <span className="absolute inset-x-2 top-2 flex flex-col gap-1 rounded-lg p-1.5" style={{ background: hsl(v.card) }}>
          <span className="block h-1.5 w-3/5 rounded-full" style={{ background: hsl(v.foreground) }} />
          <span className="block h-1.5 w-full rounded-full" style={{ background: hsl(v.secondary) }}>
            <span className="block h-full w-2/3 rounded-full" style={{ background: hsl(v.primary) }} />
          </span>
        </span>
        <span
          className="absolute bottom-1.5 right-2 h-4 w-4 rounded-md"
          style={{ backgroundImage: `linear-gradient(135deg, ${hsl(v['brand-from'])}, ${hsl(v['brand-to'])})` }}
        />
      </span>
      <span className="flex items-center justify-between gap-1 px-0.5 text-xs font-medium">
        <span className="truncate">{theme.name}</span>
        {active && <Check size={14} className="shrink-0 text-primary" />}
      </span>
    </button>
  )
}

/** Settings → Theme: preset palettes, dark and light, and one of your own; or one for day and one for night. Synced with the account. */
export default function ThemePicker() {
  const { settings } = useSettings()
  const auto = settings?.look?.auto
  const [day, night] = dayAndNight(settings)
  // With one for each, which is being picked: it opens on the one that's on
  const [slot, setSlot] = useState<'day' | 'night'>(() => (phoneDark().matches ? 'night' : 'day'))
  const [editing, setEditing] = useState(false)
  const own = customTheme(settings?.customTheme)
  const active = (auto && slot === 'night' ? night : day).id

  function save(change: Pick<Settings, 'theme' | 'customTheme'>, look: Pick<Look, 'auto'> = {}) {
    // Right away, before the setting round-trips through Dexie
    paintTheme(themeNow({ ...settings, ...change, look: { ...settings?.look, ...look } }))
    return changeSettings(s => ({ ...change, look: { ...s?.look, ...look } }))
  }
  const pick = (id: string, custom?: CustomTheme) =>
    save({ ...(custom && { customTheme: custom }), ...(!auto && { theme: id }) }, auto && { auto: { ...auto, [slot]: id } })

  /** Switched on, the theme that's on keeps its half and the nearest of the other kind takes the other. */
  function follow(on: boolean) {
    const now = themeNow(settings)
    if (!on) return save({ theme: now.id }, { auto: undefined })
    const other = nearestPreset(now, now.mode === 'dark' ? 'light' : 'dark')
    return save({}, { auto: now.mode === 'dark' ? { day: other.id, night: now.id } : { day: now.id, night: other.id } })
  }

  if (editing) {
    return (
      <div className="flex flex-col gap-3 rounded-3xl bg-card p-4">
        <p className="eyebrow px-1 text-muted-foreground">Your own theme</p>
        <CustomThemeEditor
          initial={cleanCustomTheme(settings?.customTheme) ?? DEFAULT_CUSTOM}
          onSave={c => void pick(CUSTOM_THEME, c).then(() => setEditing(false))}
          onCancel={() => setEditing(false)}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-card p-4">
      <div id="theme--auto" className="flex flex-col gap-3 px-1">
        <label className="flex items-center gap-3">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Day and night themes</span>
            <span className="block text-xs text-muted-foreground">One for each, following your phone’s light and dark mode</span>
          </span>
          <Switch checked={!!auto} onCheckedChange={on => void follow(on)} />
        </label>
        {auto && (
          <Segmented
            size="sm"
            className="bg-secondary"
            value={slot}
            options={[{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }]}
            onChange={setSlot}
          />
        )}
      </div>
      {(['dark', 'light'] as const).map(mode => (
        <div key={mode} className="flex flex-col gap-2">
          <p className="eyebrow px-1 text-muted-foreground">{mode === 'dark' ? 'Dark' : 'Light'}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {THEMES.filter(t => t.mode === mode).map(t => (
              <Swatch key={t.id} theme={t} active={t.id === active} onPick={() => void pick(t.id)} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <p className="eyebrow px-1 text-muted-foreground">Your own</p>
        <div className="grid grid-cols-3 gap-1.5">
          {own && <Swatch theme={own} active={active === CUSTOM_THEME} onPick={() => void pick(CUSTOM_THEME)} />}
          <button type="button" onClick={() => setEditing(true)} className="flex min-w-0 flex-col gap-1.5 rounded-2xl p-1.5 text-left">
            <span className="flex h-16 items-center justify-center rounded-xl border border-dashed border-foreground/25 text-muted-foreground">
              {own ? <Pencil size={18} /> : <Plus size={20} />}
            </span>
            <span className="truncate px-0.5 text-xs font-medium">{own ? 'Edit colours' : 'Make your own'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
