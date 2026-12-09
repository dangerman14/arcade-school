import { readFileSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { parseMlp, type MlpJson } from '../lib/mlp'
import { setLetterModel } from './handwriting'
import { readWord, segment } from './wordWriting'
import { writeWord, PAGE_LINES } from './letterShapes'
import { WORDS } from './words'

const seeded = (n: number) => () => { n = (n * 16807) % 2147483647; return n / 2147483647 }

beforeAll(() => {
  const j = JSON.parse(readFileSync('public/letters.json', 'utf8')) as MlpJson & { letters: string }
  setLetterModel(parseMlp(j), j.letters)
})

describe('reading a whole written word', () => {
  it('reads nearly every spelling word written with ordinary gaps', () => {
    const rnd = seeded(3), bad: string[] = []
    for (const x of WORDS) { const r = readWord(writeWord(x.w, rnd, 0.3), x.w, PAGE_LINES); if (r.text !== x.w) bad.push(`${x.w}→${r.text}`) }
    expect(bad.length, bad.join(' ')).toBeLessThanOrEqual(WORDS.length * 0.02)
  })
  it('copes with letters written close together', () => {
    const rnd = seeded(8)
    let ok = 0
    for (const x of WORDS) if (readWord(writeWord(x.w, rnd, 0.1), x.w, PAGE_LINES).text === x.w) ok++
    expect(ok / WORDS.length).toBeGreaterThan(0.95)
  })
  it('keeps i and j with their dots, and reads a mark up high as an apostrophe', () => {
    const rnd = seeded(5)
    for (const w of ['fish', 'jump', 'it\'s', 'didn\'t', 'children', 'they\'re']) {
      expect(segment(writeWord(w, rnd, 0.3), w.length, PAGE_LINES).length, w).toBe(w.length)
    }
    expect(readWord(writeWord('it\'s', rnd, 0.3), 'it\'s', PAGE_LINES).text).toBe('it\'s')
  })
  it('keeps a big letter of crossing strokes together, even before the rest of the word is written', () => {
    const line = (x0: number, y0: number, x1: number, y1: number) => Array.from({ length: 12 }, (_, i): [number, number] => [x0 + (x1 - x0) * i / 11, y0 + (y1 - y0) * i / 11])
    // a wide T as a child drew it on the pad: the bar, then the stem down from under it (two letters still to come)
    const T = [line(0, 22, 60, 14), line(32, 18, 22, 52)]
    expect(segment(T, 3, PAGE_LINES).length).toBe(1)
    expect(segment([T[1], T[0]], 3, PAGE_LINES).length).toBe(1)
  })
  it('reads a word half written as the letters so far, so the boxes fill as a child writes', () => {
    const rnd = seeded(12)
    let ok = 0, all = 0
    for (const x of WORDS) for (let k = 1; k < x.w.length; k++) {
      if (x.w.includes('\'')) continue
      all++
      if (segment(writeWord(x.w.slice(0, k), rnd, 0.3), x.w.length, PAGE_LINES).length === k) ok++
    }
    expect(ok / all).toBeGreaterThan(0.95)
  })
  it('copes with big writing, taller than the lines', () => {
    const rnd = seeded(4), big = (ss: ReturnType<typeof writeWord>) => ss.map((s) => s.map(([x, y]): [number, number] => [x * 1.5, 70 - (70 - y) * 1.5]))
    let ok = 0, mid = 0, all = 0
    for (const x of WORDS) {
      if (readWord(big(writeWord(x.w, rnd, 0.3)), x.w, PAGE_LINES).text === x.w) ok++
      if (x.w.includes('\'')) continue
      for (let k = 1; k < x.w.length; k++) { all++; if (segment(big(writeWord(x.w.slice(0, k), rnd, 0.3)), x.w.length, PAGE_LINES).length === k) mid++ }
    }
    expect(ok / WORDS.length).toBeGreaterThan(0.95)
    expect(mid / all).toBeGreaterThan(0.8)
  })
  it('reads a word started with a capital, or written all in capitals, as the word', () => {
    const rnd = seeded(5), ws = WORDS.filter((x) => !x.w.includes('\'')).map((x) => x.w)
    for (const caps of ['first', 'all'] as const) {
      let ok = 0
      for (const w of ws) if (readWord(writeWord(w, rnd, 0.3, 1, caps), w, PAGE_LINES).text === w) ok++
      expect(ok / ws.length, caps).toBeGreaterThan(0.97)
    }
  })
  it('still shows a spelling mistake: a letter missing, an extra one, or the wrong ones', () => {
    const rnd = seeded(9)
    for (const [wrote, want] of [['frg', 'frog'], ['frogg', 'frog'], ['becuase', 'because'], ['freind', 'friend'], ['dont', 'don\'t'], ['sed', 'said']]) {
      expect(readWord(writeWord(wrote, rnd, 0.3), want, PAGE_LINES).text, `${wrote} for ${want}`).not.toBe(want)
    }
  })
  it('reads nothing as nothing', () => {
    expect(readWord([], 'cat', PAGE_LINES).text).toBe('')
  })
})
