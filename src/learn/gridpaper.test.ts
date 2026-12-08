import { describe, expect, it } from 'vitest'
import { Sheet, gridNumbers, type Kind } from './gridpaper'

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
})
