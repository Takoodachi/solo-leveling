/** A workout with nothing in it yet. */
export default function EmptyWorkout() {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl bg-card px-6 py-12 text-center">
      <p className="font-semibold">Empty workout</p>
      <p className="text-sm text-muted-foreground">Add your first exercise to start logging sets.</p>
    </div>
  )
}
