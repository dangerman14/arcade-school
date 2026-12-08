import type { Skill, Tier } from './types'
import { R, pick, mk, num, money, frac, mixed, neg, isPrime, gcd, round, shuffle } from './util'

const T = <V,>(t: Tier, a: V, b: V, c: V): V => (t === 1 ? a : t === 2 ? b : c)
const sgn = (v: number) => (v < 0 ? `(${neg(v)})` : neg(v))

export const Y5_8: Skill[] = [
  /* ---------------- YEAR 5 ---------------- */
  {
    id: 'y5-mult', year: 5, strand: 'number', title: 'Multiplying bigger numbers',
    blurb: '3-digit × 1-digit and 2-digit × 2-digit.',
    teach: ['Split into parts: 47 × 36 = 47 × 30 + 47 × 6.', 'Use the grid paper method for big ones.'],
    prereq: ['y4-mult'], written: 'mul',
    q: (t) => {
      const a = t === 1 ? R(102, 499) : R(13, 59), b = t === 1 ? R(3, 9) : R(T(t, 3, 12, 21), T(t, 9, 19, 49))
      return mk('y5-mult', `${a} × ${b}`, a * b, [a * b + 10, a * b - a, a * b + b * 10], `Split it: ${b > 9 ? `${a} × ${Math.floor(b / 10) * 10} + ${a} × ${b % 10}` : `${Math.floor(a / 100) * 100} × ${b} + ${a % 100} × ${b}`}.`)
    },
  },
  {
    id: 'y5-div', year: 5, strand: 'number', title: 'Dividing bigger numbers',
    blurb: '3-digit ÷ 1-digit, with remainders.',
    teach: ['Short division ("bus stop"): divide each digit from the left, carrying remainders.', '745 ÷ 6: 7 ÷ 6 = 1 r 1, 14 ÷ 6 = 2 r 2, 25 ÷ 6 = 4 r 1 → 124 r 1.'],
    prereq: ['y4-div'],
    q: (t) => {
      const d = R(3, 9), qu = R(T(t, 12, 21, 102), T(t, 30, 99, 199)), r = t === 1 ? 0 : R(1, d - 1), n = d * qu + r
      return r === 0 ? mk('y5-div', `${n} ÷ ${d}`, qu, [qu + 1, qu - 10, qu + 10], `${qu} × ${d} = ${n}.`)
        : mk('y5-div', `${n} ÷ ${d}`, `${qu} r ${r}`, [`${qu + 1} r ${r}`, `${qu} r ${r + 1 < d ? r + 1 : r - 1 || d - 1}`, `${qu - 1} r ${r}`], `${qu} × ${d} = ${qu * d}, remainder ${r}.`)
    },
    divisors: [3, 4, 6, 7, 8, 9],
  },
  {
    id: 'y5-factors', year: 5, strand: 'number', title: 'Factors and multiples',
    blurb: 'Numbers that divide exactly, and times-table answers.',
    teach: ['Factors of 12: 1, 2, 3, 4, 6, 12 (they divide 12 exactly).', 'Multiples of 4: 4, 8, 12, 16… (the 4 times table).'],
    prereq: ['y4-times'],
    q: (t) => {
      const n = pick(T(t, [12, 16, 20], [18, 24, 30, 36], [42, 48, 60, 72]) as number[])
      const fs = Array.from({ length: n }, (_, i) => i + 1).filter((i) => n % i === 0 && i > 1 && i < n)
      const f = pick(fs); let w1: number; do { w1 = R(2, n - 1) } while (n % w1 === 0)
      let w2: number; do { w2 = R(2, n - 1) } while (n % w2 === 0 || w2 === w1)
      return mk('y5-factors', `Which is a factor of ${n}?`, String(f), [String(w1), String(w2)], `${n} ÷ ${f} = ${n / f} exactly, so ${f} is a factor.`)
    },
    classify: (t) => {
      if (Math.random() < 0.5) { const n = pick(T(t, [12, 18, 20], [24, 30, 36], [48, 60, 72]) as number[]); return { skill: 'y5-factors', rule: `Eat FACTORS of ${n}`, item: () => { const ok = Math.random() < 0.5; let v; do { v = R(1, Math.min(n, 30)) } while ((n % v === 0) !== ok); return { label: String(v), ok } } } }
      const n = pick([6, 7, 8, 9, 11, 12]); return { skill: 'y5-factors', rule: `Eat MULTIPLES of ${n}`, item: () => { const ok = Math.random() < 0.45; let v; do { v = R(n, n * 12) } while ((v % n === 0) !== ok); return { label: String(v), ok } } }
    },
    divisors: [3, 4, 6, 7, 8, 9],
  },
  {
    id: 'y5-dec', year: 5, strand: 'number', title: 'Adding and subtracting decimals',
    blurb: 'Decimals to 2 places.',
    teach: ['Line up the decimal points.', '2.5 + 1.75 = 2.50 + 1.75 = 4.25.'],
    prereq: ['y4-dec'],
    q: (t) => {
      const dp = T(t, 1, 2, 2), s = 10 ** dp, a = R(11, 99) / (t === 3 ? 10 : s) , b = R(11, 99) / s
      const sub = Math.random() < 0.5 && a > b
      const ans = round(sub ? a - b : a + b, 2)
      return mk('y5-dec', `${num(a)} ${sub ? '−' : '+'} ${num(b)}`, ans, [round(ans + 0.1, 2), round(ans - 0.01, 2), round(ans + 1, 2)], 'Line up the decimal points first.')
    },
    line: (t) => { const hi = T(t, 1, 2, 10); const v = round(R(1, hi * 10 - 1) / 10 + (t === 1 ? R(0, 9) / 100 : 0), 2); return { skill: 'y5-dec', lo: 0, hi, value: v, label: num(v), ticks: T(t, 4, 2, 0), fmt: (x) => num(round(x, 2)) } },
  },
  {
    id: 'y5-frac-add', year: 5, strand: 'number', title: 'Adding fractions',
    blurb: 'Add and subtract with the same bottom number.',
    teach: ['Same denominator: add the tops, keep the bottom. 2/7 + 3/7 = 5/7.', 'Answers over 1 can be a mixed number: 5/4 = 1 1/4.'],
    prereq: ['y4-frac'],
    q: (t) => {
      const d = pick([5, 6, 7, 8, 9, 10, 12]), a = R(1, d - 1), b = R(1, T(t, d - a, d - 1, d - 1)), sub = t !== 1 && Math.random() < 0.4 && a > b
      const n = sub ? a - b : a + b
      const show = (k: number) => (t === 3 ? mixed(k, d) : frac(k, d))
      return mk('y5-frac-add', `${a}/${d} ${sub ? '−' : '+'} ${b}/${d}`, show(n), [`${n}/${d * 2}`, show(n + 1), show(Math.abs(n - 1) || n + 2)], 'Keep the denominator. Add or take away the numerators.')
    },
  },
  {
    id: 'y5-frac-of', year: 5, strand: 'number', title: 'Fractions of amounts',
    blurb: 'Find 3/4 of 20 and more.',
    teach: ['3/4 of 20: find 1/4 first (20 ÷ 4 = 5), then times by 3 = 15.'],
    prereq: ['y3-frac'],
    q: (t) => { const d = pick([3, 4, 5, 6, 8, 10]), n = R(2, d - 1), k = R(2, T(t, 6, 10, 15)), tot = d * k; return mk('y5-frac-of', `${frac(n, d)} of ${tot}`, n * k, [k, tot - n * k, n * k + k], `1/${d} of ${tot} is ${k}. Times by ${n}.`) },
    line: () => { const d = pick([3, 4, 5, 8]), n = R(1, 2 * d - 1); return { skill: 'y5-frac-of', lo: 0, hi: 2, value: n / d, label: mixed(n, d), ticks: pick([2, 4, 0]), fmt: (x) => num(round(x, 2)) } },
  },
  {
    id: 'y5-money', year: 5, strand: 'measurement', title: 'Money and budgets',
    blurb: 'Multiply prices and work out change.',
    teach: ['4 × $2.35: 4 × $2 = $8, 4 × 35c = $1.40, total $9.40.'],
    prereq: ['y3-money'],
    q: (t) => { const p = R(T(t, 2, 11, 21), T(t, 9, 39, 99)) * 5 / 100 + R(1, 4), n = R(2, T(t, 4, 6, 9)), tot = p * n; return t === 3 && tot < 50 ? mk('y5-money', `${n} × ${money(p)}, paid with $50. Change?`, money(50 - tot), [money(50 - tot + 1), money(50 - p * (n - 1)), money(tot)], `Cost: ${money(tot)}. Then $50 − ${money(tot)}.`) : mk('y5-money', `${n} × ${money(p)}`, money(tot), [money(tot + 1), money(tot - p), money(tot + 0.5)], `${n} × ${money(Math.floor(p))} + ${n} × ${money(p - Math.floor(p))}.`) },
  },
  {
    id: 'y5-area', year: 5, strand: 'measurement', title: 'Area and units',
    blurb: 'Area of rectangles and converting units.',
    teach: ['1 m = 100 cm, 1 km = 1000 m, 1 kg = 1000 g.', 'Area of a rectangle = length × width.'],
    prereq: ['y4-area'],
    q: (t) => {
      if (t !== 3) { const l = R(5, T(t, 12, 25, 25)), w = R(3, 12); return mk('y5-area', `Area: ${l} m × ${w} m`, `${l * w} m²`, [`${2 * (l + w)} m²`, `${l * w + w} m²`, `${l + w} m²`], `${l} × ${w}.`) }
      const [u, f, v] = pick([['m', 100, 'cm'], ['km', 1000, 'm'], ['kg', 1000, 'g'], ['L', 1000, 'mL']] as const); const x = R(2, 95) / 10
      return mk('y5-area', `${num(x)} ${u} = ? ${v}`, `${num(x * f)} ${v}`, [`${num(x * f / 10)} ${v}`, `${num(x * f * 10)} ${v}`, `${num(x + f)} ${v}`], `1 ${u} = ${f} ${v}, so multiply by ${f}.`)
    },
  },
  /* ---------------- YEAR 6 ---------------- */
  {
    id: 'y6-integers', year: 6, strand: 'number', title: 'Negative numbers',
    blurb: 'Numbers below zero.',
    teach: ['On a number line, numbers get smaller to the left of 0.', '−3 + 5 = 2: start at −3 and move 5 to the right.'],
    prereq: ['y4-round'],
    q: (t) => {
      const a = R(-10, T(t, 2, 6, 10)), b = R(1, T(t, 8, 12, 15)), sub = Math.random() < 0.5
      const ans = sub ? a - b : a + b
      return mk('y6-integers', `${neg(a)} ${sub ? '−' : '+'} ${b}`, ans, [-ans, ans + 2, sub ? a + b : a - b], `Start at ${neg(a)} and move ${b} ${sub ? 'left' : 'right'}.`)
    },
    line: (t) => { const lo = -10, hi = 10; const v = R(-9, 9) || -5; return { skill: 'y6-integers', lo, hi, value: v, label: neg(v), ticks: T(t, 4, 2, 0), fmt: (x) => neg(Math.round(x)) } },
    classify: () => ({ skill: 'y6-integers', rule: 'Eat numbers LESS than 0', item: () => { const v = R(-20, 20) || 3; return { label: neg(v), ok: v < 0 } } }),
  },
  {
    id: 'y6-primes', year: 6, strand: 'number', title: 'Primes, squares and cubes',
    blurb: 'Special kinds of numbers.',
    teach: ['A prime has exactly 2 factors: 1 and itself (2, 3, 5, 7, 11…).', '5² = 5 × 5 = 25. 2³ = 2 × 2 × 2 = 8.'],
    prereq: ['y5-factors'],
    q: (t) => {
      if (t === 1) { const n = R(2, 12); return mk('y6-primes', `${n}²`, n * n, [n * 2, n * n + n, (n + 1) * (n + 1)], `${n}² means ${n} × ${n}.`) }
      if (t === 3) { const n = R(2, 5); return mk('y6-primes', `${n}³`, n ** 3, [n * 3, n * n, n ** 3 + n], `${n}³ = ${n} × ${n} × ${n}.`) }
      let p: number; do { p = R(2, 60) } while (!isPrime(p))
      const comp = () => { let c: number; do { c = R(4, 60) } while (isPrime(c) || c % 2 === 0 && c > 30); return c }
      return mk('y6-primes', 'Which is a prime number?', String(p), Array.from({ length: 6 }, () => String(comp())), `${p} can only be divided by 1 and ${p}.`)
    },
    classify: () => ({ skill: 'y6-primes', rule: 'Eat PRIME numbers', item: () => { const ok = Math.random() < 0.45; let v; do { v = R(2, 60) } while (isPrime(v) !== ok); return { label: String(v), ok } } }),
  },
  {
    id: 'y6-order', year: 6, strand: 'algebra', title: 'Order of operations',
    blurb: 'Brackets first, then × and ÷, then + and −.',
    teach: ['Brackets first, then × and ÷, then + and −.', '3 + 4 × 2 = 3 + 8 = 11 (not 14).'],
    prereq: ['y4-times'],
    q: (t) => {
      const a = R(2, 9), b = R(2, 9), c = R(2, 9)
      if (t === 1) return mk('y6-order', `${a} + ${b} × ${c}`, a + b * c, [(a + b) * c, a * b + c, a + b + c], `× first: ${b} × ${c} = ${b * c}, then add ${a}.`)
      if (t === 2) return mk('y6-order', `(${a} + ${b}) × ${c}`, (a + b) * c, [a + b * c, a * b + c, a + b + c], `Brackets first: ${a + b}, then × ${c}.`)
      const d = R(2, 5); return mk('y6-order', `${a * d} ÷ ${d} + ${b} × ${c}`, a + b * c, [(a * d) / (d + b) * c, a + b + c, a * c + b * c], `Do ${a * d} ÷ ${d} and ${b} × ${c} first, then add.`)
    },
  },
  {
    id: 'y6-dec', year: 6, strand: 'number', title: 'Multiplying decimals',
    blurb: '× and ÷ by 10, 100, 1000, and decimals × whole numbers.',
    teach: ['× 10 moves every digit one place left: 3.45 × 10 = 34.5.', '0.6 × 4: 6 × 4 = 24, one decimal place → 2.4.'],
    prereq: ['y5-dec'],
    q: (t) => {
      if (t !== 3) { const x = R(101, 999) / 100, f = pick([10, 100, 1000]), div = t === 2 && Math.random() < 0.5; const ans = div ? x / f : x * f; return mk('y6-dec', `${num(x)} ${div ? '÷' : '×'} ${f}`, round(ans, 5), [round(div ? x * f : x / f, 5), round(ans * 10, 5), round(ans / 10, 5)], `${div ? '÷' : '×'} ${f}: move the digits ${Math.log10(f)} place${f > 10 ? 's' : ''} ${div ? 'right' : 'left'}.`) }
      const a = R(2, 9) / 10, b = R(3, 9); return mk('y6-dec', `${num(a)} × ${b}`, round(a * b, 2), [round(a * b * 10, 2), round(a * b / 10, 2), round(a + b, 2)], `${a * 10} × ${b} = ${a * 10 * b}, then one decimal place.`)
    },
  },
  {
    id: 'y6-frac', year: 6, strand: 'number', title: 'Fraction operations',
    blurb: 'Different denominators, and fractions × whole numbers.',
    teach: ['1/2 + 1/4: make the bottoms match: 2/4 + 1/4 = 3/4.', '2/3 × 6 = 12/3 = 4.'],
    prereq: ['y5-frac-add'],
    q: (t) => {
      if (t === 3) { const d = pick([3, 4, 5]), n = R(1, d - 1), w = d * R(1, 4); return mk('y6-frac', `${n}/${d} × ${w}`, n * w / d, [n * w, w / d, n + w], `${n} × ${w} = ${n * w}, then ÷ ${d}.`) }
      const d = pick([2, 3, 4, 5]), k = pick([2, 3]), D = d * k, a = R(1, d - 1), b = R(1, D - 1)
      const n = a * k + b
      return mk('y6-frac', `${a}/${d} + ${b}/${D}`, mixed(n, D), [frac(a + b, d + D), frac(a + b, D), mixed(n + 1, D)], `Change ${a}/${d} to ${a * k}/${D}, then add the tops.`)
    },
  },
  {
    id: 'y6-percent', year: 6, strand: 'number', title: 'Percentages',
    blurb: 'Find 10%, 25%, 50% and more of an amount.',
    teach: ['Percent means "out of 100". 50% = half, 25% = a quarter, 10% = divide by 10.', '30% of 80: 10% is 8, so 30% is 24.'],
    prereq: ['y5-frac-of'],
    q: (t) => {
      const p = pick(T(t, [50, 10, 25], [20, 30, 75, 5], [15, 35, 40, 60]) as number[]), base = pick([20, 40, 60, 80, 120, 200, 360]) * (p === 15 || p === 35 || p === 5 ? 2 : 1)
      const ans = base * p / 100
      return mk('y6-percent', `${p}% of ${base}`, ans, [base / 10 * (p / 5), base - ans, ans + base / 10], `10% of ${base} is ${base / 10}. Build ${p}% from that.`)
    },
    line: () => { const v = R(1, 19) * 5; return { skill: 'y6-percent', lo: 0, hi: 100, value: v, label: `${v}%`, ticks: pick([4, 2, 0]), fmt: (x) => `${Math.round(x)}%` } },
  },
  {
    id: 'y6-angles', year: 6, strand: 'space', title: 'Angles',
    blurb: 'Missing angles on a line and around a point.',
    teach: ['Angles on a straight line add to 180°.', 'Angles around a point add to 360°. A right angle is 90°.'],
    q: (t) => {
      const total = T(t, 90, 180, 360), a = R(10, total - 20) - (R(10, total - 20) % 5), b = t === 3 ? R(20, Math.max(25, total - a - 20)) : 0
      const ans = total - a - b
      return mk('y6-angles', `${t === 1 ? 'Right angle' : t === 2 ? 'Straight line' : 'Around a point'}: ${a}°${b ? ` + ${b}°` : ''} + ? = ${total}°`, `${ans}°`, [`${ans + 10}°`, `${180 - a}°`, `${360 - a}°`], `${total} − ${a}${b ? ` − ${b}` : ''} = ${ans}.`)
    },
  },
  {
    id: 'y6-unknown', year: 6, strand: 'algebra', title: 'Find the missing number',
    blurb: 'Solve equations like ? + 7 = 15.',
    teach: ['? + 7 = 15: what plus 7 makes 15? Do the opposite: 15 − 7 = 8.', '? × 4 = 28: divide: 28 ÷ 4 = 7.'],
    prereq: ['y4-times'],
    q: (t) => {
      const x = R(2, 12), a = R(2, T(t, 20, 9, 9))
      const k = pick(T(t, ['+', '−'], ['×', '÷'], ['two'] as any) as string[])
      if (k === '+') return mk('y6-unknown', `? + ${a} = ${x + a}`, x, [x + a + a, a, x + 1], `${x + a} − ${a} = ${x}.`)
      if (k === '−') return mk('y6-unknown', `? − ${a} = ${x}`, x + a, [x, x - a, x + a + 1], `${x} + ${a} = ${x + a}.`)
      if (k === '×') return mk('y6-unknown', `? × ${a} = ${x * a}`, x, [x * a - a, x + 1, a], `${x * a} ÷ ${a} = ${x}.`)
      if (k === '÷') return mk('y6-unknown', `? ÷ ${a} = ${x}`, x * a, [x, x + a, x * a + a], `${x} × ${a} = ${x * a}.`)
      const b = R(1, 9); return mk('y6-unknown', `${a} × ? + ${b} = ${a * x + b}`, x, [x + 1, (a * x + b) / a, a * x], `Take away ${b}: ${a * x}. Then ÷ ${a}.`)
    },
  },
  /* ---------------- YEAR 7 ---------------- */
  {
    id: 'y7-integers', year: 7, strand: 'number', title: 'Integer operations',
    blurb: 'Add, subtract, multiply and divide negatives.',
    teach: ['Subtracting a negative is adding: 5 − (−3) = 8.', 'Negative × negative = positive. Negative × positive = negative.'],
    prereq: ['y6-integers'],
    q: (t) => {
      const a = (R(1, 12)) * (Math.random() < 0.5 ? -1 : 1), b = -R(2, 12)
      if (t === 1) return mk('y7-integers', `${neg(a)} + ${sgn(b)}`, a + b, [a - b, -(a + b), a + b + 2], 'Adding a negative is the same as subtracting.')
      if (t === 2) return mk('y7-integers', `${neg(a)} − ${sgn(b)}`, a - b, [a + b, b - a, a - b - 2], 'Subtracting a negative is the same as adding.')
      return Math.random() < 0.5 ? mk('y7-integers', `${neg(a)} × ${sgn(b)}`, a * b, [-(a * b), a + b, a * b + a], 'Same signs → positive, different signs → negative.')
        : mk('y7-integers', `${neg(a * b)} ÷ ${sgn(b)}`, a, [-a, a * b - b, b], 'Same signs → positive, different signs → negative.')
    },
    line: () => { const v = R(-20, 20); return { skill: 'y7-integers', lo: -20, hi: 20, value: v, label: neg(v), ticks: pick([4, 2, 0]), fmt: (x) => neg(Math.round(x)) } },
  },
  {
    id: 'y7-index', year: 7, strand: 'number', title: 'Powers and square roots',
    blurb: 'Index notation and square roots.',
    teach: ['2⁵ = 2 × 2 × 2 × 2 × 2 = 32.', '√49 = 7, because 7 × 7 = 49.'],
    prereq: ['y6-primes'],
    q: (t) => {
      if (t === 1) { const n = R(2, 15); return mk('y7-index', `√${n * n}`, n, [n * 2, n + 1, n * n / 2], `${n} × ${n} = ${n * n}.`) }
      const b = pick([2, 3, 4, 5, 10]), e = R(2, T(t, 3, 4, 6)), v = b ** e
      return mk('y7-index', `${b}^${e}`, v, [b * e, b ** (e - 1), v + b], `${b} multiplied by itself ${e} times.`)
    },
    classify: () => ({ skill: 'y7-index', rule: 'Eat SQUARE numbers', item: () => { const ok = Math.random() < 0.45; let v; do { v = R(2, 150) } while ((Math.sqrt(v) % 1 === 0) !== ok); return { label: String(v), ok } } }),
  },
  {
    id: 'y7-fdp', year: 7, strand: 'number', title: 'Fractions, decimals, percentages',
    blurb: 'Convert between the three.',
    teach: ['3/4 = 0.75 = 75%.', 'To turn a decimal into a percentage, × 100: 0.4 = 40%.'],
    prereq: ['y6-percent', 'y4-dec'],
    q: () => {
      const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [1, 10], [7, 10], [1, 20], [3, 20], [1, 8], [3, 8]])
      const dec = n / d, pc = dec * 100, form = R(0, 2)
      if (form === 0) return mk('y7-fdp', `${n}/${d} as a decimal`, num(dec), [num(n / 10), num(d / 100), num(dec * 10)], `${n} ÷ ${d} = ${num(dec)}.`)
      if (form === 1) return mk('y7-fdp', `${num(dec)} as a percentage`, `${num(pc)}%`, [`${num(dec)}%`, `${num(pc / 10)}%`, `${num(pc * 10)}%`], 'Multiply by 100.')
      return mk('y7-fdp', `${num(pc)}% as a fraction`, frac(n, d), [frac(Math.round(pc), 10), `${num(pc)}/10`, frac(d, n * 10)], `${num(pc)}/100, then simplify.`)
    },
    classify: () => { const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5]]); const eq = [frac(n, d), num(n / d), `${num(n / d * 100)}%`, `${n * 2}/${d * 2}`, `${n * 3}/${d * 3}`]; return { skill: 'y7-fdp', rule: `Eat everything EQUAL to ${frac(n, d)}`, item: () => { const ok = Math.random() < 0.45; if (ok) return { label: pick(eq), ok }; const w = pick([num(n / d + 0.1), `${num(n / d * 10)}%`, frac(n + 1, d + 1), num(d / 10)]); return { label: w, ok: false } } } },
    line: () => { const [n, d] = pick([[1, 4], [3, 4], [2, 5], [3, 5], [1, 8], [7, 10], [3, 10]]); const f = pick(['f', 'd', 'p']); return { skill: 'y7-fdp', lo: 0, hi: 1, value: n / d, label: f === 'f' ? frac(n, d) : f === 'd' ? num(n / d) : `${num(n / d * 100)}%`, ticks: pick([2, 0]), fmt: (x) => num(round(x, 2)) } },
  },
  {
    id: 'y7-ratio', year: 7, strand: 'number', title: 'Ratios',
    blurb: 'Simplify ratios and share in a ratio.',
    teach: ['12:8 simplifies to 3:2 (divide both by 4).', 'Share $30 in the ratio 2:3: 5 parts, each part $6, so $12 and $18.'],
    prereq: ['y5-factors'],
    q: (t) => {
      const a = R(1, 5), b = R(1, 6), k = R(2, 6)
      if (a === b) return mk('y7-ratio', `Simplify ${a * k}:${b * k}`, '1:1', [`${a}:${b + 1}`, `${k}:${k + 1}`], 'Both sides are the same.')
      if (t === 1) { const g = gcd(a, b); return mk('y7-ratio', `Simplify ${a * k}:${b * k}`, `${a / g}:${b / g}`, [`${a * k / 2}:${b * k / 2}`, `${b / g}:${a / g}`, `${a + 1}:${b}`], `Divide both by ${k * g}.`) }
      const tot = (a + b) * k
      return mk('y7-ratio', `Share ${tot} in the ratio ${a}:${b}. Larger share?`, Math.max(a, b) * k, [Math.min(a, b) * k, tot / 2, Math.max(a, b) * (k + 1)], `${a + b} parts. Each part is ${k}.`)
    },
  },
  {
    id: 'y7-sub', year: 7, strand: 'algebra', title: 'Substitution',
    blurb: 'Put numbers into algebra expressions.',
    teach: ['If x = 4, then 3x + 2 = 3 × 4 + 2 = 14.', '3x means 3 × x.'],
    prereq: ['y6-order'],
    q: (t) => {
      const x = R(T(t, 1, 2, -5), T(t, 9, 9, 9)) || 2, a = R(2, 9), b = R(1, 12)
      if (t === 3) return mk('y7-sub', `x = ${neg(x)}: x² + ${b}`, x * x + b, [-(x * x) + b, 2 * x + b, x + b], `x² = ${neg(x)} × ${neg(x)} = ${x * x}.`)
      return mk('y7-sub', `x = ${neg(x)}: ${a}x ${t === 2 ? '−' : '+'} ${b}`, t === 2 ? a * x - b : a * x + b, [a + x + b, Number(`${a}${Math.abs(x)}`) + b, a * (x + b)], `${a}x means ${a} × ${neg(x)} = ${a * x}.`)
    },
  },
  {
    id: 'y7-solve', year: 7, strand: 'algebra', title: 'Solving equations',
    blurb: 'Find x in one- and two-step equations.',
    teach: ['Do the same thing to both sides.', '3x + 5 = 20 → 3x = 15 → x = 5.'],
    prereq: ['y6-unknown'],
    q: (t) => {
      const x = R(T(t, 1, 2, -6), 12) || 3, a = R(2, 9), b = R(1, 15)
      if (t === 1) return mk('y7-solve', `x + ${b} = ${x + b}. x = ?`, x, [x + 2 * b, b, x - 1], `Take ${b} from both sides.`)
      return mk('y7-solve', `${a}x ${t === 3 ? '−' : '+'} ${b} = ${neg(t === 3 ? a * x - b : a * x + b)}. x = ?`, x, [x + 1, (t === 3 ? a * x - b : a * x + b) / a, a * x], t === 3 ? `Add ${b} to both sides, then ÷ ${a}.` : `Take ${b} from both sides, then ÷ ${a}.`)
    },
  },
  {
    id: 'y7-terms', year: 7, strand: 'algebra', title: 'Collecting like terms',
    blurb: 'Simplify algebra expressions.',
    teach: ['3x + 5x = 8x (like terms).', '4a + 3b + 2a = 6a + 3b (you cannot add a and b).'],
    prereq: ['y7-sub'],
    q: (t) => {
      const a = R(2, 9), b = R(1, 9), c = R(1, 9)
      if (t === 1) return mk('y7-terms', `${a}x + ${b}x`, `${a + b}x`, [`${a * b}x`, `${a + b}x²`, `${a}x${b}`], 'Add the numbers in front of x.')
      if (t === 2) return mk('y7-terms', `${a}a + ${b}b + ${c}a`, `${a + c}a + ${b}b`, [`${a + b + c}ab`, `${a + b}a + ${c}b`, `${a + c}b + ${b}a`], 'Only add terms with the same letter.')
      return mk('y7-terms', `${a}x × ${b}y`, `${a * b}xy`, [`${a + b}xy`, `${a * b}x + y`, `${a}${b}xy`], 'Multiply the numbers, then put the letters together.')
    },
  },
  {
    id: 'y7-area', year: 7, strand: 'measurement', title: 'Area of triangles and more',
    blurb: 'Triangles, parallelograms and composite shapes.',
    teach: ['Triangle area = ½ × base × height.', 'Parallelogram area = base × perpendicular height.'],
    prereq: ['y5-area'],
    q: (t) => {
      const b = R(2, 12) * 2, h = R(3, 12)
      if (t === 2) return mk('y7-area', `Parallelogram: base ${b} cm, height ${h} cm`, `${b * h} cm²`, [`${b * h / 2} cm²`, `${2 * (b + h)} cm²`, `${b + h} cm²`], 'Base × height.')
      return mk('y7-area', `Triangle: base ${b} cm, height ${h} cm`, `${b * h / 2} cm²`, [`${b * h} cm²`, `${b + h} cm²`, `${b * h / 2 + h} cm²`], `½ × ${b} × ${h}.`)
    },
  },
  {
    id: 'y7-stats', year: 7, strand: 'statistics', title: 'Mean, median, mode',
    blurb: 'Averages of a set of data.',
    teach: ['Mean: add them all, divide by how many.', 'Median: the middle value when in order. Mode: the most common.'],
    prereq: ['y4-div'],
    q: (t) => {
      const n = pick([3, 4, 5]), m = R(4, 15), xs = Array.from({ length: n }, () => m + R(-3, 3))
      const s = xs.reduce((a, b) => a + b, 0), diff = n * m - s; xs[0] += diff
      const kind = T(t, 0, 1, 2)
      if (kind === 0) return mk('y7-stats', `Mean of ${xs.map(neg).join(', ')}`, m, [m + 1, Math.max(...xs), s], `Total ${n * m} ÷ ${n} = ${m}.`)
      const ys = Array.from({ length: 5 }, () => R(1, 20)); const sorted = [...ys].sort((a, b) => a - b)
      if (kind === 1) return mk('y7-stats', `Median of ${ys.join(', ')}`, sorted[2], [ys[2], sorted[1], sorted[3]], `In order: ${sorted.join(', ')}. The middle is ${sorted[2]}.`)
      // exactly one mode: it appears twice, everything else once
      const mo = R(1, 9), others = new Set<number>()
      while (others.size < 3) { const v = R(1, 25); if (v !== mo) others.add(v) }
      const zs = shuffle([mo, mo, ...others])
      return mk('y7-stats', `Mode of ${zs.join(', ')}`, mo, [zs.find((z) => z !== mo)!, Math.max(...zs), 2], 'The mode is the value that appears most often.')
    },
  },
  /* ---------------- YEAR 8 ---------------- */
  {
    id: 'y8-index', year: 8, strand: 'algebra', title: 'Index laws',
    blurb: 'Multiply and divide powers.',
    teach: ['Multiplying: add the powers. a³ × a⁴ = a⁷.', 'Dividing: subtract the powers. a⁶ ÷ a² = a⁴. Power of a power: multiply.'],
    prereq: ['y7-index'],
    q: (t) => {
      const m = R(2, 7), n = R(2, 6)
      if (t === 1) return mk('y8-index', `a^${m} × a^${n}`, `a^${m + n}`, [`a^${m * n}`, `2a^${m + n}`, `a^${Math.abs(m - n)}`], 'Same base: add the powers.')
      if (t === 2) return mk('y8-index', `a^${m + n} ÷ a^${n}`, `a^${m}`, [`a^${m + 2 * n}`, `a^${Math.round((m + n) / n)}`, `${m}a`], 'Same base: subtract the powers.')
      return mk('y8-index', `(a^${m})^${n}`, `a^${m * n}`, [`a^${m + n}`, `${n}a^${m}`, `a^${m * n + 1}`], 'Power of a power: multiply.')
    },
  },
  {
    id: 'y8-rational', year: 8, strand: 'number', title: 'Fraction operations',
    blurb: 'Multiply and divide fractions, including negatives.',
    teach: ['Multiply: tops × tops, bottoms × bottoms.', 'Divide: flip the second fraction and multiply. 2/3 ÷ 4/5 = 2/3 × 5/4.'],
    prereq: ['y6-frac'],
    q: (t) => {
      const a = R(1, 5), b = R(a + 1, 9), c = R(1, 5), d = R(c + 1, 9)
      if (t === 1) return mk('y8-rational', `${a}/${b} × ${c}/${d}`, frac(a * c, b * d), [frac(a + c, b + d), frac(a * d, b * c), frac(a * c, b + d)], 'Multiply tops, multiply bottoms, then simplify.')
      if (t === 2) return mk('y8-rational', `${a}/${b} ÷ ${c}/${d}`, frac(a * d, b * c), [frac(a * c, b * d), frac(b * c, a * d), frac(a + d, b + c)], `Flip ${c}/${d} to ${d}/${c} and multiply.`)
      return mk('y8-rational', `−${a}/${b} × ${c}/${d}`, frac(-a * c, b * d), [frac(a * c, b * d), frac(-(a + c), b + d), frac(-a * d, b * c)], 'Different signs give a negative answer.')
    },
  },
  {
    id: 'y8-percent', year: 8, strand: 'number', title: 'Percentage change',
    blurb: 'Increase, decrease, discounts and GST.',
    teach: ['Increase $80 by 15%: 15% of 80 = 12, so $92.', 'A 20% discount on $50: 20% of 50 = 10, so $40.'],
    prereq: ['y6-percent'],
    q: (t) => {
      const p = pick(T(t, [10, 20, 50], [15, 25, 30], [12, 35, 40]) as number[]), base = pick([40, 60, 80, 120, 150, 200, 250])
      const up = Math.random() < 0.5, ch = base * p / 100, ans = up ? base + ch : base - ch
      return mk('y8-percent', `${up ? 'Increase' : 'Decrease'} ${money(base)} by ${p}%`, money(ans), [money(up ? base - ch : base + ch), money(ch), money(base + p)], `${p}% of ${money(base)} is ${money(ch)}.`)
    },
  },
  {
    id: 'y8-rates', year: 8, strand: 'measurement', title: 'Rates and speed',
    blurb: 'km/h, unit prices and best buys.',
    teach: ['Speed = distance ÷ time. 150 km in 2 h = 75 km/h.', 'Best buy: compare the price for 1 unit.'],
    prereq: ['y7-ratio'],
    q: (t) => {
      const s = R(4, 18) * 5, h = R(2, 5)
      if (t === 1) return mk('y8-rates', `${s * h} km in ${h} hours. Speed?`, `${s} km/h`, [`${s * h * h} km/h`, `${s + h} km/h`, `${s * 2} km/h`], `${s * h} ÷ ${h}.`)
      if (t === 2) return mk('y8-rates', `${s} km/h for ${h} hours. Distance?`, `${s * h} km`, [`${s / h} km`, `${s + h} km`, `${s * (h + 1)} km`], `Distance = speed × time.`)
      const p1 = R(2, 6), q1 = R(3, 8), p2 = p1 + R(1, 3), unit1 = p1 / q1, q2 = Math.max(q1 + 1, Math.round(p2 / unit1) + pick([-1, 1, 2]))
      const A1 = `${q1} for ${money(p1)}`, A2 = `${q2} for ${money(p2)}`, u1 = p1 / q1, u2 = p2 / q2
      const ans = Math.abs(u1 - u2) < 1e-9 ? 'Same value' : u1 < u2 ? A1 : A2
      return mk('y8-rates', `Better buy: ${A1} or ${A2}?`, ans, [A1, A2, 'Same value'], 'Work out the price of 1 for each.')
    },
  },
  {
    id: 'y8-expand', year: 8, strand: 'algebra', title: 'Expanding brackets',
    blurb: 'Multiply out brackets.',
    teach: ['3(x + 4) = 3x + 12: multiply everything inside by 3.', '−2(x − 5) = −2x + 10.'],
    prereq: ['y7-terms'],
    q: (t) => {
      const a = R(2, 9) * (t === 3 ? -1 : 1), b = R(1, 9), minus = t !== 1 && Math.random() < 0.5
      const c = minus ? -b : b, ins = minus ? `x − ${b}` : `x + ${b}`
      const fmtE = (p: number, q: number) => `${p === 1 ? '' : p === -1 ? '−' : neg(p)}x ${q < 0 ? '−' : '+'} ${Math.abs(q)}`
      return mk('y8-expand', `${neg(a)}(${ins})`, fmtE(a, a * c), [fmtE(a, c), fmtE(a, -a * c), fmtE(1, a * c)], `Multiply both terms by ${neg(a)}.`)
    },
  },
  {
    id: 'y8-factorise', year: 8, strand: 'algebra', title: 'Factorising',
    blurb: 'Take out the highest common factor.',
    teach: ['6x + 9 = 3(2x + 3): 3 divides both terms.', 'Check by expanding back.'],
    prereq: ['y8-expand'],
    q: () => {
      const k = R(2, 8), p = R(1, 6), q = R(1, 9), g = gcd(p, q), K = k * g, P = p / g, Q = q / g
      const show = (f: number, a: number, b: number) => `${f}(${a === 1 ? '' : a}x + ${b})`
      return mk('y8-factorise', `${k * p}x + ${k * q}`, show(K, P, Q), [show(k * p, 1, k * q), show(K, P * 2, Q), `${K}x(${P} + ${Q})`], `${K} is the highest common factor of ${k * p} and ${k * q}.`)
    },
  },
  {
    id: 'y8-equations', year: 8, strand: 'algebra', title: 'Harder equations',
    blurb: 'Brackets and x on both sides.',
    teach: ['3(x + 2) = 21 → x + 2 = 7 → x = 5.', '5x + 3 = 2x + 15 → 3x = 12 → x = 4.'],
    prereq: ['y7-solve', 'y8-expand'],
    q: (t) => {
      const x = R(-5, 10) || 4, a = R(2, 6), b = R(1, 9)
      if (t !== 3) return mk('y8-equations', `${a}(x + ${b}) = ${neg(a * (x + b))}. x = ?`, x, [x + b, a * (x + b) / a, x - 1], `Divide by ${a}, then take away ${b}.`)
      const c = R(1, a - 1) || 1, d = (a - c) * x + b
      const rhs = `${c === 1 ? '' : c}x${d ? ` ${d < 0 ? '−' : '+'} ${Math.abs(d)}` : ''}`
      return mk('y8-equations', `${a}x + ${b} = ${rhs}. x = ?`, x, [x + 1, d - b, (d + b) / (a + c)], `Take ${c === 1 ? '' : c}x from both sides: ${a - c === 1 ? '' : a - c}x + ${b} = ${neg(d)}.`)
    },
  },
  {
    id: 'y8-circles', year: 8, strand: 'measurement', title: 'Circles',
    blurb: 'Circumference and area (use π ≈ 3.14).',
    teach: ['Circumference = π × diameter.', 'Area = π × r². With r = 10: 3.14 × 100 = 314.'],
    prereq: ['y7-area'],
    q: (t) => {
      const r = pick([1, 2, 3, 5, 10]), d = 2 * r
      return t === 1 ? mk('y8-circles', `Circumference, diameter ${d} cm (π ≈ 3.14)`, `${num(round(3.14 * d, 2))} cm`, [`${num(round(3.14 * r, 2))} cm`, `${num(round(3.14 * r * r, 2))} cm`, `${num(round(3.14 * d * 2, 2))} cm`], `3.14 × ${d}.`)
        : mk('y8-circles', `Area, radius ${r} cm (π ≈ 3.14)`, `${num(round(3.14 * r * r, 2))} cm²`, [`${num(round(3.14 * d, 2))} cm²`, `${num(round(3.14 * d * d, 2))} cm²`, `${num(round(3.14 * r, 2))} cm²`], `3.14 × ${r} × ${r}.`)
    },
  },
  {
    id: 'y8-prob', year: 8, strand: 'probability', title: 'Probability',
    blurb: 'How likely is it? As a fraction.',
    teach: ['Probability = favourable outcomes ÷ total outcomes.', 'Rolling a 6-sided die, P(even) = 3/6 = 1/2.'],
    prereq: ['y4-frac'],
    q: (t) => {
      if (t === 1) { const r = R(1, 6), b = R(1, 6), g = R(1, 6), tot = r + b + g; return mk('y8-prob', `${r} red, ${b} blue, ${g} green. P(red)?`, frac(r, tot), [frac(r, tot - r) === frac(r, tot) ? frac(b, tot) : frac(r, tot - r), frac(b, tot) === frac(r, tot) ? frac(g + 1, tot) : frac(b, tot), `${r}/${b + g}`], `${r} red out of ${tot} total.`) }
      const ev = pick([['an even number', 3], ['a number greater than 4', 2], ['a prime number', 3], ['a 6', 1], ['less than 3', 2]] as const)
      return mk('y8-prob', `Roll a die. P(${ev[0]})?`, frac(ev[1], 6), [frac(ev[1] + 1, 6), frac(6 - ev[1], 6), `${ev[1]}/10`], `${ev[1]} of the 6 faces work.`)
    },
  },
]
