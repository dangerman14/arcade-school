export type Strand = 'number' | 'algebra' | 'measurement' | 'space' | 'statistics' | 'probability' | 'grammar' | 'punctuation' | 'reading'
export type Tier = 1 | 2 | 3
export type YearLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

/** A multiple-choice style question. Every game can use this. */
import type { Pic } from './pic'

/** A fraction as [top, bottom], not simplified */
export type Frac = [number, number]

export interface Question {
  skill: string
  /** Short form shown big, e.g. "7 × 8" or "x + 5 = 12, x = ?" */
  prompt: string
  /** Correct answer as displayed, e.g. "56", "$4.50", "3/4" */
  answer: string
  /** 3 options including the answer, shuffled */
  choices: string[]
  /** Explanation shown after a miss */
  hint: string
  /** True when the answer is a plain number a keypad can type */
  numeric: boolean
  /** English: the sentence written correctly, shown as feedback in place of the prompt with the answer filled in */
  fixed?: string
  /** Why a wrong choice is wrong, by the choice: shown in lessons in place of the hint */
  why?: Record<string, string>
  /** Fraction bars that show the answer: `of` is shaded, and a bar cut into `cut` pieces is shaded to match it */
  bars?: { of: Frac; cut: number }
  /** a picture to look at: a clock, a shape, a graph… (src/curriculum/pic.ts) */
  pic?: Pic
}

/** Place-a-value-on-a-line round (Number Line Archer) */
export interface NumberLineQ {
  skill: string
  lo: number
  hi: number
  value: number
  label: string
  ticks: number
  fmt: (v: number) => string
}

/** "Eat the ones that match" round (Number Serpent) */
export interface ClassifyRound {
  skill: string
  rule: string
  item: () => { label: string; ok: boolean }
}

/** Two-step word problem with planning (coach and boss fights) */
export interface WordStep {
  planPrompt: string
  plan: string
  planWrong: string[]
  planHint: string
  calcPrompt: string
  expr: string
  answer: string
  wrong: string[]
  numeric: number
}
export interface WordProblem {
  skill: string
  text: string
  steps: WordStep[]
  final: string
  /** An English "fix the sentence" boss: plan steps ask what kind of mistake it is, not which sum */
  english?: boolean
}

export interface Skill {
  id: string
  year: YearLevel
  strand: Strand
  title: string
  /** One-line "what you'll learn" for kids */
  blurb: string
  /** Short teaching card shown before first practice */
  teach: string[]
  /** A hands-on lesson in place of the teaching card (src/learn/handson.ts) */
  hands?: 'equivalent'
  prereq?: string[]
  q: (tier: Tier) => Question
  line?: (tier: Tier) => NumberLineQ
  classify?: (tier: Tier) => ClassifyRound
  /** Divisor set for Splitter Defence */
  divisors?: number[]
  /** Written method available on grid paper */
  written?: 'add' | 'sub' | 'mul'
  /** Every question has a picture, so only lessons and the games that show pictures ask it */
  pic?: boolean
}
