import { Link, useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, Copy, Pencil, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import FullScreen from '@/components/FullScreen'
import Vista, { OnTop } from '@/components/Vista'
import { Button } from '@/components/ui/button'
import { db } from '@/db'
import { cn } from '@/lib/utils'
import { estimateKcal, routineMet } from '@/lib/workoutMath'
import { routineAims } from '@/features/workouts/aims'
import { WEEKDAY_SHORT, WEEK_ORDER } from '@/features/workouts/categories'
import { useRoutineOrTemplate, copyTemplate } from '@/features/workouts/hooks/useRoutines'
import { useExerciseMap, useRoutineMinutes } from '@/features/workouts/hooks/useExercises'
import { useActiveWorkout } from '@/features/workouts/hooks/useActiveWorkout'
import RoutineExercises from '@/features/workouts/components/RoutineExercises'
import { PEAK_LABELS, routinePeaks, SCENE, sceneOfPeaks } from '@/features/workouts/routineRange'
import { useShareRoutineLink } from '@/features/leaderboard/useShareRoutineLink'
import { useCalm } from '@/hooks/useCalm'
import { useGoBack } from '@/hooks/useGoBack'
import { toneStyle, usePhotoTone } from '@/features/workouts/photoTone'

export default function RoutineDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const goBack = useGoBack('/workouts')
  const calm = useCalm()
  const data = useRoutineOrTemplate(id)
  const image = data && 'image' in data.routine ? data.routine.image : undefined
  // The title and buttons in colours that read over the routine's photo
  const tone = usePhotoTone(image, 'top')
  const exerciseMap = useExerciseMap()
  const minutesFor = useRoutineMinutes()
  const latestWeight = useLiveQuery(() => db.bodyMetrics.orderBy('date').last(), [])
  const { startFromRoutine } = useActiveWorkout()
  const shareLink = useShareRoutineLink()
  const peaks = useLiveQuery(async () => (data ? routinePeaks(data.routine.exercises) : undefined), [data])
  const read = useLiveQuery(async () => (data ? routineAims(data.routine, data.kind === 'template').catch(() => null) : undefined), [data])

  if (data === undefined) return null
  if (data === null) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-muted-foreground">This routine doesn’t exist anymore.</p>
        <Button onClick={() => navigate('/workouts', { replace: true })}>Back to workouts</Button>
      </div>
    )
  }

  const { routine, kind } = data
  const minutes = minutesFor(routine)
  const kcal = estimateKcal(routineMet(routine.exercises, id => exerciseMap.get(id), routine.category), latestWeight?.weightKg, minutes)
  const days = WEEK_ORDER.filter(d => routine.scheduleDays.includes(d)).map(d => WEEKDAY_SHORT[d]).join(', ')
  const range = peaks?.length ? sceneOfPeaks(routine.exercises, peaks) : undefined

  async function saveTemplate() {
    const newId = await copyTemplate(data!.routine)
    toast.success('Saved to your routines')
    navigate(`/workouts/routine/${newId}`, { replace: true })
  }

  return (
    <FullScreen className="pb-[calc(env(safe-area-inset-bottom)+7rem)]">
      <Vista
        morph={`routine-hero:${routine.uuid}`}
        photo={image}
        height={SCENE}
        ranges={range ? [range] : []}
        over={range && peaks!.length <= PEAK_LABELS && (
          <div className="text-foreground" style={toneStyle(tone)}>
            {read?.aims.map((aim, i) => aim?.tag?.weight && <OnTop key={i} range={range} at={i}>{parseFloat(aim.tag.weight)}</OnTop>)}
          </div>
        )}
      >
        <div className="text-foreground" style={toneStyle(tone)}>
          <div className="-mx-2 flex items-center gap-1.5 pt-1">
            <button type="button" onClick={goBack} className="press on-sky mr-auto" aria-label="Back"><ChevronLeft size={24} /></button>
            {kind === 'routine' && (
              <>
                <button type="button" onClick={() => void shareLink({ routineId: routine.uuid, title: routine.name })} className="press on-sky" aria-label="Share routine"><Share2 size={19} /></button>
                <Link to={`/workouts/routine/${routine.uuid}/edit?copy=1`} className="press on-sky" aria-label="Make a copy"><Copy size={19} /></Link>
                <Link to={`/workouts/routine/${routine.uuid}/edit`} state={{ fromRoutine: true }} className="press on-sky" aria-label="Edit routine"><Pencil size={19} /></Link>
              </>
            )}
          </div>
          <h1 className="mt-2 text-balance text-2xl font-bold">{routine.name}</h1>
          <p className="mt-0.5 text-sm font-medium text-foreground/75">{days && `${days}, `}{minutes} min, about {kcal} kcal</p>
          {routine.notes && <p className="mt-1.5 text-sm text-foreground/75">{routine.notes}</p>}
        </div>
      </Vista>

      <div className={cn('relative', calm ? 'mt-6' : '-mt-4')}>
        <RoutineExercises routine={routine} read={read} exerciseMap={exerciseMap} />
      </div>

      {/* Sticky actions */}
      <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-background from-60% to-transparent px-5 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-8">
        <div className="mx-auto flex max-w-md gap-2">
          {kind === 'template' && (
            <Button variant="secondary" size="lg" className="flex-1 px-4" onClick={() => void saveTemplate()}>Save to mine</Button>
          )}
          <Button size="lg" className="flex-1 px-4" onClick={() => void startFromRoutine(routine, kind === 'template')} disabled={routine.exercises.length === 0}>
            Start workout
          </Button>
        </div>
      </div>
    </FullScreen>
  )
}
