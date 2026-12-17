import { describe, expect, it } from 'vitest'
import { SKILLS } from '../curriculum'
import { GRAMMAR } from '../english/grammar'
import { TOPICS, TOPIC, topicSkill, topicWhy } from './naplan'
import { makePlan, TARGET, FOCUS_SPELL } from './plan'
import type { SkillState } from './adaptive'

const st = (m: number, seen: number, mastered = false): SkillState => ({ m, tier: 1, seen, correct: 0, streak: 0, miss: 0, mastered, stage: 0, due: null, last: 0 })

describe('NAPLAN topics', () => {
  it('cover every maths and English skill exactly once', () => {
    const ids = TOPICS.flatMap((t) => t.skills), all = [...SKILLS, ...GRAMMAR].map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual([...all].sort())
    for (const t of TOPICS) {
      const pool = t.step === 'maths' ? SKILLS : GRAMMAR
      for (const id of t.skills) expect(pool.some((s) => s.id === id), `${t.id}: ${id}`).toBe(true)
    }
  })

  it("picks a pinned skill, then a weak one, then this year's, then an earlier one started, then next year's", () => {
    const t = TOPIC.frac
    expect(topicSkill({}, 4, SKILLS, t, ['y6-percent'])!.id).toBe('y6-percent')
    expect(topicSkill({ 'y2-frac': st(0.3, 5), 'y4-dec': st(0.5, 4) }, 4, SKILLS, t)!.id).toBe('y2-frac')
    expect(topicSkill({}, 4, SKILLS, t)!.id).toBe('y4-dec')
    expect(topicSkill({ 'y4-dec': st(1, 9, true), 'y4-frac': st(1, 9, true) }, 4, SKILLS, t)!.year).toBe(5)
    const done = Object.fromEntries(TOPIC.money.skills.map((id) => [id, st(1, 9, true)]))
    expect(topicSkill(done, 5, SKILLS, TOPIC.money)).toBeUndefined()
    expect(topicWhy(done, SKILLS, TOPIC.money)).toBe('all mastered')
    // nothing at Year 3 or 4 in algebra: the Year 2 one not started yet
    expect(topicSkill({}, 3, SKILLS, TOPIC.algebra)!.id).toBe('y2-skip')
    expect(topicSkill({}, 3, SKILLS, TOPIC.data)!.id).toBe('y3-graphs')
    expect(topicSkill({}, 1, SKILLS, TOPIC.data)!.id).toBe('y2-graphs')
    expect(topicSkill({}, 4, SKILLS.filter((s) => s.id !== 'y6-angles'), TOPIC.measure)!.id).toBe('y4-area')
    // a skill set to "not yet" isn't in the list the plan gets
    expect(topicSkill({}, 4, SKILLS.filter((s) => s.id !== 'y4-dec'), t)!.id).toBe('y4-frac')
  })
})

describe('a plan with a NAPLAN focus', () => {
  const base = { day: '2026-12-09', st: {}, maths: { wy: 4, all: SKILLS, pin: [] }, english: { wy: 3, all: GRAMMAR, pin: [] }, bridge: true }
  it('a maths topic is the maths step every day', () => {
    for (let d = 0; d < 6; d++) {
      const p = makePlan({ ...base, dayNum: d, focus: TOPIC.time })
      expect(p.steps[0]).toMatchObject({ kind: 'maths', skill: 'y4-time', focus: true })
      expect(p.steps).toHaveLength(3)
    }
  })
  it('punctuation and reading are the third step every day', () => {
    for (let d = 0; d < 6; d++) {
      const g = makePlan({ ...base, dayNum: d, focus: TOPIC.punct })
      expect(g.steps[2]).toMatchObject({ kind: 'grammar', focus: true, target: TARGET.grammar })
      expect(TOPIC.punct.skills).toContain(g.steps[2].skill)
      expect(g.steps[0].focus).toBeUndefined()
      expect(makePlan({ ...base, dayNum: d, focus: TOPIC.reading }).steps[2]).toMatchObject({ kind: 'read', focus: true })
    }
  })
  it('word problems are the third step every day, and spelling makes the spelling step bigger', () => {
    for (let d = 0; d < 6; d++) {
      expect(makePlan({ ...base, dayNum: d, focus: TOPIC.word }).steps[2]).toMatchObject({ kind: 'word', focus: true, target: TARGET.word })
      const s = makePlan({ ...base, dayNum: d, focus: TOPIC.spell })
      expect(s.steps[1]).toMatchObject({ kind: 'spell', focus: true, target: FOCUS_SPELL })
      expect(s.steps[2].focus).toBeUndefined()
    }
  })
  it('falls back to the usual plan once the topic is all mastered', () => {
    const done = Object.fromEntries(TOPIC.money.skills.map((id) => [id, st(1, 9, true)]))
    const p = makePlan({ ...base, st: done, dayNum: 0, focus: TOPIC.money })
    expect(p.steps[0].focus).toBeUndefined()
    expect(p.steps[0].kind).toBe('maths')
  })
})
