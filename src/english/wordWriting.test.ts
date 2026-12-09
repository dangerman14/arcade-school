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
