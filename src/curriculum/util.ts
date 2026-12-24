import type { Question } from './types'

export const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]
export function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const round = (v: number, dp = 2) => Math.round(v * 10 ** dp) / 10 ** dp
/** Number formatting without float noise: 0.1+0.2 -> "0.3" */
export const num = (v: number) => String(round(v, 6))
export const money = (v: number) => '$' + round(v, 2).toFixed(2)
export const cents = (v: number) => (v < 100 ? `${v}c` : money(v / 100))
export const neg = (v: number) => (v < 0 ? `−${num(-v)}` : num(v))
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))
export const frac = (n: number, d: number) => {
  const g = gcd(n, d)
  n /= g
  d /= g
  if (d < 0) { n = -n; d = -d }
  if (d === 1) return neg(n)
  return `${n < 0 ? '−' : ''}${Math.abs(n)}/${d}`
}
export const mixed = (n: number, d: number) => {
  const g = gcd(n, d)
  n /= g
  d /= g
  if (n < d || d === 1) return frac(n, d)
  const w = Math.floor(n / d)
  return n % d ? `${w} ${n % d}/${d}` : String(w)
}
export const isPrime = (n: number) => {
  if (n < 2) return false
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return true
}

/**
 * Build a question from an answer and candidate wrong answers.
 * Wrong answers that equal the answer or repeat are dropped; numeric
 * fallbacks keep it at 3 choices. A wrong answer can say what mistake
 * leads to it (`why`), which a lesson tells the child who picks it.
 */
export function mk(
  skill: string,
  prompt: string,
  answer: number | string,
  wrong: (number | string | { v: number | string; why: string })[],
  hint: string,
  fmt: (v: number) => string = neg,
): Question {
  const A = typeof answer === 'number' ? fmt(answer) : answer
  const ws: string[] = [], why: Record<string, string> = {}
  for (const x of wrong) {
    const w = typeof x === 'object' ? x.v : x
    if (typeof w === 'number' && (!Number.isFinite(w))) continue
    // Whole-number answer: odd decimals like 13.4 are giveaway distractors.
    if (typeof w === 'number' && typeof answer === 'number' && Number.isInteger(answer) && !Number.isInteger(w)) continue
    const s = typeof w === 'number' ? fmt(w) : w
    if (s !== A && !ws.includes(s)) { ws.push(s); if (typeof x === 'object') why[s] = x.why }
  }
  let k = 1
  while (ws.length < 2 && typeof answer === 'number') {
    const s = fmt(answer + k * (k % 2 ? 1 : -1) * Math.max(1, Math.ceil(Math.abs(answer) / 10)))
    if (s !== A && !ws.includes(s)) ws.push(s)
    k++
  }
  // String answers ("16 cm²", "4/27", "8:05"): nudge the last number in the answer.
  const m = A.match(/^(.*?)(\d+)(\D*)$/)
  if (m) {
    const base = Number(m[2])
    for (const d of [1, -1, 2, -2, 10, -10, 3, 5]) {
      if (ws.length >= 2) break
      const v = base + d
      if (v < 0) continue
      const s = m[1] + String(v).padStart(m[2].length > 1 && m[2].startsWith('0') ? m[2].length : 1, '0') + m[3]
      if (s !== A && !ws.includes(s)) ws.push(s)
    }
  }
  const picked = shuffle(ws).slice(0, 2), said = picked.filter((s) => why[s])
  return {
    skill,
    prompt,
    answer: A,
    choices: shuffle([A, ...picked]),
    hint,
    numeric: typeof answer === 'number' && /^−?\d+(\.\d+)?$/.test(A),
    ...(said.length ? { why: Object.fromEntries(said.map((s) => [s, why[s]])) } : {}),
  }
}
