/* Spelling progress: each word moves up through review boxes, like flash cards. Pure functions, saved as one state per child. */
import { WORDS, WORD, PATTERNS, SPELL_TOP, OWN, OWN_ID, setOwnWords, type SpellWord, type OwnWord } from './words'

/** One word's progress. Box 0 = new, 5 = mastered. */
export interface WordProg {
  b: number
  /** day number it is due for review */
  due: number
  /** times tested, and right first time */
  n: number
  ok: number
  /** times spelt wrong */
  miss: number
  /** starred to work on: by the child or a parent */
  star?: boolean
}
export interface SpellState {
  kind: 'spell'
  w: Record<string, WordProg>
  /** list (pattern) chosen to work through; otherwise the next one for the spelling year */
  list?: string
  /** spelling year (1 to 4) a parent set; otherwise the child's school year */
  year?: number
  /** voice id (see VOICES in audio.ts); otherwise the default */
  voice?: string
  /** how words are spelt: written whole on a pad, written a letter at a time, or typed on letter keys.
   *  Otherwise a whole word by hand on a touch screen, typed elsewhere. */
  pen?: Pen
  /** older setting, before writing whole words: by hand (a letter at a time) or typed */
  hand?: boolean
  /** words a parent added (see OWN_ID), newest last */
  own?: OwnWord[]
}
export type Pen = 'word' | 'letter' | 'keys'
export const SPELL_KEY = 'spell'
export const MASTERED = 5
/** A brand-new word spelt right first time goes straight to this box: one more right check, about a week later, masters it. */
export const KNEW = 4
/** days until a word in box b comes back */
const GAP = [0, 1, 2, 4, 8, 16]
export const SESSION = 6
/** Words in a list test, and how many may be missed and still pass */
export const TEST_SIZE = 8
export const testMisses = (n: number) => (n >= 6 ? 1 : 0)

/** Not tried yet. (A starred word that hasn't been tried is still new.) */
const isNew = (p: WordProg | undefined) => !p || (!p.n && p.b === 0)
const listWords = (id: string) => (id === OWN_ID ? OWN : WORDS.filter((w) => w.pattern === id))
/** Words in a test of the family's own list: all the ones not learnt yet (a weekly list is tested whole). */
export const OWN_TEST = 20
export const spellYear = (s: SpellState, schoolYear: number) => Math.max(1, Math.min(SPELL_TOP, s.year ?? schoolYear))

export const newSpell = (): SpellState => ({ kind: 'spell', w: {} })
/** Today as a day number, in local time. */
export const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000)

/**
 * Record a word that was tested: right first time moves it up a box, a miss sends it back to box 1 for tomorrow.
 * A word right on its very first try is one they already knew, so it jumps to box KNEW.
 */
export function record(s: SpellState, word: string, right: boolean, day = dayNum()): SpellState {
  const p: WordProg = { ...(s.w[word] ?? { b: 0, due: day, n: 0, ok: 0, miss: 0 }) }
  const first = !p.n
  p.n++
  if (right) { p.ok++; p.b = first ? Math.max(KNEW, p.b) : Math.min(MASTERED, p.b + 1); p.due = day + GAP[p.b] }
  else { p.miss++; p.b = 1; p.due = day + 1 }
  return { ...s, w: { ...s.w, [word]: p } }
}
/**
 * A word met in a game's "which spelling is right?" question. Picking out the right spelling is easier than writing
 * it, so a right answer leaves the word where it is. A wrong one brings it back for practice today, two boxes down
 * (not below box 1).
 */
export function seenInGame(s: SpellState, word: string, right: boolean, day = dayNum()): SpellState {
  if (right) return s
  const p: WordProg = { ...(s.w[word] ?? { b: 0, due: day, n: 0, ok: 0, miss: 0 }) }
  p.miss++; p.b = Math.max(1, p.b - 2); p.due = day
  return { ...s, w: { ...s.w, [word]: p } }
}
export function setStar(s: SpellState, word: string, star: boolean): SpellState {
  const p: WordProg = { ...(s.w[word] ?? { b: 0, due: dayNum(), n: 0, ok: 0, miss: 0 }), star }
  return { ...s, w: { ...s.w, [word]: p } }
}

/**
 * The list to learn new words from: the first with words not tried yet, starting at the chosen list or else at
 * the spelling year's first list.
 */
export function currentList(s: SpellState, schoolYear: number): string {
  const chosen = s.list ? PATTERNS.findIndex((p) => p.id === s.list) : -1
  const from = chosen >= 0 ? chosen : PATTERNS.findIndex((p) => p.year >= spellYear(s, schoolYear))
  const open = PATTERNS.slice(from).find((p) => listWords(p.id).some((w) => isNew(s.w[w.w])))
  return (open ?? PATTERNS.at(-1)!).id
}

/**
 * Count a whole list as known: every word in it is mastered, apart from `keep` (words just missed, which carry on
 * as normal). Mastered words still come back for a check in a couple of weeks. Used when a list test is passed,
 * or a parent skips a list.
 */
export function passList(s: SpellState, id: string, keep: string[] = [], day = dayNum()): SpellState {
  const w = { ...s.w }
  for (const x of listWords(id)) {
    if (keep.includes(x.w) || (w[x.w]?.b ?? 0) >= MASTERED) continue
    w[x.w] = { ...(w[x.w] ?? { n: 0, ok: 0, miss: 0 }), b: MASTERED, due: day + GAP[MASTERED] }
  }
  // a list chosen and then passed: carry on from the list after it
  const next = PATTERNS[PATTERNS.findIndex((p) => p.id === id) + 1]?.id
  return { ...s, w, list: s.list === id ? next : s.list }
}
/** Did a list test pass? */
export const testPassed = (results: { right: boolean }[]) => results.length > 0 && results.filter((r) => !r.right).length <= testMisses(results.length)

/** Replace a child's own words. Progress on a word taken off the list is kept, in case it comes back. */
export const setOwn = (s: SpellState, own: OwnWord[]): SpellState => ({ ...s, own: own.length ? own : undefined })

export type Mode = { kind: 'auto' } | { kind: 'list'; id: string } | { kind: 'starred' } | { kind: 'test'; id: string }

/**
 * Words for one practice session. Auto: some starred words, then words due for review, then new words from the
 * current list onwards. A list: its new words, then its unmastered ones. Starred: the starred words.
 */
export function pickSession(s: SpellState, year: number, mode: Mode = { kind: 'auto' }, day = dayNum(), size = SESSION): SpellWord[] {
  setOwnWords(s.own)
  const prog = (w: SpellWord) => s.w[w.w]
  const byDue = (a: SpellWord, b: SpellWord) => (prog(a)?.due ?? 0) - (prog(b)?.due ?? 0) || (prog(a)?.b ?? 0) - (prog(b)?.b ?? 0)
  const starred = WORDS.filter((w) => prog(w)?.star).sort(byDue)
  if (mode.kind === 'starred') return starred.slice(0, size)
  if (mode.kind === 'test') {
    // words from the list not yet mastered, in a random order
    const ws = listWords(mode.id).filter((w) => (prog(w)?.b ?? 0) < MASTERED).map((w) => [Math.random(), w] as const)
    return ws.sort((a, b) => a[0] - b[0]).slice(0, mode.id === OWN_ID ? OWN_TEST : TEST_SIZE).map(([, w]) => w)
  }
  if (mode.kind === 'list') {
    const ws = listWords(mode.id)
    const fresh = ws.filter((w) => isNew(prog(w))), learning = ws.filter((w) => prog(w)?.n && prog(w)!.b < MASTERED).sort(byDue)
    const rest = ws.filter((w) => !fresh.includes(w) && !learning.includes(w))
    return [...fresh, ...learning, ...rest].slice(0, Math.min(size, ws.length))
  }
  const out: SpellWord[] = []
  const add = (ws: SpellWord[], n: number) => { for (const w of ws) { if (out.length >= size || n <= 0) break; if (!out.includes(w)) { out.push(w); n-- } } }
  const due = WORDS.filter((w) => !isNew(prog(w)) && prog(w)!.due <= day && !prog(w)!.star).sort(byDue)
  const start = PATTERNS.findIndex((p) => p.id === currentList(s, year))
  const fresh = PATTERNS.slice(start).flatMap((p) => listWords(p.id).filter((w) => isNew(prog(w))))
  // the family's own words come first: new ones, then ones due again
  const own = OWN.filter((w) => (prog(w)?.b ?? 0) < MASTERED && (isNew(prog(w)) || prog(w)!.due <= day)).sort((a, b) => +!isNew(prog(a)) - +!isNew(prog(b)) || byDue(a, b))
  add(own, 3)
  const few = out.length ? 1 : 2
  add(starred, few)
  add(due, few)
  add(fresh, size)
  add(due, size)
  add(starred, size)
  return out
}

/**
 * An attempt marked against the word, letter by letter: right, wrong (a wrong or extra letter) or missing
 * (shown as a gap). Lined up so one missing letter doesn't mark everything after it wrong.
 */
export type Mark = { ch: string; m: 'ok' | 'wrong' | 'missing' }
export function compare(attempt: string, word: string): Mark[] {
  const a = attempt, b = word, L = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  const out: Mark[] = []
  let extra: string[] = [], miss = 0
  // a run of extra and missing letters between matches: pair them up as wrong letters, then show what's left over
  const flush = () => {
    const pair = Math.min(extra.length, miss)
    for (let k = 0; k < extra.length; k++) out.push({ ch: extra[k], m: 'wrong' })
    for (let k = pair; k < miss; k++) out.push({ ch: '_', m: 'missing' })
    extra = []; miss = 0
  }
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { flush(); out.push({ ch: a[i], m: 'ok' }); i++; j++ }
    else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) { extra.push(a[i]); i++ }
    else { miss++; j++ }
  }
  flush()
  return out
}

export interface SpellSummary { tried: number; mastered: number; starred: number; tricky: string[] }
export function summary(s: SpellState): SpellSummary {
  setOwnWords(s.own)
  const ps = Object.entries(s.w).filter(([w]) => WORD[w])
  return {
    tried: ps.filter(([, p]) => p.n).length,
    mastered: ps.filter(([, p]) => p.b >= MASTERED).length,
    starred: ps.filter(([, p]) => p.star).length,
    tricky: ps.filter(([, p]) => p.miss >= 2 && p.b < MASTERED).sort((a, b) => b[1].miss - a[1].miss).slice(0, 8).map(([w]) => w),
  }
}
