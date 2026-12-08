import { describe, expect, it } from 'vitest'
import { Sheet, gridNumbers, unsure, type Kind, type Reading } from './gridpaper'

/** Fill every box in the guided order with its expected digit. */
function solve(s: Sheet, wrongFirst = false) {
  for (let guard = 0; guard < 60 && !s.done; guard++) {
    const c = s.active ?? s.order.find((o) => !s.okv(o))
    if (!c) break
    if (wrongFirst && guard === 0) { c.val = String((+c.exp + 1) % 10); s.judge(c) }
    c.val = c.exp === '' ? '0' : c.exp; s.judge(c)
  }
}

describe('Sheet (written methods without drawing)', () => {
  for (const kind of ['add', 'sub', 'mul'] as Kind[]) for (const tier of [1, 2, 3]) {
    it(`${kind} tier ${tier}: filling the boxes in order solves it, first time`, () => {
      const [a, b] = gridNumbers(kind, tier)
      let fixes = -1
      const s = new Sheet('guided'); s.solved = (f) => { fixes = f }
      s.set(kind, a, b)
      expect(s.active).toBe(s.order[0])
      solve(s)
      expect(s.done).toBe(true)
      expect(fixes).toBe(0)
      const ans = kind === 'add' ? a + b : kind === 'sub' ? a - b : a * b
      expect(s.title.endsWith(`= ${ans}`)).toBe(true)
    })
  }
  it('a wrong box counts as a fix and explains itself', () => {
    const s = new Sheet('guided'); s.set('add', 47, 38)
    solve(s, true)
    expect(s.done).toBe(true)
    expect(s.fixes).toBe(1)
  })
  const rd = (d: number, p: number, alt: number, q: number): Reading => ({ d, p, alt: { d: alt, p: q } })
  const wrongOf = (e: string) => (+(e || '0') + 5) % 10
  it('asks "5 or 8?" when the reader is torn, and only then', () => {
    expect(unsure(rd(5, 0.55, 8, 0.4))).toBe(true)
    expect(unsure(rd(5, 0.97, 8, 0.02))).toBe(false)
    expect(unsure(rd(5, 0.7, 3, 0.03))).toBe(false)
    const s = new Sheet('guided'); s.set('add', 47, 38)
    const c = s.active!, e = +(c.exp || '0'), w = wrongOf(c.exp)
    s.take(c, rd(w, 0.6, e, 0.35))
    expect(c.val).toBe(null)
    expect(s.ask?.opts).toEqual([e, w].sort((a, b) => a - b))
    s.choose(e)
    expect(s.ask).toBe(null)
    expect(c.st).toBe('ok')
    expect(s.fixes).toBe(0)
    expect(s.excusable()).toBe(null)
  })
  it('"Write it again" clears the box without judging it', () => {
    const s = new Sheet('live'); s.set('add', 47, 38)
    const c = s.order[0]; c.strokes = [[[0, 0], [5, 5]]]
    s.take(c, rd(3, 0.5, 8, 0.45))
    s.choose(null)
    expect(c.val).toBe(null); expect(c.strokes).toEqual([]); expect(c.st).toBe(''); expect(s.fixes).toBe(0)
  })
  it('one confident misread per sum can be forgiven', () => {
    const s = new Sheet('guided'); s.set('add', 47, 38)
    const c = s.active!
    s.take(c, rd(wrongOf(c.exp), 0.98, 0, 0.01))
    expect(c.st).toBe('bad'); expect(s.fixes).toBe(1)
    expect(s.excusable()).toBe(c)
    s.misread(c)
    expect(s.fixes).toBe(0); expect(c.val).toBe(null); expect(c.st).toBe(''); expect(s.active).toBe(c)
    // a second misread in the same sum counts
    s.take(c, rd(wrongOf(c.exp), 0.98, 0, 0.01))
    expect(s.excusable()).toBe(null)
    expect(s.fixes).toBe(1)
  })
  it('typed digits are never excused as misreads', () => {
    const s = new Sheet('guided'); s.set('add', 47, 38)
    const c = s.active!
    c.val = String(wrongOf(c.exp)); s.judge(c)
    expect(s.excusable()).toBe(null)
  })
})
