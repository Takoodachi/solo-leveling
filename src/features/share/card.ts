import type { RankInfo } from '@/features/ranks/tiers'
import { badgeImage } from '@/features/ranks/components/badgeImage'
import { activeTheme } from '@/features/settings/themes'
import { drawRanges, drawSky, paintOf, rgbCss, type Paint, type Range } from '@/lib/terrain'

/**
 * Drawing for the recap's share card (a workout's has its own page, and shares the text and image
 * helpers): 1080×1350 (4:5, what chat apps show whole), on a canvas so it needs no library.
 * Always dark, so a card reads the same in any chat, with the period's range in the theme's
 * accent. What may go on one is the card's call (never food, weight or notes).
 */

export const CARD_W = 1080
export const CARD_H = 1350
export const PAD = 60
export const FG = '#fafafa'
export const MUTED = '#9b9ba3'
const BG = '240 5% 4%'
export const HEADING = '"Outfit Variable", "Inter Variable", system-ui, sans-serif'
export const BODY = '"Inter Variable", system-ui, sans-serif'
/** Where the footer's baseline sits; content stops above it. */
export const FOOTER_Y = CARD_H - 64

export interface CardOwner {
  name: string
  /** Profile photo (a small JPEG data URL). */
  avatar?: string
}

export type Ctx = CanvasRenderingContext2D

export interface Tile {
  label: string
  value: string
}

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise(resolve => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export function font(ctx: Ctx, weight: number, size: number, family = BODY) {
  ctx.font = `${weight} ${size}px ${family}`
}

/** `text` cut to `width` with an ellipsis. */
export function fit(ctx: Ctx, text: string, width: number): string {
  if (ctx.measureText(text).width <= width) return text
  let t = text
  while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1)
  return `${t.trimEnd()}…`
}

/** Word-wrapped lines, at most `max`, the last one ellipsised if it doesn't all fit. */
export function wrap(ctx: Ctx, text: string, width: number, max: number): string[] {
  const lines: string[] = []
  let line = ''
  const words = text.split(' ')
  for (let i = 0; i < words.length; i++) {
    const next = line ? `${line} ${words[i]}` : words[i]
    if (ctx.measureText(next).width <= width) {
      line = next
      continue
    }
    if (lines.length === max - 1) return [...lines, fit(ctx, [line, ...words.slice(i)].join(' ').trim(), width)]
    lines.push(line)
    line = words[i]
  }
  return line ? [...lines, line] : lines
}

/** The Ascent mark (components/Logo.tsx geometry), `size` px square at (x, y). */
export function logo(ctx: Ctx, x: number, y: number, size: number, top: string, rest: string) {
  const s = size / 72
  const chevron = (cy: number, color: string) => {
    const pts = [[50, cy], [80, cy + 30], [67, cy + 30], [50, cy + 13], [33, cy + 30], [20, cy + 30]]
    ctx.beginPath()
    pts.forEach(([px, py], i) => (i ? ctx.lineTo : ctx.moveTo).call(ctx, x + (px - 14) * s, y + (py - 12) * s))
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  chevron(12, top)
  chevron(33, rest)
  chevron(54, rest)
}

/** The theme's accent on a dark page: a light theme's can be too deep for it, so it's brightened. */
function darkPaint(): Paint {
  const [h, s, l] = activeTheme().vars.primary.split(' ')
  return paintOf('dark', { background: BG, foreground: '0 0% 98%', primary: `${h} ${s} ${Math.max(50, parseFloat(l))}%` })
}

/** A blank card, with the fonts loaded. */
export async function startCard(): Promise<{ canvas: HTMLCanvasElement; ctx: Ctx; paint: Paint; accent: string }> {
  await Promise.all([
    document.fonts.load(`700 80px ${HEADING}`),
    document.fonts.load(`600 40px ${BODY}`),
    document.fonts.load(`500 30px ${BODY}`),
  ]).catch(() => {})
  const canvas = document.createElement('canvas')
  canvas.width = CARD_W
  canvas.height = CARD_H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('This browser can’t draw images')
  ctx.textBaseline = 'alphabetic'
  const paint = darkPaint()
  ctx.fillStyle = rgbCss(paint.bg)
  ctx.fillRect(0, 0, CARD_W, CARD_H)
  return { canvas, ctx, paint, accent: rgbCss(paint.accent) }
}

interface Header {
  title: string
  subtitle: string
  /** Up to two lines. */
  headline: string
}

/** The range under the header, in the pixels of the screen it comes from, and what its foot is marked with. */
interface Scene {
  range: Range
  height: number
  marks: { x: number; label: string }[]
}
/** How much bigger than on a screen it is drawn. */
const ZOOM = 2

/** The top of the card: whose it is, what it's about and the headline against the sky, and the range under them. Returns the y below it. */
export async function drawHeader(ctx: Ctx, paint: Paint, owner: CardOwner, h: Header, scene?: Scene): Promise<number> {
  const photo = owner.avatar ? await loadImage(owner.avatar) : null
  const width = CARD_W - PAD * 2
  font(ctx, 600, 40)
  const lines = wrap(ctx, h.headline, width, 2)
  const last = 256 + (lines.length - 1) * 50
  const top = last + 14
  if (scene) {
    const height = scene.height * ZOOM
    drawSky(ctx, CARD_W, top + height, paint)
    ctx.drawImage(drawRanges(CARD_W / ZOOM, scene.height, ZOOM, [scene.range], 0.72, paint), 0, top)
    ctx.fillStyle = MUTED
    font(ctx, 600, 26)
    ctx.textAlign = 'center'
    for (const m of scene.marks) ctx.fillText(m.label, m.x * CARD_W, top + height - 8)
    ctx.textAlign = 'left'
  }
  const r = 54
  if (photo) {
    const cx = CARD_W - PAD - r
    const cy = 78 + r
    ctx.save()
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.clip()
    ctx.drawImage(photo, cx - r, cy - r, r * 2, r * 2)
    ctx.restore()
  }
  const beside = width - (photo ? r * 2 + 28 : 0)
  ctx.fillStyle = FG
  font(ctx, 700, 84, HEADING)
  ctx.fillText(fit(ctx, h.title, beside), PAD, 136)
  ctx.fillStyle = MUTED
  font(ctx, 500, 34)
  ctx.fillText(fit(ctx, h.subtitle, beside), PAD, 188)
  ctx.fillStyle = FG
  font(ctx, 600, 40)
  lines.forEach((line, i) => ctx.fillText(line, PAD, 256 + i * 50))
  return scene ? top + scene.height * ZOOM + 46 : last + 64
}

/** Figures, two to a row: the name, and the number under it. Returns the y below them. */
export function drawTiles(ctx: Ctx, y: number, tiles: Tile[]): number {
  if (!tiles.length) return y
  const col = (CARD_W - PAD * 2 - 40) / 2
  tiles.forEach((t, i) => {
    const x = PAD + (i % 2) * (col + 40)
    const top = y + Math.floor(i / 2) * 118
    ctx.fillStyle = MUTED
    font(ctx, 500, 28)
    ctx.fillText(fit(ctx, t.label, col), x, top + 26)
    ctx.fillStyle = FG
    font(ctx, 700, 62, HEADING)
    ctx.fillText(fit(ctx, t.value, col), x, top + 84)
  })
  return y + Math.ceil(tiles.length / 2) * 118 + 8
}

/** A rank on a card: its emblem, what it's the rank of, the rank in its tier's colour and a note after it. Returns the y below it. */
export async function drawRankRow(ctx: Ctx, y: number, r: { label: string; rank: RankInfo; note: string }): Promise<number> {
  const badge = await badgeImage(r.rank.tier.key, 124, r.rank.division).catch(() => null)
  if (badge) {
    ctx.save()
    ctx.shadowColor = r.rank.tier.color
    ctx.shadowBlur = 28
    ctx.drawImage(badge, PAD - 10, y, 124, 124)
    ctx.restore()
  }
  const x = PAD + 136
  const right = CARD_W - PAD
  ctx.fillStyle = MUTED
  font(ctx, 500, 28)
  ctx.fillText(fit(ctx, r.label, right - x), x, y + 42)
  ctx.fillStyle = r.rank.tier.color
  font(ctx, 700, 54, HEADING)
  ctx.fillText(r.rank.label, x, y + 98)
  const after = x + ctx.measureText(r.rank.label).width + 20
  ctx.fillStyle = MUTED
  font(ctx, 500, 28)
  ctx.fillText(fit(ctx, r.note, right - after), after, y + 98)
  return y + 124 + 26
}

/** A section heading with a count after it in the accent ("New bests 3"). */
export function drawHeading(ctx: Ctx, y: number, text: string, count: number, accent: string) {
  ctx.fillStyle = FG
  font(ctx, 700, 40, HEADING)
  ctx.fillText(text, PAD, y + 40)
  ctx.fillStyle = accent
  ctx.fillText(` ${count}`, PAD + ctx.measureText(text).width, y + 40)
}

/** The app's mark and name at the bottom, then the PNG. */
export function finishCard(canvas: HTMLCanvasElement, ctx: Ctx, accent: string): Promise<Blob> {
  logo(ctx, PAD, FOOTER_Y - 30, 36, accent, MUTED)
  ctx.fillStyle = MUTED
  font(ctx, 600, 26)
  ctx.fillText('Solo Leveling', PAD + 48, FOOTER_Y)
  return new Promise((resolve, reject) => canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Couldn’t make the image'))), 'image/png'))
}
