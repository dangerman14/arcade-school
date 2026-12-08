import { describe, expect, it } from 'vitest'
import { pickRules, rulesFor, waveNumbers } from './rules'

describe('Number Garrison rules', () => {
  for (let year = 1; year <= 8; year++) {
    it(`year ${year}: every wave number can be stopped by one of the wave's towers`, () => {
      const { lo, hi } = rulesFor(year)
      for (let k = 0; k < 200; k++) {
        const rules = pickRules(year)
        expect(new Set(rules.map((r) => r.id)).size).toBe(3)
        for (const n of waveNumbers(rules, year, 12)) {
          expect(n).toBeGreaterThanOrEqual(lo)
          expect(n).toBeLessThanOrEqual(hi)
          expect(rules.some((r) => r.test(n)), `${n} vs ${rules.map((r) => r.id)}`).toBe(true)
        }
      }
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
