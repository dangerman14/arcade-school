/*
 * Reads one handwritten letter, for spelling by hand. Strokes are drawn into a 28 x 28 image the way the EMNIST
 * letters the reader learnt from look (centred on its outline, the longest side about 24 pixels, thick soft-edged
 * strokes), then read on the device by a small network (public/letters.json, made by scripts/train_letters.py).
 * Drawing is done here rather than on a canvas, so tests read exactly what the app reads.
 */
import { loadMlp, probabilities, type Mlp, type MlpJson } from '../lib/mlp'

export type Stroke = [number, number][]
export interface LetterReading {
  /** the letter taken: the reader's best guess, or the expected letter when the reader thinks it likely too */
  ch: string
  /** the reader's own best guess, and its next ones */
  top: { ch: string; p: number }[]
}

let MODEL: Mlp | null = null, LETTERS = 'abcdefghijklmnopqrstuvwxyz'
let MODEL_P: Promise<Mlp | null> | null = null
export function loadLetters(url = './letters.json') {
  return (MODEL_P ??= loadMlp<MlpJson & { letters: string }>(url, (m, j) => { MODEL = m; LETTERS = j.letters }))
}
export const lettersReady = () => !!MODEL
/** Use a model already in hand (tests). */
export function setLetterModel(m: Mlp, letters = LETTERS) { MODEL = m; LETTERS = letters }

/** The expected letter is taken when the reader gives it at least this chance: an l that might be an i, a u or a v. */
export const LENIENT = 0.15
/** Longest side of the outline, in the 28-pixel image, before the stroke's own thickness */
const SIDE = 20.5
/** Half the stroke thickness, in image pixels */
const R = 1.75
/** Each image pixel is worked out from N x N samples, for soft edges */
const N = 4

/**
 * Strokes (in any units) as a 28 x 28 image, ink 0 to 1, row by row. Null when there is too little to read:
 * less than `minSize` across in the strokes' own units.
 */
export function rasterize(strokes: Stroke[], minSize = 6): Float32Array | null {
  const pts = strokes.flat()
  if (!pts.length) return null
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) }
  const big = Math.max(x1 - x0, y1 - y0)
  if (big < minSize) return null
  const s = SIDE / big, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const G = 28 * N, hi = new Uint8Array(G * G)
  const at = ([x, y]: [number, number]): [number, number] => [(x - cx) * s + 14, (y - cy) * s + 14]
  for (const st of strokes) {
    const ps = st.map(at)
    if (ps.length === 1) ps.push(ps[0])
    for (let k = 1; k < ps.length; k++) {
      const [ax, ay] = ps[k - 1], [bx, by] = ps[k], dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R) * N)), i1 = Math.min(G - 1, Math.ceil((Math.max(ax, bx) + R) * N))
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - R) * N)), j1 = Math.min(G - 1, Math.ceil((Math.max(ay, by) + R) * N))
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const px = (i + 0.5) / N - ax, py = (j + 0.5) / N - ay
        const t = len2 ? Math.max(0, Math.min(1, (px * dx + py * dy) / len2)) : 0
        const ex = px - t * dx, ey = py - t * dy
        if (ex * ex + ey * ey <= R * R) hi[j * G + i] = 1
      }
    }
  }
  const img = new Float32Array(784)
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    let v = 0
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) v += hi[(y * N + j) * G + x * N + i]
    img[y * 28 + x] = v / (N * N)
  }
  // soften a little more, as the scanned letters were
  const out = new Float32Array(784)
  for (let y = 0; y < 28; y++) for (let x = 0; x < 28; x++) {
    let v = 0, w = 0
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const yy = y + j, xx = x + i
      if (yy < 0 || yy > 27 || xx < 0 || xx > 27) continue
      const k = (2 - Math.abs(i)) * (2 - Math.abs(j))
      v += img[yy * 28 + xx] * k; w += k
    }
    out[y * 28 + x] = Math.min(1, 0.5 * img[y * 28 + x] + 0.5 * (v / w) * 1.15)
  }
  return out
}

/**
 * Read one letter. With `expect` (the letter the word needs here), that letter is taken when the reader thinks it
 * likely enough, so a fair attempt isn't marked wrong for a shape that could be either. Null if there is too little
 * ink, or the reader hasn't loaded.
 */
export function readLetter(strokes: Stroke[], expect?: string, minSize = 6): LetterReading | null {
  if (!MODEL) return null
  const v = rasterize(strokes, minSize)
  if (!v) return null
  const ps = probabilities(MODEL, v)
  const top = ps.map((p, k) => ({ ch: LETTERS[k], p })).sort((a, b) => b.p - a.p).slice(0, 3)
  const want = expect ? LETTERS.indexOf(expect.toLowerCase()) : -1
  const ch = want >= 0 && top[0].ch !== expect && ps[want] >= LENIENT ? LETTERS[want] : top[0].ch
  return { ch, top }
}
