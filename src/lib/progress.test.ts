import { describe, expect, it } from 'vitest'
import { Progress } from './progress'
import { rightRate } from '../engine/adaptive'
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
