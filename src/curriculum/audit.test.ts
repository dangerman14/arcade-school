import { describe, expect, it } from 'vitest'
import { SKILLS } from './index'
import { isPrime } from './util'

/* Every question must have exactly one right choice. These checks generate many questions per skill
   and look for choices that are also right: the same value written another way, two modes, a digit
   that appears twice in "the value of the 2 in 232", and so on. */

const N = 400

/** A choice as a number with its unit, or null when it isn't a plain quantity. */
function quantity(s: string): { v: number; unit: string } | null {
  let t = s.replace(/−/g, '-').replace(/^about /, '').trim()
  if (/^-?\$\d+(\.\d+)?$/.test(t)) return { v: Number(t.replace('$', '')), unit: '$' }
  if (/^\d+c$/.test(t)) return { v: Number(t.slice(0, -1)) / 100, unit: '$' }
  const m = /^(-?\d+(?:\.\d+)?(?: \d+\/\d+)?|-?\d+\/\d+)\s*([a-zA-Z²³/%°]*)$/.exec(t)
  if (!m) return null
  t = m[1]
  let v: number
  const mixed = /^(-?\d+) (\d+)\/(\d+)$/.exec(t), fr = /^(-?\d+)\/(\d+)$/.exec(t)
  if (mixed) v = Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  else if (fr) v = Number(fr[1]) / Number(fr[2])
  else v = Number(t)
  return Number.isFinite(v) ? { v, unit: m[2] } : null
}
const same = (a: number, b: number) => Math.abs(a - b) < 1e-9
const nums = (s: string) => s.split(',').map((x) => Number(x.trim().replace('−', '-')))

/** Extra checks for question shapes where a second right answer is easy to make by accident. */
function semantic(prompt: string, answer: string, choices: string[]): string | null {
  let m: RegExpExecArray | null
  if ((m = /^Value of the (\d) in (\d+)\?$/.exec(prompt))) {
    const count = [...m[2]].filter((d) => d === m![1]).length
    if (count !== 1) return `the digit ${m[1]} appears ${count} times in ${m[2]}`
    if (m[1] === '0') return 'asks for the value of a 0'
  }
  if ((m = /^Which is a factor of (\d+)\?$/.exec(prompt))) {
    const n = Number(m[1]), ok = choices.filter((c) => n % Number(c) === 0)
    if (ok.length !== 1) return `${ok.length} choices are factors of ${n}`
  }
  if (prompt === 'Which is a prime number?') {
    const ok = choices.filter((c) => isPrime(Number(c)))
    if (ok.length !== 1) return `${ok.length} choices are prime`
  }
  if ((m = /^Which number is (even|odd)\?$/.exec(prompt))) {
    const ok = choices.filter((c) => (Number(c) % 2 === 0) === (m![1] === 'even'))
    if (ok.length !== 1) return `${ok.length} choices are ${m[1]}`
  }
  if ((m = /^Mode of (.+)$/.exec(prompt))) {
    const xs = nums(m[1]), count = new Map<number, number>()
    xs.forEach((x) => count.set(x, (count.get(x) ?? 0) + 1))
    const top = Math.max(...count.values()), modes = [...count].filter(([, c]) => c === top).map(([x]) => x)
    if (modes.length !== 1) return `there are ${modes.length} modes`
    if (String(modes[0]) !== answer.replace('−', '-')) return `the mode is ${modes[0]}, not ${answer}`
  }
  if ((m = /^Median of (.+)$/.exec(prompt))) {
    const xs = nums(m[1]).sort((a, b) => a - b)
    if (xs.length % 2 === 0) return 'an even count has no single middle value'
    if (String(xs[(xs.length - 1) / 2]) !== answer) return `the median is ${xs[(xs.length - 1) / 2]}`
  }
  if ((m = /^Mean of (.+)$/.exec(prompt))) {
    const xs = nums(m[1]), mean = xs.reduce((a, b) => a + b, 0) / xs.length
    if (!same(mean, Number(answer.replace('−', '-')))) return `the mean is ${mean}`
  }
  if ((m = /^Biggest: (.+)\?$/.exec(prompt))) {
    const xs = nums(m[1]), max = Math.max(...xs)
    if (xs.filter((x) => x === max).length !== 1) return 'two values tie for biggest'
    if (!same(Number(answer), max)) return `the biggest is ${max}`
  }
  if ((m = /^Round (\d+) to the nearest (\d+)$/.exec(prompt))) {
    const r = Math.round(Number(m[1]) / Number(m[2])) * Number(m[2])
    if (String(r) !== answer) return `rounds to ${r}`
  }
  if ((m = /^(−?\d+) ([+−×]) (\d+)$/.exec(prompt))) {
    const a = Number(m[1].replace('−', '-')), b = Number(m[3])
    const v = m[2] === '+' ? a + b : m[2] === '−' ? a - b : a * b
    if (!same(v, Number(answer.replace('−', '-')))) return `${prompt} is ${v}, not ${answer}`
  }
  if ((m = /^(\d+) ÷ (\d+)$/.exec(prompt)) && !answer.includes('r')) {
    if (!same(Number(m[1]) / Number(m[2]), Number(answer))) return `${prompt} is not ${answer}`
  }
  return null
}

describe('every question has exactly one right choice', () => {
  for (const s of SKILLS) for (const t of [1, 2, 3] as const) {
    it(`${s.id} tier ${t}`, () => {
      const problems = new Set<string>()
      for (let i = 0; i < N && problems.size < 3; i++) {
        const q = s.q(t), where = `"${q.prompt}" → ${q.answer} [${q.choices.join(' / ')}]`
        if (!q.choices.includes(q.answer)) problems.add(`answer missing from choices: ${where}`)
        if (new Set(q.choices).size !== q.choices.length) problems.add(`repeated choice: ${where}`)
        if (q.choices.length < 2) problems.add(`only one choice: ${where}`)
        if (/(^|[^\d])-\d/.test(q.prompt) || /\+ -/.test(q.prompt)) problems.add(`hyphen used as a minus sign: ${where}`)
        const A = quantity(q.answer)
        if (A && !/^Simplify/.test(q.prompt)) for (const c of q.choices) {
          if (c === q.answer) continue
          const C = quantity(c)
          if (C && C.unit === A.unit && same(C.v, A.v)) problems.add(`"${c}" is also right: ${where}`)
        }
        const bad = semantic(q.prompt, q.answer, q.choices)
        if (bad) problems.add(`${bad}: ${where}`)
      }
      expect([...problems]).toEqual([])
    })
  }
})
