import { describe, expect, it } from 'vitest'
import { SKILLS } from '../curriculum'
import { padDivisors } from './adaptive'

describe('padDivisors', () => {
  it('gives every Splitter skill at least 3 different dividers', () => {
    for (const s of SKILLS.filter((k) => k.divisors)) {
      const d = padDivisors(s.divisors!)
      expect(new Set(d).size, s.id).toBeGreaterThanOrEqual(3)
      for (const x of s.divisors!) expect(d).toContain(x)
    }
  })
  it('pads halving with friendly dividers', () => {
    expect(padDivisors([2])).toEqual([2, 5, 10])
  })
  it('leaves skills that already have enough alone', () => {
    expect(padDivisors([6, 7, 8, 9])).toEqual([6, 7, 8, 9])
  })
})
