import { formatDurationMin } from '@/lib/format'
import { formatVolume } from '@/lib/workoutMath'
import { fromKg } from '@/features/workouts/units'
import { useLook } from '@/features/settings/look'
import { useUnits } from '@/features/settings/units'
import { drawHeader, drawHeading, drawRankRow, drawTiles, finishCard, fit, font, FG, FOOTER_Y, PAD, CARD_W, startCard, type CardOwner, type Tile } from '@/features/share/card'
import { headline } from './headline'
import { periodLabel } from './period'
import { PERIOD_SCENE, marksOf, sceneOfPeriod } from './periodRange'
import type { Recap } from './recap'

/**
 * The recap as a picture for the group chat (drawing in features/share/card.ts), under the same
 * range as its page. Training, steps, rank and new bests only: food and body weight stay private,
 * as on the leaderboard.
 */

function stats(recap: Recap): Tile[] {
  const { training, steps } = recap
  const out: Tile[] = []
  if (training.workouts > 0) out.push({ value: String(training.workouts), label: training.workouts === 1 ? 'Workout' : 'Workouts' })
  if (training.activeMin > 0) out.push({ value: formatDurationMin(Math.round(training.activeMin)), label: 'Training time' })
  if (training.volume > 0) out.push({ value: formatVolume(training.volume, useUnits.getState().weight), label: `Lifted in ${training.sets} sets` })
  if (steps.total > 0) out.push({ value: steps.total.toLocaleString(), label: 'Steps' })
  if (training.cardioKm > 0) out.push({ value: `${training.cardioKm.toFixed(1)} km`, label: 'Cardio' })
  return out.slice(0, 4)
}

export async function renderRecapCard(recap: Recap, owner: CardOwner, current: boolean): Promise<Blob> {
  const { canvas, ctx, paint, accent } = await startCard()
  const first = owner.name.split(/\s+/)[0]
  let y = await drawHeader(ctx, paint, owner, {
    title: `${first ? `${first}’s` : 'My'} ${recap.period}`,
    subtitle: `${periodLabel(recap.period, recap.dates[0])}${current ? ', so far' : ''}`,
    headline: headline(recap, { shared: true }),
  }, useLook.getState().calm ? undefined : {
    range: sceneOfPeriod(recap.period, recap.dayMinutes),
    height: PERIOD_SCENE,
    marks: marksOf(recap.period, recap.dates),
  })
  y = drawTiles(ctx, y, stats(recap))

  if (recap.rank) {
    const { from: was, to: now } = recap.rank
    const up = !was || now.step > was.step
    const gained = was ? now.rating - was.rating : 0
    const note = up ? (was ? `up from ${was.label}` : 'your first') : gained > 0 ? `+${gained} rating` : 'held'
    y = await drawRankRow(ctx, y, { label: 'Overall rank', rank: now, note })
  }

  // New bests, as many as fit above the footer
  if (recap.bests.length && y + 112 < FOOTER_Y - 40) {
    drawHeading(ctx, y, 'New bests', recap.bests.length, accent)
    y += 56
    for (const b of recap.bests) {
      if (y + 52 > FOOTER_Y - 40) break
      const unit = useUnits.getState().weight
      const value = b.kind === '1rm' ? `${fromKg(b.from, unit)} → ${fromKg(b.to, unit)} ${unit}` : `${b.from} → ${b.to} km`
      font(ctx, 600, 30)
      const vw = ctx.measureText(value).width
      ctx.fillStyle = FG
      ctx.fillText(fit(ctx, b.name, CARD_W - PAD * 2 - vw - 32), PAD, y + 40)
      ctx.fillStyle = accent
      ctx.fillText(value, CARD_W - PAD - vw, y + 40)
      y += 52
    }
  }
  return finishCard(canvas, ctx, accent)
}
