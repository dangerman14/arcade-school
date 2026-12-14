import { afterEach, describe, expect, it } from 'vitest'
import { WORDS, WORD, OWN, OWN_ID, PATTERN, setOwnWords, isOwn, parseOwn, cleanOwn, setCommon } from './words'
import { newSpell, pickSession, record, summary, passList, setOwn, MASTERED, SESSION, dayNum } from './spelling'
import { pickWord, spellQuestion, ownWrong, SPELL_ASK } from './spellQ'

const D = dayNum(new Date(2026, 5, 1))
const base = WORDS.length

describe("a family's own words", () => {
  afterEach(() => setOwnWords(undefined))

  it('reads words with sentences, lists of words, and says what it could not use', () => {
    const { add, bad } = parseOwn('Beach: We swam at the beach.\nwhere - Where is my hat?\nsand, waves  shell\nice-cream\n\nsand')
    expect(add).toEqual([
      { w: 'beach', s: 'We swam at the beach.' }, { w: 'where', s: 'Where is my hat?' }, { w: 'sand' }, { w: 'waves' }, { w: 'shell' },
    ])
    expect(bad).toHaveLength(1)
    expect('w' in cleanOwn('They’re')).toBe(true)
    expect('why' in cleanOwn('a')).toBe(true)
    expect('why' in cleanOwn('antidisestablishment')).toBe(true)
  })

  it("join the word lists for the child whose state is read, and leave them again", () => {
    setOwnWords([{ w: 'kookaburra', s: 'A kookaburra laughed in the gum tree.' }, { w: 'because' }])
    expect(WORDS.length).toBe(base + 1)
    expect(OWN.map((w) => w.w)).toEqual(['kookaburra', 'because'])
    expect(isOwn('kookaburra')).toBe(true)
    // a word that is in the lists keeps its list (and recorded voice)
    expect(isOwn('because')).toBe(false)
    expect(PATTERN[OWN_ID].title).toBe('Our words')
    setOwnWords([{ w: 'wombat' }])
    expect(WORD.kookaburra).toBeUndefined()
    expect(WORDS.length).toBe(base + 1)
    setOwnWords(undefined)
    expect(WORDS.length).toBe(base)
  })

  it('come first in practice, have their own list and test, and count in the summary', () => {
    const own = ['kookaburra', 'wombat', 'echidna', 'platypus', 'koala'].map((w) => ({ w }))
    let s = setOwn(newSpell(), own)
    const ws = pickSession(s, 2, { kind: 'auto' }, D)
    expect(ws).toHaveLength(SESSION)
    expect(ws.slice(0, 3).every((w) => isOwn(w.w))).toBe(true)
    // and leave room for new words from the lists
    expect(ws.some((w) => !isOwn(w.w))).toBe(true)
    expect(pickSession(s, 2, { kind: 'list', id: OWN_ID }, D)).toHaveLength(5)
    expect(pickSession(s, 2, { kind: 'test', id: OWN_ID }, D)).toHaveLength(5)
    s = record(s, 'wombat', true, D)
    expect(summary(s).tried).toBe(1)
    s = passList(s, OWN_ID, [], D)
    expect(own.every((o) => s.w[o.w].b === MASTERED)).toBe(true)
    expect(s.list).toBeUndefined()
    // learnt own words don't crowd out practice
    expect(pickSession(s, 2, { kind: 'auto' }, D + 1).filter((w) => isOwn(w.w))).toHaveLength(0)
  })

  it('with no own words, practice is as before', () => {
    const ws = pickSession(newSpell(), 2, { kind: 'auto' }, D)
    expect(ws).toHaveLength(SESSION)
    expect(ws.some((w) => isOwn(w.w))).toBe(false)
  })

  it('come up in the games, with two wrong spellings, and a gap only when there is a sentence', () => {
    setCommon(['a', 'the'])
    let s = setOwn(newSpell(), [{ w: 'kookaburra', s: 'A kookaburra laughed in the gum tree.' }, { w: 'billabong' }])
    s = { ...s, w: { kookaburra: { b: 1, due: D, n: 1, ok: 0, miss: 1, star: true }, billabong: { b: 1, due: D, n: 1, ok: 0, miss: 1, star: true } } }
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) seen.add(pickWord(s, 2, Math.random, D, 11).w)
    expect(seen.has('kookaburra')).toBe(true)
    const q = spellQuestion(WORD.kookaburra)
    expect(q.prompt).toBe(`A ___ laughed in the gum tree.\n${SPELL_ASK}`)
    expect(new Set(q.choices).size).toBe(3)
    expect(q.choices).toContain('kookaburra')
    const t = spellQuestion(WORD.billabong)
    expect(t.prompt).toBe(SPELL_ASK)
    expect(new Set(t.choices).size).toBe(3)
  })

  it("never offer a real word as a wrong spelling, and a sound-alike only with a sentence", () => {
    setCommon(['shall', 'shill', 'beech', 'a', 'the'])
    setOwnWords([{ w: 'shell' }, { w: 'beach' }])
    expect(ownWrong(WORD.shell).flat()).not.toContain('shall')
    expect(ownWrong(WORD.shell).flat()).not.toContain('shill')
    expect(ownWrong(WORD.beach).flat()).not.toContain('beech')
  })
})
