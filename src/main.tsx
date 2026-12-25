import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { seedDatabase } from '@/db/seed'
import { restoreDraftFromStorage } from '@/features/workouts/store'
import App from './App'
import './index.css'
import { applyCachedTheme } from '@/features/settings/themes'
import { applyCachedCardStyle } from '@/features/settings/cardStyle'
import { applyShape, useLook } from '@/features/settings/look'
import { isLoadingAhead } from '@/lib/lazyAhead'
import { backgroundBridge, runBackgroundSteps } from '@/features/health/backgroundSteps'
import { quickLogBridge, runQuickLog } from '@/features/reminders/quickLogTask'
import { keepUpToDate } from '@/lib/appUpdate'

// Ask the browser not to evict our IndexedDB under storage pressure (best-effort;
// installed home-screen apps on iOS are already exempt from Safari's 7-day cap).
void navigator.storage?.persist?.().catch(() => false)

/**
 * Full-screen error with a Reload button, drawn outside React so it still shows
 * after React has unmounted the app. Never leave the user on a black screen.
 */
function renderFatal(title: string, err: unknown) {
  document.getElementById('fatal-error')?.remove()
  const box = document.createElement('div')
  box.id = 'fatal-error'
  box.setAttribute('role', 'alert')
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;text-align:center;font-family:system-ui;color:#fafafa;background:#0a0a0b'
  const heading = document.createElement('p')
  heading.textContent = title
  heading.style.fontWeight = '600'
  const detail = document.createElement('p')
  detail.textContent = err instanceof Error ? err.message : String(err)
  detail.style.cssText = 'font-size:13px;color:#8e8e95;max-width:320px;word-break:break-word'
  const retry = document.createElement('button')
  retry.textContent = 'Reload'
  retry.style.cssText = 'margin-top:8px;padding:10px 20px;border-radius:999px;background:#fafafa;color:#0a0a0b;font-weight:600;border:0'
  retry.onclick = () => location.reload()
  box.append(heading, detail, retry)
  document.body.append(box)
}

// After a deploy, a page still running the previous build can request code chunks
// that no longer exist. Reloading picks up the new build; guard against reload loops.
const RELOAD_KEY = 'solo:chunkReloadAt'

function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return /dynamically imported module|Importing a module script failed|error loading dynamically imported|Expected a JavaScript/i.test(msg)
}

function reloadOnce(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < 30_000) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // storage unavailable — still try one reload
  }
  location.reload()
  return true
}

window.addEventListener('vite:preloadError', event => {
  event.preventDefault()
  // A screen being fetched ahead of time (lib/lazyAhead.ts): nobody asked for it yet, so nothing to do
  if (isLoadingAhead()) return
  if (!reloadOnce()) renderFatal('A new version of the app is available.', 'Reload to finish updating.')
})

function startApp(): void {
  // Paint the last-used theme, card style, corners and text size before the first render, so launches don't flash the defaults.
  applyCachedTheme()
  applyCachedCardStyle()
  applyShape(useLook.getState())
  // A new release reaches a page that's already running, not only the next launch (lib/appUpdate.ts)
  keepUpToDate()

  Promise.all([seedDatabase(), restoreDraftFromStorage()])
    .then(() => {
      const root = document.getElementById('root')
      if (!root) throw new Error('#root element not found')
      createRoot(root, {
        // A render error unmounts the whole tree; show what happened instead of a blank page.
        onUncaughtError(error) {
          console.error('Uncaught app error:', error)
          if (isChunkLoadError(error) && reloadOnce()) return
          renderFatal('Something went wrong.', error)
        },
      }).render(
        <StrictMode>
          <App />
        </StrictMode>,
      )
    })
    .catch((err: unknown) => {
      console.error('Failed to initialize database:', err)
      renderFatal('The app couldn’t open its local database.', err)
    })
}

// The Android app loads this page off-screen with a bridge on the window for jobs done while
// it's closed: a reminder's log button (features/reminders/quickLogTask.ts) or the background
// step sync (features/health/backgroundSteps.ts). Do the job and draw nothing.
const quickLog = quickLogBridge()
const background = backgroundBridge()
if (quickLog) void runQuickLog(quickLog)
else if (background) void runBackgroundSteps(background)
else startApp()
