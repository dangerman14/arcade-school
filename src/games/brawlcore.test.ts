import { describe, expect, it } from 'vitest'
import { DEF, CAP, HEROES, makeUnit, dealCards, applyCard, enemyArmy, plan, apply, fight, autoOrder, type Unit } from './brawlcore'

describe('Banner Brawl rules', () => {
  it('better tiers make stronger units', () => {
    for (const k of HEROES) {
      const [a, b, c] = [1, 2, 3].map((t) => makeUnit(k, t as 1 | 2 | 3))
      expect(b.hp).toBeGreaterThan(a.hp); expect(c.hp).toBeGreaterThan(b.hp)
      expect(c.atk).toBeGreaterThanOrEqual(b.atk)
    }
  })
  it('deals three cards, and only units the army has room for', () => {
    let army: Unit[] = []
    for (let i = 0; i < 40; i++) {
      const cards = dealCards(army, (1 + (i % 3)) as 1 | 2 | 3)
      expect(cards).toHaveLength(3)
      for (const c of cards) if (c.type === 'train') expect(army.some((u) => u.id === c.target)).toBe(true)
      const c = cards[0]
      army = applyCard(army, c, army[0]?.id)
      expect(army.length).toBeLessThanOrEqual(CAP)
    }
    expect(army.length).toBe(CAP)
  })
  it('swapping a unit replaces the one chosen', () => {
    const army = HEROES.slice(0, CAP).map((k) => makeUnit(k))
    const card = dealCards([], 3)[0]
    const after = applyCard(army, card, army[2].id)
    expect(after).toHaveLength(CAP)
    expect(after.some((u) => u.id === army[2].id)).toBe(false)
  })
  it('only the front fighter swings; shooters and healers work from anywhere', () => {
    const a = [makeUnit('knight'), makeUnit('knight'), makeUnit('archer'), makeUnit('cleric')]
    const b = [makeUnit('goblin')]
    const acts = plan([a, b]).filter((x) => x.side === 0)
    expect(acts.map((x) => x.role).sort()).toEqual(['heal', 'melee', 'ranged'])
  })
  it('shields block, the dead leave the line', () => {
    const s = makeUnit('shield'), g = makeUnit('goblin')
    const [A] = apply([[s], [g]], plan([[s], [g]]))
    expect(A[0].hp).toBe(s.max - (DEF.goblin.atk - 1))
    const weak = { ...makeUnit('goblin'), hp: 1 }
    const [, B] = apply([[makeUnit('knight')], [weak, makeUnit('skel')]], plan([[makeUnit('knight')], [weak, makeUnit('skel')]]))
    expect(B.map((u) => u.kind)).toEqual(['skel'])
  })
  it('a strong army beats round 1 and a tiny one loses to the troll', () => {
    const strong = autoOrder(['knight', 'shield', 'archer', 'mage', 'cleric'].map((k) => makeUnit(k as never, 3)))
    expect(fight(strong, enemyArmy(1, 0))).toBe(1)
    expect(fight([makeUnit('archer')], enemyArmy(5, 0))).toBe(-1)
  })
})
