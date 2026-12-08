/* Number rules for Number Garrison's towers, by year of maths. */

export interface Rule { id: string; name: string; short: string; test: (n: number) => boolean }

const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true }
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n))
const isCube = (n: number) => Math.round(Math.cbrt(n)) ** 3 === n

const mult = (k: number): Rule => ({ id: `x${k}`, name: `Multiples of ${k}`, short: `×${k}`, test: (n) => n % k === 0 })
const factor = (k: number): Rule => ({ id: `f${k}`, name: `Factors of ${k}`, short: `Fac ${k}`, test: (n) => k % n === 0 })
const EVEN: Rule = { id: 'even', name: 'Even numbers', short: 'Even', test: (n) => n % 2 === 0 }
const ODD: Rule = { id: 'odd', name: 'Odd numbers', short: 'Odd', test: (n) => n % 2 === 1 }
const PRIME: Rule = { id: 'prime', name: 'Prime numbers', short: 'Prime', test: isPrime }
const SQUARE: Rule = { id: 'square', name: 'Square numbers', short: 'Square', test: isSquare }
const CUBE: Rule = { id: 'cube', name: 'Cube numbers', short: 'Cube', test: isCube }

/** Rules a child at this year can use, and the range creature numbers come from. */
export function rulesFor(year: number): { pool: Rule[]; lo: number; hi: number } {
  if (year <= 1) return { pool: [EVEN, ODD, mult(5), mult(10)], lo: 1, hi: 30 }
  if (year === 2) return { pool: [EVEN, ODD, mult(5), mult(10)], lo: 1, hi: 100 }
  if (year === 3) return { pool: [mult(2), mult(3), mult(4), mult(5), mult(10), ODD], lo: 2, hi: 60 }
  if (year === 4) return { pool: [mult(3), mult(4), mult(6), mult(7), mult(8), mult(9), ODD], lo: 3, hi: 100 }
  if (year <= 6) return { pool: [mult(3), mult(4), mult(6), mult(7), mult(8), mult(9), PRIME, SQUARE, factor(36), factor(48)], lo: 2, hi: 100 }
  return { pool: [PRIME, SQUARE, CUBE, mult(7), mult(8), mult(9), mult(11), mult(12), factor(60), factor(72)], lo: 2, hi: 150 }
}

const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

/** A number in range that passes `rule`, preferring ones that pass none of the `others`, so tower choice matters. */
export function numberFor(rule: Rule, others: Rule[], lo: number, hi: number): number | null {
  const fits: number[] = [], only: number[] = []
  for (let n = lo; n <= hi; n++) if (rule.test(n)) { fits.push(n); if (!others.some((o) => o.test(n))) only.push(n) }
  const from = only.length && Math.random() < 0.75 ? only : fits
  return from.length ? from[R(0, from.length - 1)] : null
}

/** Three different rules for a wave, each with numbers to send. */
export function pickRules(year: number): Rule[] {
  const { pool, lo, hi } = rulesFor(year)
  for (let tries = 0; tries < 50; tries++) {
    const pick = [...pool].sort(() => Math.random() - 0.5).slice(0, 3)
    if (pick.every((r) => numberFor(r, [], lo, hi) !== null)) return pick
  }
  return pool.slice(0, 3)
}

/** The numbers for a wave: each matches at least one of the wave's rules. */
export function waveNumbers(rules: Rule[], year: number, n: number): number[] {
  const { lo, hi } = rulesFor(year)
  const out: number[] = []
  for (let i = 0; i < n; i++) {
    const r = rules[i % rules.length]
    out.push(numberFor(r, rules.filter((x) => x !== r), lo, hi)!)
  }
  return out.sort(() => Math.random() - 0.5)
}
