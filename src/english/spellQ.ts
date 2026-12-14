/*
 * "Which spelling is right?" questions for the arcade games, made from a child's own spelling words.
 * The word's sentence is shown with a gap, so homophones (their / there) are settled, and the two wrong spellings
 * are the mistakes children really make: a vowel team swapped, a silent letter dropped, a double letter missed.
 */
import { WORDS, WORD, PATTERN, OWN_ID, focusRange, setOwnWords, usesWord, commonWord, type SpellWord } from './words'
import { MASTERED, currentList, dayNum, type SpellState } from './spelling'
import type { Question } from '../curriculum/types'
import MISSPELT_JSON from './misspelt.json'

/** Each word's wrong spellings, best group first: made by scripts/spelling_distractors.ts */
const MISSPELT = MISSPELT_JSON as Record<string, string[][]>

/** Prefix of a spelling question's skill id; the rest is the word. */
export const SPELL_Q = 'spell:'
export const SPELL_ASK = 'Which spelling is right?'

/** Common mistakes: a part of a word, and what children write instead. */
const SWAPS: [RegExp, string[]][] = [
  [/ought/, ['ort', 'awt', 'out']], [/aught/, ['ort', 'awt']], [/ough(?!t)/, ['uff', 'off', 'o', 'ow']], [/eigh/, ['ay', 'a']], [/igh/, ['ie', 'i']],
  [/tion/, ['shun', 'sion']], [/sion/, ['tion', 'shun']], [/ture$/, ['cher', 'chur']], [/sure$/, ['zure', 'sher']],
  [/tch/, ['ch']], [/dge/, ['ge', 'j']], [/ck/, ['k', 'c']], [/ph/, ['f']], [/wh/, ['w']], [/^kn/, ['n']], [/^wr/, ['r']], [/mb$/, ['m']],
  [/qu/, ['kw']], [/ght/, ['te', 't']], [/stle$/, ['sel', 'sle']], [/isl/, ['il']], [/gu/, ['g']], [/sw/, ['s']],
  [/ee/, ['ea', 'e']], [/ea/, ['ee', 'e']], [/ai/, ['ay', 'a']], [/ay/, ['ai', 'a']], [/oa/, ['ow', 'o']], [/ow/, ['ou', 'oe']], [/ou/, ['ow', 'u']],
  [/oo/, ['u', 'ou']], [/ew/, ['oo', 'ue']], [/(?<!q)ue/, ['oo', 'ew']], [/oi/, ['oy']], [/oy/, ['oi']],
  [/ir/, ['ur', 'er']], [/ur/, ['er', 'ir']], [/er/, ['ur', 'ir']], [/or/, ['aw', 'oor']], [/aw/, ['or', 'au']], [/au/, ['aw', 'or']],
  [/ie/, ['ei', 'ee']], [/ei/, ['ie', 'ee']], [/c(?=[eiy])/, ['s']], [/^c(?=[aou])/, ['k']], [/^k/, ['c']], [/x/, ['ks']],
  [/ous$/, ['us', 'ouse']], [/ful$/, ['full']], [/ly$/, ['ley', 'lie']], [/([^aeiou])y$/, ['$1ey', '$1ie']], [/ies$/, ['ys', 'eys']], [/ves$/, ['fs', 'fes']],
  [/le$/, ['el', 'al']], [/([^aeiou])ed$/, ['$1t', '$1d']], [/ary$/, ['ery', 'ry']], [/par/, ['per']],
  // a magic e after one vowel (cake, bike, home, cute), written as a vowel team instead
  [/(?<![aeiou])a([^aeiou])e$/, ['ai$1', 'ay$1']], [/(?<![aeiou])i([^aeiou])e$/, ['y$1e', 'ie$1']], [/(?<![aeiou])o([^aeiour])e$/, ['oa$1', 'ow$1']], [/(?<![aeiou])u([^aeiour])e$/, ['oo$1', 'ew$1']],
  [/(sh|ch|x|ss)es$/, ['$1s', '$1ez']], [/sh$/, ['ch']], [/ch$/, ['tch', 'sh']], [/th$/, ['f', 'v']], [/ing$/, ['in', 'eng']], [/([^i])ng$/, ['$1gn']],
  [/n't$/, ['nt', "'nt"]], [/'s$/, ['s']], [/'re$/, ['re', "'r"]], [/'ll$/, ['ll', "'l"]], [/'ve$/, ['ve']],
  [/([bdfglmnprstz])\1/, ['$1']], [/([^aeiou])e$/, ['$1']],
]
const VOWELS = 'aeiou'

/** Words that sound the same: real words, but wrong in the word's sentence. They make the best wrong answers. */
const SOUNDS_LIKE: Record<string, string[]> = {
  to: ['too', 'two'], too: ['to', 'two'], two: ['to', 'too'], there: ['their', "they're"], their: ['there', "they're"], "they're": ['there', 'their'],
  here: ['hear'], hear: ['here'], see: ['sea'], blue: ['blew'], blew: ['blue'], new: ['knew'], knew: ['new'], right: ['write', 'rite'],
  write: ['right', 'rite'], night: ['knight', 'nite'], know: ['no', 'now'], one: ['won', 'wun'], sun: ['son'], tail: ['tale'], week: ['weak'],
  road: ['rode'], off: ['of'], wood: ['would'], would: ['wood'], piece: ['peace'], eight: ['ate'], "it's": ['its'], "we're": ['were'], "you're": ['your'],
  allowed: ['aloud'], aloud: ['allowed'], passed: ['past'], past: ['passed'], weather: ['whether'], whether: ['weather'], guessed: ['guest'], guest: ['guessed'],
  "who's": ['whose'], whose: ["who's"], practice: ['practise'], practise: ['practice'], advice: ['advise'], advise: ['advice'], effect: ['affect'], affect: ['effect'],
  dessert: ['desert'], desert: ['dessert'], stationary: ['stationery'], stationery: ['stationary'], knight: ['night'],
}
/** The way children usually get these tricky words wrong. */
const USUAL: Record<string, string[]> = {
  was: ['wos', 'wuz'], said: ['sed', 'siad'], come: ['cum', 'kum'], some: ['sum', 'som'], what: ['wot', 'whot'], because: ['becuase', 'becos'],
  could: ['cud', 'coud'], should: ['shud', 'shoud'], would: ['wud', 'woud'], friend: ['frend', 'freind'], people: ['peeple', 'peopel'],
  once: ['wunce', 'onse'], many: ['meny', 'mony'], any: ['eny', 'enny'], they: ['thay', 'thae'], you: ['yoo', 'yu'], are: ['ar', 'arr'],
  my: ['mi', 'mie'], children: ['childern', 'childrin'], women: ['wimen', 'womans'], mess: ['mese', 'meass'], hottest: ['hotist', 'hottist'], unkind: ['unkined', 'unkynd'], island: ['ieland', 'eyland'],
  undo: ['undoo', 'undew'], redo: ['redoo', 'reedo'], buses: ['buss', 'busez'], off: ['orf', 'ofe'],
  bell: ['bel', 'beel'], lost: ['losst', 'lorst'], sing: ['seng', 'sinng'], song: ['sogn', 'sonng'], "it's": ["its'", "i'ts"],
  "she's": ["sh'es", "she'is"], "can't": ["ca'nt", "cann't"], "won't": ["wo'nt", "wont'"],
  international: ['internashonal', 'intenational'], construct: ['constuct', 'construkt'], predict: ['pridict', 'predikt'], bankrupt: ['bankrup', 'bankcrupt'],
  inspect: ['inspeckt', 'enspect'], effect: ['efect', 'effeckt'], affect: ['afect', 'affeckt'], echoes: ['echos', 'ecoes'], rhythm: ['rythm', 'rhythem'],
}

interface Cand { s: string; at: number; to: number }

/**
 * Every common misspelling of a word made by the rules above, with where in the word it changes. Some may be real
 * words that would fit the sentence (sing -> sang): the generator (scripts/spelling_distractors.ts) drops those.
 */
export function misspellings(word: string): Cand[] {
  const w = word.toLowerCase(), out: Cand[] = [], min = Math.min(3, w.length)
  const add = (s: string, at: number, to: number) => {
    if (s !== w && s.length >= min && s.length <= 12 && /[aeiouy]/.test(s) && !out.some((c) => c.s === s)) out.push({ s, at, to })
  }
  for (const [re, alts] of SWAPS) {
    const g = new RegExp(re.source, 'g')
    for (const m of w.matchAll(g)) {
      // $1 in a replacement is the rule's first group, e.g. the consonant of a double letter
      for (const a of alts) add(w.slice(0, m.index) + a.replace(/\$(\d)/g, (_, k: string) => m[+k] ?? '') + w.slice(m.index + m[0].length), m.index, m.index + m[0].length)
    }
  }
  // a single consonant between two vowels, doubled: hoping -> hopping, coming -> comming
  for (let i = 1; i < w.length - 1; i++) {
    if (VOWELS.includes(w[i - 1]) && VOWELS.includes(w[i + 1]) && /[bcdfglmnprstz]/.test(w[i])) add(w.slice(0, i + 1) + w.slice(i), i, i + 1)
  }
  // the e kept before -ing: making -> makeing
  if (w.length >= 6 && /[^aeiouy]ing$/.test(w)) add(w.slice(0, -3) + 'eing', w.length - 4, w.length)
  return out
}

/** Last resort for a word with few common mistakes: a doubled last letter, an extra e, or (in a short word) a different vowel. */
export function fallbacks(word: string): Cand[] {
  const w = word.toLowerCase(), out: Cand[] = []
  const add = (s: string, at: number) => { if (s !== w && !out.some((c) => c.s === s)) out.push({ s, at, to: at + 1 }) }
  if (/[aeiou][bdgmnpt]$/.test(w)) add(w + w.at(-1), w.length - 1)
  if (/[aeiou][bcdfgklmnprstvz]$/.test(w)) add(w + 'e', w.length - 1)
  // a different vowel only in short words: in long ones it makes odd spellings no one writes
  if (w.length <= 5) for (let i = 1; i < w.length; i++) if (VOWELS.includes(w[i])) for (const v of VOWELS) if (v !== w[i]) add(w.slice(0, i) + v + w.slice(i + 1), i)
  return out
}

/**
 * A word's wrong spellings in groups, best first: words that sound the same, then the usual mistakes and mistakes
 * in the part the word's list is about, then the rest. `common` says whether a spelling is an everyday word:
 * those are dropped (apart from the sound-alikes), as they could fit the sentence.
 */
export function rankMisspellings(x: SpellWord, common: (s: string) => boolean): string[][] {
  const r = focusRange(x), seen = new Set([x.w])
  const ok = (s: string): boolean => !seen.has(s) && !(s in WORD) && !common(s)
  const take = (ss: string[], test: (s: string) => boolean = ok) => ss.filter((s) => (test(s) ? (seen.add(s), true) : false))
  const rules = misspellings(x.w), inFocus = r ? rules.filter((c) => c.at < r[1] && c.to > r[0]) : []
  const homo = take(SOUNDS_LIKE[x.w] ?? [], (s) => !seen.has(s))
  const best = take([...(USUAL[x.w] ?? []), ...inFocus.map((c) => c.s)])
  const rest = take(rules.map((c) => c.s))
  const last = take(fallbacks(x.w).map((c) => c.s))
  return [homo, best, rest.length + best.length >= 2 ? rest : [...rest, ...last]].filter((g) => g.length)
}

/** Two wrong spellings of a word: from its best group first, at random within a group. */
export function distractors(x: SpellWord, rnd = Math.random): [string, string] {
  const out: string[] = []
  for (const g of MISSPELT[x.w] ?? ownWrong(x)) {
    const left = [...g]
    while (left.length && out.length < 2) out.push(left.splice(Math.floor(rnd() * left.length), 1)[0])
  }
  return [out[0], out[1]]
}

const shuffle = <T>(a: T[], rnd: () => number) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

/**
 * Wrong spellings of a word a parent added, made here (the lists' words have theirs made ahead of time, with a
 * dictionary to drop real words). Sound-alikes only when there is a sentence to settle which word is meant.
 */
const ownCache = new Map<string, string[][]>()
export function ownWrong(x: SpellWord): string[][] {
  const key = `${x.w}|${x.s}`, loaded = commonWord('') !== null
  let r = ownCache.get(key)
  if (!r) {
    r = rankMisspellings(x, (s) => !!commonWord(s))
    if (!x.s || !usesWord(x.w, x.s)) r = r.filter((g) => !g.some((s) => (SOUNDS_LIKE[x.w] ?? []).includes(s)))
    // until the everyday words have loaded, don't keep the answer
    if (loaded) ownCache.set(key, r)
  }
  return r
}
/** Can the games ask about this word? (A word added by a parent needs two wrong spellings.) */
const askable = (x: SpellWord) => x.pattern !== OWN_ID || (commonWord('') !== null && ownWrong(x).flat().length >= 2)

/** The word's sentence with the word taken out, and whether it started the sentence (so the choices start with a capital). */
export function gapped(x: SpellWord): { gap: string; capital: boolean } {
  const re = new RegExp(`(^|[^A-Za-z'])(${x.w})(?![A-Za-z'])`, 'i'), m = re.exec(x.s)
  if (!m) return { gap: x.s, capital: false }
  const at = m.index + m[1].length
  return { gap: x.s.slice(0, at) + '___' + x.s.slice(at + m[2].length), capital: m[2][0] !== m[2][0].toLowerCase() }
}

/** The longest word a game's answer buttons fit, for "which spelling is right?" */
export const GAME_WORD_MAX = 11

/**
 * Which of the child's words to ask: starred and still-learning words most, then words due a check, then mastered
 * words now and then, and the words of the list they are on. Only words up to `max` letters long (for the games'
 * buttons); if none fits, any short word from the year of the list they are on.
 */
export function pickWord(s: SpellState, schoolYear: number, rnd = Math.random, day = dayNum(), max = Infinity): SpellWord {
  setOwnWords(s.own)
  const list = currentList(s, schoolYear)
  const weight = (x: SpellWord) => {
    const p = s.w[x.w]
    if (!p || (!p.n && p.b === 0)) return p?.star ? 4 : x.pattern === list ? 1 : 0
    return (p.star ? 4 : 0) + (p.b < MASTERED ? 3 : 1) + (p.due <= day ? 2 : 0)
  }
  const ws = WORDS.filter((x) => x.w.length <= max && askable(x)).map((x) => [x, weight(x)] as const).filter(([, n]) => n > 0)
  let t = rnd() * ws.reduce((a, [, n]) => a + n, 0)
  for (const [x, n] of ws) if ((t -= n) < 0) return x
  if (ws.length) return ws.at(-1)![0]
  const yr = PATTERN[list]?.year, short = WORDS.filter((x) => x.w.length <= max && x.year === yr)
  return short.length ? short[Math.floor(rnd() * short.length)] : WORDS[0]
}

/** A "which spelling is right?" question about one word, with its sentence written out in full for the feedback. */
export function spellQuestion(x: SpellWord, rnd = Math.random): Question {
  const { gap, capital } = x.s && usesWord(x.w, x.s) ? gapped(x) : { gap: '', capital: false }, c = capital ? cap : (s: string) => s
  const answer = c(x.w), [a, b] = distractors(x, rnd)
  return {
    skill: SPELL_Q + x.w,
    prompt: gap ? `${gap}\n${SPELL_ASK}` : SPELL_ASK,
    answer,
    choices: shuffle([answer, c(a), c(b)], rnd),
    hint: PATTERN[x.pattern]?.tip ?? '',
    numeric: false,
    fixed: x.s || x.w,
  }
}
