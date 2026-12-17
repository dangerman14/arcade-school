/*
 * Reading aloud: marking a child's reading of a passage from what speech-to-text heard (Inworld, through the
 * read-aloud server function). Each word of the passage is lined up with the words heard (fewest changes),
 * then marked right, misread or skipped. Words after where the child stopped are "not read", not skipped,
 * and the title and headings don't count if the child left them out.
 *
 * Speech-to-text tidies up what it hears (it may write "an old" for "a old"), so this is a guide for a parent,
 * not a running record. It catches most misread and skipped words, and how fast the child reads.
 */
import { readOrder, words, type Passage } from './passages'

/** A word heard, with its start and end in the recording (ms). */
export interface Heard { w: string; s: number; e: number }
/** ok: read right. miss: read as another word. skip: left out. unread: after where the child stopped. none: a title or heading left out. */
export type Mark = 'ok' | 'miss' | 'skip' | 'unread' | 'none'

export interface Aloud {
  /** one per word of the passage, as `words(readOrder(p).join(' '))` */
  marks: Mark[]
  /** what was heard instead, for misread words */
  heard: (string | undefined)[]
  /** a long pause (PAUSE_MS or more) just before this word */
  paused: boolean[]
  /** words heard that aren't in the text: repeats, self-corrections and mishearing */
  extra: string[]
  /** words read right, out of the words the child got to */
  right: number; of: number
  /** words of the text the child got to, out of all of them (title and headings aside) */
  reached: number; total: number
  /** words read right per minute, from the first word heard to the last */
  wcpm: number
  /** seconds from the first word heard to the last */
  secs: number
  /** misread and skipped words, as written, each once */
  tricky: string[]
  /** too little was heard to mark */
  unheard: boolean
}

export const PAUSE_MS = 2500
/** Under this share of the text reached, nothing is marked ("I couldn't hear you") */
export const MIN_REACHED = 0.2

/** A word for matching: lower case, letters, digits and apostrophes only. */
export const norm = (w: string) => w.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9']/g, '').replace(/^'+|'+$/g, '')
/** The pieces a written word is matched as: "rolled-up" is two. */
const pieces = (w: string) => w.split(/[-–—/]+/).map(norm).filter(Boolean)

const ONES: Record<string, number> = {
  zero: 0, oh: 0, o: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
}
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }
const isNum = (w: string) => w in ONES || w in TENS || w === 'hundred' || w === 'thousand' || w === 'and' || /^\d+$/.test(w)

/** A number said in words, as digits: "four hundred" is 400, "forty two" 42. Null if it isn't one. */
export function cardinal(ws: string[]): number | null {
  let total = 0, cur = 0, any = false
  for (const w of ws) {
    if (w === 'and') continue
    if (/^\d+$/.test(w)) { cur += Number(w); any = true } else if (w in ONES) { cur += ONES[w]; any = true } else if (w in TENS) { cur += TENS[w]; any = true } else if (w === 'hundred') { cur = (cur || 1) * 100; any = true } else if (w === 'thousand') { total += (cur || 1) * 1000; cur = 0; any = true } else return null
  }
  return any ? total + cur : null
}
/** A year said in two halves: "nineteen oh eight" is 1908, "twenty twenty" 2020. */
export function yearSaid(ws: string[]): number | null {
  const w = ws.filter((x) => x !== 'and')
  for (let k = 1; k < w.length; k++) {
    const a = cardinal(w.slice(0, k)), rest = w.slice(k)
    const b = rest[0] === 'oh' || rest[0] === 'o' ? cardinal(rest.slice(1)) : cardinal(rest)
    if (a !== null && b !== null && a >= 10 && a < 100 && b < 100 && (rest[0] === 'oh' || rest[0] === 'o' ? b < 10 : b >= 10)) return a * 100 + b
  }
  return null
}

/** A piece of a word heard, ready to match, and which word heard it came from. */
interface Tok { p: string; from: number }

/** The words heard as pieces to match ("T-rex" is two). */
export const tokens = (heard: Heard[]): Tok[] => heard.flatMap((h, i) => pieces(h.w).map((p) => ({ p, from: i })))

/** Does a written piece match a piece heard? Apostrophes don't matter ("dads" for "dad's"), and "seven" matches "7". */
export function same(ref: string, heard: string): boolean {
  if (ref === heard || ref.replace(/'/g, '') === heard.replace(/'/g, '')) return true
  const a = ONES[ref] ?? TENS[ref] ?? (/^\d+$/.test(ref) ? Number(ref) : undefined)
  const b = ONES[heard] ?? TENS[heard] ?? (/^\d+$/.test(heard) ? Number(heard) : undefined)
  return a !== undefined && a === b && ref !== 'o' && heard !== 'o' && ref !== 'oh' && heard !== 'oh'
}
/** A number written in digits, said as a few words: 400 as "four hundred", 1908 as "nineteen oh eight". */
export function saysNumber(ref: string, run: string[]): boolean {
  if (!/^\d+$/.test(ref) || !run.every(isNum) || run[0] === 'and' || run.at(-1) === 'and') return false
  const n = Number(ref)
  return cardinal(run) === n || yearSaid(run) === n
}
const RUN = 5

/** The written words of a passage, in reading order, and which are a title or heading (fine to leave out). */
export function passageWords(p: Passage): { w: string; optional: boolean }[] {
  const heads = new Set(p.paras.flatMap((x) => (x.h ? [x.h] : [])))
  return readOrder(p).flatMap((text, i) => words(text).map((w) => ({ w, optional: i === 0 || heads.has(text) })))
}

const OPTIONAL_SKIP = 0.5

/** Mark a reading of a passage from the words heard. */
export function markReading(p: Passage, heard: Heard[]): Aloud {
  const pw = passageWords(p)
  const ref = pw.flatMap((x, g) => pieces(x.w).map((r) => ({ r, g, optional: x.optional })))
  const hyp = tokens(heard)
  const n = ref.length, m = hyp.length
  const del = (i: number) => (ref[i].optional ? OPTIONAL_SKIP : 1)
  const sub = (i: number, j: number) => (same(ref[i].r, hyp[j].p) ? 0 : 1)
  /** a number in digits matched by the k words heard ending at j (k ≥ 2) */
  const num = (i: number, j: number, k: number) => j + 1 >= k && saysNumber(ref[i].r, hyp.slice(j + 1 - k, j + 1).map((t) => t.p))
  const D: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  for (let i = 1; i <= n; i++) D[i][0] = D[i - 1][0] + del(i - 1)
  for (let j = 1; j <= m; j++) D[0][j] = j
  for (let i = 1; i <= n; i++) {
    const digits = /^\d+$/.test(ref[i - 1].r)
    for (let j = 1; j <= m; j++) {
      let d = Math.min(D[i - 1][j - 1] + sub(i - 1, j - 1), D[i - 1][j] + del(i - 1), D[i][j - 1] + 1)
      if (digits) for (let k = 2; k <= Math.min(RUN, j); k++) if (num(i - 1, j - 1, k)) d = Math.min(d, D[i - 1][j - k])
      D[i][j] = d
    }
  }

  // walk back: each piece of the text gets ok, miss or skip, and the pieces heard for it; pieces left over are extra
  const pm: Mark[] = new Array(n).fill('skip'), ph: number[][] = Array.from({ length: n }, () => [])
  const extra: number[] = []
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
  let i = n, j = m
  walk: while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && /^\d+$/.test(ref[i - 1].r)) {
      for (let k = 2; k <= Math.min(RUN, j); k++) {
        if (num(i - 1, j - 1, k) && eq(D[i][j], D[i - 1][j - k])) { pm[i - 1] = 'ok'; for (let q = j - k; q < j; q++) ph[i - 1].push(q); i--; j -= k; continue walk }
      }
    }
    if (i > 0 && j > 0 && eq(D[i][j], D[i - 1][j - 1] + sub(i - 1, j - 1))) { pm[i - 1] = sub(i - 1, j - 1) ? 'miss' : 'ok'; ph[i - 1].push(j - 1); i--; j-- }
    else if (i > 0 && eq(D[i][j], D[i - 1][j] + del(i - 1))) { pm[i - 1] = 'skip'; i-- }
    else { extra.push(j - 1); j-- }
  }
  // after the last word read, the rest is "not read"; titles and headings left out don't count
  let last = -1
  for (let k = 0; k < n; k++) if (pm[k] !== 'skip') last = k
  for (let k = last + 1; k < n; k++) pm[k] = 'unread'

  const G = pw.length
  const marks: Mark[] = new Array(G).fill('ok'), heardW: (string | undefined)[] = new Array(G), paused: boolean[] = new Array(G).fill(false)
  const firstHeard: (number | undefined)[] = new Array(G)
  for (let g = 0; g < G; g++) {
    const ks = ref.map((x, k) => (x.g === g ? k : -1)).filter((k) => k >= 0)
    const ms = ks.map((k) => pm[k])
    const mark: Mark = ms.every((x) => x === 'unread') ? 'unread' : ms.includes('miss') ? 'miss' : ms.includes('skip') ? (ms.every((x) => x === 'skip') ? 'skip' : 'miss') : ms.includes('unread') ? 'miss' : 'ok'
    marks[g] = (mark === 'skip' || mark === 'unread') && pw[g].optional ? 'none' : mark
    const hs = ks.flatMap((k) => ph[k])
    if (mark === 'miss') heardW[g] = [...new Set(hs.map((t) => heard[hyp[t].from].w))].join(' ') || undefined
    if (hs.length) firstHeard[g] = hyp[hs[0]].from
  }
  // a long pause before a word: the gap from the word heard before it
  for (let g = 0; g < G; g++) {
    const f = firstHeard[g]
    if (f !== undefined && f > 0 && heard[f].s - heard[f - 1].e >= PAUSE_MS) paused[g] = true
  }

  const counted = marks.filter((x) => x === 'ok' || x === 'miss' || x === 'skip')
  const right = counted.filter((x) => x === 'ok').length
  const body = pw.map((x, g) => ({ ...x, g })).filter((x) => !x.optional)
  const total = body.length, reached = body.filter((x) => marks[x.g] !== 'unread').length
  const used = firstHeard.filter((x): x is number => x !== undefined)
  const t0 = used.length ? heard[Math.min(...used)].s : 0, t1 = used.length ? heard[Math.max(...used)].e : 0
  const secs = Math.max(0, (t1 - t0) / 1000)
  const tricky = [...new Set(marks.flatMap((x, g) => (x === 'miss' || x === 'skip' ? [bare(pw[g].w)] : [])))]
  return {
    marks, heard: heardW, paused,
    extra: [...new Set(extra.reverse().map((t) => hyp[t].from))].map((f) => heard[f].w),
    right, of: counted.length, reached, total,
    wcpm: secs >= 5 ? Math.round(right / (secs / 60)) : 0,
    secs: Math.round(secs),
    tricky,
    unheard: reached < total * MIN_REACHED || right === 0,
  }
}

/** A word without the punctuation around it */
export const bare = (w: string) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')

/**
 * About how many words a minute a typical reader reads right, out loud, at the end of each school year
 * (the middle of the Hasbrouck and Tindal 2017 norms for Grades 1 to 4). A rough guide only.
 */
export const TYPICAL_WCPM: Record<number, number> = { 1: 60, 2: 100, 3: 112, 4: 133, 5: 146, 6: 146 }

/** A few words for the child about how it went. */
export function aloudCheer(a: Aloud): string {
  const acc = a.of ? a.right / a.of : 0
  if (a.reached < a.total * 0.8) return acc >= 0.9 ? 'Lovely reading! Try the whole thing next time.' : 'Good try! Read the whole thing next time.'
  return acc >= 0.97 ? 'Amazing reading!' : acc >= 0.9 ? 'Great reading!' : acc >= 0.8 ? 'Good reading!' : 'Good try! Practise the tricky words.'
}
