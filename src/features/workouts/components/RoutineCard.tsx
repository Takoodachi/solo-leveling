import { Link } from 'react-router-dom'
import type { RoutineExercise } from '@/types'
import { plural } from '@/lib/format'
import { useMorphLink } from '@/hooks/useMorphLink'
import { toneStyle, usePhotoTone } from '../photoTone'
import RoutineArt from './RoutineArt'
import RoutineRange from './RoutineRange'

interface Props {
  /** The routine's id: its page, and what the card grows into there (lib/morph.ts). */
  id: string
  name: string
  exercises: RoutineExercise[]
  minutes: number
  /** A few words before the count: the days it's planned for, a template's level. */
  first?: string
  /** The routine's own photo. */
  image?: string
}

/** A routine in a list: its name and size, and the ground it covers. */
export default function RoutineCard({ id, name, exercises, minutes, first, image }: Props) {
  const to = `/workouts/routine/${id}`
  // Text and fade in the colours that read over this photo, whatever the theme
  const tone = usePhotoTone(image, 'left')
  const morphLink = useMorphLink()
  return (
    <Link
      to={to}
      data-morph={`routine-card:${id}`}
      onClick={morphLink(to, `routine-hero:${id}`)}
      style={toneStyle(tone)}
      className="relative flex min-h-[5.75rem] items-center overflow-hidden rounded-3xl bg-card py-3.5 pl-5 text-foreground"
    >
      <RoutineArt image={image} />
      <RoutineRange exercises={exercises} height={64} className="absolute bottom-0 right-0 w-[46%] [mask-image:linear-gradient(90deg,transparent,#000_28%)]" />
      <span className="relative block w-[60%]">
        <span className="block text-balance font-heading text-lg font-bold tracking-tight">{name}</span>
        <span className="mt-0.5 block text-sm text-muted-foreground">
          {first && <span className="block font-medium text-foreground/80">{first}</span>}
          {plural(exercises.length, 'exercise')}, {minutes} min
        </span>
      </span>
    </Link>
  )
}
