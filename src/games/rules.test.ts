import { describe, expect, it } from 'vitest'
import { pickRules, planWave, rulesFor, solutions, stops, waveNumbers } from './rules'

describe('Number Garrison rules', () => {
  for (let year = 1; year <= 8; year++) {
    it(`year ${year}: every wave number can be stopped by one of the wave's towers`, () => {
      const { lo, hi } = rulesFor(year)
      for (let k = 0; k < 100; k++) {
        const rules = pickRules(year)
        expect(new Set(rules.map((r) => r.id)).size).toBe(3)
        for (const n of waveNumbers(rules, year, 12)) {
          expect(n).toBeGreaterThanOrEqual(lo)
          expect(n).toBeLessThanOrEqual(hi)
          expect(rules.some((r) => r.test(n)), `${n} vs ${rules.map((r) => r.id)}`).toBe(true)
        }
      }
    })
    it(`year ${year}: waves are puzzles with an answer, and no tower kind does it alone`, () => {
      const { lo, hi } = rulesFor(year)
      let tight = 0
      for (let k = 0; k < 60; k++) {
        const armoured = k % 3, plan = planWave(year, { options: 3 + 1 + (k % 2), towers: 3, count: 8, armoured })
        expect(plan.options.length).toBeGreaterThan(plan.towers)
        expect(stops(plan.answer, plan.foes)).toBe(true)
        for (const f of plan.foes) { expect(f.n).toBeGreaterThanOrEqual(lo); expect(f.n).toBeLessThanOrEqual(hi) }
        for (const r of plan.options) expect(stops(Array(plan.towers).fill(r), plan.foes), r.id).toBe(false)
        // no two options split every number between them (odd and even)
        for (const a of plan.options) for (const b of plan.options) if (a !== b) {
          let split = true
          for (let n = lo; n <= hi && split; n++) if (a.test(n) === b.test(n)) split = false
          expect(split, `${a.id} + ${b.id}`).toBe(false)
        }
        if (solutions(plan.options, plan.foes, plan.towers).length <= 2) tight++
      }
      expect(tight).toBeGreaterThan(40) // most waves have one or two right answers
    })
  }
  it('knows its primes, squares and cubes', () => {
    const all = rulesFor(8).pool
    const by = (id: string) => all.find((r) => r.id === id)!
    expect([2, 3, 5, 7, 11, 97].every(by('prime').test)).toBe(true)
    expect([1, 4, 9, 15, 91].some(by('prime').test)).toBe(false)
    expect([1, 4, 9, 144].every(by('square').test)).toBe(true)
    expect(by('cube').test(27) && !by('cube').test(26)).toBe(true)
    expect(by('f60').test(15) && !by('f60').test(7)).toBe(true)
  })
})
