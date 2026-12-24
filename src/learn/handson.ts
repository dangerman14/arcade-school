/*
 * Hands-on lessons: the child does something with fraction bars first, and the rule comes after. The steps are plain
 * data and the checks are pure functions; src/learn/HandsOn.tsx draws them.
 */
import type { Frac } from '../curriculum/types'

export interface Opt { t: string; /** said when it's picked and wrong */ why?: string }
export type Step =
  /** say what you think, before finding out: never marked wrong */
  | { k: 'guess'; say: string; opts: string[]; bars: Frac[] }
  /** shade a bar cut into `cut` pieces: up to `goal` pieces. `top` is a shaded bar above it. */
  | { k: 'shade'; say: string; top: Frac; cut: number; goal: number; done: string }
  /** cut every piece of `of` into 2, 3 or 4, to get `pieces` pieces */
  | { k: 'cut'; say: string; of: Frac; pieces: number; done: string }
  /** join the pieces of `of` in 2s, 3s or 4s, to get the fewest pieces: `by` at a time */
  | { k: 'join'; say: string; of: Frac; by: number; done: string }
  /** a question about what just happened, with the bars still there to look at */
  | { k: 'ask'; say: string; opts: Opt[]; answer: string; bars: Frac[]; done: string }

export const LESSONS: Record<'equivalent', Step[]> = {
  equivalent: [
    { k: 'guess', say: 'Two bars of chocolate, the same size. You can have 1/2 of one or 2/4 of the other. Which is more?', opts: ['1/2', '2/4', 'The same'], bars: [[0, 2], [0, 4]] },
    { k: 'shade', say: 'Find out! Shade the bottom bar until it is as long as 1/2.', top: [1, 2], cut: 4, goal: 2, done: '2/4 is exactly as long as 1/2. They are the same amount.' },
    { k: 'cut', say: 'Here is 2/3. Cut every piece so the bar has 6 pieces.', of: [2, 3], pieces: 6, done: '2/3 = 4/6. More pieces, but the shaded part is just as long.' },
    {
      k: 'ask', say: '2/3 turned into 4/6. What happened to the numbers?', bars: [[2, 3], [4, 6]], answer: 'Both were multiplied by 2',
      opts: [
        { t: 'Both went up by 2', why: 'The top went from 2 to 4, but the bottom went from 3 to 6. That is up by 3.' },
        { t: 'Both were multiplied by 2' },
        { t: 'Only the bottom changed', why: 'Look at the shaded pieces: there were 2, and now there are 4.' },
      ],
      done: 'Yes! Every piece was cut into 2, so there are twice as many shaded pieces and twice as many pieces.',
    },
    { k: 'shade', say: 'Sam adds 1 to the top and bottom of 2/3 and gets 3/4. Shade 3/4 to test it.', top: [2, 3], cut: 4, goal: 3, done: 'Now compare the two bars.' },
    {
      k: 'ask', say: 'Sam says 2/3 and 3/4 are equal. Is Sam right?', bars: [[2, 3], [3, 4]], answer: 'No, 3/4 is longer',
      opts: [{ t: 'Yes, they are equal', why: 'Look at where the shading stops on each bar.' }, { t: 'No, 3/4 is longer' }],
      done: "Right. Adding the same number changes the size. Multiplying doesn't.",
    },
    { k: 'join', say: 'Now go backwards. Join the pieces of 6/8 into bigger pieces, all the same size.', of: [6, 8], by: 2, done: '6/8 = 3/4. Divide the top and bottom by the same number: that is simplifying.' },
  ],
}

/** What to say about `n` shaded pieces when `goal` were wanted; null when it's right. */
export function shadeReply(n: number, cut: number, goal: number, top: Frac): string | null {
  if (n === goal) return null
  // matching the bar above: talk about length. Otherwise the child was asked for a number of pieces.
  if (goal * top[1] === top[0] * cut) return n < goal ? `${n}/${cut} is too short. Keep going.` : `${n}/${cut} is too long. Go back a bit.`
  return `That is ${n}/${cut}. Shade ${goal} of the ${cut} pieces.`
}
export function cutReply(of: Frac, by: number, pieces: number): string | null {
  const got = of[1] * by
  return got === pieces ? null : `That makes ${got} pieces. We want ${pieces}. Try another cut.`
}
/** The fraction after joining pieces `by` at a time, or null when the pieces or the shading don't fit. */
export function joined(of: Frac, by: number): Frac | null {
  return of[0] % by || of[1] % by ? null : [of[0] / by, of[1] / by]
}
export function joinReply(of: Frac, by: number): string | null {
  if (joined(of, by)) return null
  if (of[1] % by) return `${of[1]} pieces don't join in ${by}s: there are some left over.`
  return `Joined in ${by}s, the shading stops partway through a big piece. Try another size.`
}

const TOPS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']
const PARTS: Record<number, [string, string]> = { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['quarter', 'quarters'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'] }
/** Fractions in words, so the device's voice doesn't say "2 slash 3" (or read a date). */
export const spoken = (s: string) => s.replace(/(\d+)\/(\d+)/g, (_, n: string, d: string) => {
  const p = PARTS[+d]
  return p ? `${TOPS[+n] ?? n} ${+n === 1 ? p[0] : p[1]}` : `${n} over ${d}`
})
