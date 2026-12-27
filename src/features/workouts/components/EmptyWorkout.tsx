import Peak from '@/components/Peak'

/** A workout with nothing in it yet. */
export default function EmptyWorkout() {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Peak plan width={88} height={54} className="text-muted-foreground" />
      <p className="mt-5 font-heading text-lg font-bold">Nothing in it yet</p>
      <p className="mt-1 text-sm text-muted-foreground">Add your first exercise to start logging sets.</p>
    </div>
  )
}
