import type { Skill, YearLevel } from './types'
import { Y1_4 } from './years1to4'
import { Y5_8 } from './years5to8'

export * from './types'
export { wordProblem, bandFor } from './words'
export type { Band } from './words'

export const SKILLS: Skill[] = [...Y1_4, ...Y5_8]
export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]))
export const skillsForYear = (y: YearLevel | number) => SKILLS.filter((s) => s.year === y)
export const YEARS: YearLevel[] = [1, 2, 3, 4, 5, 6, 7, 8]
