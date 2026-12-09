import { describe, expect, it } from 'vitest'
import { SKILLS } from '../curriculum'
import { padDivisors, focusSkills, pickSkill, nextWorkingYear, markedKnown, unmarkKnown, newState } from './adaptive'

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

describe('parent settings for maths skills', () => {
  const y3 = SKILLS.filter((s) => s.year === 3)
  it('a skill to practise comes into focus from another year, with room left for the working year', () => {
    const f = focusSkills({}, 3, 'choice', SKILLS, ['y5-frac-of'])
    expect(f[0].id).toBe('y5-frac-of')
    expect(f.length).toBe(4)
    expect(f.slice(1).every((s) => s.year === 3)).toBe(true)
  })
  it('a pinned skill is asked often, about 1 question in 5', () => {
    // a fixed pseudo-random sequence, so the count is the same every run
    let seed = 7
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
    let n = 0
    for (let i = 0; i < 2000; i++) if (pickSkill({}, 3, 'choice', Date.now(), rnd, SKILLS, ['y5-frac-of']).skill.id === 'y5-frac-of') n++
    expect(n / 2000).toBeGreaterThan(0.15)
    expect(n / 2000).toBeLessThan(0.35)
  })
  it('a skill held back is never asked, and does not hold back moving up a year', () => {
    const asked = SKILLS.filter((s) => s.id !== y3[0].id)
    for (let i = 0; i < 300; i++) expect(pickSkill({}, 3, 'choice', Date.now(), Math.random, asked).skill.id).not.toBe(y3[0].id)
    const st = Object.fromEntries(y3.slice(1).map((s) => [s.id, markedKnown(undefined)]))
    expect(nextWorkingYear(st, 3, asked)).toBe(4)
    expect(nextWorkingYear(st, 3)).toBe(4) // 7 of 8 mastered is over 70% anyway
  })
  it('known: mastered with an early check, and undone back to where the child was', () => {
    const k = markedKnown(undefined, 0)
    expect(k.mastered).toBe(true)
    expect(k.due).toBe(3 * 86_400_000)
    expect(focusSkills({ [y3[0].id]: k }, 3).map((s) => s.id)).not.toContain(y3[0].id)
    expect(unmarkKnown(undefined)).toEqual(newState())
    const tried = { ...newState(2), seen: 6, correct: 4, m: 0.5 }
    const back = unmarkKnown(markedKnown(tried))
    expect(back.mastered).toBe(false)
    expect(back.seen).toBe(6)
    expect(back.m).toBe(0.6)
  })
})
