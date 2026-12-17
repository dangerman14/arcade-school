import type { Skill, YearLevel } from './types'
import { Y1_4 } from './years1to4'
import { Y5_8 } from './years5to8'
import { PICTURES } from './pictures'

export * from './types'
export { wordProblem, bandFor } from './words'
export type { Band } from './words'

/** Each year's picture skills go in among its other skills (every third place), so they come up as focus skills too. */
function mix(base: Skill[], pics: Skill[]): Skill[] {
  const out: Skill[] = []
  for (const y of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const b = base.filter((s) => s.year === y), p = pics.filter((s) => s.year === y)
    b.forEach((s, i) => { out.push(s); if (i % 3 === 1 && p.length) out.push(p.shift()!) })
    out.push(...p)
  }
  return out
}
export const SKILLS: Skill[] = mix([...Y1_4, ...Y5_8], PICTURES)
export type { Pic } from './pic'
export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]))
export const skillsForYear = (y: YearLevel | number) => SKILLS.filter((s) => s.year === y)
export const YEARS: YearLevel[] = [1, 2, 3, 4, 5, 6, 7, 8]
