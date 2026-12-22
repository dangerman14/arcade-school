/*
 * NAPLAN focus: a parent picks one topic for a child, and it is in Today's plan every day.
 * The topics follow the NAPLAN tests (Numeracy, Reading, Language conventions), each a group of the app's skills.
 * Spelling and word problems are topics too: a bigger spelling step, or word problems every day.
 */
import type { Skill } from '../curriculum/types'
import type { States } from './adaptive'

export type Test = 'numeracy' | 'reading' | 'conventions'
export const TEST_NAME: Record<Test, string> = { numeracy: 'Numeracy', reading: 'Reading', conventions: 'Language conventions' }

/**
 * The plan step a topic takes: a maths topic takes the maths step; grammar, punctuation, reading and word problems
 * take the third step; spelling makes the spelling step bigger.
 */
export interface Topic { id: string; test: Test; name: string; skills: string[]; step: 'maths' | 'grammar' | 'read' | 'word' | 'spell' }

const T = (id: string, test: Test, name: string, step: Topic['step'], skills: string): Topic => ({ id, test, name, step, skills: skills.split(/\s+/).filter(Boolean) })

export const TOPICS: Topic[] = [
  T('place', 'numeracy', 'Place value and number sense', 'maths', 'y1-count y1-place y2-place y2-oddeven y3-place y4-round y6-integers y6-primes y7-integers y7-index'),
  T('addsub', 'numeracy', 'Adding and subtracting', 'maths', 'y1-bonds y1-add y1-sub y2-add y2-sub y3-add y3-sub'),
  T('multdiv', 'numeracy', 'Times tables, multiplying and dividing', 'maths', 'y1-double y1-share y2-groups y3-times y3-div y4-times y4-div y4-mult y5-mult y5-div y5-factors'),
  T('frac', 'numeracy', 'Fractions, decimals and percentages', 'maths', 'y2-frac y3-frac y4-dec y4-frac y5-dec y5-frac-add y5-frac-of y6-dec y6-frac y6-percent y7-fdp y7-ratio y8-rational y8-percent'),
  T('money', 'numeracy', 'Money', 'maths', 'y1-money y2-money y3-money y5-money'),
  T('time', 'numeracy', 'Time', 'maths', 'y1-time y2-time y3-time y4-time'),
  T('measure', 'numeracy', 'Measurement: length, scales, area and volume', 'maths', 'y2-measure y3-scales y4-area y5-area y5-perim y7-area y8-circles y8-volume y8-rates'),
  T('shape', 'numeracy', 'Shapes, angles and maps', 'maths', 'y1-shapes y2-solids y3-grid y4-sym y4-angles y4-compass y5-coords y5-protractor y6-nets y6-moves y6-angles y7-parallel'),
  T('algebra', 'numeracy', 'Patterns and algebra', 'maths', 'y2-skip y6-order y6-unknown y7-sub y7-solve y7-terms y8-index y8-expand y8-factorise y8-equations'),
  T('data', 'numeracy', 'Graphs, data and chance', 'maths', 'y2-graphs y3-graphs y3-chance y6-line y7-pie y7-stats y8-prob y8-venn'),
  T('word', 'numeracy', 'Word problems', 'word', ''),
  T('reading', 'reading', 'Reading comprehension', 'read', 'r1-find r1-feel r2-order r2-words r2-who r3-why r3-clues r3-next r4-main r4-purpose r4-sayings r5-fact r5-char r5-figure r6-theme r6-tone r6-writer'),
  T('spell', 'conventions', 'Spelling', 'spell', ''),
  T('grammar', 'conventions', 'Grammar', 'grammar', 'e1-nouns e1-verbs e1-plural e2-adj e2-past e2-conj e2-an e3-pron e3-adv e3-agree e4-prep e4-tense e4-homo e5-subconj e5-modal e5-compare e5-perfect e5-confused e6-voice e6-relative e6-tense e6-link'),
  T('punct', 'conventions', 'Punctuation', 'grammar', 'e1-caps e1-end e2-kinds e2-contr e3-poss e3-comma e4-poss e4-speech e4-front e5-comma e5-caps e6-colon e6-apos'),
]
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]))

/**
 * The topic's skill to practise today, at working year `wy`: one a parent pinned, then the weakest one started
 * that isn't going well, then the next one at this year, then an earlier one started, then the next year's first,
 * then the nearest earlier one. None when every skill of the topic up to next year is mastered or set to "not yet".
 */
export function topicSkill(st: States, wy: number, all: Skill[], topic: Topic, pin: string[] = []): Skill | undefined {
  const open = all.filter((s) => topic.skills.includes(s.id) && !st[s.id]?.mastered)
  const upTo = open.filter((s) => s.year <= wy)
  const pinned = open.find((s) => pin.includes(s.id))
  if (pinned) return pinned
  const weak = (s: Skill) => st[s.id]?.m ?? 0
  const started = upTo.filter((s) => (st[s.id]?.seen ?? 0) >= 3 && weak(s) < 0.6).sort((a, b) => weak(a) - weak(b))
  return started[0] ?? upTo.find((s) => s.year === wy) ?? upTo.filter((s) => st[s.id]?.seen).at(-1) ?? open.find((s) => s.year === wy + 1) ?? upTo.at(-1)
}

/** Why a topic has nothing to practise now: its skills start at a later year, or they are all mastered (or set to "not yet"). */
export function topicWhy(st: States, all: Skill[], topic: Topic): string {
  const later = all.filter((s) => topic.skills.includes(s.id) && !st[s.id]?.mastered)
  return later.length ? `from Year ${Math.min(...later.map((s) => s.year))}` : 'all mastered'
}
