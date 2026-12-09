import { SKILLS, SKILL } from '../curriculum'
import type { Question, Skill, Tier, NumberLineQ, ClassifyRound, YearLevel } from '../curriculum'

/** Per-child, per-skill learning state (stored as jsonb in skill_states). */
export interface SkillState {
  /** mastery estimate 0..1 */
  m: number
  tier: Tier
  seen: number
  correct: number
  /** answers that ran out of time in a timed game (counted in seen, not in correct) */
  slow?: number
  /** correct answers in a row */
  streak: number
  /** wrong answers in a row (an answer that ran out of time counts half) */
  miss: number
  mastered: boolean
  /** spaced-review stage once mastered */
  stage: number
  /** next review due (ms epoch) */
  due: number | null
  last: number
}
export type States = Record<string, SkillState>

const DAY = 86_400_000
const REVIEW_DAYS = [1, 3, 7, 21, 60]

export const newState = (tier: Tier = 1): SkillState => ({ m: 0, tier, seen: 0, correct: 0, streak: 0, miss: 0, mastered: false, stage: 0, due: null, last: 0 })

/** A parent's say over each maths skill: known already (skipped, with the odd check), practise more (from any year), or not yet (never asked). */
export type SkillSetting = 'known' | 'focus' | 'hide'
export interface MathsPrefs { set: Record<string, SkillSetting> }
export const MATHS_KEY = 'maths'
export const newMathsPrefs = (): MathsPrefs => ({ set: {} })
export const pinned = (p: MathsPrefs) => Object.keys(p.set).filter((k) => p.set[k] === 'focus')
/** A skill a parent marked as known: counted as mastered, with its first check in a few days. A wrong answer then brings it back to practise. */
export const markedKnown = (prev: SkillState | undefined, now = Date.now()): SkillState =>
  ({ ...(prev ?? newState()), m: Math.max(prev?.m ?? 0, 0.9), tier: 3, mastered: true, stage: 1, due: now + 3 * DAY, streak: 0, miss: 0 })
/** Undo "known": back to where the child had got to, or a fresh start if they had never tried it. */
export const unmarkKnown = (prev: SkillState | undefined): SkillState =>
  !prev || !prev.seen ? newState() : { ...prev, mastered: false, due: null, m: Math.min(prev.m, 0.6), tier: (Math.min(prev.tier, 2) as Tier) }

export type LearnEvent = 'tierUp' | 'tierDown' | 'mastered' | 'reviewed' | 'slipped'

/** Update a skill state after one answer. Returns the new state and anything worth celebrating. */
/** "70% right", and "· 20% out of time" when some answers ran out of time (the rest were wrong). */
export function rightRate(correct: number, seen: number, slow = 0): string {
  if (!seen) return ''
  const pc = (n: number) => `${Math.round((n / seen) * 100)}%`
  return `${pc(correct)} right${slow ? ` · ${pc(slow)} out of time` : ''}`
}

/**
 * Update a skill after an answer. `slow`: it ran out of time, which says less than a wrong answer (the child may
 * know it but not yet quickly), so it costs half as much mastery and counts half a miss toward an easier stage.
 */
export function record(prev: SkillState | undefined, correct: boolean, now = Date.now(), slow = false): { state: SkillState; events: LearnEvent[] } {
  const s: SkillState = { ...(prev ?? newState()) }
  const events: LearnEvent[] = []
  s.seen++
  s.last = now
  if (correct) {
    s.correct++
    s.streak++
    s.miss = 0
    s.m = Math.min(1, s.m + (1 - s.m) * 0.15 * (s.tier / 2 + 0.25))
    if (s.tier < 3 && s.streak >= 4 && s.m > 0.3 + 0.15 * s.tier) { s.tier = (s.tier + 1) as Tier; s.streak = 0; events.push('tierUp') }
    if (!s.mastered && s.tier === 3 && s.m >= 0.85) { s.mastered = true; s.stage = 0; s.due = now + REVIEW_DAYS[0] * DAY; events.push('mastered') }
    else if (s.mastered && s.due !== null && s.due <= now) { s.stage = Math.min(s.stage + 1, REVIEW_DAYS.length - 1); s.due = now + REVIEW_DAYS[s.stage] * DAY; events.push('reviewed') }
  } else {
    s.miss += slow ? 0.5 : 1
    s.streak = 0
    s.m = Math.max(0, s.m - s.m * (slow ? 0.1 : 0.2))
    if (s.tier > 1 && s.miss >= 2) { s.tier = (s.tier - 1) as Tier; s.miss = 0; events.push('tierDown') }
    if (s.mastered && s.m < 0.6) { s.mastered = false; s.due = null; events.push('slipped') }
    else if (s.mastered) { s.stage = 0; s.due = now + DAY }
  }
  return { state: s, events }
}

/** What a game can use. */
export type Need = 'choice' | 'line' | 'classify' | 'divide' | 'numeric'
const fits = (sk: Skill, need: Need) =>
  need === 'line' ? !!sk.line : need === 'classify' ? !!sk.classify : need === 'divide' ? !!sk.divisors : true

const prereqsOk = (sk: Skill, st: States, wy: number) =>
  (sk.prereq ?? []).every((p) => {
    const ps = st[p], py = SKILL[p]?.year ?? 0
    if (ps?.mastered) return true
    if (py < wy) return !(ps && ps.seen >= 5 && ps.m < 0.3) // assumed known unless clearly struggling
    return !!ps && ps.tier >= 2
  })

export interface Pick { skill: Skill; tier: Tier; why: 'focus' | 'review' | 'warmup' | 'fix' }

/**
 * Skills the child often runs out of time on: at least `min` answers out of time and 15% of all answers, the slowest
 * share first. These are the ones a speed round helps (the child may know them but not yet quickly).
 */
export function slowSkills(st: States, all: Skill[] = SKILLS, min = 2): Skill[] {
  const share = (s: Skill) => { const k = st[s.id]; return k?.seen ? (k.slow ?? 0) / k.seen : 0 }
  return all.filter((s) => (st[s.id]?.slow ?? 0) >= min && share(s) >= 0.15).sort((a, b) => share(b) - share(a))
}

/** Best times in speed rounds, per skill, in ms for a whole round */
export interface SpeedState { kind: 'speed'; best: Record<string, number> }
export const SPEED_KEY = 'speed'
/** How many times each written method (short division, long multiplication, ...) has been finished in Bridge Builders. */
export interface MethodsState { kind: 'methods'; done: Record<string, number> }
export const METHODS_KEY = 'methods'

/**
 * The 3 skills the child is currently building at their working year. Skills a parent asked to practise
 * (`pin`, from any year) come first, on top of the working year's own 3.
 */
export function focusSkills(st: States, wy: number, need: Need = 'choice', all: Skill[] = SKILLS, pin: string[] = []): Skill[] {
  const mine = all.filter((s) => pin.includes(s.id) && fits(s, need)).slice(0, 3)
  const yearSkills = all.filter((s) => s.year === wy && !mine.includes(s) && !st[s.id]?.mastered && fits(s, need) && prereqsOk(s, st, wy))
  yearSkills.sort((a, b) => Number(!!st[b.id]?.seen) - Number(!!st[a.id]?.seen))
  return [...mine, ...yearSkills.slice(0, 3)]
}

/**
 * Choose the next skill to practise: 60% focus, 25% due review / fixing gaps, 15% warm-up.
 * `all` is the subject's skills: maths by default, or the English grammar skills.
 */
export function pickSkill(st: States, wy: number, need: Need = 'choice', now = Date.now(), rnd = Math.random, all: Skill[] = SKILLS, pin: string[] = []): Pick {
  const pool = all.filter((s) => fits(s, need))
  const focus = focusSkills(st, wy, need, all, pin)
  const due = pool.filter((s) => st[s.id]?.mastered && st[s.id].due !== null && st[s.id].due! <= now)
  const gaps = pool.filter((s) => s.year < wy && !st[s.id]?.mastered && st[s.id] && st[s.id].seen >= 4 && st[s.id].m < 0.5)
  const easy = pool.filter((s) => s.year <= wy && (st[s.id]?.mastered || s.year < wy))
  const any = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]
  const r = rnd()
  if (r >= 0.6 && r < 0.85 && (due.length || gaps.length)) {
    const s = any([...due, ...gaps])
    return { skill: s, tier: st[s.id]?.tier ?? 2, why: st[s.id]?.mastered ? 'review' : 'fix' }
  }
  if (r >= 0.85 && easy.length) { const s = any(easy); return { skill: s, tier: st[s.id]?.mastered ? 3 : 2, why: 'warmup' } }
  if (focus.length) {
    // weight toward the weakest of the focus skills
    const w = focus.map((s) => (1.2 - (st[s.id]?.m ?? 0)) * (pin.includes(s.id) ? 1.5 : 1))
    let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0
    while (i < focus.length - 1 && (x -= w[i]) > 0) i++
    const s = focus[i]
    return { skill: s, tier: st[s.id]?.tier ?? 1, why: 'focus' }
  }
  // Year finished (or nothing fits this game): nearest skills that fit, highest year first
  const near = pool.filter((s) => s.year <= wy).sort((a, b) => b.year - a.year)
  const s = near.find((x) => !st[x.id]?.mastered) ?? any(near.length ? near : pool)
  return { skill: s, tier: st[s.id]?.tier ?? 2, why: 'warmup' }
}

export function questionFor(st: States, wy: number, need: 'choice' | 'numeric' = 'choice', rnd = Math.random, all: Skill[] = SKILLS, pin: string[] = []): Question & { tier: Tier } {
  for (let i = 0; i < 25; i++) {
    const p = pickSkill(st, wy, 'choice', Date.now(), rnd, all, pin)
    const q = p.skill.q(p.tier)
    if (need !== 'numeric' || q.numeric) return { ...q, tier: p.tier }
  }
  // numeric fallback: plain times tables at the right size
  const a = 2 + Math.floor(rnd() * 10), b = 2 + Math.floor(rnd() * 10)
  return { skill: 'y3-times', prompt: `${a} × ${b}`, answer: String(a * b), choices: [String(a * b)], hint: '', numeric: true, tier: 2 }
}
export function lineFor(st: States, wy: number, all: Skill[] = SKILLS, pin: string[] = []): NumberLineQ & { tier: Tier } {
  const p = pickSkill(st, wy, 'line', Date.now(), Math.random, all, pin); return { ...p.skill.line!(p.tier), tier: p.tier }
}
export function classifyFor(st: States, wy: number, all: Skill[] = SKILLS, pin: string[] = []): ClassifyRound & { tier: Tier } {
  const p = pickSkill(st, wy, 'classify', Date.now(), Math.random, all, pin); return { ...p.skill.classify!(p.tier), tier: p.tier }
}
export function divisorsFor(st: States, wy: number, all: Skill[] = SKILLS, pin: string[] = []): { skill: string; divisors: number[]; tier: Tier } {
  const p = pickSkill(st, wy, 'divide', Date.now(), Math.random, all, pin); return { skill: p.skill.id, divisors: padDivisors(p.skill.divisors!), tier: p.tier }
}

/**
 * Splitter needs a real choice: a skill with fewer than 3 dividers (halving only uses 2)
 * gets the friendliest extra ones, so the child still has to check which split works.
 */
export function padDivisors(ds: number[]): number[] {
  const out = [...ds]
  for (const d of [2, 5, 10, 3, 4]) if (out.length < 3 && !out.includes(d)) out.push(d)
  return out
}

/** Progress through a year: share of its skills mastered. */
export function yearProgress(st: States, y: number, all: Skill[] = SKILLS) {
  const ys = all.filter((s) => s.year === y)
  const mastered = ys.filter((s) => st[s.id]?.mastered).length
  const partial = ys.reduce((a, s) => a + (st[s.id]?.m ?? 0), 0)
  return { total: ys.length, mastered, pct: ys.length ? partial / ys.length : 0 }
}

/** Move up a year once 70% of the current one is mastered. */
export function nextWorkingYear(st: States, wy: number, all: Skill[] = SKILLS, top = 8): YearLevel {
  const p = yearProgress(st, wy, all)
  return (wy < top && p.total && p.mastered / p.total >= 0.7 ? wy + 1 : wy) as YearLevel
}

/** Initial working year when a child is added: one year below school year, so they start winning. */
export const startingYear = (schoolYear: number) => Math.max(1, schoolYear - 1) as YearLevel

/* ---------- Word-problem scaffolding ---------- */

/** support 4 = full walkthrough, 3 = plan options shown, 2 = plan hidden until asked, 1 = answer only */
export interface WordState { support: 1 | 2 | 3 | 4; run: number; miss: number; solved: number }
export const newWordState = (): WordState => ({ support: 4, run: 0, miss: 0, solved: 0 })
export function recordWord(prev: WordState | undefined, cleanSolve: boolean): WordState {
  const s = { ...(prev ?? newWordState()) }
  if (cleanSolve) {
    s.solved++; s.run++; s.miss = 0
    if (s.run >= 3 && s.support > 1) { s.support = (s.support - 1) as WordState['support']; s.run = 0 }
  } else {
    s.miss++; s.run = 0
    if (s.miss >= 2 && s.support < 4) { s.support = (s.support + 1) as WordState['support']; s.miss = 0 }
  }
  return s
}
