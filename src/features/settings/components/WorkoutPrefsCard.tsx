import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import MusicAppSheet from '@/features/workouts/components/MusicAppSheet'
import WorkoutScreenOptions from '@/features/workouts/components/WorkoutScreenOptions'
import { chooseMusicApp, musicApp, useMusicApp } from '@/features/workouts/music'
import GymsCard from './GymsCard'

/** Settings → Workouts: the workout screen, your gyms, the music app, and the way to the plan. */
export default function WorkoutPrefsCard() {
  const musicId = useMusicApp(s => s.id)
  const music = musicApp(musicId)
  const [pickingMusic, setPickingMusic] = useState(false)

  return (
    <>
      <div id="workouts--screen" className="flex flex-col gap-3 rounded-3xl bg-card p-4">
        <div>
          <p className="font-medium">Workout screen</p>
          <p className="text-xs text-muted-foreground">The new one, or the one from before, and what it shows. The sliders at the top of a workout open this too.</p>
        </div>
        <WorkoutScreenOptions />
      </div>
      <GymsCard />
      <button type="button" onClick={() => setPickingMusic(true)} className="flex items-center gap-3 rounded-3xl bg-card p-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Music app</span>
          <span className="block text-xs text-muted-foreground">The music button on the workout screen opens it (on this device)</span>
        </span>
        <span className="shrink-0 text-sm text-muted-foreground">{music?.name ?? 'Choose'}</span>
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </button>
      <MusicAppSheet
        open={pickingMusic}
        onOpenChange={setPickingMusic}
        current={musicId}
        onPick={app => { chooseMusicApp(app.id); setPickingMusic(false) }}
      />
      <Link to="/workouts/plan" className="flex items-center gap-3 rounded-3xl bg-card p-4">
        <span className="min-w-0 flex-1">
          <span className="block font-medium">Your plan</span>
          <span className="block text-xs text-muted-foreground">Schedule, weekly goal and rest timer</span>
        </span>
        <ChevronRight size={18} className="shrink-0 text-muted-foreground" />
      </Link>
    </>
  )
}
