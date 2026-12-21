/*
 * The parent's reading report: what a child has read, and how they do on each kind of reading question.
 * The reading skills are grouped the way teachers talk about them, with a tip for reading together at home.
 */
import type { SkillState } from '../engine/adaptive'
import type { Skill } from '../curriculum/types'
import { READING } from './reading'
import { PASSAGE, type Passage, type ReadState } from './passages'

export interface Group { id: string; name: string; what: string; skills: string[]; home: string }

/** The reading skills in four kinds of question, each with something to try when reading together. */
export const GROUPS: Group[] = [
  {
    id: 'find', name: 'Finding the facts', what: 'The answer is right there in the words.', skills: ['r1-find', 'r2-order', 'r2-who'],
    home: 'After a page, ask a who, what or where question, then "Show me where it says that." Pointing to the words matters more than remembering.',
  },
  {
    id: 'infer', name: 'Working it out from clues', what: 'Adding up clues the text doesn\'t spell out: feelings, reasons, what happens next, what a character is like, the mood.', skills: ['r1-feel', 'r3-why', 'r3-clues', 'r3-next', 'r5-char', 'r6-tone'],
    home: 'Stop now and then to ask "How do you think they feel?" or "What will happen next?", and always "How do you know?" Model it yourself: "I think she\'s nervous, because she\'s biting her nails."',
  },
  {
    id: 'words', name: 'Words and language', what: 'Working out new words from the sentences around them, sayings, similes and metaphors.', skills: ['r2-words', 'r4-sayings', 'r5-figure'],
    home: 'When you meet a new word, don\'t explain it straight away. Ask "What could it mean? What helped you guess?" Point out sayings like "over the moon" and talk about what they really mean.',
  },
  {
    id: 'big', name: 'The big picture', what: 'What a whole text is mostly about, why and by whom it was written, fact or opinion, and the message.', skills: ['r4-main', 'r4-purpose', 'r5-fact', 'r6-theme', 'r6-writer'],
    home: 'At the end, ask for the whole thing in one sentence, or a new title for it. With ads, signs and news, ask "What does the writer want you to think or do?"',
  },
]

const SK: Record<string, Skill> = Object.fromEntries(READING.map((s) => [s.id, s]))

export interface SkillRow { skill: Skill; seen: number; correct: number; slow: number; m: number; tier: number; mastered: boolean }
export interface GroupRow { group: Group; skills: SkillRow[]; seen: number; correct: number; slow: number }
export interface ReadDone { passage: Passage; right: number; of: number; at: number; n: number; found?: number; finds?: number }

/** "Needs a hand" for a kind of question: enough answers, and not many right. */
export const WEAK_SEEN = 6, WEAK_RATE = 0.6

export interface ReadReport {
  groups: GroupRow[]
  /** passages read, most recent first */
  read: ReadDone[]
  /** times read, counting reading the same passage again */
  times: number
  /** best scores, added up over the passages read */
  right: number; of: number
  /** "show me where": the sentence found by the child, at the last read of each passage */
  found: number; finds: number
  /** the kind of question to work on at home, if one stands out */
  weak: GroupRow | null
}

export function readReport(states: Record<string, unknown>, read: ReadState): ReadReport {
  const groups = GROUPS.map((group) => {
    const skills = group.skills.map((id): SkillRow => {
      const s = states[id] as SkillState | undefined
      return { skill: SK[id], seen: s?.seen ?? 0, correct: s?.correct ?? 0, slow: s?.slow ?? 0, m: s?.m ?? 0, tier: s?.tier ?? 1, mastered: !!s?.mastered }
    })
    const sum = (k: 'seen' | 'correct' | 'slow') => skills.reduce((a, r) => a + r[k], 0)
    return { group, skills, seen: sum('seen'), correct: sum('correct'), slow: sum('slow') }
  })
  const done = Object.entries(read.done)
    .filter(([id]) => PASSAGE[id])
    .map(([id, d]): ReadDone => ({ passage: PASSAGE[id], ...d }))
    .sort((a, b) => b.at - a.at)
  const add = (f: (d: ReadDone) => number) => done.reduce((a, d) => a + f(d), 0)
  const rate = (g: GroupRow) => g.correct / g.seen
  const weak = groups.filter((g) => g.seen >= WEAK_SEEN && rate(g) < WEAK_RATE).sort((a, b) => rate(a) - rate(b))[0] ?? null
  return {
    groups, read: done, times: add((d) => d.n), right: add((d) => d.right), of: add((d) => d.of),
    found: add((d) => d.found ?? 0), finds: add((d) => d.finds ?? 0), weak,
  }
}
