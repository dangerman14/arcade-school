import { describe, it, expect } from 'vitest'
import { SKILLS, SKILL, wordProblem } from './index'
import type { Tier } from './types'

const TIERS: Tier[] = [1, 2, 3]
const RUNS = 300

describe('curriculum', () => {
  it('has unique ids and valid prereqs', () => {
    const ids = SKILLS.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of SKILLS) for (const p of s.prereq ?? []) expect(SKILL[p], `${s.id} prereq ${p}`).toBeTruthy()
  })
  it('covers every year 1-8', () => {
    for (let y = 1; y <= 8; y++) expect(SKILLS.filter((s) => s.year === y).length).toBeGreaterThanOrEqual(7)
  })
  for (const s of SKILLS) {
    it(`${s.id} generates valid questions`, () => {
      for (const t of TIERS) for (let i = 0; i < RUNS; i++) {
        const q = s.q(t)
        const ctx = `${s.id} t${t}: ${q.prompt} -> ${q.answer} [${q.choices}]`
        expect(q.skill, ctx).toBe(s.id)
        expect(q.choices.length, ctx).toBe(3)
        expect(new Set(q.choices).size, ctx).toBe(3)
        expect(q.choices, ctx).toContain(q.answer)
        for (const c of [q.prompt, q.answer, ...q.choices, q.hint]) {
          expect(c, ctx).not.toMatch(/NaN|undefined|Infinity|null|\[object/)
        }
        expect(q.answer, ctx).not.toMatch(/\d\.\d{7,}/)
      }
    })
    if (s.line) it(`${s.id} number line in range`, () => {
      for (const t of TIERS) for (let i = 0; i < RUNS; i++) {
        const l = s.line!(t)
        expect(l.value, `${s.id} ${l.label}`).toBeGreaterThanOrEqual(l.lo)
        expect(l.value, `${s.id} ${l.label}`).toBeLessThanOrEqual(l.hi)
        expect(l.label).not.toMatch(/NaN|undefined/)
      }
    })
    if (s.classify) it(`${s.id} classify items both kinds`, () => {
      for (const t of TIERS) {
        const r = s.classify!(t)
        const items = Array.from({ length: 200 }, () => r.item())
        expect(items.some((x) => x.ok)).toBe(true)
        expect(items.some((x) => !x.ok)).toBe(true)
        for (const x of items) expect(x.label).not.toMatch(/NaN|undefined/)
      }
    })
  }
  it('word problems are well formed', () => {
    for (const b of [1, 2, 3, 4] as const) for (let i = 0; i < 400; i++) {
      const w = wordProblem(b)
      expect(w.text).not.toMatch(/NaN|undefined/)
      for (const st of w.steps) {
        const ctx = `${w.text} | ${st.expr} = ${st.answer} [${st.wrong}] plan ${st.plan} [${st.planWrong}]`
        expect(st.wrong.length, ctx).toBe(2)
        expect(st.wrong, ctx).not.toContain(st.answer)
        expect(new Set(st.wrong).size, ctx).toBe(2)
        expect(st.planWrong.length, ctx).toBe(2)
        expect(st.planWrong, ctx).not.toContain(st.plan)
        expect(new Set(st.planWrong).size, ctx).toBe(2)
        expect(st.answer + ' ' + st.expr, ctx).not.toMatch(/NaN|undefined|Infinity|\d\.\d{5,}/)
      }
    }
  })
})
