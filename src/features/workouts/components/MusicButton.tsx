import { useState } from 'react'
import { Music2 } from 'lucide-react'
import MusicAppSheet from './MusicAppSheet'
import { chooseMusicApp, musicApp, openMusicApp, useMusicApp } from '../music'

/** The workout screen's way to the music: opens the music app chosen on this device, asking which the first time. `row`: as a labelled line, in the screen's Customize sheet. */
export default function MusicButton({ row = false }: { row?: boolean }) {
  const id = useMusicApp(s => s.id)
  const app = musicApp(id)
  const [picking, setPicking] = useState(false)
  const label = app ? `Open ${app.name}` : 'Choose your music app'

  return (
    <>
      <button
        type="button"
        onClick={() => (app ? void openMusicApp(app) : setPicking(true))}
        className={row
          ? 'press flex h-12 w-full items-center justify-center gap-2 rounded-full bg-secondary text-sm font-semibold hover:bg-accent'
          : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-accent'}
        aria-label={label}
      >
        <Music2 size={row ? 16 : 20} /> {row && label}
      </button>
      <MusicAppSheet
        open={picking}
        onOpenChange={setPicking}
        current={id}
        onPick={picked => {
          chooseMusicApp(picked.id)
          setPicking(false)
          void openMusicApp(picked)
        }}
      />
    </>
  )
}
