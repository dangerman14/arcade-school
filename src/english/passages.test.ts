import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PASSAGES, TOPICS, sentences, evidence, wordCount, readingList, newRead, readOrder, words } from './passages'
import { READING } from './reading'

const SKILLS = new Set(READING.map((s) => s.id))

describe('reading passages', () => {
  it('has a passage for every topic in every year, with different ids', () => {
    for (const t of TOPICS) for (const y of [1, 2, 3, 4, 5, 6]) expect(PASSAGES.some((p) => p.topic === t.id && p.year === y), `${t.id} year ${y}`).toBe(true)
    expect(new Set(PASSAGES.map((p) => p.id)).size).toBe(PASSAGES.length)
  })
  it('gets longer from Year 1 to Year 6', () => {
    const avg = (y: number) => { const ps = PASSAGES.filter((p) => p.year === y); return ps.reduce((a, p) => a + wordCount(p), 0) / ps.length }
    for (const y of [2, 3, 4, 5, 6]) expect(avg(y)).toBeGreaterThan(avg(y - 1))
    for (const p of PASSAGES.filter((x) => x.year === 1)) expect(wordCount(p), p.id).toBeLessThanOrEqual(60)
  })
  for (const p of PASSAGES) {
    it(`${p.id}: fair questions that point to one sentence each`, () => {
      expect(p.qs.length).toBeGreaterThanOrEqual(4)
      const ss = sentences(p)
      for (const q of p.qs) {
        const all = `${p.id}: ${q.q}`
        expect(SKILLS.has(q.skill), `${all} skill ${q.skill}`).toBe(true)
        expect(new Set([q.a, ...q.w]).size, all).toBe(3)
        expect(q.q, all).toMatch(/\?$|\.\.\.$/)
        expect(q.hint.length, all).toBeGreaterThan(10)
        if (q.ev) {
          const hits = ss.filter((s) => s.includes(q.ev!))
          expect(hits.length, `${all}: "${q.ev}" is in ${hits.length} sentences`).toBe(1)
          expect(evidence(p, q)).toBeGreaterThanOrEqual(0)
        }
      }
      // most questions can be checked against the text
      expect(p.qs.filter((q) => q.ev).length, p.id).toBeGreaterThanOrEqual(Math.ceil(p.qs.length / 2))
    })
  }
})

describe('choosing what to read', () => {
  it('starts with an unread passage at their year, on a topic they like', () => {
    const l = readingList({ kind: 'read', likes: ['space'], done: {} }, 3)
    expect(l[0].year).toBe(3)
    expect(l[0].topic).toBe('space')
    expect(l.every((p) => p.year >= 2 && p.year <= 4)).toBe(true)
  })
  it('then other topics at their year, then easier, then harder, and read ones last', () => {
    const l = readingList({ kind: 'read', likes: ['space'], done: { stars: { right: 4, of: 5, at: 1, n: 1 } } }, 3)
    expect(l[0].year).toBe(3)
    expect(l[0].id).not.toBe('stars')
    expect(l.at(-1)!.id).toBe('stars')
    const unread = l.filter((p) => p.id !== 'stars')
    const firstEasier = unread.findIndex((p) => p.year === 2), firstHarder = unread.findIndex((p) => p.year === 4)
    expect(unread.slice(0, firstEasier).every((p) => p.year === 3)).toBe(true)
    expect(firstEasier).toBeLessThan(firstHarder)
  })
  it('Year 1 readers get Year 1 and 2 passages', () => {
    const l = readingList(newRead(), 1)
    expect(new Set(l.map((p) => p.year))).toEqual(new Set([1, 2]))
  })
})

describe('Read to me recordings', () => {
  // made by `npm run audio:passages` (and `-- Matilda`): remake them when a passage's text changes
  for (const voice of ['maisie', 'matilda']) it(`${voice} has every passage, timed word by word`, () => {
    for (const p of PASSAGES) {
      const base = `public/audio/${voice}/p/${p.id}`
      expect(existsSync(`${base}.mp3`), `${base}.mp3`).toBe(true)
      const t: number[] = JSON.parse(readFileSync(`${base}.json`, 'utf8')).t
      expect(t.length, `${p.id}: one time for each word shown`).toBe(readOrder(p).flatMap(words).length)
      for (let i = 1; i < t.length; i++) expect(t[i], `${p.id} word ${i}`).toBeGreaterThanOrEqual(t[i - 1])
    }
  })
})
