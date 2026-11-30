/**
 * The app's own sounds (November 2026): a chime when a rest runs out on a phone that can't vibrate
 * (an iPhone: useRestTimer), and, for a stretching session with the phone out of sight, a chime
 * when a hold runs out and a single note when the next one starts by itself. Made with Web Audio,
 * so there's no file to load and it works offline. A page may only make sound once it has been
 * touched (iOS, and Chrome's autoplay rule), so the tap that starts a rest or a hold calls
 * `unlockSound` first. It plays at media volume over the user's music, never stopping it (Safari
 * plays Web Audio as "ambient" sound), and an iPhone on silent stays silent; Settings → Extras →
 * Sounds turns it off.
 */
import { extraOn } from '@/features/settings/extras'

let ctx: AudioContext | null = null
// Out of sight since it was made: iOS can leave it silent afterwards, even while it says 'running'
// (WebKit bugs 263627, 276016, 291892), so the next tap makes a new one
let away = false

function followVisibility(): void {
  if (document.visibilityState === 'hidden') away = true
  // Back in front: wake it for a rest that ends before the next tap (suspend and resume is what brings iOS's back)
  else if (ctx) void ctx.suspend().then(() => ctx?.resume()).catch(() => {})
}

/** Call from a tap: makes the page able to play sound from then on. */
export function unlockSound(): void {
  try {
    if (ctx && away) {
      void ctx.close().catch(() => {})
      ctx = null
    }
    away = false
    if (!ctx) {
      ctx = new AudioContext()
      document.addEventListener('visibilitychange', followVisibility) // the same function is only added once
    }
    if (ctx.state !== 'running') void ctx.resume()
  } catch {
    // No Web Audio here: the buzz and the screen still say it
  }
}

/** Soft bell-like notes: [frequency in Hz, seconds after now]. */
function play(notes: readonly (readonly [number, number])[]): void {
  // The key is from when it was only the stretches' sounds (Settings → Extras → Sounds)
  if (!ctx || ctx.state !== 'running' || !extraOn('stretchSounds')) return
  const now = ctx.currentTime
  for (const [freq, delay] of notes) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.frequency.value = freq
    // A quick swell and a long fade, like a small bell
    gain.gain.setValueAtTime(0.0001, now + delay)
    gain.gain.exponentialRampToValueAtTime(0.3, now + delay + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.8)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + delay)
    osc.stop(now + delay + 0.85)
  }
}

/** Two rising notes: a rest or a hold is over. */
export const chime = () => play([[784, 0], [1175, 0.14]])

/** One lower note: the next hold starts. */
export const cue = () => play([[587, 0]])
