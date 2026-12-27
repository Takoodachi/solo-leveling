import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Bell, ChevronRight, ClipboardList, Cloud, DatabaseBackup, Dumbbell, Footprints, HeartPulse, LayoutGrid, Palette, PanelBottom, Scale, Smartphone, ToggleRight, Trophy } from 'lucide-react'
import UnitsCard from '@/features/settings/components/UnitsCard'
import { unitsOf } from '@/features/settings/units'
import PageHeader from '@/components/PageHeader'
import Logo from '@/components/Logo'
import { NAV_CHOICES, navTabsFrom } from '@/components/navTabs'
import { useAuthStore } from '@/features/auth/authStore'
import SettingsSection from '@/features/settings/components/SettingsSection'
import AccountCard from '@/features/settings/components/AccountCard'
import ThemePicker from '@/features/settings/components/ThemePicker'
import WallpaperCard from '@/features/settings/components/WallpaperCard'
import CardStylePicker from '@/features/settings/components/CardStylePicker'
import ShapeCard from '@/features/settings/components/ShapeCard'
import { CARD_STYLES, cardStyleOf } from '@/features/settings/cardStyle'
import NavBarCard from '@/features/settings/components/NavBarCard'
import HomeLayoutCard from '@/features/settings/components/HomeLayoutCard'
import WorkoutPrefsCard from '@/features/settings/components/WorkoutPrefsCard'
import ExtrasCard from '@/features/settings/components/ExtrasCard'
import SettingsSearch from '@/features/settings/components/SettingsSearch'
import { extraOn, extrasHere } from '@/features/settings/extras'
import { musicApp, useMusicApp } from '@/features/workouts/music'
import { gymsOf } from '@/features/workouts/gyms'
import AppShortcutsCard from '@/features/settings/components/AppShortcutsCard'
import ExportButton from '@/features/settings/components/ExportButton'
import ImportButton from '@/features/settings/components/ImportButton'
import SavedCopies from '@/features/settings/components/SavedCopies'
import { APP_SHORTCUTS, appShortcutsFrom } from '@/features/settings/appShortcuts'
import { useSettings } from '@/features/settings/hooks/useSettings'
import { dayAndNight } from '@/features/settings/themes'
import { HOME_WIDGETS, homeWidgetsFrom } from '@/features/dashboard/homeWidgets'
import ShareCard from '@/features/leaderboard/components/ShareCard'
import { isSharing } from '@/features/leaderboard/api'
import HealthStepsCard from '@/features/health/components/HealthStepsCard'
import AppleHealthCard from '@/features/shortcuts/components/AppleHealthCard'
import RemindersCard from '@/features/reminders/components/RemindersCard'
import { REMINDERS, reminderPrefs } from '@/features/reminders/reminders'
import { isAndroidApp, isApple } from '@/lib/native'
import { isSupabaseConfigured } from '@/lib/supabase'

const APP_VERSION = '0.6.0'
/** Taps on the version line that bring Backup out: it's the owner's, friends needn't see it (November 2026). */
const BACKUP_TAPS = 7

/**
 * App settings (the Settings tab). Who you are and your goals live on Profile. Every section is
 * a row that opens on a tap, with what's set now written under its name.
 */
export default function SettingsPage() {
  const signedIn = useAuthStore(s => !!s.userId)
  const email = useAuthStore(s => s.session?.user.email)
  const { settings } = useSettings()
  const reminders = reminderPrefs(settings)
  const remindersOn = REMINDERS.filter(r => reminders[r.kind].on).length
  const [left, right] = navTabsFrom(settings)
  const shortcuts = appShortcutsFrom(settings)
  const music = musicApp(useMusicApp(s => s.id))
  const [taps, setTaps] = useState(0)
  const [query, setQuery] = useState('')
  const extrasOff = extrasHere(signedIn).filter(x => !extraOn(x.key, settings?.extras)).length

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Settings" bar={false} />
      <SettingsSearch query={query} onQuery={setQuery} />
      {/* While searching, the results stand in for the sections */}
      {!query.trim() && (
        <>
          {/* Who you are to the app, how it looks, how it works */}
          <div className="rows rounded-3xl bg-card empty:hidden">
            {isSupabaseConfigured && (
              <SettingsSection id="account" title="Account & sync" summary={email ?? (signedIn ? 'Waiting for a connection' : 'Not signed in')} Icon={Cloud}>
                <AccountCard />
              </SettingsSection>
            )}
            {signedIn && (
              <SettingsSection id="sharing" title="Leaderboard" summary={isSharing(settings) ? 'Sharing with friends' : 'Not sharing'} Icon={Trophy}>
                <ShareCard />
              </SettingsSection>
            )}
            {signedIn && isApple() && (
              <SettingsSection id="apple-health" title="Apple Health" summary="Steps, water and supplements from Shortcuts" Icon={HeartPulse}>
                <AppleHealthCard />
              </SettingsSection>
            )}
            {isAndroidApp() && (
              <SettingsSection id="steps" title="Steps" summary="From Samsung Health" Icon={Footprints}>
                <HealthStepsCard />
              </SettingsSection>
            )}
          </div>
          <div className="rows rounded-3xl bg-card">
            <SettingsSection id="theme" title="Theme" summary={`${[...new Set(dayAndNight(settings).map(t => t.name))].join(' / ')}, ${CARD_STYLES.find(s => s.id === cardStyleOf(settings?.cardStyle))?.name} cards`} Icon={Palette}>
              <ThemePicker />
              <CardStylePicker />
              <ShapeCard />
              <WallpaperCard />
            </SettingsSection>
            <SettingsSection id="home-screen" title="Home screen" summary={`${homeWidgetsFrom(settings).length} of ${HOME_WIDGETS.length} cards shown`} Icon={LayoutGrid}>
              <HomeLayoutCard />
            </SettingsSection>
            <SettingsSection id="bottom-bar" title="Bottom bar" summary={`${NAV_CHOICES[left].label}, ${NAV_CHOICES[right].label}`} Icon={PanelBottom}>
              <NavBarCard />
            </SettingsSection>
            {isAndroidApp() && (
              <SettingsSection id="app-icon" title="App icon" summary={shortcuts.map(id => APP_SHORTCUTS[id].label).join(', ') || 'No shortcuts'} Icon={Smartphone}>
                <AppShortcutsCard />
              </SettingsSection>
            )}
          </div>
          <div className="rows rounded-3xl bg-card">
            <SettingsSection id="workouts" title="Workouts" summary={[settings?.look?.workout === 'classic' && 'Classic screen', settings?.workoutTips === false ? 'Tips off' : 'Tips on', gymsOf(settings).length > 1 && `${gymsOf(settings).length} gyms`, music?.name].filter(Boolean).join(', ')} Icon={Dumbbell}>
              <WorkoutPrefsCard />
            </SettingsSection>
            <SettingsSection id="reminders" title="Reminders" summary={remindersOn ? `${remindersOn} on` : 'None on'} Icon={Bell}>
              <RemindersCard />
            </SettingsSection>
            <SettingsSection id="units" title="Units" summary={`${unitsOf(settings).weight}, ${unitsOf(settings).height === 'cm' ? 'cm' : 'ft, in'}`} Icon={Scale}>
              <UnitsCard />
            </SettingsSection>
            <SettingsSection id="extras" title="Extras" summary={extrasOff ? `${extrasOff} off` : 'All on'} Icon={ToggleRight}>
              <ExtrasCard />
            </SettingsSection>
            <Link id="setup" to="/setup" className="press-row flex min-h-16 items-center gap-4 py-2.5">
              <ClipboardList size={22} className="shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Setup questions</span>
                <span className="block truncate text-sm text-muted-foreground">Answer them again to refit the app</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-muted-foreground" />
            </Link>
            {taps >= BACKUP_TAPS && (
              <SettingsSection id="backup" title="Backup" summary="Weekly copies, export and import" Icon={DatabaseBackup}>
                <div className="flex flex-col gap-3">
                  <p className="text-sm text-muted-foreground">A JSON copy of your data, independent of cloud sync.</p>
                  <div className="flex gap-2">
                    <ExportButton />
                    <ImportButton />
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">Once a week a copy is also kept on this device, the last four of them. Signing out removes them.</p>
                  <SavedCopies onDone={() => toast.success('Your copy is back')} />
                </div>
              </SettingsSection>
            )}
          </div>
          <button
            type="button"
            onClick={() => setTaps(n => n + 1)}
            className="mx-auto flex items-center justify-center gap-2 text-sm text-muted-foreground"
          >
            <Logo size={16} /> Solo Leveling v{APP_VERSION}
          </button>
        </>
      )}
    </div>
  )
}
