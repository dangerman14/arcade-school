import { describe, expect, it } from 'vitest'
import { READING, READING_TEXTS } from './reading'
import { GRAMMAR } from './grammar'
import type { Tier } from '../curriculum/types'

// The question format (3 different choices, short enough for the buttons, a question on its own line) is
// checked for every English skill in grammar.test.ts. These are the checks only reading needs.
describe('reading comprehension', () => {
  it('has skills for each of Years 1 to 6, asked alongside grammar', () => {
    for (const y of [1, 2, 3, 4, 5, 6]) expect(READING.filter((s) => s.year === y).length).toBeGreaterThanOrEqual(2)
    for (const s of READING) expect(GRAMMAR).toContain(s)
  })
  for (const sk of READING) {
    it(`${sk.id} has several texts at every tier`, () => {
      const items = READING_TEXTS[sk.id]
      for (const t of [1, 2, 3] as Tier[]) expect(items.filter((i) => i[0] === t).length, `tier ${t}`).toBeGreaterThanOrEqual(5)
      const texts = items.map((i) => i[1])
      expect(new Set(texts).size, 'no text twice').toBe(texts.length)
    })
    it(`${sk.id} questions fit the games`, () => {
      for (const t of [1, 2, 3] as Tier[]) for (let i = 0; i < 200; i++) {
        const q = sk.q(t), lines = q.prompt.split('\n'), all = JSON.stringify(q)
        // every name filled in
        expect([q.prompt, q.hint, ...q.choices].join(' '), all).not.toMatch(/[{}]/)
        // one or two sentences, then the question
        expect(lines.length, all).toBeGreaterThanOrEqual(2)
        expect(lines.length, all).toBeLessThanOrEqual(3)
        expect(lines.at(-1), all).toMatch(/\?$/)
        // the longest lines (46 characters) were checked on screen in every game that asks English
        for (const l of lines) expect(l.length, l).toBeLessThanOrEqual(46)
        expect(q.hint.length, all).toBeGreaterThan(10)
      }
    })
  }
})
