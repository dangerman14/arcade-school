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
/**
 * ok: read right. miss: read as another word. skip: left out. unread: after where the child stopped. none: a title
 * or heading left out. help: tapped to hear while reading.
 */
export type Mark = 'ok' | 'miss' | 'skip' | 'unread' | 'none' | 'help'

export interface Aloud {
  /** one per word of the passage, as `words(readOrder(p).join(' '))` */
  marks: Mark[]
  /** what was heard instead, for misread words */
  heard: (string | undefined)[]
  /** a long pause (PAUSE_MS or more) just before this word */
  paused: boolean[]
  /** read wrong first, then put right by the child */
  fixed: boolean[]
  /** words put right by the child, and words tapped to hear while reading */
  selfFixed: number; helped: number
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

/** Was this word said: its pieces, one after another, among the words heard? (Practising a tricky word.) */
export function saysWord(target: string, heard: string[]): boolean {
  const want = pieces(target), got = heard.flatMap(pieces)
  for (let k = 0; k + want.length <= got.length; k++) if (want.every((w, q) => same(w, got[k + q]))) return true
  return false
}

/** Names in a passage, for speech-to-text to expect: capitalised words that don't start a sentence. */
export function passageNames(p: Passage): string[] {
  const out = new Set<string>()
  for (const text of readOrder(p).slice(1)) {
    const ws = words(text)
    ws.forEach((w, k) => { const b = bare(w); if (k > 0 && /^[A-Z][a-z]/.test(b) && !/[.!?:]["”]?$/.test(ws[k - 1])) out.add(b) })
  }
  return [...out]
}

/** The written words of a passage, in reading order, and which are a title or heading (fine to leave out). */
export function passageWords(p: Passage): { w: string; optional: boolean }[] {
  const heads = new Set(p.paras.flatMap((x) => (x.h ? [x.h] : [])))
  return readOrder(p).flatMap((text, i) => words(text).map((w) => ({ w, optional: i === 0 || heads.has(text) })))
}

const OPTIONAL_SKIP = 0.5

/** How each written word lined up with the words heard. */
export interface Aligned {
  pw: { w: string; optional: boolean }[]
  /** per written word: right, misread, skipped, or after where the reading stopped */
  mark: ('ok' | 'miss' | 'skip' | 'unread')[]
  /** per written word: the words heard for it (indices into the words heard) */
  hs: number[][]
  /** per written word: read wrong first, then put right ("bell… ball") */
  fixed: boolean[]
  /** words heard that match nothing in the text (indices) */
  extra: number[]
}

/** Line a reading up with the text: the fewest changes from the text to the words heard. */
export function align(p: Passage, heard: Heard[]): Aligned {
  const pw = passageWords(p)
  const ref = pw.flatMap((x, g) => pieces(x.w).map((r) => ({ r, g, optional: x.optional })))
  const hyp = tokens(heard)
  const n = ref.length, m = hyp.length
  const del = (i: number) => (ref[i].optional ? OPTIONAL_SKIP : 1)
  const sub = (i: number, j: number) => (same(ref[i].r, hyp[j].p) ? 0 : 1)
  /** a number in digits matched by the k words heard ending at j (k ≥ 2) */
  const num = (i: number, j: number, k: number) => j + 1 >= k && saysNumber(ref[i].r, hyp.slice(j + 1 - k, j + 1).map((t) => t.p))
  const D: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0))
  // starting after the title costs nothing
  const titleN = ref.filter((x) => x.g < words(readOrder(p)[0]).length).length
  for (let i = 1; i <= n; i++) D[i][0] = i <= titleN ? 0 : D[i - 1][0] + del(i - 1)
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
  type PM = 'ok' | 'miss' | 'skip' | 'unread'
  const pm: PM[] = new Array(n).fill('skip'), ph: number[][] = Array.from({ length: n }, () => [])
  const extraT: number[] = []
  const eq = (a: number, b: number) => Math.abs(a - b) < 1e-9
  // the reading can stop anywhere: the text after where it ends costs nothing (on a tie, the furthest end)
  let end = 0
  for (let k = 1; k <= n; k++) if (D[k][m] <= D[end][m] + 1e-9) end = k
  for (let k = end; k < n; k++) pm[k] = 'unread'
  let i = end, j = m
  walk: while (i > 0 || j > 0) {
    if (j === 0) { pm[i - 1] = 'skip'; i--; continue }
    if (i > 0 && /^\d+$/.test(ref[i - 1].r)) {
      for (let k = 2; k <= Math.min(RUN, j); k++) {
        if (num(i - 1, j - 1, k) && eq(D[i][j], D[i - 1][j - k])) { pm[i - 1] = 'ok'; for (let q = j - k; q < j; q++) ph[i - 1].push(q); i--; j -= k; continue walk }
      }
    }
    if (i > 0 && j > 0 && eq(D[i][j], D[i - 1][j - 1] + sub(i - 1, j - 1))) { pm[i - 1] = sub(i - 1, j - 1) ? 'miss' : 'ok'; ph[i - 1].push(j - 1); i--; j-- }
    else if (i > 0 && eq(D[i][j], D[i - 1][j] + del(i - 1))) { pm[i - 1] = 'skip'; i-- }
    else { extraT.push(j - 1); j-- }
  }
  // after the last word read, the rest is "not read"
  let last = -1
  for (let k = 0; k < n; k++) if (pm[k] !== 'skip') last = k
  for (let k = last + 1; k < n; k++) pm[k] = 'unread'

  // a word heard just before a word read right, sounding like it, is a self-correction ("bell… ball", "tri… tired")
  const extraSet = new Set(extraT)
  const tokFixed = new Set<number>()
  for (let k = 0; k < n; k++) {
    const t = ph[k][0]
    if (pm[k] === 'ok' && t !== undefined && t > 0 && extraSet.has(t - 1) && looksLike(hyp[t - 1].p, ref[k].r) && !same(ref[k].r, hyp[t - 1].p)) tokFixed.add(k)
  }

  const G = pw.length
  const mark: PM[] = [], hs: number[][] = [], fixed: boolean[] = []
  for (let g = 0; g < G; g++) {
    const ks = ref.map((x, k) => (x.g === g ? k : -1)).filter((k) => k >= 0)
    const ms = ks.map((k) => pm[k])
    mark.push(ms.every((x) => x === 'unread') ? 'unread' : ms.includes('miss') ? 'miss' : ms.includes('skip') ? (ms.every((x) => x === 'skip') ? 'skip' : 'miss') : ms.includes('unread') ? 'miss' : 'ok')
    hs.push([...new Set(ks.flatMap((k) => ph[k]).map((t) => hyp[t].from))])
    fixed.push(ks.some((k) => tokFixed.has(k)))
  }
  return { pw, mark, hs, fixed, extra: [...new Set(extraT.reverse().map((t) => hyp[t].from))] }
}

/** Could one be a try at the other: the same start, or only a letter or two different. */
export function looksLike(a: string, b: string): boolean {
  if (!a || !b) return false
  if (a.length >= 2 && b.startsWith(a.slice(0, 2))) return true
  return lev(a, b) <= Math.max(1, Math.floor(Math.min(a.length, b.length) / 3))
}
function lev(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, k) => k)
  for (let x = 1; x <= a.length; x++) {
    const cur = [x]
    for (let y = 1; y <= b.length; y++) cur[y] = Math.min(prev[y] + 1, cur[y - 1] + 1, prev[y - 1] + (a[x - 1] === b[y - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

/**
 * Mark a reading of a passage from the words heard. `helped`: words the child tapped to hear while reading
 * (counted as not right, like a teacher telling a child a word).
 */
export function markReading(p: Passage, heard: Heard[], helped: ReadonlySet<number> = new Set()): Aloud {
  const al = align(p, heard), pw = al.pw, G = pw.length
  const marks: Mark[] = new Array(G).fill('ok'), heardW: (string | undefined)[] = new Array(G), paused: boolean[] = new Array(G).fill(false)
  for (let g = 0; g < G; g++) {
    const mark = al.mark[g]
    marks[g] = helped.has(g) && mark !== 'unread' ? 'help' : (mark === 'skip' || mark === 'unread') && pw[g].optional ? 'none' : mark
    if (mark === 'miss') heardW[g] = al.hs[g].map((f) => heard[f].w).join(' ') || undefined
    // a long pause before a word: the gap from the word heard before it
    const f = al.hs[g][0]
    if (f !== undefined && f > 0 && heard[f].s - heard[f - 1].e >= PAUSE_MS) paused[g] = true
  }
  const counted = marks.filter((x) => x === 'ok' || x === 'miss' || x === 'skip' || x === 'help')
  const right = counted.filter((x) => x === 'ok').length
  const body = pw.map((x, g) => ({ ...x, g })).filter((x) => !x.optional)
  const total = body.length, reached = body.filter((x) => marks[x.g] !== 'unread').length
  const used = al.hs.flat()
  const t0 = used.length ? heard[Math.min(...used)].s : 0, t1 = used.length ? heard[Math.max(...used)].e : 0
  const secs = Math.max(0, (t1 - t0) / 1000)
  const tricky = [...new Set(marks.flatMap((x, g) => (x === 'miss' || x === 'skip' || x === 'help' ? [bare(pw[g].w)] : [])))]
  const fixed = al.fixed.map((x, g) => x && marks[g] === 'ok')
  return {
    marks, heard: heardW, paused, fixed,
    extra: al.extra.filter((f) => !al.fixed.some((x, g) => x && al.hs[g][0] === f + 1)).map((f) => heard[f].w),
    right, of: counted.length, reached, total,
    wcpm: secs >= 5 ? Math.round(right / (secs / 60)) : 0,
    secs: Math.round(secs),
    tricky,
    selfFixed: fixed.filter(Boolean).length,
    helped: marks.filter((x) => x === 'help').length,
    unheard: reached < total * MIN_REACHED || right === 0,
  }
}

/** While reading: what can be shown so far. */
export interface LiveView {
  /** per written word: a mark once it's settled, else undefined */
  marks: (Mark | undefined)[]
  fixed: boolean[]
  /** the next word to read (the first after the last word heard), or -1 at the end */
  next: number
}
/** Words that later words must follow before a word left out shows as skipped */
export const SKIP_AFTER = 2

/**
 * The marks to show while the child reads. Only the first `settled` words heard count as settled (the latest
 * words of a live result can still change). A word read right shows as soon as it's heard, so the colour keeps up
 * with the child's voice; a misread word only once it's settled, and a skipped one once SKIP_AFTER later words
 * are settled as right, so a mistake never flashes up and goes away.
 */
export function liveView(p: Passage, heard: Heard[], settled: number, helped: ReadonlySet<number> = new Set()): LiveView {
  const al = align(p, heard), G = al.pw.length
  const marks: (Mark | undefined)[] = new Array(G).fill(undefined)
  let lastHeard = -1
  for (let g = 0; g < G; g++) if (al.hs[g].length) lastHeard = g
  // right words settled from the end backwards, so a skip shows once enough later words are settled
  let okAfter = 0
  for (let g = G - 1; g >= 0; g--) {
    const m = al.mark[g], ready = al.hs[g].length > 0 && al.hs[g].every((f) => f < settled)
    if (helped.has(g)) marks[g] = 'help'
    // green as soon as it's heard (if it changes, it just goes back to plain); a word read wrong waits to settle
    else if (m === 'ok' && al.hs[g].length) marks[g] = 'ok'
    else if (m === 'miss' && ready) marks[g] = 'miss'
    else if (m === 'skip' && okAfter >= SKIP_AFTER) marks[g] = al.pw[g].optional ? 'none' : 'skip'
    if (m === 'ok' && ready) okAfter++
  }
  let next = lastHeard + 1
  while (next < G && al.pw[next].optional && al.mark[next] !== 'ok' && lastHeard >= 0) next++
  return { marks, fixed: al.fixed.map((x, g) => x && marks[g] === 'ok'), next: next < G ? next : -1 }
}

/**
 * Live speech-to-text results put together: each final is kept, and the latest interim replaces the one before.
 * Word times come from the service when it sends them, else from when the result arrived.
 */
export interface SttResult { transcript?: string; isFinal?: boolean; wordTimestamps?: { word: string; startTimeMs?: number | string; endTimeMs?: number | string }[] }
export class LiveHeard {
  finals: Heard[] = []
  interim: Heard[] = []
  /** words of the latest interim that can still change */
  static UNSTABLE = 2
  add(r: SttResult, atMs: number) {
    const ws = toHeard(r, atMs, this.finals.at(-1)?.e ?? 0)
    if (r.isFinal) { this.finals.push(...ws); this.interim = [] } else this.interim = ws
  }
  all(): Heard[] { return [...this.finals, ...this.interim] }
  /** how many of all() are settled */
  settled(): number { return this.finals.length + Math.max(0, this.interim.length - LiveHeard.UNSTABLE) }
}
function toHeard(r: SttResult, atMs: number, after: number): Heard[] {
  const ts = r.wordTimestamps ?? []
  let ws: Heard[]
  if (ts.length) ws = ts.map((w) => ({ w: String(w.word), s: Number(w.startTimeMs ?? 0), e: Number(w.endTimeMs ?? 0) }))
  else {
    const text = words(r.transcript ?? '')
    ws = text.map((w, k) => ({ w, s: Math.max(after, atMs - (text.length - k) * 350), e: Math.max(after, atMs - (text.length - k - 1) * 350) }))
  }
  // times counted from the start of each turn rather than the stream: move them after the words before
  if (ws.length && ws[0].s < after - 300) { const d = after + 200 - ws[0].s; ws = ws.map((w) => ({ ...w, s: w.s + d, e: w.e + d })) }
  return ws
}

/** A word without the punctuation around it */
export const bare = (w: string) => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '')

/**
 * About how many words a minute a typical reader reads right, out loud, at the end of each school year
 * (the middle of the Hasbrouck and Tindal 2017 norms for Grades 1 to 6). A rough guide only.
 */
export const TYPICAL_WCPM: Record<number, number> = { 1: 60, 2: 100, 3: 112, 4: 133, 5: 146, 6: 146 }

/** A few words for the child about how it went. */
export function aloudCheer(a: Aloud): string {
  const acc = a.of ? a.right / a.of : 0
  if (a.reached < a.total * 0.8) return acc >= 0.9 ? 'Lovely reading! Try the whole thing next time.' : 'Good try! Read the whole thing next time.'
  return acc >= 0.97 ? 'Amazing reading!' : acc >= 0.9 ? 'Great reading!' : acc >= 0.8 ? 'Good reading!' : 'Good try! Practise the tricky words.'
}
