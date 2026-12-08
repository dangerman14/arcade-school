/* Spelling progress: each word moves up through review boxes, like flash cards. Pure functions, saved as one state per child. */
import { WORDS, WORD, PATTERNS, type SpellWord } from './words'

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
  /** list (pattern) chosen to work through; otherwise the next one for the child's year */
  list?: string
}
export const SPELL_KEY = 'spell'
export const MASTERED = 5
/** days until a word in box b comes back */
const GAP = [0, 1, 2, 4, 8, 16]
export const SESSION = 10

export const newSpell = (): SpellState => ({ kind: 'spell', w: {} })
/** Today as a day number, in local time. */
export const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000)

/** Record a word that was tested: right first time moves it up a box, a miss sends it back to box 1 for tomorrow. */
export function record(s: SpellState, word: string, right: boolean, day = dayNum()): SpellState {
  const p: WordProg = { ...(s.w[word] ?? { b: 0, due: day, n: 0, ok: 0, miss: 0 }) }
  p.n++
  if (right) { p.ok++; p.b = Math.min(MASTERED, p.b + 1); p.due = day + GAP[p.b] }
  else { p.miss++; p.b = 1; p.due = day + 1 }
  return { ...s, w: { ...s.w, [word]: p } }
}
export function setStar(s: SpellState, word: string, star: boolean): SpellState {
  const p: WordProg = { ...(s.w[word] ?? { b: 0, due: dayNum(), n: 0, ok: 0, miss: 0 }), star }
  return { ...s, w: { ...s.w, [word]: p } }
}

/** The list to learn new words from: the chosen one, else the first in the child's year with words not yet tried. */
export function currentList(s: SpellState, year: number): string {
  if (s.list && PATTERNS.some((p) => p.id === s.list)) return s.list
  const y = Math.max(1, Math.min(4, year))
  const open = PATTERNS.find((p) => p.year >= y && WORDS.some((w) => w.pattern === p.id && !s.w[w.w]?.n))
  return (open ?? PATTERNS.filter((p) => p.year === y).at(-1)!).id
}

export type Mode = { kind: 'auto' } | { kind: 'list'; id: string } | { kind: 'starred' }

/**
 * Words for one practice session. Auto: some starred words, then words due for review, then new words from the
 * current list onwards. A list: its new words, then its unmastered ones. Starred: the starred words.
 */
export function pickSession(s: SpellState, year: number, mode: Mode = { kind: 'auto' }, day = dayNum(), size = SESSION): SpellWord[] {
  const prog = (w: SpellWord) => s.w[w.w]
  const byDue = (a: SpellWord, b: SpellWord) => (prog(a)?.due ?? 0) - (prog(b)?.due ?? 0) || (prog(a)?.b ?? 0) - (prog(b)?.b ?? 0)
  const starred = WORDS.filter((w) => prog(w)?.star).sort(byDue)
  if (mode.kind === 'starred') return starred.slice(0, size)
  if (mode.kind === 'list') {
    const ws = WORDS.filter((w) => w.pattern === mode.id)
    const fresh = ws.filter((w) => !prog(w)?.n), learning = ws.filter((w) => prog(w)?.n && prog(w)!.b < MASTERED).sort(byDue)
    const rest = ws.filter((w) => !fresh.includes(w) && !learning.includes(w))
    return [...fresh, ...learning, ...rest].slice(0, Math.min(size, ws.length))
  }
  const out: SpellWord[] = []
  const add = (ws: SpellWord[], n: number) => { for (const w of ws) { if (out.length >= size || n <= 0) break; if (!out.includes(w)) { out.push(w); n-- } } }
  const due = WORDS.filter((w) => prog(w)?.n && prog(w)!.due <= day && !prog(w)!.star).sort(byDue)
  const start = PATTERNS.findIndex((p) => p.id === currentList(s, year))
  const fresh = PATTERNS.slice(start).flatMap((p) => WORDS.filter((w) => w.pattern === p.id && !prog(w)?.n))
  add(starred, 3)
  add(due, 3)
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
  const ps = Object.entries(s.w).filter(([w]) => WORD[w])
  return {
    tried: ps.filter(([, p]) => p.n).length,
    mastered: ps.filter(([, p]) => p.b >= MASTERED).length,
    starred: ps.filter(([, p]) => p.star).length,
    tricky: ps.filter(([, p]) => p.miss >= 2 && p.b < MASTERED).sort((a, b) => b[1].miss - a[1].miss).slice(0, 8).map(([w]) => w),
  }
}
