import type { Skill } from '../curriculum/types'
import { focusSkills, type Need, type States } from './adaptive'
import { topicSkill, type Topic } from './naplan'

/**
 * Today's plan: a few short steps on what the child needs most, done before free play.
 * In a "skill" step the child still picks the game: any game that can ask that kind of
 * question asks only that skill until the step is done.
 */
export type StepKind = 'maths' | 'grammar' | 'spell' | 'bridge' | 'word' | 'speed' | 'read'
export interface PlanStep {
  kind: StepKind; /** maths, grammar and speed steps: the skill */ skill?: string; title: string; target: number; n: number
  /** the NAPLAN topic a parent asked for */ focus?: boolean
}
export interface PlanState { kind: 'plan'; day: string; steps: PlanStep[]; rewarded?: boolean }
export const PLAN_KEY = 'plan'
export const PLAN_COINS = 25, PLAN_XP = 50

/** Right answers needed in a skill step, words to spell, bridges to build, word problems to solve, passages to read */
export const TARGET: Record<StepKind, number> = { maths: 10, grammar: 8, spell: 6, bridge: 2, word: 2, speed: 1, read: 1 }
/** Words to spell when spelling is the NAPLAN focus */
export const FOCUS_SPELL = 12

/**
 * The skill the child most needs: one a parent asked to practise, then an older-year gap,
 * then this year's weakest skill already started, then the next new one.
 */
export function lagging(st: States, wy: number, all: Skill[], pin: string[] = []): Skill | undefined {
  const open = (s: Skill) => !st[s.id]?.mastered
  const pinned = all.find((s) => pin.includes(s.id) && open(s))
  if (pinned) return pinned
  const weak = (s: Skill) => st[s.id]?.m ?? 0
  const gaps = all.filter((s) => s.year < wy && open(s) && (st[s.id]?.seen ?? 0) >= 4 && weak(s) < 0.5).sort((a, b) => weak(a) - weak(b))
  if (gaps.length) return gaps[0]
  const started = all.filter((s) => s.year === wy && open(s) && (st[s.id]?.seen ?? 0) >= 3).sort((a, b) => weak(a) - weak(b))
  if (started.length && weak(started[0]) < 0.6) return started[0]
  return focusSkills(st, wy, 'choice', all, pin)[0] ?? started[0]
}

export interface PlanInput {
  day: string
  /** a number that changes each day, to rotate the third step */
  dayNum: number
  st: States
  maths: { wy: number; all: Skill[]; pin: string[] }
  english: { wy: number; all: Skill[]; pin: string[] }
  /** a skill the child often runs out of time on, if any */
  slow?: Skill
  /** Bridge Builders (written methods) is open from working Year 2 */
  bridge: boolean
  /** a NAPLAN topic a parent asked for: it is in the plan every day */
  focus?: Topic
}

/**
 * Three steps: the maths skill most needed, some spelling, and one of grammar, written methods, word problems, a
 * reading passage or a speed round. A NAPLAN focus topic takes the maths step (a maths topic) or the third step
 * (reading, grammar, punctuation or word problems) every day, while it has a skill to practise; spelling makes the
 * spelling step bigger.
 */
export function makePlan(i: PlanInput): PlanState {
  const steps: PlanStep[] = [], f = i.focus
  const fm = f?.step === 'maths' ? topicSkill(i.st, i.maths.wy, i.maths.all, f, i.maths.pin) : undefined
  const m = fm ?? lagging(i.st, i.maths.wy, i.maths.all, i.maths.pin)
  if (m) steps.push({ kind: 'maths', skill: m.id, title: m.title, target: TARGET.maths, n: 0, ...(fm ? { focus: true } : {}) })
  steps.push(f?.step === 'spell' ? { kind: 'spell', title: 'Spelling', target: FOCUS_SPELL, n: 0, focus: true } : { kind: 'spell', title: 'Spelling', target: TARGET.spell, n: 0 })
  const fg = f?.step === 'grammar' ? topicSkill(i.st, i.english.wy, i.english.all, f, i.english.pin) : undefined
  if (fg) { steps.push({ kind: 'grammar', skill: fg.id, title: fg.title, target: TARGET.grammar, n: 0, focus: true }); return { kind: 'plan', day: i.day, steps } }
  if (f?.step === 'read') { steps.push({ kind: 'read', title: 'Reading', target: TARGET.read, n: 0, focus: true }); return { kind: 'plan', day: i.day, steps } }
  if (f?.step === 'word') { steps.push({ kind: 'word', title: 'Word problems', target: TARGET.word, n: 0, focus: true }); return { kind: 'plan', day: i.day, steps } }
  const third: PlanStep[] = []
  const g = lagging(i.st, i.english.wy, i.english.all, i.english.pin)
  if (g) third.push({ kind: 'grammar', skill: g.id, title: g.title, target: TARGET.grammar, n: 0 })
  if (i.bridge) third.push({ kind: 'bridge', title: 'Bridge Builders', target: TARGET.bridge, n: 0 })
  third.push({ kind: 'word', title: 'Word problems', target: TARGET.word, n: 0 })
  third.push({ kind: 'read', title: 'Reading', target: TARGET.read, n: 0 })
  if (i.slow && i.slow.id !== m?.id) third.push({ kind: 'speed', skill: i.slow.id, title: i.slow.title, target: TARGET.speed, n: 0 })
  steps.push(third[i.dayNum % third.length])
  return { kind: 'plan', day: i.day, steps }
}

export const stepDone = (s: PlanStep) => s.n >= s.target
export const planDone = (p: PlanState) => p.steps.every(stepDone)

/** Something the child did that a step may count. */
export type PlanEvent =
  | { t: 'answer'; skill: string; correct: boolean; game: string }
  | { t: 'spell' } | { t: 'word' } | { t: 'speed'; skill: string } | { t: 'read' }

/** The plan after one event: the same object when nothing changed. */
export function count(p: PlanState, e: PlanEvent): PlanState {
  let changed = false
  const steps = p.steps.map((s) => {
    if (stepDone(s)) return s
    const hit = e.t === 'answer'
      ? ((s.kind === 'maths' || s.kind === 'grammar') && s.skill === e.skill && e.correct) || (s.kind === 'bridge' && (e.game === 'bridge' || e.game === 'grid'))
      : e.t === 'speed' ? s.kind === 'speed' && s.skill === e.skill : s.kind === e.t
    if (!hit) return s
    changed = true
    return { ...s, n: s.n + 1 }
  })
  return changed ? { ...p, steps } : p
}

/** The games that show a question's picture (a clock, a shape, a graph…). The others never get picture questions. */
export const PIC_GAMES = ['brawl', 'catapult']
/** Can this game ask this skill? A skill whose every question has a picture needs a game that shows pictures. */
export const picOk = (s: Skill, game: string) => !s.pic || PIC_GAMES.includes(game)

/** The kinds of question a game asks; Bridge Builders only counts for the written-methods step. */
export const GAME_NEEDS: Record<string, Need[]> = {
  archer: ['line'], blaster: ['choice'], brawl: ['choice'], catapult: ['choice'], garrison: ['choice'], hopper: ['choice'],
  serpent: ['classify', 'choice'], crossing: ['divide', 'line', 'choice'], splitter: ['divide'], vault: ['numeric'], bridge: [],
}
/** Can this skill be asked as this kind of question? */
export function canAsk(s: Skill, need: Need): boolean {
  if (need === 'line') return !!s.line
  if (need === 'classify') return !!s.classify
  if (need === 'divide') return !!s.divisors
  if (need === 'numeric') { for (let k = 0; k < 8; k++) if (s.q(2).numeric) return true; return false }
  return true
}
/** The undone skill step a game would ask about (maths first), if it can ask it. */
export function stepFor(p: PlanState, game: string, english: boolean, skill: (id: string) => Skill | undefined): PlanStep | undefined {
  return p.steps.find((s) => {
    if (stepDone(s) || (s.kind !== 'maths' && s.kind !== 'grammar')) return false
    if (s.kind === 'grammar' && !english) return false
    const sk = s.skill ? skill(s.skill) : undefined
    return !!sk && picOk(sk, game) && (GAME_NEEDS[game] ?? ['choice']).some((n) => canAsk(sk, n))
  })
}
/** Does playing this game help with today's plan? */
export function gameCounts(p: PlanState, game: string, english: boolean, skill: (id: string) => Skill | undefined): boolean {
  if (game === 'bridge') return p.steps.some((s) => s.kind === 'bridge' && !stepDone(s))
  return !!stepFor(p, game, english, skill)
}
