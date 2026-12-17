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

describe('games and pictures', () => {
  it('only games that show pictures ask a picture skill', () => {
    const sk = SKILL['y3-graphs'], plan: PlanState = { kind: 'plan', day: 'd', steps: [{ kind: 'maths', skill: sk.id, title: '', target: 10, n: 0 }] }
    for (const g of PIC_GAMES) { expect(picOk(sk, g)).toBe(true); expect(gameCounts(plan, g, false, (id) => SKILL[id])).toBe(true) }
    for (const g of ['blaster', 'hopper', 'serpent', 'garrison']) { expect(picOk(sk, g)).toBe(false); expect(gameCounts(plan, g, false, (id) => SKILL[id])).toBe(false) }
    expect(picOk(SKILL['y3-times'], 'blaster')).toBe(true)
  })
})
