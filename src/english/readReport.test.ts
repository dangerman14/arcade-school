import { describe, expect, it } from 'vitest'
import { GROUPS, readReport, WEAK_SEEN } from './readReport'
import { READING } from './reading'
import { newRead, type ReadState } from './passages'

const sk = (seen: number, correct: number) => ({ m: correct / seen, tier: 1, seen, correct, streak: 0, miss: 0, mastered: false, stage: 0, due: null, last: 0 })

describe('reading report', () => {
  it('puts every reading skill in exactly one kind of question', () => {
    const ids = GROUPS.flatMap((g) => g.skills)
    expect(new Set(ids).size).toBe(ids.length)
    expect([...ids].sort()).toEqual(READING.map((s) => s.id).sort())
    for (const g of GROUPS) expect(g.home.length).toBeGreaterThan(40)
  })

  it('is empty for a child who has not started', () => {
    const r = readReport({}, newRead())
    expect(r.read).toEqual([])
    expect(r.weak).toBeNull()
    expect(r.groups.every((g) => g.seen === 0)).toBe(true)
  })

  it('adds up the skills of each kind, and picks the weakest kind with enough answers', () => {
    const r = readReport({ 'r1-find': sk(10, 9), 'r2-who': sk(4, 2), 'r3-why': sk(5, 1), 'r3-clues': sk(5, 2), 'r4-main': sk(WEAK_SEEN - 1, 0) }, newRead())
    const g = Object.fromEntries(r.groups.map((x) => [x.group.id, x]))
    expect(g.find).toMatchObject({ seen: 14, correct: 11 })
    expect(g.infer).toMatchObject({ seen: 10, correct: 3 })
    // the big picture is lower, but has too few answers to tell
    expect(r.weak?.group.id).toBe('infer')
  })

  it('lists passages read, newest first, with totals', () => {
    const rs: ReadState = { kind: 'read', done: {
      pip: { right: 4, of: 5, at: 100, n: 2, found: 3, finds: 4 },
      moon: { right: 5, of: 6, at: 300, n: 1 },
      gone: { right: 1, of: 1, at: 200, n: 1 },
    } }
    const r = readReport({}, rs)
    expect(r.read.map((d) => d.passage.id)).toEqual(['moon', 'pip'])
    expect(r).toMatchObject({ times: 3, right: 9, of: 11, found: 3, finds: 4 })
  })
})
