import { describe, expect, it } from 'vitest'
import { LESSONS, cutReply, joinReply, joined, shadeReply, spoken } from './handson'
import { SKILL } from '../curriculum'

const val = (s: string) => { const [n, d] = s.split('/').map(Number); return n / d }

describe('hands-on lessons', () => {
  for (const [id, steps] of Object.entries(LESSONS)) it(`${id}: every step can be finished, and says true things`, () => {
    for (const s of steps) {
      if (s.k === 'shade') { expect(s.goal).toBeGreaterThan(0); expect(s.goal).toBeLessThanOrEqual(s.cut); expect(shadeReply(s.goal, s.cut, s.goal, s.top)).toBeNull() }
      if (s.k === 'cut') expect([2, 3, 4].filter((v) => cutReply(s.of, v, s.pieces) === null)).toHaveLength(1)
      if (s.k === 'join') expect([2, 3, 4].filter((v) => joinReply(s.of, v) === null)).toEqual([s.by])
      if (s.k === 'ask') {
        expect(s.opts.filter((o) => o.t === s.answer)).toHaveLength(1)
        for (const o of s.opts) if (o.t !== s.answer) expect(o.why, o.t).toBeTruthy()
      }
      if ('done' in s) for (const m of s.done.matchAll(/(\d+\/\d+) = (\d+\/\d+)/g)) expect(val(m[1]), m[0]).toBeCloseTo(val(m[2]))
    }
  })
  it('talks about length when matching, and about pieces when asked for a fraction', () => {
    expect(shadeReply(1, 4, 2, [1, 2])).toMatch(/too short/)
    expect(shadeReply(3, 4, 2, [1, 2])).toMatch(/too long/)
    expect(shadeReply(2, 4, 3, [2, 3])).toMatch(/Shade 3 of the 4/)
  })
  it('says why pieces do not join', () => {
    expect(joined([6, 8], 2)).toEqual([3, 4])
    expect(joinReply([6, 8], 3)).toMatch(/left over/)
    expect(joinReply([6, 8], 4)).toMatch(/partway/)
  })
  it('reads fractions as words', () => {
    expect(spoken('Is 1/2 more than 2/4? 5/8, 3/25')).toBe('Is one half more than two quarters? five eighths, 3 over 25')
  })
})

describe('equivalent fractions practice', () => {
  const each = (f: (q: ReturnType<typeof SKILL[string]['q']>, t: 1 | 2 | 3) => void) => { for (const t of [1, 2, 3] as const) for (let i = 0; i < 1500; i++) f(SKILL['y4-frac'].q(t), t) }
  it('explains every wrong choice, and never the right one', () => each((q) => {
    expect(Object.keys(q.why!).sort()).toEqual(q.choices.filter((c) => c !== q.answer).sort())
  }))
  it('names the mistake that really gives that choice', () => each((q, t) => {
    if (t === 3) return
    const [, n, d, D] = /^(\d+)\/(\d+) = \?\/(\d+)$/.exec(q.prompt)!.map(Number)
    for (const [c, why] of Object.entries(q.why!)) {
      if (/to the top and the bottom/.test(why)) { expect(why).toContain(`added ${D - d} `); expect(+c).toBe(n + D - d) }
      else if (/kept the top/.test(why)) expect(+c).toBe(n)
      else expect(+c).toBe(n + D / d)
    }
  }))
  it('has bars that show the answer in whole pieces', () => each((q, t) => {
    const { of, cut } = q.bars!, goal = (of[0] * cut) / of[1]
    expect(Number.isInteger(goal), q.prompt).toBe(true)
    expect(q.answer).toBe(t === 3 ? `${goal}/${cut}` : String(goal))
  }))
  it('simplifies all the way', () => each((q, t) => {
    if (t !== 3) return
    const [n, d] = q.answer.split('/').map(Number)
    for (let k = 2; k <= n; k++) expect(n % k === 0 && d % k === 0, q.prompt + ' ' + q.answer).toBe(false)
  }))
})
