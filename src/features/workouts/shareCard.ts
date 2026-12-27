import { format, parseISO } from 'date-fns'
import type { WeightUnit, WorkoutSetWithExercise, WorkoutWithSets } from '@/types'
import { formatDurationMin, plural } from '@/lib/format'
import { formatKm } from '@/lib/cardio'
import { drawRanges, drawSky, mixRgb, paintOf, rgbCss, rgbOf, rgbOfHex, type Paint, type RGB } from '@/lib/terrain'
import { REGION_LABEL, type MuscleRegion } from '@/features/ranks/standards'
import type { RankUp } from '@/features/ranks/computeRanks'
import { BADGES } from '@/features/ranks/components/badgeArt'
import { badgeImage } from '@/features/ranks/components/badgeImage'
import { BACK, CENTER_BACK, CENTER_FRONT, FRONT, type Shape } from '@/features/ranks/components/bodygraphShapes'
import { initials } from '@/features/settings/avatar'
import { useLook } from '@/features/settings/look'
import { activeTheme } from '@/features/settings/themes'
import { BODY, HEADING, fit, loadImage, logo, wrap, type CardOwner, type Ctx } from '@/features/share/card'
import { describeBest, type NewBest } from './hooks/useWorkoutHistory'
import { describeSet } from './describeSet'
import { LISTED, MIN_ALPHA, bodyMap } from './musclesWorked'
import { DONE_SCENE, PEAK_LABELS, sceneOfWorkout, topWeight } from './routineRange'
import { groupByExercise, summaryStats } from './summaryStats'
import { shownWeight } from './units'

/**
 * A workout's summary screen as a picture: the owner's name and photo, then the screen itself in
 * its order (its peaks, the figures, the body map, rank ups, new bests, every exercise set by
 * set), drawn on a canvas in the theme's colours. It's laid out in CSS pixels on a phone-wide
 * page, with the same sizes as the screen, and drawn 1080 px wide. The workout's notes, heart
 * rate and calorie estimate stay off it; everything else on it is already on the screen.
 */

export interface WorkoutShare {
  workout: WorkoutWithSets
  bests: NewBest[]
  rankUps: RankUp[]
  /** The unit each exercise's sets read in, as in the app (its own, else the account's). */
  unitOf: (exerciseId: string) => WeightUnit
  /** The unit everything else is shown in (Settings → Units). */
  unit: WeightUnit
}

const sentence = (parts: string[]) => `${parts.slice(0, -1).join(', ')}${parts.length > 1 ? ' and ' : ''}${parts[parts.length - 1]}.`

/** The line sent with the image: "6 exercises, 15 sets, 1 new best and 1 rank-up." */
export function workoutHeadline({ workout, bests, rankUps }: WorkoutShare): string {
  const lifts = workout.sets.filter(s => s.exercise.type !== 'cardio' && s.exercise.type !== 'flexibility')
  const stretches = new Set(workout.sets.filter(s => s.exercise.type === 'flexibility').map(s => s.exerciseId)).size
  const km = workout.sets.reduce((n, s) => n + (s.exercise.type === 'cardio' ? (s.distanceKm ?? 0) : 0), 0)
  const parts: string[] = []
  if (lifts.length) parts.push(plural(new Set(lifts.map(s => s.exerciseId)).size, 'exercise'), plural(lifts.length, 'set'))
  if (stretches) parts.push(`${stretches} stretch${stretches === 1 ? '' : 'es'}`)
  if (km > 0) parts.push(`${formatKm(km)} of cardio`)
  if (bests.length) parts.push(plural(bests.length, 'new best'))
  if (rankUps.length) parts.push(plural(rankUps.length, 'rank-up'))
  return parts.length ? sentence(parts) : `${formatDurationMin(workout.durationMin)} of training.`
}

// ---- Page and type, in CSS pixels (the screen's Tailwind sizes) ----

const W = 390
const OUT_W = 1080
/** iOS won't draw a canvas much past 16.7 million pixels: a very long workout is drawn smaller. */
const MAX_PX = 16_000_000
const GUTTER = 20
const PAD = 20
const GAP = 36
const TOP = 20
/** The page between its margins, and a card's inside. */
const WIDE = W - GUTTER * 2
const INNER = WIDE - PAD * 2
const X0 = GUTTER + PAD

interface Type { size: number; line: number; weight: number; heading?: boolean }
const SM: Type = { size: 13.5, line: 20, weight: 400 }
const BASE: Type = { size: 16, line: 23, weight: 500 }
const H2: Type = { size: 20, line: 25, weight: 700, heading: true }
const TITLE: Type = { size: 27, line: 32, weight: 700, heading: true }

function setType(ctx: Ctx, t: Type, weight = t.weight) {
  ctx.font = `${weight} ${t.size}px ${t.heading ? HEADING : BODY}`
}

/** One line of text in a line box of `t.line` starting at `top`, set the way the browser centres it. */
function say(ctx: Ctx, text: string, x: number, top: number, t: Type, color: string, align: CanvasTextAlign = 'left', weight = t.weight) {
  setType(ctx, t, weight)
  ctx.fillStyle = color
  ctx.textAlign = align
  ctx.fillText(text, x, top + t.line / 2 + 0.36 * t.size)
  ctx.textAlign = 'left'
}

/** Text width in `t`. */
function measure(ctx: Ctx, text: string, t: Type, weight = t.weight): number {
  setType(ctx, t, weight)
  return ctx.measureText(text).width
}

/** Text cut to `width` with an ellipsis, as it will be set in `t`. */
function cut(ctx: Ctx, text: string, width: number, t: Type, weight = t.weight): string {
  setType(ctx, t, weight)
  return fit(ctx, text, width)
}

// ---- Colours: the theme's own ----

interface Colors {
  paint: Paint
  bg: RGB
  card: RGB
  fg: RGB
  muted: RGB
  primary: RGB
  onPrimary: RGB
  from: RGB
  to: RGB
  /** How much of a tier's colour its text keeps (`--ink`, see lib/colors). */
  ink: number
  badgeGlow: number
  bodyLine: number
  muscleLine: number
  detailLine: number
  /** Settings → Theme → Corners. */
  round: number
}

function readColors(): Colors {
  const { mode, vars } = activeTheme()
  const style = getComputedStyle(document.documentElement)
  const num = (name: string, fallback: number) => {
    const v = parseFloat(style.getPropertyValue(name))
    return Number.isFinite(v) ? v : fallback
  }
  return {
    paint: paintOf(mode, vars),
    bg: rgbOf(vars.background),
    card: rgbOf(vars.card),
    fg: rgbOf(vars.foreground),
    muted: rgbOf(vars['muted-foreground']),
    primary: rgbOf(vars.primary),
    onPrimary: rgbOf(vars['primary-foreground']),
    from: rgbOf(vars['brand-from']),
    to: rgbOf(vars['brand-to']),
    ink: num('--ink', 100) / 100,
    badgeGlow: num('--badge-glow', 60) / 100,
    bodyLine: num('--body-line', 0.8),
    muscleLine: num('--muscle-line', 0.95),
    detailLine: num('--detail-line', 0.4),
    round: num('--round', 1),
  }
}

// ---- Blocks: each knows its height before anything is drawn, so the page can be sized first ----

interface Block {
  height: number
  draw: (ctx: Ctx, top: number) => void
}

/** A section of rows on one card, a hairline between them, under its heading. */
function listBlock(title: string, rows: Block[], c: Colors): Block | null {
  if (rows.length === 0) return null
  const body = rows.reduce((h, r) => h + r.height + 24, 0)
  return {
    height: H2.line + 12 + body,
    draw(ctx, top) {
      say(ctx, title, GUTTER, top, H2, rgbCss(c.fg))
      let y = top + H2.line + 12
      ctx.beginPath()
      ctx.roundRect(GUTTER, y, WIDE, body, 24 * c.round)
      ctx.fillStyle = rgbCss(c.card)
      ctx.fill()
      rows.forEach((row, i) => {
        if (i > 0) {
          ctx.fillStyle = rgbCss(c.fg, 0.07)
          ctx.fillRect(X0, y, INNER, 1)
        }
        row.draw(ctx, y + 12)
        y += row.height + 24
      })
    },
  }
}

function ownerLine(ctx: Ctx, top: number, owner: CardOwner, photo: HTMLImageElement | null, c: Colors) {
  const size = 36
  const mark = 24
  ctx.save()
  ctx.beginPath()
  ctx.arc(GUTTER + size / 2, top + size / 2, size / 2, 0, Math.PI * 2)
  if (photo) {
    ctx.clip()
    ctx.drawImage(photo, GUTTER, top, size, size)
  } else {
    const g = ctx.createLinearGradient(GUTTER, top, GUTTER + size, top + size)
    g.addColorStop(0, rgbCss(c.from))
    g.addColorStop(1, rgbCss(c.to))
    ctx.fillStyle = g
    ctx.fill()
    say(ctx, initials(owner.name.trim() || '?'), GUTTER + size / 2, top, { size: size * 0.36, line: size, weight: 700, heading: true }, rgbCss(c.onPrimary), 'center')
  }
  ctx.restore()
  const x = GUTTER + size + 12
  const name: Type = { ...BASE, line: size, weight: 600 }
  say(ctx, cut(ctx, owner.name.trim(), W - GUTTER - mark - 12 - x, name), x, top, name, rgbCss(c.fg))
  logo(ctx, W - GUTTER - mark * 0.92, top + (size - mark) / 2, mark, rgbCss(c.primary), rgbCss(c.fg))
}

/** A flag on a summit: the filled lucide icon, `size` px, its foot at (x, y). */
function flag(ctx: Ctx, x: number, y: number, size: number, color: string) {
  const k = size / 24
  ctx.save()
  ctx.translate(x - 12 * k, y - 23 * k)
  ctx.scale(k, k)
  ctx.fillStyle = ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.lineCap = ctx.lineJoin = 'round'
  const cloth = path('M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528')
  ctx.fill(cloth)
  ctx.stroke(cloth)
  ctx.restore()
}

/** The top of the picture: whose it is, the workout's name and day, and the ground it covered under them, as on the screen. */
function headBlock(workout: WorkoutWithSets, groups: WorkoutSetWithExercise[][], bests: NewBest[], unitOf: WorkoutShare['unitOf'], owner: CardOwner, photo: HTMLImageElement | null, c: Colors): Block {
  const words = 36 + 22 + TITLE.line + SM.line
  const range = groups.length > 0 && !useLook.getState().calm ? sceneOfWorkout(groups) : null
  return {
    height: words + (range ? DONE_SCENE - 16 : 0),
    draw(ctx, top) {
      const sceneTop = top + words
      if (range) {
        drawSky(ctx, W, sceneTop + DONE_SCENE, c.paint)
        ctx.drawImage(drawRanges(W, DONE_SCENE, ctx.getTransform().a, [range], 0.72, c.paint), 0, sceneTop, W, DONE_SCENE)
        if (groups.length <= PEAK_LABELS) groups.forEach((sets, i) => {
          const { x, h, z = 0.38 } = range.summits[i]
          const y = sceneTop + range.base + range.ground * z - h - 27
          const weight = topWeight(sets)
          if (weight) say(ctx, String(shownWeight(weight, unitOf(sets[0].exerciseId))), x * W, y, { ...BASE, line: 24, weight: 700, heading: true }, rgbCss(c.fg), 'center')
          if (bests.some(b => b.exerciseId === sets[0].exerciseId)) flag(ctx, x * W, y, 15, rgbCss(c.primary))
        })
      }
      ownerLine(ctx, top, owner, photo, c)
      say(ctx, cut(ctx, workout.name?.trim() || 'Workout', WIDE, TITLE), GUTTER, top + 36 + 22, TITLE, rgbCss(c.fg))
      say(ctx, format(parseISO(workout.date), 'EEEE, d MMMM'), GUTTER, top + 36 + 22 + TITLE.line, SM, rgbCss(c.fg, 0.75), 'left', 500)
    },
  }
}

const paths = new Map<string, Path2D>()
function path(d: string): Path2D {
  let p = paths.get(d)
  if (!p) paths.set(d, (p = new Path2D(d)))
  return p
}

/** One body figure (as MusclesWorked draws it), `w` wide with its top left at (x, y). */
function figure(ctx: Ctx, shapes: Shape[], center: Shape[], level: Map<MuscleRegion, number>, x: number, y: number, w: number, c: Colors) {
  const k = w / 164 // the figures' viewBox: 18 4 164 412
  const paint = (d: string, fill: string, line: string, width: number) => {
    ctx.fillStyle = fill
    ctx.fill(path(d))
    ctx.strokeStyle = line
    ctx.lineWidth = width
    ctx.stroke(path(d))
  }
  const bothHalves = (draw: () => void) => {
    draw()
    ctx.save()
    ctx.transform(-1, 0, 0, 1, 200, 0)
    draw()
    ctx.restore()
  }
  ctx.save()
  ctx.translate(x - 18 * k, y - 4 * k)
  ctx.scale(k, k)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  for (const s of center) paint(s.d, rgbCss(c.fg, 0.02), rgbCss(c.fg, c.bodyLine), 0.55)
  bothHalves(() => {
    for (const s of shapes) {
      const worked = s.region ? level.get(s.region) : undefined
      if (worked) paint(s.d, rgbCss(c.primary, MIN_ALPHA + (1 - MIN_ALPHA) * worked), rgbCss(c.primary, 0.9), 0.7)
      else paint(s.d, rgbCss(c.fg, s.region ? 0.05 : 0.02), rgbCss(c.fg, s.region ? c.muscleLine : c.bodyLine), 0.55)
    }
  })
  ctx.strokeStyle = rgbCss(c.fg, c.detailLine)
  ctx.lineWidth = 0.45
  for (const s of center) if (s.detail) ctx.stroke(path(s.detail))
  bothHalves(() => {
    for (const s of shapes) if (s.detail) ctx.stroke(path(s.detail))
  })
  ctx.restore()
}

/** Progress, as on the screen (components/Slope): it climbs to the right, filled from its foot. */
function slope(ctx: Ctx, x: number, y: number, w: number, h: number, at: number, c: Colors) {
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(x, y + h * 0.75)
  ctx.lineTo(x + w, y)
  ctx.lineTo(x + w, y + h)
  ctx.lineTo(x, y + h)
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = rgbCss(c.fg, 0.13)
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = rgbCss(c.primary)
  ctx.fillRect(x, y, w * at, h)
  ctx.restore()
}

/** "Muscles worked" (or stretched): the two figures, and the most worked named beside them with a slope each. */
function musclesBlock(ctx: Ctx, sets: WorkoutSetWithExercise[], c: Colors): Block | null {
  const { label, work } = bodyMap(sets)
  if (work.size === 0) return null
  const most = Math.max(...work.values())
  const level = new Map([...work].map(([region, value]) => [region, value / most]))
  const ranked = [...work].sort((a, b) => b[1] - a[1])
  const listed = ranked.slice(0, LISTED)
  const more = ranked.length - listed.length
  const figuresW = WIDE * 0.56
  const figW = (figuresW - 4) / 2
  const figH = figW * (412 / 164)
  const itemH = SM.line + 4 + 10
  const listH = listed.length * itemH + (listed.length - 1) * 10 + (more > 0 ? 10 + SM.line : 0)
  const rowH = Math.max(figH, listH)
  const listX = GUTTER + figuresW + 20
  const listW = W - GUTTER - listX
  const names = listed.map(([region]) => cut(ctx, REGION_LABEL[region], listW, SM, 500))
  return {
    height: H2.line + 16 + rowH,
    draw(ctx, top) {
      say(ctx, label, GUTTER, top, H2, rgbCss(c.fg))
      const rowTop = top + H2.line + 16
      figure(ctx, FRONT, CENTER_FRONT, level, GUTTER, rowTop + (rowH - figH) / 2, figW, c)
      figure(ctx, BACK, CENTER_BACK, level, GUTTER + figW + 4, rowTop + (rowH - figH) / 2, figW, c)
      let y = rowTop + (rowH - listH) / 2
      listed.forEach(([, value], i) => {
        say(ctx, names[i], listX, y, SM, rgbCss(c.fg), 'left', 500)
        slope(ctx, listX, y + SM.line + 4, listW, 10, Math.max(0.08, value / most), c)
        y += itemH + 10
      })
      if (more > 0) say(ctx, `+${more} more`, listX, y, SM, rgbCss(c.muted))
    },
  }
}

/** The figures, two to a row: the name, the number, and what's added to it. */
function figuresBlock(ctx: Ctx, workout: WorkoutWithSets, unit: WeightUnit, c: Colors): Block {
  const col = (WIDE - 24) / 2
  const cells = summaryStats(workout, unit, { shared: true }).map(([label, value, of]) => {
    const w = measure(ctx, value, TITLE)
    // No room beside the number: it goes under it
    const under = !!of && w + 6 + measure(ctx, of, SM) > col
    return { label, value, of, w, under, height: SM.line + TITLE.line + (under ? SM.line : 0) }
  })
  const rows = Array.from({ length: Math.ceil(cells.length / 2) }, (_, i) => cells.slice(i * 2, i * 2 + 2))
  const tall = (row: typeof cells) => Math.max(...row.map(cell => cell.height))
  return {
    height: rows.reduce((h, row) => h + tall(row), 0) + 20 * (rows.length - 1),
    draw(ctx, top) {
      let y = top
      for (const row of rows) {
        row.forEach((cell, i) => {
          const x = GUTTER + i * (col + 24)
          say(ctx, cell.label, x, y, SM, rgbCss(c.muted), 'left', 500)
          say(ctx, cell.value, x, y + SM.line, TITLE, rgbCss(c.fg))
          // On the number's own baseline
          if (cell.of) say(ctx, cell.of, cell.under ? x : x + cell.w + 6, y + SM.line + (cell.under ? TITLE.line : (TITLE.line - SM.line) / 2 + 0.36 * (TITLE.size - SM.size)), SM, rgbCss(c.muted))
        })
        y += tall(row) + 20
      }
    },
  }
}

const badgeSize = (u: RankUp) => (u.id === 'overall' ? 60 : 46)

/** A rank that went up: its emblem, whose it is, and from → to. */
function rankUpRow(u: RankUp, badge: HTMLImageElement | null, c: Colors): Block {
  const size = badgeSize(u)
  const textH = BASE.line + SM.line
  const height = Math.max(size, textH)
  return {
    height,
    draw(ctx, top) {
      if (badge) {
        // badgeImage pads its 100-unit artboard to 120, for the parts that reach past it
        const glow = BADGES[u.to.tier.key].pal.glow
        ctx.save()
        if (glow) {
          ctx.shadowColor = rgbCss(rgbOfHex(glow), c.badgeGlow)
          ctx.shadowBlur = (size / 9) * ctx.getTransform().a
        }
        ctx.drawImage(badge, X0 - size * 0.1, top + (height - size) / 2 - size * 0.1, size * 1.2, size * 1.2)
        ctx.restore()
      }
      const x = X0 + size + 16
      const y = top + (height - textH) / 2
      say(ctx, cut(ctx, u.id === 'overall' ? 'Overall rank' : u.name, X0 + INNER - x, BASE, 600), x, y, BASE, rgbCss(c.fg), 'left', 600)
      const lead = u.from ? `${u.from.label} → ` : 'Ranked '
      const from = measure(ctx, lead, SM)
      say(ctx, lead, x, y + BASE.line, SM, rgbCss(c.muted))
      say(ctx, u.to.label, x + from, y + BASE.line, SM, rgbCss(mixRgb(c.fg, rgbOfHex(u.to.tier.color), c.ink)), 'left', 600)
      if (u.from && u.from.tier.key !== u.to.tier.key) say(ctx, ', a new tier', x + from + measure(ctx, u.to.label, SM, 600), y + BASE.line, SM, rgbCss(c.muted))
    },
  }
}

/** A new best: the exercise and what it's a best of, then "63.1 → 68.9 kg". */
function bestRow(ctx: Ctx, b: NewBest, unit: WeightUnit, c: Colors): Block {
  const d = describeBest(b, unit)
  const lead = `${d.from} → `
  const toW = measure(ctx, d.to, BASE, 600)
  const room = INNER - toW - measure(ctx, lead, SM) - 16
  setType(ctx, BASE)
  const name = wrap(ctx, b.exerciseName, room, 2)
  const height = name.length * BASE.line + SM.line
  return {
    height,
    draw(ctx, top) {
      const y = top + (height - BASE.line) / 2
      say(ctx, d.to, X0 + INNER, y, BASE, rgbCss(c.fg), 'right', 600)
      say(ctx, lead, X0 + INNER - toW, y + 1, { ...SM, line: BASE.line }, rgbCss(c.muted), 'right')
      name.forEach((line, i) => say(ctx, line, X0, top + i * BASE.line, BASE, rgbCss(c.fg)))
      say(ctx, d.label, X0, top + name.length * BASE.line, SM, rgbCss(c.muted))
    },
  }
}

/** An exercise's name over its sets, wrapped between sets rather than inside one. */
function exerciseRow(ctx: Ctx, sets: WorkoutSetWithExercise[], unitOf: WorkoutShare['unitOf'], c: Colors): Block {
  const name = cut(ctx, sets[0].exercise.name, INNER, BASE)
  setType(ctx, SM)
  const lines: string[] = []
  for (const part of sets.map(s => describeSet(s, s.exercise, unitOf(s.exerciseId), true))) {
    const last = lines.length - 1
    if (last >= 0) lines[last] += ','
    const longer = `${lines[last]} ${part}`
    if (last >= 0 && ctx.measureText(`${longer},`).width <= INNER) lines[last] = longer
    else lines.push(fit(ctx, part, INNER))
  }
  return {
    height: BASE.line + 2 + lines.length * SM.line,
    draw(ctx, top) {
      say(ctx, name, X0, top, BASE, rgbCss(c.fg))
      lines.forEach((line, i) => say(ctx, line, X0, top + BASE.line + 2 + i * SM.line, SM, rgbCss(c.muted)))
    },
  }
}

export async function renderWorkoutCard(share: WorkoutShare, owner: CardOwner): Promise<Blob> {
  const { workout, bests, rankUps, unitOf, unit } = share
  await Promise.all([
    document.fonts.load(`700 24px ${HEADING}`),
    document.fonts.load(`500 16px ${BODY}`),
  ]).catch(() => {})
  const c = readColors()
  const [photo, badges] = await Promise.all([
    owner.avatar ? loadImage(owner.avatar) : null,
    // Emblems drawn at the size they'll have on the image, so they stay sharp
    Promise.all(rankUps.map(u => badgeImage(u.to.tier.key, Math.ceil(badgeSize(u) * 1.2 * (OUT_W / W)), u.to.division).catch(() => null))),
  ])
  const groups = groupByExercise(workout.sets).map(g => g.sets)

  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser can’t draw images')
  const blocks = [
    headBlock(workout, groups, bests, unitOf, owner, photo, c),
    figuresBlock(ctx, workout, unit, c),
    musclesBlock(ctx, workout.sets, c),
    listBlock('Rank ups', rankUps.map((u, i) => rankUpRow(u, badges[i], c)), c),
    listBlock('New bests', bests.map(b => bestRow(ctx, b, unit, c)), c),
    listBlock('Exercises', groups.map(sets => exerciseRow(ctx, sets, unitOf, c)), c),
  ].filter((b): b is Block => b !== null)
  const height = TOP + blocks.reduce((h, b) => h + b.height, 0) + GAP * (blocks.length - 1) + 28

  const scale = Math.min(OUT_W / W, Math.sqrt(MAX_PX / (W * height)))
  canvas.width = Math.round(W * scale)
  canvas.height = Math.round(height * scale)
  ctx.scale(scale, scale)
  ctx.fillStyle = rgbCss(c.bg)
  ctx.fillRect(0, 0, W, height)
  let y = TOP
  for (const b of blocks) {
    b.draw(ctx, y)
    y += b.height + GAP
  }
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Couldn’t make the image'))), 'image/png'))
}
