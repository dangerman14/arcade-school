import { describe, expect, it } from 'vitest'
import { PICTURES, clockQ } from './pictures'
import { SKILL, SKILLS } from './index'
import { RULER } from './pic'
import { gameCounts, picOk, PIC_GAMES, type PlanState } from '../engine/plan'
import type { Question } from './types'

const N = 300
const all = (id: string, t: 1 | 2 | 3) => Array.from({ length: N }, () => SKILL[id].q(t))

describe('picture skills', () => {
  it('are in the skill list, among their year', () => {
    for (const s of PICTURES) expect(SKILL[s.id]).toBe(s)
    const y3 = SKILLS.filter((s) => s.year === 3).map((s) => s.id)
    expect(y3.indexOf('y3-graphs')).toBeLessThan(5)
  })
  it('give every question a picture when the skill says so', () => {
    for (const s of PICTURES.filter((x) => x.pic)) for (const t of [1, 2, 3] as const) for (const q of all(s.id, t)) expect(q.pic, `${s.id} ${q.prompt}`).toBeDefined()
  })
  it('clock questions show the time asked', () => {
    const q = clockQ('y1-time', 4, 30, '')
    expect(q).toMatchObject({ answer: '4:30', pic: { k: 'clock', h: 4, m: 30 } })
    expect(q.choices).toContain('5:30')
    for (const id of ['y1-time', 'y2-time', 'y3-time']) {
      const qs = all(id, 3), withPic = qs.filter((x) => x.pic)
      expect(withPic.length).toBeGreaterThan(N * 0.2)
      expect(withPic.length).toBeLessThan(N)
      for (const x of withPic) { const p = x.pic as Extract<Question['pic'], { k: 'clock' }>; expect(x.answer).toBe(`${p.h}:${String(p.m).padStart(2, '0')}`) }
    }
  })
  it('graphs ask about values that are there, with one most and one fewest', () => {
    for (const id of ['y2-graphs', 'y3-graphs']) for (const t of [1, 2, 3] as const) for (const q of all(id, t)) {
      const p = q.pic!
      const rows = p.k === 'picto' || p.k === 'bars' ? p.rows : []
      const vs = rows.map((r) => r[1])
      expect(new Set(vs).size).toBe(vs.length)
      const m = /How many (?:chose|had|books on|children chose|[a-z]+ cars)/i.test(q.prompt) && !/more/.test(q.prompt)
      if (m) expect(vs.map(String)).toContain(q.answer)
      if (/most/.test(q.prompt)) expect(q.answer).toBe(rows.find((r) => r[1] === Math.max(...vs))![0])
      if (/fewest|least/.test(q.prompt)) expect(q.answer).toBe(rows.find((r) => r[1] === Math.min(...vs))![0])
      if (/How many more/.test(q.prompt)) expect(vs.some((a) => vs.some((b) => String(a - b) === q.answer))).toBe(true)
    }
  })
  it('the pencil fits the ruler and the length is its end minus its start', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y2-measure', t)) {
      const p = q.pic as Extract<Question['pic'], { k: 'ruler' }>
      expect(p.to).toBeLessThanOrEqual(RULER)
      expect(q.answer).toBe(`${p.to - p.from} cm`)
    }
  })
  it('a grid question names something on the map, at the place asked', () => {
    for (const id of ['y3-grid', 'y4-compass']) for (const t of [1, 2, 3] as const) for (const q of all(id, t)) {
      const p = q.pic as Extract<Question['pic'], { k: 'grid' }>
      const at = /^What is at ([A-E])(\d)\?$/.exec(q.prompt)
      if (at) expect(p.items.find((x) => x.c === at[1].charCodeAt(0) - 65 && x.r === Number(at[2]) - 1)).toBeDefined()
      expect(new Set(p.items.map((x) => `${x.c},${x.r}`)).size).toBe(p.items.length)
    }
  })
  it('spinner answers match the colours', () => {
    for (const q of all('y3-chance', 2)) {
      const p = q.pic as Extract<Question['pic'], { k: 'spinner' }>, c = /land on (\w+)\?/.exec(q.prompt)![1], k = p.parts.filter((x) => x === c).length
      expect(q.answer).toBe(k === 0 ? 'impossible' : k === p.parts.length ? 'certain' : k * 2 > p.parts.length ? 'likely' : 'unlikely')
    }
  })
})

type P<K extends string> = Extract<NonNullable<Question['pic']>, { k: K }>
const cellKey = (cs: [number, number][]) => cs.map(([c, r]) => `${c},${r}`).sort().join(' ')
const norm = (cs: [number, number][]) => { const mc = Math.min(...cs.map((x) => x[0])), mr = Math.min(...cs.map((x) => x[1])); return cellKey(cs.map(([c, r]) => [c - mc, r - mr])) }

describe('picture skills, Years 5 to 8', () => {
  it('coordinates name the point asked, inside the grid', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y5-coords', t)) {
      const p = q.pic as P<'plane'>
      for (const pt of p.pts) { expect(pt.x).toBeGreaterThanOrEqual(0); expect(pt.x).toBeLessThanOrEqual(p.mx); expect(pt.y).toBeGreaterThanOrEqual(0); expect(pt.y).toBeLessThanOrEqual(p.my) }
      expect(new Set(p.pts.map((x) => `${x.x},${x.y}`)).size).toBe(p.pts.length)
      const named = p.pts.find((x) => new RegExp(`\\b${x.label}\\b`).test(q.prompt.replace(/^A /, '')))
      if (t === 1) expect(q.answer).toBe(`(${named!.x}, ${named!.y})`)
      if (t === 2) { const [, x, y] = q.prompt.match(/\((\d+), (\d+)\)/)!.map(Number); expect(q.answer).toBe(p.pts.find((pt) => pt.x === x && pt.y === y)!.label) }
      if (t === 3) {
        const [, l, dx, dy, ud] = q.prompt.match(/Move (\w) (\d) right and (\d) (up|down)/)!, pt = p.pts.find((x) => x.label === l)!
        const ny = pt.y + (ud === 'up' ? 1 : -1) * Number(dy)
        expect(q.answer).toBe(`(${pt.x + Number(dx)}, ${ny})`)
        expect(ny).toBeGreaterThanOrEqual(0); expect(ny).toBeLessThanOrEqual(p.my)
      }
    }
  })
  it('the protractor shows the angle that is the answer', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y5-protractor', t)) {
      const p = q.pic as P<'protractor'>
      expect(q.answer).toBe(`${p.deg}°`); expect(p.deg).toBeGreaterThan(0); expect(p.deg).toBeLessThan(180); expect(p.deg).not.toBe(90)
    }
  })
  it('area and perimeter are counted from the squares', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y5-perim', t)) {
      const p = q.pic as P<'squares'>, has = new Set(p.cells.map(([c, r]) => `${c},${r}`))
      let per = 0
      for (const [c, r] of p.cells) for (const [a, b] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) if (!has.has(`${a},${b}`)) per++
      for (const [c, r] of p.cells) { expect(c).toBeLessThan(p.cols); expect(r).toBeLessThan(p.rows) }
      expect(q.answer).toBe(/area/.test(q.prompt) ? `${p.cells.length} cm²` : `${per} cm`)
    }
  })
  it('nets fold into the object named, and a cube net has six squares in a row of four', () => {
    const name = { cube: 'cube', cuboid: 'prism', prism: 'prism', pyramid: 'pyramid', tetra: 'pyramid', cylinder: 'cylinder' }
    const faces = { cube: 6, cuboid: 6, prism: 5, pyramid: 5, tetra: 4, cylinder: 3 }
    for (const t of [1, 2, 3] as const) for (const q of all('y6-nets', t)) {
      const p = q.pic as P<'net'>
      if (/fold into/.test(q.prompt)) expect(q.answer).toBe(name[p.s])
      if (/faces/.test(q.prompt)) expect(q.answer).toBe(String(faces[p.s]))
      if (p.s === 'cube') { expect(p.cells).toHaveLength(6); expect(p.cells!.filter((c) => c[1] === 1)).toHaveLength(4) }
    }
  })
  it('line graphs fit their scale and ask about values that are there', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y6-line', t)) {
      const p = q.pic as P<'line'>, vs = p.rows.map((r) => r[1]), u = (v: number) => `${v}${p.unit === '°C' ? '°C' : ' cm'}`
      expect((Math.max(...vs) - Math.min(...vs)) / p.step).toBeLessThanOrEqual(8)
      if (t < 3) for (const v of vs) expect(v % p.step).toBe(0)
      if (/warmest/.test(q.prompt)) expect(q.answer).toBe(p.rows.find((r) => r[1] === Math.max(...vs))![0])
      if (/coolest/.test(q.prompt)) expect(q.answer).toBe(p.rows.find((r) => r[1] === Math.min(...vs))![0])
      if (/warmest|coolest/.test(q.prompt)) expect(new Set(vs).size).toBe(6)
      const at = q.prompt.match(/temperature at (.+)\?|tall was it in week (\d)/)
      if (at) expect(q.answer).toBe(u(at[1] ? p.rows.find((r) => r[0] === at[1])![1] : vs[Number(at[2]) - 1]))
      const d = q.prompt.match(/warmer was it at (.+) than at (.+)\?|from week (\d) to week (\d)/)
      if (d) { const v = (x: string, wk?: string) => (wk ? vs[Number(wk) - 1] : p.rows.find((r) => r[0] === x)![1]); const [a, b] = d[1] ? [v(d[1]), v(d[2])] : [v('', d[4]), v('', d[3])]; expect(q.answer).toBe(u(a - b)); expect(a - b).toBeGreaterThan(0) }
    }
  })
  it('a shape moves in one way only, and stays on the grid', () => {
    const flip = (cs: [number, number][]) => cs.map(([c, r]): [number, number] => [-c, r])
    for (const t of [1, 2, 3] as const) for (const q of all('y6-moves', t)) {
      const p = q.pic as P<'moves'>
      for (const [c, r] of [...p.a, ...p.b]) { expect(c).toBeGreaterThanOrEqual(0); expect(c).toBeLessThan(p.cols); expect(r).toBeGreaterThanOrEqual(0); expect(r).toBeLessThan(p.rows) }
      const slid = norm(p.a) === norm(p.b), flipped = norm(flip(p.a)) === norm(p.b)
      expect(slid && flipped).toBe(false)
      if (q.answer === 'translation' || /slid/.test(q.prompt)) { expect(slid).toBe(true); expect(p.mirror).toBeUndefined() }
      if (q.answer === 'reflection') { const m = p.mirror!; expect(cellKey(p.a.map(([c, r]) => [2 * m - 1 - c, r]))).toBe(cellKey(p.b)) }
      if (q.answer === 'rotation') { expect(slid).toBe(false); expect(flipped).toBe(false); expect(p.mirror).toBeUndefined() }
      if (/slid/.test(q.prompt)) expect(q.answer).toBe(String(p.b[0][0] - p.a[0][0]))
    }
  })
  it('angles on parallel lines follow the rules', () => {
    // where the line crosses, going round from the right: TR is the angle `deg`, then TL, BL and BR
    const size = (q: string, deg: number) => (q === 'TR' || q === 'BL' ? deg : 180 - deg)
    for (const t of [1, 2, 3] as const) for (const q of all('y7-parallel', t)) {
      const p = q.pic as P<'parallel'>, g = size(p.given.q, p.deg), x = size(p.ask.q, p.deg)
      expect(q.answer).toBe(`${x}°`)
      expect(p.given.at !== p.ask.at || p.given.q !== p.ask.q).toBe(true)
      if (/equal/.test(q.hint)) expect(x).toBe(g); else expect(x + g).toBe(180)
    }
  })
  it('pie charts have one biggest slice and the right fraction', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y7-pie', t)) {
      const p = q.pic as P<'pie'>, ns = p.rows.map((r) => r[1])
      expect(ns.reduce((a, b) => a + b, 0)).toBe(p.of)
      expect(ns.filter((n) => n === Math.max(...ns))).toHaveLength(1)
      if (/most/.test(q.prompt)) expect(q.answer).toBe(p.rows.find((r) => r[1] === Math.max(...ns))![0])
      const row = p.rows.find((r) => new RegExp(`\\b${r[0].toLowerCase()}\\b|${{ Walk: 'walk', Car: 'by car', Bus: 'the bus', Bike: 'a bike' }[r[0]] ?? '^$'}`).test(q.prompt))
      if (/fraction/.test(q.prompt)) { const n = row![1], g = (a: number, b: number): number => (b ? g(b, a % b) : a), d = g(n, p.of); expect(q.answer).toBe(`${n / d}/${p.of / d}`.replace(/\/1$/, '')) }
      if (/percentage/.test(q.prompt)) expect(q.answer).toBe(`${row![1] * (100 / p.of)}%`)
      const m = q.prompt.match(/^(\d+) /)
      if (m) expect(Number(q.answer)).toBe((Number(m[1]) * row![1]) / p.of)
    }
  })
  it('the volume of a prism is the end times the length', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y8-volume', t)) {
      const p = q.pic as P<'box'>, n = (s: string) => parseInt(s, 10)
      if (p.s === 'prism') expect(q.answer).toBe(`${(n(p.l) * n(p.h) * n(p.w)) / 2} cm³`)
      else if (p.h === 'h') { const v = Number(q.prompt.match(/holds (\d+)/)![1]); expect(q.answer).toBe(`${v / (n(p.l) * n(p.w))} cm`) } else expect(q.answer).toBe(`${n(p.l) * n(p.w) * n(p.h)} cm³`)
    }
  })
  it('Venn diagram answers add up the right parts', () => {
    for (const t of [1, 2, 3] as const) for (const q of all('y8-venn', t)) {
      const p = q.pic as P<'venn'>, all4 = p.onlyA + p.both + p.onlyB + p.neither
      const want = /in all/.test(q.prompt) ? all4 : /neither/.test(q.prompt) ? p.neither : /both|and a cat|and guitar/.test(q.prompt) ? p.both : /only|but no/.test(q.prompt) ? p.onlyA : p.onlyA + p.both
      if (/chance/.test(q.prompt)) { const g = (a: number, b: number): number => (b ? g(b, a % b) : a), d = g(want, all4); expect(q.answer).toBe(`${want / d}/${all4 / d}`.replace(/\/1$/, '')) } else expect(q.answer).toBe(String(want))
    }
  })
})

describe('games and pictures', () => {
  it('only games that show pictures ask a picture skill', () => {
    const sk = SKILL['y3-graphs'], plan: PlanState = { kind: 'plan', day: 'd', steps: [{ kind: 'maths', skill: sk.id, title: '', target: 10, n: 0 }] }
    for (const g of PIC_GAMES) { expect(picOk(sk, g)).toBe(true); expect(gameCounts(plan, g, false, (id) => SKILL[id])).toBe(true) }
    for (const g of ['blaster', 'hopper', 'serpent', 'garrison']) { expect(picOk(sk, g)).toBe(false); expect(gameCounts(plan, g, false, (id) => SKILL[id])).toBe(false) }
    expect(picOk(SKILL['y3-times'], 'blaster')).toBe(true)
  })
})
