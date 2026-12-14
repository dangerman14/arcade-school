import { describe, expect, it } from 'vitest'
import { Sheet, gridNumbers, gridSum, unsure, type Kind, type Reading } from './gridpaper'
import { wordProblem } from '../curriculum'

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
  const TIERS: Record<Kind, number[]> = { add: [1, 2, 3, 4], sub: [1, 2, 3, 4, 5], mul: [1, 2, 3, 4], div: [1, 2, 3] }
  for (const kind of ['add', 'sub', 'mul', 'div'] as Kind[]) for (const tier of TIERS[kind]) {
    it(`${kind} tier ${tier}: the boxes spell the right answer and filling them in order solves it`, () => {
      for (let rep = 0; rep < 40; rep++) {
        const [a, b, dp] = gridNumbers(kind, tier)
        let fixes = -1
        const s = new Sheet('guided'); s.solved = (f) => { fixes = f }
        s.set(kind, a, b, dp)
        expect(s.active).toBe(s.order[0])
        // every step's own sum agrees with the digit it asks for
        for (const c of s.order) {
          const m = /(\d+) − (\d+) = \?/.exec(c.ask)
          if (m && kind === 'sub') expect(+m[1] - +m[2]).toBe(+c.exp)
        }
        solve(s)
        expect(s.done).toBe(true)
        expect(fixes).toBe(0)
        const ans = kind === 'add' ? a + b : kind === 'sub' ? a - b : kind === 'div' ? Math.floor(a / b) : a * b
        const want = dp ? (ans / 10 ** dp).toFixed(dp) : kind === 'div' ? `${ans}${a % b ? `r${a % b}` : ''}` : String(ans)
        const last = s.rows[kind === 'div' ? 0 : s.rows.length - 1]
        if (last.type === 'line') throw new Error('no answer row')
        const got = last.cells.map((c) => (!c ? '' : c.kind === 'given' || c.kind === 'op' ? String(c.text) : (c as { exp: string }).exp)).join('')
        // short division: when the divisor doesn't go into the first digit, a 0 goes on top of it
        expect(kind === 'div' ? got.replace(/^0(?=\d)/, '') : got).toBe(want)
        if (kind === 'div') expect(got.startsWith('0')).toBe(+String(a)[0] < b)
        expect(s.title.endsWith(`= ${kind === 'div' ? want.replace('r', ' r ') : +want}`)).toBe(true)
        if (dp) for (const r of s.rows) if (r.type === 'num') expect(r.cells[s.W - 1 - dp]).toEqual({ kind: 'given', text: '.' })
      }
    })
  }
  it('borrowing across zeros: 4003 − 1287', () => {
    const s = new Sheet('guided'); s.set('sub', 4003, 1287)
    expect(s.order.slice(0, 3).map((c) => c.exp)).toEqual(['3', '9', '9'])
    expect(s.order[0].ask).toContain('no tens or hundreds')
    solve(s)
    expect(s.done).toBe(true)
  })
  it('decimals line up with placeholder zeros: 2.5 + 1.75', () => {
    const s = new Sheet('guided'); s.set('add', 250, 175, 2)
    expect(s.title).toBe('2.5 + 1.75 = 4.25')
    expect(s.order[0].ask).toBe('Add the hundredths: 0 + 5 = ?')
  })
  it('long multiplication: small carry boxes for adding the two rows, 99 × 99', () => {
    const s = new Sheet('guided'); s.set('mul', 99, 99)
    const rows = s.rows.filter((r) => r.type !== 'line')
    expect(rows.at(-2)!.type).toBe('carry')
    const adds = s.order.slice(s.order.findIndex((c) => c.label === 'total ones'))
    expect(adds.map((c) => `${c.label}:${c.exp}`)).toEqual(['total ones:1', 'total tens:0', 'carry into the total hundreds:1', 'total hundreds:8', 'carry into the total thousands:1', 'total thousands:9'])
    expect(adds[2].explain).toBe('10 tens is 1 hundred and 0 tens, so write a small 1 here.')
    solve(s)
    expect(s.done).toBe(true)
  })
  it('long multiplication goes in order: the tens row and the adding wait, and the tens row gets its own carry boxes', () => {
    const s = new Sheet('guided'); s.set('mul', 99, 99)
    const scratch2 = s.cells.filter((c) => c.kind === 'scratch' && c.stage === 2)
    expect(scratch2.length).toBe(1)
    expect(scratch2.every((c) => s.hidden(c))).toBe(true)
    const zero = s.order.find((c) => c.label === 'placeholder zero')!, total = s.order.find((c) => c.label === 'total ones')!
    expect(s.locked(zero) && s.locked(total)).toBe(true)
    expect(s.lockedMsg(zero)).toMatch(/first row/)
    for (const c of s.order.filter((o) => o.stage === 1)) { c.val = c.exp; s.judge(c) }
    expect(s.stageNow()).toBe(2)
    expect(s.locked(zero) || scratch2.some((c) => s.hidden(c))).toBe(false)
    expect(s.locked(total)).toBe(true)
    solve(s)
    expect(s.done).toBe(true)
  })
  it('what is left over after the last digit goes straight in the next box, and says so: 35 × 16', () => {
    const s = new Sheet('live'); s.set('mul', 35, 16)
    const said = s.order.slice(0, 3).map((c) => { c.val = c.exp; s.judge(c); return s.msg })
    expect(said).toEqual([
      'Right: 6 × 5 = 30: the 0 goes here and the 3 is carried.',
      'Right: 6 × 3 + the 3 you carried = 21: the 1 goes here.',
      'Right: there are no digits left to multiply, so the 2 from 21 goes straight in this box.',
    ])
    expect(s.order[2].ask).toContain('goes straight in this box')
  })
  it('the tens row\'s carry boxes sit above the column they are added into: 33 × 42', () => {
    const s = new Sheet('guided'); s.set('mul', 33, 42)
    const col = (label: string) => { for (const r of s.rows) if (r.type !== 'line') { const j = r.cells.findIndex((c) => c && 'label' in c && c.label === label); if (j >= 0) return j } return -1 }
    const top = s.rows[0]
    if (top.type === 'line') throw new Error('no carry row')
    const box = top.cells.findIndex((c) => c && 'kind' in c && c.kind === 'scratch')
    expect(box).toBe(col('hundreds of 4 times'))
  })
  it('a single-digit multiplier has nothing to wait for', () => {
    const s = new Sheet('guided'); s.set('mul', 748, 6)
    expect(s.order.some((c) => s.locked(c))).toBe(false)
  })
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
  it('short division: 745 ÷ 6 = 124 r 1, carrying remainders', () => {
    const s = new Sheet('guided'); s.set('div', 745, 6)
    expect(s.title).toBe('745 ÷ 6 = 124 r 1')
    expect(s.order.map((c) => c.exp)).toEqual(['1', '1', '2', '2', '4', '1'])
    expect(s.order[0].ask).toBe('How many 6s go into 7?')
    expect(s.order[3].explain).toContain('so you now divide 25')
  })
  it('short division where the first digit is too small: 245 ÷ 7 = 35', () => {
    const s = new Sheet('guided'); s.set('div', 245, 7)
    expect(s.order.map((c) => c.exp)).toEqual(['0', '2', '3', '3', '5'])
    expect(s.order[0].ask).toBe('How many 7s go into 2?')
    expect(s.order[0].explain).toContain('so it goes 0 times')
    expect(s.order[1].ask).toContain('7 went into 2 0 times')
    solve(s); expect(s.done).toBe(true)
  })
  it('checked as you go, each right division box says why: 515 ÷ 8 = 64 r 3', () => {
    const s = new Sheet('live'); s.set('div', 515, 8)
    const said = s.order.map((c) => { c.val = c.exp; s.judge(c); return s.msg })
    expect(said.slice(0, 5)).toEqual([
      'Right: 5 ÷ 8 = 0 with 5 left over, which moves across to the next digit.',
      'Right: all of the 5 is left over, so it moves across to the 1, making 51.',
      'Right: 51 ÷ 8 = 6 with 3 left over, which moves across to the next digit.',
      'Right: 8 × 6 = 48, and 51 − 48 = 3, so the 3 left over moves across to the 5, making 35.',
      'Right: 35 ÷ 8 = 4 with 3 left over, which is the remainder.',
    ])
    expect(said[5]).toMatch(/^Solved/)
    expect(s.order[5].why).toBe('8 × 4 = 32, and 35 − 32 = 3, and there are no digits left, so 3 is the remainder.')
  })
})

describe('grid paper for a word problem sum', () => {
  it('sets out written methods, but not times-table facts or sums to do in your head', () => {
    expect(gridSum('30 ÷ 8')).toEqual({ kind: 'div', a: 30, b: 8, dp: 0 })
    expect(gridSum('10 ÷ 2')).toBeNull()
    expect(gridSum('7 + 6')).toBeNull()
    expect(gridSum('58 + 32')).toEqual({ kind: 'add', a: 58, b: 32, dp: 0 })
    expect(gridSum('13 − 4')).toEqual({ kind: 'sub', a: 13, b: 4, dp: 0 })
    expect(gridSum('5 × 5')).toBeNull()
    expect(gridSum('6 × 34')).toEqual({ kind: 'mul', a: 34, b: 6, dp: 0 })
    expect(gridSum('7 − 5.6')).toEqual({ kind: 'sub', a: 70, b: 56, dp: 1 })
    expect(gridSum('230 + 34.5')).toEqual({ kind: 'add', a: 2300, b: 345, dp: 1 })
    expect(gridSum('32 ÷ 8 × 6')).toBeNull()
    expect(gridSum('50% of 145')).toBeNull()
    expect(gridSum('100 ÷ 12')).toBeNull()
  })
  it('every word problem sum it offers makes a sheet whose answer is the step answer', () => {
    for (const band of [1, 2, 3, 4] as const) for (let i = 0; i < 300; i++) for (const s of wordProblem(band).steps) {
      const g = gridSum(s.expr)
      if (!g) continue
      const sh = new Sheet('live')
      sh.set(g.kind, g.a, g.b, g.dp)
      const exact = g.kind === 'div' ? Math.floor(g.a / g.b) : g.kind === 'add' ? g.a + g.b : g.kind === 'sub' ? g.a - g.b : g.a * g.b
      expect(exact / 10 ** g.dp, s.expr).toBeCloseTo(parseFloat(String(s.answer).replace(/[^0-9.]/g, '')))
      expect(sh.order.length, s.expr).toBeGreaterThan(0)
    }
  })
})
