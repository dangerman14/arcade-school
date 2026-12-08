/* Number rules for Number Garrison's towers, by year of maths. */

export interface Rule { id: string; name: string; short: string; test: (n: number) => boolean }

const isPrime = (n: number) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true }
const isSquare = (n: number) => Number.isInteger(Math.sqrt(n))
const isCube = (n: number) => Math.round(Math.cbrt(n)) ** 3 === n

const mult = (k: number): Rule => ({ id: `x${k}`, name: `Multiples of ${k}`, short: `×${k}`, test: (n) => n % k === 0 })
const factor = (k: number): Rule => ({ id: `f${k}`, name: `Factors of ${k}`, short: `Fac ${k}`, test: (n) => k % n === 0 })
const lt = (k: number): Rule => ({ id: `lt${k}`, name: `Less than ${k}`, short: `<${k}`, test: (n) => n < k })
const gt = (k: number): Rule => ({ id: `gt${k}`, name: `More than ${k}`, short: `>${k}`, test: (n) => n > k })
const ends = (d: number): Rule => ({ id: `e${d}`, name: `Ends in ${d}`, short: `Ends ${d}`, test: (n) => n % 10 === d })
const EVEN: Rule = { id: 'even', name: 'Even numbers', short: 'Even', test: (n) => n % 2 === 0 }
const ODD: Rule = { id: 'odd', name: 'Odd numbers', short: 'Odd', test: (n) => n % 2 === 1 }
const PRIME: Rule = { id: 'prime', name: 'Prime numbers', short: 'Prime', test: isPrime }
const SQUARE: Rule = { id: 'square', name: 'Square numbers', short: 'Square', test: isSquare }
const CUBE: Rule = { id: 'cube', name: 'Cube numbers', short: 'Cube', test: isCube }

/** Rules a child at this year can use, and the range creature numbers come from. */
export function rulesFor(year: number): { pool: Rule[]; lo: number; hi: number } {
  if (year <= 1) return { pool: [EVEN, ODD, mult(5), mult(10), lt(10), gt(20)], lo: 1, hi: 30 }
  if (year === 2) return { pool: [EVEN, ODD, mult(5), mult(10), lt(20), gt(50), ends(3)], lo: 1, hi: 100 }
  if (year === 3) return { pool: [mult(2), mult(3), mult(4), mult(5), mult(10), ODD], lo: 2, hi: 60 }
  if (year === 4) return { pool: [mult(3), mult(4), mult(6), mult(7), mult(8), mult(9), ODD], lo: 3, hi: 100 }
  if (year <= 6) return { pool: [mult(3), mult(4), mult(6), mult(7), mult(8), mult(9), PRIME, SQUARE, factor(36), factor(48)], lo: 2, hi: 100 }
  return { pool: [PRIME, SQUARE, CUBE, mult(7), mult(8), mult(9), mult(11), mult(12), factor(60), factor(72)], lo: 2, hi: 150 }
}

const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))

const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5)
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
const any = (xs: number[]) => (xs.length ? xs[R(0, xs.length - 1)] : null)

/** Two rules that split every number between them, like odd and even: offering both would cover everything. */
function complementary(a: Rule, b: Rule, lo: number, hi: number) {
  for (let n = lo; n <= hi; n++) if (a.test(n) === b.test(n)) return false
  return true
}

export interface Foe { n: number; hp: number }
export interface WavePlan { options: Rule[]; foes: Foe[]; towers: number; answer: Rule[] }

/** Does this set of towers stop every creature? Each tower zaps a creature once, if the number fits its rule. */
export function stops(towers: Rule[], foes: Foe[]) {
  return foes.every((f) => towers.filter((t) => t.test(f.n)).length >= f.hp)
}

/** Every choice of `k` towers (repeats allowed) from the options that stops the whole wave. */
export function solutions(options: Rule[], foes: Foe[], k: number): Rule[][] {
  const out: Rule[][] = []
  const go = (from: number, acc: Rule[]) => {
    if (acc.length === k) { if (stops(acc, foes)) out.push(acc); return }
    for (let i = from; i < options.length; i++) go(i, [...acc, options[i]])
  }
  go(0, [])
  return out
}

/**
 * A wave as a puzzle: more rule cards than towers, numbers that only the right few rules stop together,
 * and armoured creatures (hp 2) that need two different towers that both fit.
 */
export function planWave(year: number, o: { options: number; towers: number; count: number; armoured: number }): WavePlan {
  const { pool, lo, hi } = rulesFor(year), all = range(lo, hi)
  let best: WavePlan | null = null, last: WavePlan | null = null, bestN = 1e9
  for (let attempt = 0; attempt < 120; attempt++) {
    const opts: Rule[] = []
    for (const r of shuffle(pool)) if (opts.length < o.options && !opts.some((x) => complementary(x, r, lo, hi))) opts.push(r)
    const k = Math.min(o.towers, opts.length - 1)
    if (k < 1) continue
    const ans = opts.slice(0, k), foes: Foe[] = []
    // each answer rule gets a number that only it stops, so it cannot be left out
    for (const r of ans) {
      const n = any(all.filter((n) => r.test(n) && !opts.some((x) => x !== r && x.test(n))))
        ?? any(all.filter((n) => r.test(n) && !ans.some((x) => x !== r && x.test(n))))
        ?? any(all.filter((n) => r.test(n)))
      if (n !== null) foes.push({ n, hp: 1 })
    }
    const multi = all.filter((n) => ans.filter((r) => r.test(n)).length >= 2)
    for (let i = 0; i < o.armoured && multi.length; i++) foes.push({ n: any(multi)!, hp: 2 })
    while (foes.length < o.count) {
      const r = ans[R(0, ans.length - 1)], pool2 = all.filter((n) => r.test(n) && foes.filter((f) => f.n === n).length < 2)
      const n = any(pool2); if (n === null) break
      foes.push({ n, hp: 1 })
    }
    if (!stops(ans, foes)) continue
    const plan = { options: shuffle(opts), foes: shuffle(foes), towers: k, answer: ans }
    last = plan
    if (opts.some((r) => stops(Array(k).fill(r), foes))) continue // one kind of tower alone must not do it
    const sols = solutions(opts, foes, k).length
    if (sols <= 2) return plan
    if (sols < bestN) { best = plan; bestN = sols }
  }
  return best ?? last ?? { options: pool.slice(0, o.towers + 1), foes: [{ n: lo, hp: 1 }], towers: o.towers, answer: pool.slice(0, o.towers) }
}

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
