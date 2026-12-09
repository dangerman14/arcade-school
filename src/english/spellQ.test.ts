import { describe, expect, it } from 'vitest'
import { WORDS, WORD, PATTERNS } from './words'
import { newSpell, record, setStar, seenInGame, currentList, MASTERED } from './spelling'
import { SPELL_ASK, SPELL_Q, GAME_WORD_MAX, distractors, gapped, pickWord, spellQuestion } from './spellQ'
import MISSPELT from './misspelt.json'

const seq = (n: number) => { let i = 0; return () => ((i++ * 0.6180339887) % 1 + n) % 1 }

describe('wrong spellings', () => {
  it('every word has at least two, all different from the word and each other', () => {
    const m = MISSPELT as Record<string, string[][]>
    for (const x of WORDS) {
      const all = (m[x.w] ?? []).flat()
      expect(all.length, x.w).toBeGreaterThanOrEqual(2)
      expect(new Set(all).size, x.w).toBe(all.length)
      for (const s of all) {
        expect(s, x.w).not.toBe(x.w)
        expect(s.length, s).toBeLessThanOrEqual(Math.max(11, x.w.length + 1))
        expect(s, s).toMatch(/^[a-z']+$/)
      }
    }
  })
  it('the generated file covers exactly the word lists', () => {
    expect(Object.keys(MISSPELT).sort()).toEqual(WORDS.map((x) => x.w).sort())
  })
  it('always gives two different wrong spellings', () => {
    for (const x of WORDS) for (let k = 0; k < 5; k++) {
      const [a, b] = distractors(x, seq(k / 5))
      expect(a && b && a !== b && a !== x.w && b !== x.w, `${x.w}: ${a}, ${b}`).toBe(true)
    }
  })
  it('offers words that sound the same first, so the sentence decides', () => {
    expect(distractors(WORD.there).sort()).toEqual(['their', "they're"])
    expect(distractors(WORD.to).sort()).toEqual(['too', 'two'])
    expect(distractors(WORD.sun)).toContain('son')
  })
})

describe('spelling questions', () => {
  it('show the sentence with a gap, then the question, and fill the gap back in exactly', () => {
    for (const x of WORDS) {
      const q = spellQuestion(x, seq(0.3))
      const [sentence, ask] = q.prompt.split('\n')
      expect(ask).toBe(SPELL_ASK)
      expect(sentence, x.w).toContain('___')
      expect(sentence.replace('___', q.answer), x.w).toBe(x.s)
      expect(q.fixed).toBe(x.s)
      expect(q.skill).toBe(SPELL_Q + x.w)
      expect(new Set(q.choices).size, x.w).toBe(3)
      expect(q.choices, x.w).toContain(q.answer)
      expect(q.hint.length, x.w).toBeGreaterThan(0)
    }
  })
  it('capitalise every choice when the word starts the sentence', () => {
    expect(gapped(WORD["don't"]).capital).toBe(true)
    const q = spellQuestion(WORD["don't"])
    expect(q.prompt.startsWith('___ forget')).toBe(true)
    for (const c of q.choices) expect(c[0], c).toBe(c[0].toUpperCase())
  })
})

describe('which word to ask', () => {
  it('asks only words that fit the game buttons in games, even on a list of long words', () => {
    const s = { ...newSpell(), list: 'y5-cian-sion' }
    for (let k = 0; k < 40; k++) expect(pickWord(s, 5, seq(k / 40), undefined, GAME_WORD_MAX).w.length).toBeLessThanOrEqual(GAME_WORD_MAX)
  })
  it('asks from the current list when nothing has been practised yet', () => {
    const s = newSpell(), list = currentList(s, 2)
    for (let k = 0; k < 20; k++) expect(pickWord(s, 2, seq(k / 20)).pattern).toBe(list)
  })
  it('asks starred and still-learning words most', () => {
    const day = 1000
    let s = setStar(newSpell(), 'castle', true)
    for (const x of WORDS.filter((w) => w.pattern === PATTERNS[0].id)) s = record(s, x.w, true, day)
    for (const x of WORDS.filter((w) => w.pattern === PATTERNS[0].id)) s.w[x.w] = { ...s.w[x.w], b: MASTERED, due: day + 9 }
    let castle = 0
    for (let k = 0; k < 400; k++) if (pickWord(s, 1, Math.random, day).w === 'castle') castle++
    // castle carries weight 4 against 1 for each mastered word and each new word in the current list
    expect(castle).toBeGreaterThan(400 * 0.08)
  })
})

describe('a spelling question answered in a game', () => {
  it('leaves the word alone when right', () => {
    const s = record(newSpell(), 'cat', true, 10)
    expect(seenInGame(s, 'cat', true, 12)).toBe(s)
  })
  it('brings it back today, two boxes down, when wrong', () => {
    const s = record(newSpell(), 'cat', true, 10) // first try right: box 4
    const t = seenInGame(s, 'cat', false, 12)
    expect(t.w.cat).toMatchObject({ b: 2, due: 12, miss: 1 })
    expect(seenInGame(newSpell(), 'cat', false, 12).w.cat).toMatchObject({ b: 1, due: 12, miss: 1, n: 0 })
  })
})
