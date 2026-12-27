/**
 * Mountains drawn from numbers (the 2027 look, "Ascent"): a grid of points raised by summits, and
 * every triangle between them one flat colour, by how it faces the light. The same numbers always
 * give the same picture. Drawn on a canvas, once; components/Terrain keeps the pictures.
 */
export type RGB = [number, number, number]

export interface Summit {
  /** Where it stands and how wide its foot is, as shares of the picture's width. */
  x: number
  r: number
  /** How high it is, in px. */
  h: number
  /** How far forward it stands: 0 on the horizon, 1 at the viewer's feet. */
  z?: number
}

export interface Range {
  summits: Summit[]
  /** From the top of the picture down to the horizon, and from there how far the ground runs toward the viewer (px). */
  base: number
  ground: number
  /**
   * near: the accent, from shade to light, with snow on its tops. far: haze on the horizon.
   * dawn: far, with the sun coming up behind it at `sun`. bands: each stretch of height in a
   * colour of its own, up to `won`; above it bare rock.
   */
  kind: 'near' | 'far' | 'dawn' | 'bands'
  /** near: the height that counts as a top (snow). */
  top?: number
  /** dawn: where the sun is, as a share of the width. */
  sun?: number
  /** bands: from which height each colour starts (lowest first), and the height reached. */
  bands?: { from: number; color: string }[]
  won?: number
  /** The grid: how many points across and toward the viewer. */
  cols?: number
  rows?: number
  /** How deep the ground is, in the units of a picture 412 wide. */
  depth?: number
  rough?: number
  seed?: number
}

/** What a range is painted with. */
export interface Paint {
  dark: boolean
  bg: RGB
  fg: RGB
  accent: RGB
}

const WHITE: RGB = [255, 255, 255]
const NIGHT: RGB = [40, 34, 42]
const LIGHT = [-0.58, 0.62, 0.53]

const clamp01 = (n: number) => Math.max(0, Math.min(1, n))

/** "H S% L%" (a theme's token) as red, green and blue. */
export function rgbOf(hsl: string): RGB {
  const [h, s, l] = hsl.trim().split(/\s+/).map(parseFloat)
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return Math.round((l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255)
  }
  return [f(0), f(8), f(4)]
}

export const rgbOfHex = (hex: string): RGB => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]

export const mixRgb = (a: RGB, b: RGB, t: number): RGB => {
  const k = clamp01(t)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

export const rgbCss = (c: RGB, alpha = 1) => `rgb(${Math.round(c[0])} ${Math.round(c[1])} ${Math.round(c[2])} / ${alpha})`

/** A theme's colours, as what a range is painted with. */
export const paintOf = (mode: 'dark' | 'light', vars: Record<'background' | 'foreground' | 'primary', string>): Paint => ({
  dark: mode === 'dark',
  bg: rgbOf(vars.background),
  fg: rgbOf(vars.foreground),
  accent: rgbOf(vars.primary),
})

/** How high the range is at a point of the ground (`x` a share of the width, `z` as in Summit), before its rocks. */
function heightAt(summits: Summit[], spurs: [number, number][], depth: number, x: number, z: number): number {
  let top = 0
  for (let i = 0; i < summits.length; i++) {
    const s = summits[i]
    const dx = (x - s.x) / s.r
    if (dx > 1.6 || dx < -1.6) continue
    const dz = ((z - (s.z ?? 0.38)) * depth) / (s.r * 1.15)
    const near = Math.hypot(dx, dz)
    if (near > 1.6) continue
    // Not a cone: a few spurs run down from each top
    const d = near * (1 + 0.24 * Math.cos(spurs[i][1] * Math.atan2(dz, dx) + spurs[i][0]))
    if (d < 1) top = Math.max(top, s.h * (1 - d) ** 1.12)
  }
  return top
}

type Shade = (lit: number, alt: number, x: number, z: number) => RGB

function shadeOf(range: Range, { dark, bg, fg, accent }: Paint, small: number): Shade {
  const { kind, top = 80, sun = 0.5, bands = [], won = 0 } = range
  if (kind === 'near') {
    const low = dark ? mixRgb(bg, accent, 0.12) : mixRgb(accent, NIGHT, 0.34)
    const mid = dark ? mixRgb(bg, accent, 0.5) : mixRgb(accent, WHITE, 0.18)
    const high = dark ? mixRgb(accent, WHITE, 0.34) : mixRgb(accent, WHITE, 0.62)
    return (lit, alt, _x, z) => {
      const rock = lit < 0.5 ? mixRgb(low, mid, lit / 0.5) : mixRgb(mid, high, (lit - 0.5) / 0.42)
      const snow = clamp01((alt - top * 0.72) / (top * 0.2)) * clamp01((lit - 0.42) / 0.3)
      // The ground in front stays quiet
      const ground = mixRgb(bg, accent, dark ? 0.05 + lit * 0.1 : 0.05 + (1 - lit) * 0.12)
      return mixRgb(mixRgb(rock, WHITE, snow * 0.86), ground, clamp01(1 - alt / (9 * small)) * 0.95 + z * 0.05)
    }
  }
  if (kind === 'dawn') {
    // The sun is behind it: a silhouette whose edges catch the light
    return (lit, alt, x) => {
      const body = dark ? mixRgb(bg, accent, 0.14 + lit * 0.2) : mixRgb(bg, accent, 0.62 - lit * 0.3)
      const close = Math.exp(-(((x - sun) / 0.29) ** 2))
      const up = clamp01((alt - 14) / 60)
      return mixRgb(body, dark ? [255, 186, 132] : WHITE, up * (0.1 + lit * 0.34) + close * up * (0.2 + lit * 0.5))
    }
  }
  if (kind === 'bands') {
    const colors = bands.map(b => ({ from: b.from, color: rgbOfHex(b.color) }))
    const here = colors.findLast(b => won >= b.from)
    return (lit, alt, _x, z) => {
      const band = colors.findLast(b => alt >= b.from) ?? colors[0]
      // Its feet go into the page
      const foot = Math.min(1, clamp01((z - 0.42) / 0.4) + clamp01(0.7 - alt / 45))
      const now = band === here
      if (alt > won) {
        const bare = dark ? (now ? 0.14 : 0.04) + lit * (now ? 0.2 : 0.13) : 0.06 + (1 - lit) * 0.18
        return mixRgb(mixRgb(bg, now ? band.color : fg, bare), bg, foot)
      }
      const rock = dark
        ? mixRgb(bg, band.color, (now ? 0.5 : 0.17) + lit * (now ? 0.62 : 0.5))
        : mixRgb(mixRgb(band.color, NIGHT, 0.46), mixRgb(band.color, WHITE, 0.24), 0.1 + lit)
      return mixRgb(rock, bg, foot)
    }
  }
  const haze = mixRgb(bg, accent, dark ? 0.2 : 0.36)
  return (lit, alt) =>
    dark
      ? mixRgb(mixRgb(haze, [150, 170, 205], 0.06 + lit * 0.3), WHITE, Math.max(0, alt - 58) / 260)
      : mixRgb(haze, WHITE, 0.15 + lit * 0.62)
}

type Point = [x: number, alt: number, z: number]

/** The range's points, row by row from the horizon to the viewer: `x` in px, how high, how far forward. */
export function meshOf(width: number, { summits, cols = 63, rows = 24, depth = 130, rough = 0.15, seed = 5 }: Range): Point[][] {
  let s = seed * 7919 + 17
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647
  const spurs = summits.map((): [number, number] => [random() * 6.28, 3 + Math.floor(random() * 3)])
  const cell = width / cols
  const deep = depth / 412
  const small = Math.min(1, Math.max(0, ...summits.map(p => p.h)) / 80)
  const mesh: Point[][] = []
  for (let j = 0; j <= rows; j++) {
    const row: Point[] = []
    for (let i = 0; i <= cols + 4; i++) {
      const z = clamp01((j + (j && j < rows ? (random() - 0.5) * 0.7 : 0)) / rows)
      const x = (i - 2 + (random() - 0.5) * 0.72 + (j % 2) * 0.5) * cell
      // The feet reach level ground before the front edge
      const alt = heightAt(summits, spurs, deep, x / width, z) * Math.min(1, (1 - z) / 0.45) ** 0.8
      row.push([x, alt + (random() - 0.5) * rough * (alt * 0.55 + 7 * small), z])
    }
    mesh.push(row)
  }
  // The grid rarely has a point right on a summit: the nearest one moves there, so tops are sharp and as high as they say
  for (const p of summits) {
    const z = p.z ?? 0.38
    const x = p.x * width
    let best: Point | undefined
    let away = cell * 1.6
    for (const row of mesh) for (const q of row) {
      const d = Math.hypot(q[0] - x, (q[2] - z) * deep * width)
      if (d < away) { away = d; best = q }
    }
    // (not one that stands inside a higher one's flank)
    if (best && heightAt(summits, spurs, deep, p.x, z) <= p.h + 0.01) { best[0] = x; best[1] = p.h; best[2] = z }
  }
  return mesh
}

/** Draws a range across `width` px, from the canvas's own top left corner. */
export function drawRange(ctx: CanvasRenderingContext2D, width: number, range: Range, paint: Paint): void {
  const mesh = meshOf(width, range)
  const { base, ground, depth = 130 } = range
  const deep = (depth / 412) * width
  const shade = shadeOf(range, paint, Math.min(1, (range.top ?? 80) / 80))
  // Only a near range has ground around it: anywhere else that would be a bar across the sky
  const bare = range.kind !== 'near'
  ctx.lineWidth = 0.6
  ctx.lineJoin = 'round'
  const face = (a: Point, b: Point, c: Point) => {
    if (bare && Math.max(a[1], b[1], c[1]) < 3) return
    const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * deep]
    const v = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * deep]
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
    const up = (n[1] < 0 ? -1 : 1) / (Math.hypot(n[0], n[1], n[2]) || 1)
    const lit = Math.max(0, (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * up)
    // The stroke closes the hairlines between neighbours
    ctx.fillStyle = ctx.strokeStyle = rgbCss(shade(lit, (a[1] + b[1] + c[1]) / 3, (a[0] + b[0] + c[0]) / 3 / width, (a[2] + b[2] + c[2]) / 3))
    ctx.beginPath()
    ctx.moveTo(a[0], base + a[2] * ground - a[1])
    ctx.lineTo(b[0], base + b[2] * ground - b[1])
    ctx.lineTo(c[0], base + c[2] * ground - c[1])
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  for (let j = 0; j < mesh.length - 1; j++) for (let i = 0; i < mesh[j].length - 1; i++) {
    const [a, b, c, d] = [mesh[j][i], mesh[j][i + 1], mesh[j + 1][i], mesh[j + 1][i + 1]]
    if (j % 2) { face(a, b, c); face(b, d, c) } else { face(a, b, d); face(a, d, c) }
  }
}

/** Ranges, back to front, on a canvas of their own. From `fade` of the height down their foot runs out into whatever is behind it. */
export function drawRanges(width: number, height: number, scale: number, ranges: Range[], fade: number | undefined, paint: Paint): HTMLCanvasElement {
  const picture = document.createElement('canvas')
  picture.width = Math.round(width * scale)
  picture.height = Math.round(height * scale)
  const ctx = picture.getContext('2d')
  if (!ctx) return picture
  ctx.scale(scale, scale)
  for (const range of ranges) drawRange(ctx, width, range, paint)
  if (fade != null) {
    const out = ctx.createLinearGradient(0, height * fade, 0, height)
    out.addColorStop(0, 'transparent')
    out.addColorStop(1, '#000')
    ctx.globalCompositeOperation = 'destination-out'
    ctx.fillStyle = out
    ctx.fillRect(0, height * fade, width, height * (1 - fade))
  }
  return picture
}

/** The sky over a range, for a picture to send: `.sky` in index.css, drawn. */
export function drawSky(ctx: CanvasRenderingContext2D, width: number, height: number, { dark, bg, accent }: Paint): void {
  const sky = ctx.createLinearGradient(0, 0, 0, height)
  const stops: [number, number][] = [[0, 0], [0.46, dark ? 0.14 : 0.07], [0.78, dark ? 0.4 : 0.3], [1, 0]]
  for (const [at, share] of stops) sky.addColorStop(at, rgbCss(mixRgb(bg, accent, share)))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, width, height)
}
