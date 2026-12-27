import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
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
/** The background, so much of the way to the accent. */
const toward = (v: Theme['vars'], percent: number) => `color-mix(in oklab, ${hsl(v.background)}, ${hsl(v.primary)} ${percent}%)`

/** The app in small, in the theme's own colours: its sky, a mountain in its gradient, a card. */
export function Swatch({ theme, active, onPick }: { theme: Theme; active: boolean; onPick: () => void }) {
  const v = theme.vars
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      aria-label={`${theme.name} theme`}
      className={cn('press flex min-w-0 flex-col gap-1 rounded-2xl p-1.5', active && 'picked')}
    >
      <span className="relative block h-[4.25rem] overflow-hidden rounded-xl border" style={{ background: `linear-gradient(180deg, ${hsl(v.background)} 15%, ${toward(v, theme.mode === 'dark' ? 42 : 30)} 85%)`, borderColor: hsl(v.border) }}>
        <span className="absolute inset-0" style={{ background: toward(v, 58), clipPath: 'polygon(0 100%, 0 62%, 16% 44%, 30% 66%, 44% 54%, 74% 68%, 88% 46%, 100% 60%, 100% 100%)' }} />
        <span className="absolute inset-0" style={{ backgroundImage: `linear-gradient(135deg, ${hsl(v['brand-from'])}, ${hsl(v['brand-to'])})`, clipPath: 'polygon(20% 100%, 58% 20%, 96% 100%)' }} />
        <span className="absolute inset-0" style={{ background: 'rgb(0 0 0 / .28)', clipPath: 'polygon(20% 100%, 58% 20%, 53% 52%, 60% 100%)' }} />
        <span className="absolute left-2 top-2 h-1.5 w-1/3 rounded-full" style={{ background: hsl(v.foreground) }} />
        <span className="absolute inset-x-1.5 bottom-1.5 flex h-4 items-center rounded-md px-1.5" style={{ background: hsl(v.card) }}>
          <span className="h-1 w-3/5 rounded-full" style={{ background: hsl(v['muted-foreground']) }} />
        </span>
      </span>
      <span className="-mx-1 text-balance text-sm font-medium leading-tight tracking-tight">{theme.name}</span>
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
      <div className="flex flex-col gap-3">
        <p className="font-medium">Your own theme</p>
        <CustomThemeEditor
          initial={cleanCustomTheme(settings?.customTheme) ?? DEFAULT_CUSTOM}
          onSave={c => void pick(CUSTOM_THEME, c).then(() => setEditing(false))}
          onCancel={() => setEditing(false)}
        />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div id="theme--auto" className="flex flex-col gap-3">
        <label className="flex items-center gap-4">
          <span className="min-w-0 flex-1">
            <span className="block font-medium">Day and night themes</span>
            <span className="block text-sm text-muted-foreground">One for each, following your phone’s light and dark mode</span>
          </span>
          <Switch checked={!!auto} onCheckedChange={on => void follow(on)} />
        </label>
        {auto && (
          <Segmented
            size="sm"
            value={slot}
            options={[{ value: 'day', label: 'Day' }, { value: 'night', label: 'Night' }]}
            onChange={setSlot}
          />
        )}
      </div>
      {(['dark', 'light'] as const).map(mode => (
        <div key={mode} className="flex flex-col gap-2">
          <p className="font-medium">{mode === 'dark' ? 'Dark' : 'Light'}</p>
          <div className="-mx-1.5 grid grid-cols-3">
            {THEMES.filter(t => t.mode === mode).map(t => (
              <Swatch key={t.id} theme={t} active={t.id === active} onPick={() => void pick(t.id)} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-col gap-2">
        <p className="font-medium">Your own</p>
        <div className="-mx-1.5 grid grid-cols-3">
          {own && <Swatch theme={own} active={active === CUSTOM_THEME} onPick={() => void pick(CUSTOM_THEME)} />}
          <button type="button" onClick={() => setEditing(true)} className="press flex min-w-0 flex-col gap-1 rounded-2xl p-1.5">
            <span className="flex h-[4.25rem] items-center justify-center rounded-xl border border-dashed border-foreground/25 text-muted-foreground">
              {own ? <Pencil size={18} /> : <Plus size={20} />}
            </span>
            <span className="text-balance text-sm font-medium leading-tight">{own ? 'Edit colours' : 'Make your own'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
