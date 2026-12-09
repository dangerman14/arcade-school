/*
 * The 26 small letters as pen strokes, formed the way children are taught to print them, on a 100 x 100 page:
 * tall letters start at y 10, the x-height is y 40 to 70 (the baseline), and tails go down to 95.
 * Used to test the letter reader end to end, and by the end-to-end tests to "write" in the app.
 */
import type { Stroke } from './handwriting'

/** Points round an ellipse, angles in degrees on the screen (0 = right, 90 = down), from a0 to a1. */
const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number): Stroke => {
  const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) / 15)), out: Stroke = []
  for (let k = 0; k <= n; k++) { const t = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180; out.push([cx + rx * Math.cos(t), cy + ry * Math.sin(t)]) }
  return out
}
const line = (...p: [number, number][]): Stroke => p
const join = (...ss: Stroke[]): Stroke => ss.flat() as Stroke
/** a, d, g, q: anticlockwise round from the top right, then the upright */
const bowl = () => arc(50, 55, 15, 15, -30, -390)

export const LETTER_SHAPES: Record<string, Stroke[]> = {
  a: [join(bowl(), line([65, 40], [65, 70]))],
  b: [line([35, 10], [35, 70]), arc(50, 55, 15, 15, 180, -180)],
  c: [arc(50, 55, 15, 15, -40, -320)],
  d: [bowl(), line([65, 10], [65, 70])],
  e: [join(line([35, 55], [65, 55]), arc(50, 55, 15, 15, 0, -305))],
  f: [join(arc(54, 22, 9, 9, -20, -180), line([45, 22], [45, 70])), line([34, 40], [58, 40])],
  g: [bowl(), join(line([65, 40], [65, 84]), arc(53, 84, 12, 11, 0, 160))],
  h: [line([35, 10], [35, 70]), join(arc(50, 53, 15, 13, 180, 360), line([65, 53], [65, 70]))],
  i: [line([50, 40], [50, 70]), line([50, 27], [50.5, 27.5])],
  j: [join(line([55, 40], [55, 84]), arc(45, 84, 10, 11, 0, 160)), line([55, 27], [55.5, 27.5])],
  k: [line([35, 10], [35, 70]), line([62, 38], [36, 57], [64, 70])],
  l: [line([50, 10], [50, 70])],
  m: [line([30, 40], [30, 70]), join(arc(40, 50, 10, 10, 180, 360), line([50, 50], [50, 70])), join(arc(60, 50, 10, 10, 180, 360), line([70, 50], [70, 70]))],
  n: [line([35, 40], [35, 70]), join(arc(50, 53, 15, 13, 180, 360), line([65, 53], [65, 70]))],
  o: [arc(50, 55, 15, 15, -90, -450)],
  p: [line([35, 40], [35, 95]), arc(50, 55, 15, 15, 180, -180)],
  q: [bowl(), line([65, 40], [65, 95])],
  r: [line([38, 40], [38, 70]), arc(51, 53, 13, 12, 180, 310)],
  s: [join(arc(50, 47, 9, 7.5, -20, -270), arc(50, 62, 9, 7.5, -90, 150))],
  t: [join(line([48, 18], [48, 64]), arc(55, 64, 7, 6, 180, 60)), line([38, 38], [60, 38])],
  u: [join(line([35, 40], [35, 57]), arc(50, 57, 15, 13, 180, 0)), line([65, 40], [65, 70])],
  v: [line([35, 40], [50, 70], [65, 40])],
  w: [line([28, 40], [38, 70], [50, 46], [62, 70], [72, 40])],
  x: [line([36, 40], [64, 70]), line([64, 40], [36, 70])],
  y: [line([35, 40], [50, 68]), line([65, 40], [44, 95])],
  z: [line([35, 40], [65, 40], [35, 70], [65, 70])],
  "'": [line([51, 12], [49, 27])],
}

/** Other ways children commonly form some letters, used to train the reader alongside the shapes above. */
export const LETTER_VARIANTS: Record<string, Stroke[][]> = {
  a: [[join(bowl(), line([65, 40], [65, 67], [69, 71]))], [bowl(), line([65, 38], [65, 70])], [join(arc(50, 55, 15, 15, -20, -380), line([65, 52], [65, 70]))]],
  d: [[join(bowl(), line([65, 10], [65, 67], [69, 71]))]],
  g: [[bowl(), line([65, 40], [65, 95])], [bowl(), join(line([65, 40], [65, 82]), arc(52, 82, 13, 13, 0, 180))]],
  q: [[bowl(), line([65, 40], [65, 95], [71, 90])]],
  l: [[join(line([50, 10], [50, 64]), arc(56, 64, 6, 6, 180, 60))]],
  t: [[line([48, 18], [48, 70]), line([38, 38], [60, 38])]],
  y: [[join(line([35, 40], [35, 57]), arc(50, 57, 15, 13, 180, 0)), join(line([65, 40], [65, 84]), arc(53, 84, 12, 11, 0, 160))]],
  u: [[join(line([35, 40], [35, 57]), arc(50, 57, 15, 13, 180, 0), line([65, 57], [65, 40], [65, 70]))]],
  k: [[line([35, 10], [35, 70]), join(arc(46, 50, 12, 9, 200, 400), line([44, 58], [64, 70]))]],
  e: [[join(line([36, 55], [64, 53]), arc(50, 55, 14.5, 15, -10, -300))]],
  i: [[line([50, 40], [50, 70]), line([49, 26], [51, 28])]],
  j: [[line([55, 40], [55, 84], [44, 92], [38, 86]), line([55, 26], [56, 28])]],
  r: [[join(line([38, 70], [38, 40], [38, 52]), arc(51, 53, 13, 12, 180, 310))]],
  n: [[join(line([35, 40], [35, 70], [35, 53]), arc(50, 53, 15, 13, 180, 360), line([65, 53], [65, 70]))]],
  h: [[join(line([35, 10], [35, 70], [35, 53]), arc(50, 53, 15, 13, 180, 360), line([65, 53], [65, 70]))]],
  m: [[join(line([30, 40], [30, 70], [30, 50]), arc(40, 50, 10, 10, 180, 360), line([50, 50], [50, 70], [50, 50]), arc(60, 50, 10, 10, 180, 360), line([70, 50], [70, 70]))]],
  b: [[join(line([35, 10], [35, 70], [35, 55]), arc(50, 55, 15, 15, 180, 540))]],
  p: [[join(line([35, 40], [35, 95], [35, 55]), arc(50, 55, 15, 15, 180, 540))]],
}

/**
 * A word written letter after letter on one line, each letter a little different, with `gap` (in x-heights, 30 units)
 * between them. The page's x-height is 30: the middle line at y 40, the baseline at 70.
 */
export function writeWord(word: string, rnd: () => number, gap = 0.35, amount = 1): Stroke[] {
  const out: Stroke[] = []
  let cur = 10
  for (const ch of word) {
    const ss = scribble(LETTER_SHAPES[ch], rnd, amount)
    const x0 = Math.min(...ss.flat().map((p) => p[0])), x1 = Math.max(...ss.flat().map((p) => p[0]))
    for (const s of ss) out.push(s.map(([x, y]) => [x - x0 + cur, y] as [number, number]))
    cur += x1 - x0 + gap * 30 * (0.7 + rnd() * 0.6)
  }
  return out
}
export const PAGE_LINES = { xh: 30, mid: 40, base: 70 }

/** A letter's strokes written a little differently: scaled, slanted, turned and wobbly, with a seeded random. */
export function scribble(strokes: Stroke[], rnd: () => number, amount = 1): Stroke[] {
  const s = 1 + (rnd() - 0.5) * 0.3 * amount, sx = s * (1 + (rnd() - 0.5) * 0.25 * amount)
  const sh = (rnd() - 0.5) * 0.4 * amount, a = (rnd() - 0.5) * 0.25 * amount
  const ca = Math.cos(a), sa = Math.sin(a)
  return strokes.map((st) => st.map(([x, y]) => {
    const u = (x - 50) * sx + (y - 55) * sh, v = (y - 55) * s
    return [50 + u * ca - v * sa + (rnd() - 0.5) * 2.5 * amount, 55 + u * sa + v * ca + (rnd() - 0.5) * 2.5 * amount] as [number, number]
  }))
}
