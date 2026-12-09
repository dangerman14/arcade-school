import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseMlp, type MlpJson } from '../lib/mlp'
import { rasterize, readLetter, setLetterModel, LENIENT } from './handwriting'
import { LETTER_SHAPES, CAPITAL_SHAPES, scribble } from './letterShapes'

const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647 }

beforeAll(() => {
  const j = JSON.parse(readFileSync('public/letters.json', 'utf8')) as MlpJson & { letters: string }
  setLetterModel(parseMlp(j), j.letters)
})

describe('drawing strokes like the letters the reader learnt from', () => {
  it('fills about 24 of the 28 pixels, centred, with soft thick strokes', () => {
    const v = rasterize(LETTER_SHAPES.o)!
    let x0 = 28, x1 = 0, y0 = 28, y1 = 0, ink = 0
    for (let k = 0; k < 784; k++) if (v[k] > 0.1) { const x = k % 28, y = Math.floor(k / 28); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); ink += v[k] }
    expect(Math.max(x1 - x0, y1 - y0) + 1).toBeGreaterThanOrEqual(22)
    expect(Math.max(x1 - x0, y1 - y0) + 1).toBeLessThanOrEqual(26)
    expect(Math.abs((x0 + x1) / 2 - 13.5)).toBeLessThanOrEqual(1)
    expect(ink).toBeGreaterThan(80)
  })
  it('gives nothing for a speck', () => {
    expect(rasterize([[[10, 10], [12, 11]]])).toBeNull()
  })
})

describe('reading letters written the way children are taught', () => {
  it('reads nearly every letter as written', () => {
    const wrong = Object.entries(LETTER_SHAPES).filter(([ch, s]) => readLetter(s)!.top[0].ch !== ch).map(([ch, s]) => `${ch}→${readLetter(s)!.top[0].ch}`)
    expect(wrong.length, wrong.join(' ')).toBeLessThanOrEqual(2)
  })
  it('reads wobbly, slanted and resized letters well enough, taking the expected letter when it is likely', () => {
    const rnd = seeded(42)
    let plain = 0, taken = 0, n = 0
    const misses: string[] = []
    for (const [ch, s] of Object.entries(LETTER_SHAPES)) for (let k = 0; k < 12; k++) {
      const r = readLetter(scribble(s, rnd))!
      n++
      if (r.top[0].ch === ch) plain++
      if (readLetter(scribble(s, seeded(k + 1)), ch)!.ch === ch) taken++; else misses.push(ch)
    }
    expect(plain / n).toBeGreaterThan(0.8)
    expect(taken / n, misses.join('')).toBeGreaterThan(0.9)
  })
  it('reads capital letters as their small letter', () => {
    const rnd = seeded(5)
    let ok = 0, n = 0
    for (const [ch, s] of Object.entries(CAPITAL_SHAPES)) for (let k = 0; k < 12; k++) { n++; if (readLetter(scribble(s, rnd, 0.4 + rnd() * 1.2))!.top[0].ch === ch) ok++ }
    expect(ok / n).toBeGreaterThan(0.95)
  })
  it('does not take the expected letter for a clearly different one', () => {
    // a spelling mistake must still show: e written where a was wanted, k for c, and so on
    for (const [wrote, want] of [['e', 'a'], ['k', 'c'], ['s', 'c'], ['o', 'u'], ['m', 'n'], ['t', 'f']]) {
      const r = readLetter(LETTER_SHAPES[wrote], want)!
      expect(r.ch, `${wrote} written, ${want} wanted: ${JSON.stringify(r.top)}`).toBe(wrote)
    }
    expect(LENIENT).toBeLessThan(0.3)
  })
})
