import { describe, expect, it } from 'vitest'
import { Progress } from './progress'
import { rightRate, slowSkills } from '../engine/adaptive'
import { SKILLS } from '../curriculum'
import { speedSkills } from '../screens/Speed'
import { PLAN_COINS, planDone } from '../engine/plan'
import { EN_KEY, GRAMMAR, newEn } from '../english/grammar'
import type { Attempt, Family, Store } from './store'

const family = (): Family => ({
  parent: { name: 'P', pin_hash: null },
  children: [{ id: 'k', name: 'Kid', avatar: 'a', year_level: 2, working_year: 2, coins: 0, xp: 0, streak: 0, best_streak: 0, last_active: null, equipped: {}, settings: {}, stats: {} }],
  states: {}, inventory: {}, trophies: {}, quests: {}, goals: [],
})
/** A store that keeps the attempts it's sent and does nothing else */
const store = (log: Attempt[]) => new Proxy({}, { get: (_, k) => (k === 'logAttempts' ? async (r: Attempt[]) => { log.push(...r) } : async () => null) }) as unknown as Store

describe('answers that ran out of time', () => {
  it('are counted apart from wrong answers, for the skill, the child and the saved attempt', async () => {
    const log: Attempt[] = [], p = new Progress(store(log), family(), 'k')
    const g = p.gameCtx('brawl', () => {}), skill = g.q().skill
    g.report(skill, true, 1)
    g.report(skill, false, 1)
    g.report(skill, false, 1, true)
    const k = p.states[skill]
    expect([k.seen, k.correct, k.slow]).toEqual([3, 1, 1])
    expect([p.child.stats.questions, p.child.stats.correct, p.child.stats.slow]).toEqual([3, 1, 1])
    expect(p.attempts.map((a) => a.slow)).toEqual([false, false, true])
    expect(rightRate(k.correct, k.seen, k.slow)).toBe('33% right · 33% out of time')
  })
  it('a right answer is never out of time', () => {
    const p = new Progress(store([]), family(), 'k'), g = p.gameCtx('brawl', () => {}), skill = g.q().skill
    g.report(skill, true, 1, true)
    expect(p.states[skill].slow ?? 0).toBe(0)
    expect(rightRate(4, 5)).toBe('80% right')
  })
})

describe('a parent\'s settings for English skills', () => {
  it('hold back "not yet" skills and favour "practise" ones in the games', () => {
    const fam = family(), y2 = GRAMMAR.filter((s) => s.year === 2), pin = GRAMMAR.find((s) => s.year === 4)!
    fam.states.k = { [EN_KEY]: { ...newEn(3), wy: 2, subject: 'english', set: { [y2[0].id]: 'hide', [pin.id]: 'focus' } } }
    fam.children[0].settings.plan = false // free play, not today's plan
    const p = new Progress(store([]), fam, 'k')
    expect(p.enSkills().some((s) => s.id === y2[0].id)).toBe(false)
    expect(p.enPins()).toEqual([pin.id])
    const g = p.gameCtx('brawl', () => {}), asked = new Map<string, number>()
    for (let i = 0; i < 400; i++) { const q = g.q(); asked.set(q.skill, (asked.get(q.skill) ?? 0) + 1) }
    expect(asked.has(y2[0].id)).toBe(false)
    expect(asked.get(pin.id) ?? 0).toBeGreaterThan(20)
  })
})

describe('speed rounds', () => {
  it('suggest the skills often out of time, slowest share first, then this year\'s skills', () => {
    const fam = family(), [a, b, c] = SKILLS.filter((s) => s.year === 2)
    const st = (seen: number, slow: number) => ({ m: 0.5, tier: 1 as const, seen, correct: seen - slow, streak: 0, miss: 0, mastered: false, stage: 0, due: null, last: 0, slow })
    fam.states.k = { [a.id]: st(10, 2), [b.id]: st(10, 5), [c.id]: st(20, 2) }
    expect(slowSkills(fam.states.k as never).map((s) => s.id)).toEqual([b.id, a.id])
    const p = new Progress(store([]), fam, 'k'), list = speedSkills(p)
    expect(list.slice(0, 2).map((x) => [x.skill.id, x.slow])).toEqual([[b.id, true], [a.id, true]])
    expect(list.length).toBeGreaterThanOrEqual(3)
  })
  it('keep the best time, with extra coins for beating it', () => {
    const p = new Progress(store([]), family(), 'k'), coins = () => p.child.coins
    expect(p.speedDone('y2-add', 30_000)).toBeUndefined()
    const c1 = coins()
    expect(p.speedDone('y2-add', 35_000)).toBe(30_000)
    expect(coins() - c1).toBe(5)
    const c2 = coins()
    expect(p.speedDone('y2-add', 25_000)).toBe(30_000)
    expect(coins() - c2).toBe(10)
    expect(p.speed().best['y2-add']).toBe(25_000)
  })
})

describe('written methods in Bridge Builders', () => {
  it('count how often each one has been finished, so the first goes can be guided', () => {
    const p = new Progress(store([]), family(), 'k'), g = p.gameCtx('bridge', () => {})
    expect(g.methodSeen!('div')).toBe(0)
    g.methodDone!('div'); g.methodDone!('div'); g.methodDone!('mul2')
    expect([g.methodSeen!('div'), g.methodSeen!('mul2'), g.methodSeen!('add')]).toEqual([2, 1, 0])
    expect(Object.keys(p.states)).not.toContain('methods')
  })
})

describe("today's plan", () => {
  it('asks only the plan skill in a game that can ask it, locks games that can\'t help, and opens everything when done', () => {
    const p = new Progress(store([]), family(), 'k'), plan = p.plan()!
    expect(plan.steps.map((s) => s.kind).slice(0, 2)).toEqual(['maths', 'spell'])
    const maths = plan.steps[0], g = p.gameCtx('brawl', () => {})
    for (let i = 0; i < 30; i++) expect(g.q().skill).toBe(maths.skill)
    expect(p.planLocked('brawl')).toBe(false)
    // nothing in this plan needs Splitter (unless the maths skill is about dividing)
    const splitterHelps = plan.steps.some((s) => s.kind === 'maths' && p.planLocked('splitter') === false)
    if (!splitterHelps) expect(p.planLocked('splitter')).toBe(true)
    // ten right answers finish the maths step; after that brawl asks the usual mix again (or the grammar step)
    for (let i = 0; i < 10; i++) g.report(maths.skill!, true, 1)
    expect(p.plan()!.steps[0].n).toBe(10)
    const coins = p.child.coins
    for (let i = 0; i < 6; i++) p.spellWord('cat', true)
    const third = p.plan()!.steps[2]
    if (third.kind === 'word') { p.wordSolved(true); p.wordSolved(true) }
    else if (third.kind === 'bridge') { p.answer('y2-add', true, 1, 'bridge'); p.answer('y2-add', false, 1, 'bridge') }
    else if (third.kind === 'grammar') for (let i = 0; i < 8; i++) p.answer(third.skill!, true, 1, 'learn')
    else if (third.kind === 'read') p.passageDone('any', 4, 4)
    else p.speedDone(third.skill!, 30_000)
    expect(planDone(p.plan()!)).toBe(true)
    expect(p.child.coins - coins).toBeGreaterThanOrEqual(PLAN_COINS)
    expect(p.child.stats.plans).toBe(1)
    expect(p.planLocked('splitter')).toBe(false)
    expect(p.takeToasts().some((t) => t.text === "Today's plan done!")).toBe(true)
  })
  it('is off when a parent turns it off', () => {
    const fam = family(); fam.children[0].settings.plan = false
    const p = new Progress(store([]), fam, 'k')
    expect(p.plan()).toBeNull()
    expect(p.planLocked('splitter')).toBe(false)
  })
})

describe('reading aloud', () => {
  it('keeps each reading for the report, with coins once a day for a good reading of a passage', () => {
    const p = new Progress(store([]), family(), 'k')
    const good = { id: 'pip', right: 52, of: 55, reached: 55, total: 55, wcpm: 80, tricky: ['brown'] }
    expect(p.aloudDone(good)).toBe(5)
    expect(p.aloudDone(good)).toBe(0)
    expect(p.aloudDone({ ...good, id: 'wombats' })).toBe(5)
    expect(p.aloudDone({ ...good, id: 'possum', reached: 20 })).toBe(0)
    expect(p.aloudDone({ ...good, id: 'classpet', right: 30 })).toBe(0)
    expect(p.reading().aloud?.map((a) => a.id)).toEqual(['pip', 'pip', 'wombats', 'possum', 'classpet'])
    expect(p.child.coins).toBe(10)
  })
})

describe('practising tricky words after reading aloud', () => {
  it('records the words said right on the last reading of that passage, a coin each, once', () => {
    const p = new Progress(store([]), family(), 'k')
    p.aloudDone({ id: 'pip', right: 50, of: 55, reached: 55, total: 55, wcpm: 80, tricky: ['brown', 'ball'] })
    const c0 = p.child.coins
    expect(p.aloudPractised('pip', ['brown'])).toBe(1)
    expect(p.aloudPractised('pip', ['brown', 'ball'])).toBe(1)
    expect(p.reading().aloud?.at(-1)?.practised).toEqual(['brown', 'ball'])
    expect(p.child.coins).toBe(c0 + 2)
    expect(p.aloudPractised('wombats', ['x'])).toBe(0)
  })
})
