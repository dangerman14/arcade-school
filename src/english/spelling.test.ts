import { describe, expect, it } from 'vitest'
import { newSpell, record, setStar, pickSession, currentList, compare, summary, passList, testPassed, MASTERED, KNEW, TEST_SIZE, SESSION } from './spelling'
import { WORDS, PATTERNS } from './words'

const D = 1000
describe('spelling progress', () => {
  it('a new Year 2 child starts on the first Year 2 list', () => {
    const s = newSpell()
    expect(currentList(s, 2)).toBe('y2-blends')
    const ws = pickSession(s, 2, { kind: 'auto' }, D)
    expect(ws).toHaveLength(SESSION)
    expect(ws.every((w) => w.year === 2)).toBe(true)
  })
  it('right first time climbs the boxes to mastered; a miss goes back to box 1, due tomorrow', () => {
    let s = record(newSpell(), 'rain', false, D)
    expect(s.w.rain).toMatchObject({ b: 1, due: D + 1, miss: 1 })
    for (let i = 0; i < MASTERED - 1; i++) s = record(s, 'rain', true, D)
    expect(s.w.rain.b).toBe(MASTERED)
    s = record(s, 'rain', false, D)
    expect(s.w.rain).toMatchObject({ b: 1, due: D + 1, miss: 2 })
  })
  it('a word they already knew (right on the very first try) needs only one more check', () => {
    let s = record(newSpell(), 'frog', true, D)
    expect(s.w.frog).toMatchObject({ b: KNEW, due: D + 8 })
    s = record(s, 'frog', true, D + 8)
    expect(s.w.frog.b).toBe(MASTERED)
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
  it('passing a list test masters the list and moves on; missed words carry on as normal', () => {
    let s = newSpell()
    const test = pickSession(s, 2, { kind: 'test', id: 'y2-blends' }, D)
    expect(test).toHaveLength(TEST_SIZE)
    expect(test.every((w) => w.pattern === 'y2-blends')).toBe(true)
    const results = test.map((w, k) => ({ w: w.w, right: k > 0 }))
    expect(testPassed(results)).toBe(true)
    expect(testPassed(results.map((r, k) => ({ ...r, right: k > 1 })))).toBe(false)
    for (const r of results) s = record(s, r.w, r.right, D)
    s = passList(s, 'y2-blends', [results[0].w], D)
    expect(s.w[results[0].w].b).toBe(1)
    expect(WORDS.filter((w) => w.pattern === 'y2-blends' && w.w !== results[0].w).every((w) => s.w[w.w].b === MASTERED)).toBe(true)
    expect(currentList(s, 2)).toBe('y2-ai-ay')
    // skipped words still come back for a check later
    const later = pickSession(s, 2, { kind: 'auto' }, D + 30).map((w) => w.w)
    expect(later.filter((w) => WORDS.find((x) => x.w === w)!.pattern === 'y2-blends').length).toBeGreaterThan(0)
  })
  it('a spelling year set by a parent, or a chosen list, sets where new words come from', () => {
    expect(currentList({ ...newSpell(), year: 4 }, 2)).toBe(currentList(newSpell(), 4))
    let s = { ...newSpell(), list: 'y3-' + 'x' }
    expect(currentList(s, 2)).toBe('y2-blends') // unknown list: ignored
    s = { ...newSpell(), list: 'y2-ai-ay' }
    expect(currentList(s, 2)).toBe('y2-ai-ay')
    s = passList(s, 'y2-ai-ay', [], D)
    const i = PATTERNS.findIndex((p) => p.id === 'y2-ai-ay')
    expect(currentList(s, 2)).toBe(PATTERNS[i + 1].id) // carries on from the list after the one chosen
  })
  it('practising starred words, or one list', () => {
    let s = newSpell()
    for (const w of ['their', 'there', 'they\'re']) s = setStar(s, w, true)
    expect(pickSession(s, 4, { kind: 'starred' }, D).map((w) => w.w).sort()).toEqual(['their', 'there', 'they\'re'])
    const list = pickSession(s, 4, { kind: 'list', id: 'y4-ough' }, D)
    expect(list.every((w) => w.pattern === 'y4-ough')).toBe(true)
    expect(list).toHaveLength(SESSION)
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
