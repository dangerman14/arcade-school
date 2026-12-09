import { describe, expect, it } from 'vitest'
import { WORDS, PATTERNS, PATTERN, focusRange, audioName } from './words'

describe('spelling word lists', () => {
  it('every word is lowercase letters (and apostrophes), and appears once', () => {
    const seen = new Set<string>()
    for (const x of WORDS) {
      expect(x.w, x.w).toMatch(/^[a-z']+$/)
      expect(seen.has(x.w), `duplicate ${x.w}`).toBe(false)
      seen.add(x.w)
    }
  })
  it('every sentence uses its word, so it says which word is meant', () => {
    for (const x of WORDS) {
      const re = new RegExp(`(^|[^a-z'])${x.w.replace(/'/g, "['’]")}($|[^a-z'])`, 'i')
      expect(re.test(x.s), `${x.w}: ${x.s}`).toBe(true)
    }
  })
  it('every word has a tricky part to highlight', () => {
    for (const x of WORDS) expect(focusRange(x), `${x.w} /${x.focus}/`).not.toBe(null)
  })
  it('each year has lists, and each list has words', () => {
    for (const y of [1, 2, 3, 4, 5, 6]) expect(PATTERNS.filter((p) => p.year === y).length).toBeGreaterThan(5)
    for (const p of PATTERNS) expect(WORDS.filter((w) => w.pattern === p.id).length, p.id).toBeGreaterThanOrEqual(6)
    for (const w of WORDS) expect(PATTERN[w.pattern]).toBeTruthy()
  })
  it('audio file names are unique', () => {
    expect(new Set(WORDS.map((x) => audioName(x.w))).size).toBe(WORDS.length)
  })
})
