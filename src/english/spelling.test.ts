import { describe, expect, it } from 'vitest'
import { newSpell, record, setStar, pickSession, currentList, compare, summary, MASTERED } from './spelling'
import { WORDS } from './words'

const D = 1000
describe('spelling progress', () => {
  it('a new Year 2 child starts on the first Year 2 list', () => {
    const s = newSpell()
    expect(currentList(s, 2)).toBe('y2-blends')
    const ws = pickSession(s, 2, { kind: 'auto' }, D)
    expect(ws).toHaveLength(10)
    expect(ws.every((w) => w.year === 2)).toBe(true)
  })
  it('right first time climbs the boxes to mastered; a miss goes back to box 1, due tomorrow', () => {
    let s = newSpell()
    for (let i = 0; i < MASTERED; i++) s = record(s, 'rain', true, D)
    expect(s.w.rain.b).toBe(MASTERED)
    s = record(s, 'rain', false, D)
    expect(s.w.rain).toMatchObject({ b: 1, due: D + 1, miss: 1 })
  })
  it('missed words come back when due, and starred words always get a place', () => {
    let s = newSpell()
    s = record(s, 'frog', false, D)
    s = setStar(s, 'necessary', true)
    const today = pickSession(s, 2, { kind: 'auto' }, D).map((w) => w.w)
    expect(today).toContain('necessary')
    expect(today).not.toContain('frog') // not due until tomorrow
    const tomorrow = pickSession(s, 2, { kind: 'auto' }, D + 1).map((w) => w.w)
    expect(tomorrow.slice(0, 2)).toEqual(['necessary', 'frog'])
  })
  it('once a list is all tried, new words come from the next list', () => {
    let s = newSpell()
    for (const w of WORDS.filter((x) => x.pattern === 'y2-blends')) s = record(s, w.w, true, D)
    expect(currentList(s, 2)).toBe('y2-ai-ay')
  })
  it('practising starred words, or one list', () => {
    let s = newSpell()
    for (const w of ['their', 'there', 'they\'re']) s = setStar(s, w, true)
    expect(pickSession(s, 4, { kind: 'starred' }, D).map((w) => w.w).sort()).toEqual(['their', 'there', 'they\'re'])
    const list = pickSession(s, 4, { kind: 'list', id: 'y4-ough' }, D)
    expect(list.every((w) => w.pattern === 'y4-ough')).toBe(true)
    expect(list).toHaveLength(8)
  })
  it('marks wrong letters, and shows a gap for a missing one', () => {
    const show = (a: string, w: string) => compare(a, w).map((c) => (c.m === 'ok' ? c.ch : c.m === 'wrong' ? c.ch.toUpperCase() : '_')).join('')
    expect(show('stp', 'stop')).toBe('st_p')
    expect(show('raen', 'rain')).toBe('raEn')
    expect(show('becuase', 'because')).toBe('becUa_se')
    expect(show('fogg', 'frog')).toBe('f_ogG')
    expect(show('frog', 'frog')).toBe('frog')
  })
  it('summary counts tricky words', () => {
    let s = newSpell()
    s = record(record(s, 'because', false, D), 'because', false, D)
    expect(summary(s).tricky).toEqual(['because'])
  })
})
