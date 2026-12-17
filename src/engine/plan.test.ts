import { describe, expect, it } from 'vitest'
import { SKILLS, SKILL } from '../curriculum'
import { GRAMMAR } from '../english/grammar'
import { lagging, makePlan, count, planDone, gameCounts, canAsk, TARGET, type PlanState } from './plan'
import type { SkillState } from './adaptive'

const st = (m: number, seen: number, mastered = false): SkillState => ({ m, tier: 1, seen, correct: 0, streak: 0, miss: 0, mastered, stage: 0, due: null, last: 0 })
const y2 = SKILLS.filter((s) => s.year === 2), y1 = SKILLS.filter((s) => s.year === 1)

describe('the skill most needed', () => {
  it('is one a parent pinned, then an older gap, then the weakest started skill, then the next new one', () => {
    expect(lagging({}, 2, SKILLS, [y2[3].id])!.id).toBe(y2[3].id)
    expect(lagging({ [y1[0].id]: st(0.2, 6), [y2[0].id]: st(0.1, 5) }, 2, SKILLS)!.id).toBe(y1[0].id)
    expect(lagging({ [y2[0].id]: st(0.5, 5), [y2[1].id]: st(0.3, 5) }, 2, SKILLS)!.id).toBe(y2[1].id)
    expect(lagging({}, 2, SKILLS)!.year).toBe(2)
  })
})

describe("a day's plan", () => {
  const base = { day: '2026-12-09', st: {}, maths: { wy: 3, all: SKILLS, pin: [] }, english: { wy: 3, all: GRAMMAR, pin: [] }, bridge: true }
  it('has maths, spelling and a third step that changes from day to day', () => {
    const kinds = new Set<string>()
    for (let d = 0; d < 6; d++) {
      const p = makePlan({ ...base, dayNum: d })
      expect(p.steps.map((s) => s.kind).slice(0, 2)).toEqual(['maths', 'spell'])
      kinds.add(p.steps[2].kind)
    }
    expect([...kinds].sort()).toEqual(['bridge', 'grammar', 'read', 'word'])
  })
  it('a reading step is done after one passage', () => {
    let p: PlanState = makePlan({ ...base, dayNum: 3 })
    expect(p.steps[2].kind).toBe('read')
    p = count(p, { t: 'read' })
    expect(p.steps[2].n).toBe(1)
    expect(p.steps[2].n).toBe(TARGET.read)
  })
  it('counts right answers in the skill, spelt words, bridges and word problems', () => {
    let p: PlanState = makePlan({ ...base, dayNum: 1 })
    const sk = p.steps[0].skill!
    p = count(p, { t: 'answer', skill: sk, correct: false, game: 'brawl' })
    p = count(p, { t: 'answer', skill: 'other', correct: true, game: 'brawl' })
    expect(p.steps[0].n).toBe(0)
    for (let i = 0; i < 12; i++) p = count(p, { t: 'answer', skill: sk, correct: true, game: 'brawl' })
    expect(p.steps[0].n).toBe(10)
    for (let i = 0; i < TARGET.spell; i++) p = count(p, { t: 'spell' })
    expect(p.steps[2].kind).toBe('bridge')
    expect(planDone(p)).toBe(false)
    p = count(p, { t: 'answer', skill: 'y3-add', correct: false, game: 'bridge' })
    p = count(p, { t: 'answer', skill: 'y3-add', correct: true, game: 'grid' })
    expect(planDone(p)).toBe(true)
  })
  it('lets in only the games that can ask the skill', () => {
    const p: PlanState = { kind: 'plan', day: base.day, steps: [{ kind: 'maths', skill: 'y2-add', title: '', target: 10, n: 0 }, { kind: 'spell', title: '', target: TARGET.spell, n: 0 }] }
    const find = (id: string) => SKILL[id]
    expect(gameCounts(p, 'brawl', true, find)).toBe(true)
    expect(gameCounts(p, 'bridge', false, find)).toBe(false)
    const lineSkill = SKILLS.find((s) => s.line)!, divSkill = SKILLS.find((s) => s.divisors)!
    expect(canAsk(lineSkill, 'line')).toBe(true)
    expect(gameCounts({ ...p, steps: [{ ...p.steps[0], skill: divSkill.id }] }, 'splitter', false, find)).toBe(true)
    expect(gameCounts(p, 'splitter', false, find)).toBe(!!SKILL['y2-add'].divisors)
  })
})
