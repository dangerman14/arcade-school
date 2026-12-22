import { describe, expect, it } from 'vitest'
import { GRAMMAR, grammarBoss } from './grammar'
import type { Tier } from '../curriculum/types'

describe('grammar and punctuation', () => {
  it('has skills for each of Years 1 to 6', () => {
    for (const y of [1, 2, 3, 4, 5, 6]) expect(GRAMMAR.filter((s) => s.year === y).length).toBeGreaterThanOrEqual(5)
    expect(new Set(GRAMMAR.map((s) => s.id)).size).toBe(GRAMMAR.length)
  })
  for (const sk of GRAMMAR) {
    it(`${sk.id} makes fair questions at every tier`, () => {
      for (const t of [1, 2, 3] as Tier[]) {
        for (let i = 0; i < 150; i++) {
          const q = sk.q(t)
          const all = [q.prompt, q.answer, ...q.choices, q.hint, q.fixed ?? ''].join(' | ')
          expect(all, all).not.toMatch(/undefined|NaN|\[object/)
          expect(q.skill).toBe(sk.id)
          expect(q.choices, all).toHaveLength(3)
          expect(new Set(q.choices).size, all).toBe(3)
          expect(q.choices, all).toContain(q.answer)
          // games show the prompt as is when it asks a question or has a gap
          expect(q.prompt.includes('?') || q.prompt.includes('___'), all).toBe(true)
          for (const c of q.choices) expect(c.length, all).toBeLessThanOrEqual(11)
          // a sentence and the question about it go on separate lines
          expect(q.prompt, all).not.toMatch(/[.!?"] (Which|What|How)\b/)
          if (q.fixed) expect(q.fixed, all).not.toContain('___')
          if (q.prompt.includes('___')) expect(q.fixed, all).toBeTruthy()
        }
      }
    })
    if (sk.classify) it(`${sk.id} eat rounds have words that fit and words that don't`, () => {
      const r = sk.classify!(1)
      const items = Array.from({ length: 300 }, () => r.item())
      expect(items.some((x) => x.ok)).toBe(true)
      expect(items.some((x) => !x.ok)).toBe(true)
      const yes = new Set(items.filter((x) => x.ok).map((x) => x.label)), no = new Set(items.filter((x) => !x.ok).map((x) => x.label))
      for (const w of yes) expect(no.has(w), w).toBe(false)
    })
  }
  it('the fix-the-sentence boss has a plan and a fix for each mistake', () => {
    for (const y of [1, 2, 3, 4, 5, 6]) for (let i = 0; i < 100; i++) {
      const P = grammarBoss(y)
      expect(P.english).toBe(true)
      expect(P.steps.length).toBe(y >= 3 ? 3 : 2)
      for (const s of P.steps) {
        const all = JSON.stringify(s)
        expect(all).not.toMatch(/undefined|NaN/)
        expect(new Set([s.plan, ...s.planWrong]).size, all).toBe(3)
        expect(new Set([s.answer, ...s.wrong]).size, all).toBe(3)
        expect(s.expr.includes('?'), all).toBe(true)
        expect(s.expr.split('\n')).toHaveLength(2)
        expect(s.planPrompt.split('\n')).toHaveLength(2)
      }
    }
  })
})
