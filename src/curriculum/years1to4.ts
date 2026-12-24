import type { Skill, Tier } from './types'
import { R, pick, mk, num, cents, money, frac, shuffle, gcd } from './util'
import { clockQ, TIMES as CLOCK } from './pictures'

const T = <V,>(t: Tier, a: V, b: V, c: V): V => (t === 1 ? a : t === 2 ? b : c)
const TIMES = CLOCK

export const Y1_4: Skill[] = [
  /* ---------------- YEAR 1 ---------------- */
  {
    id: 'y1-count', year: 1, strand: 'number', title: 'Counting on',
    blurb: 'Count forwards and backwards by 1s, 2s, 5s and 10s.',
    teach: ['Counting on means starting at a number and going up in equal jumps.', 'Count by 10s: 10, 20, 30, 40… only the tens digit changes.'],
    q: (t) => {
      const step = T(t, 1, pick([2, 5, 10]), pick([2, 5, 10, 3]))
      const back = t === 3 && Math.random() < 0.5
      // counting back stays at or above zero: no negative numbers in Year 1
      const start = step * R(back ? 3 : 1, T(t, 30, 10, 20)) + (step === 1 ? R(0, 9) : 0)
      const seq = [0, 1, 2].map((i) => start + (back ? -i : i) * step)
      const a = start + (back ? -3 : 3) * step
      return mk('y1-count', `${seq.join(', ')}, ?`, a, [a + step, a - step, a + 1], `The jumps are ${back ? '−' : '+'}${step} each time.`)
    },
    line: (t) => { const hi = T(t, 20, 50, 100); const v = R(1, hi - 1); return { skill: 'y1-count', lo: 0, hi, value: v, label: String(v), ticks: T(t, 4, 2, 2), fmt: num } },
  },
  {
    id: 'y1-place', year: 1, strand: 'number', title: 'Tens and ones',
    blurb: 'Split 2-digit numbers into tens and ones.',
    teach: ['34 is 3 tens and 4 ones.', 'The left digit tells you how many tens.'],
    q: (t) => {
      const n = R(T(t, 11, 20, 40), 99)
      const tens = Math.floor(n / 10), ones = n % 10
      if (t === 1) return mk('y1-place', `${tens} tens and ${ones} ones = ?`, n, [ones * 10 + tens, tens + ones, n + 10], `${tens} tens is ${tens * 10}, plus ${ones} ones makes ${n}.`)
      if (t === 2) return mk('y1-place', `How many tens in ${n}?`, tens, [ones, n, tens + 1], `${n} = ${tens} tens and ${ones} ones.`)
      return mk('y1-place', `${n} = ${tens} tens and ? ones`, ones, [tens, ones + 10, 10 - ones], `${tens} tens is ${tens * 10}. ${n} − ${tens * 10} = ${ones}.`)
    },
    line: (t) => { const v = R(1, 99); return { skill: 'y1-place', lo: 0, hi: 100, value: v, label: String(v), ticks: T(t, 10, 4, 2), fmt: num } },
  },
  {
    id: 'y1-bonds', year: 1, strand: 'number', title: 'Number bonds to 10',
    blurb: 'Pairs of numbers that make 10 (and 20).',
    teach: ['Pairs that make 10: 1+9, 2+8, 3+7, 4+6, 5+5.', 'If you know 3 + 7 = 10, then 13 + 7 = 20.'],
    q: (t) => {
      const target = T(t, 10, 10, 20)
      const a = R(1, target - 1)
      if (t === 2) return mk('y1-bonds', `? + ${a} = 10`, 10 - a, [11 - a, 9 - a, a], `Count on from ${a} to 10.`)
      return mk('y1-bonds', `${a} + ? = ${target}`, target - a, [target - a + 1, target - a - 1, a], `Count on from ${a} to ${target}: that's ${target - a}.`)
    },
  },
  {
    id: 'y1-add', year: 1, strand: 'number', title: 'Adding to 20',
    blurb: 'Add small numbers in your head.',
    teach: ['Start with the bigger number and count on.', 'Make a 10 first: 8 + 5 = 8 + 2 + 3 = 13.'],
    prereq: ['y1-bonds'],
    q: (t) => {
      const a = R(T(t, 1, 3, 6), T(t, 6, 9, 9)), b = R(T(t, 1, 2, 4), T(t, 4, 9, 9))
      return mk('y1-add', `${a} + ${b}`, a + b, [a + b + 1, a + b - 1, a + b + 10], `Start at ${Math.max(a, b)} and count on ${Math.min(a, b)}.`)
    },
  },
  {
    id: 'y1-sub', year: 1, strand: 'number', title: 'Taking away to 20',
    blurb: 'Subtract small numbers.',
    teach: ['Take away means count back.', 'Or think: what do I add to the small number to get the big one?'],
    prereq: ['y1-add'],
    q: (t) => {
      const a = R(T(t, 5, 10, 12), T(t, 10, 15, 20)), b = R(1, T(t, 4, Math.min(9, a - 1), Math.min(12, a - 1)))
      return mk('y1-sub', `${a} − ${b}`, a - b, [a - b + 1, a - b - 1, a + b], `Count back ${b} from ${a}.`)
    },
  },
  {
    id: 'y1-double', year: 1, strand: 'number', title: 'Doubles and halves',
    blurb: 'Double a number, or halve it.',
    teach: ['Double means add a number to itself: double 6 = 6 + 6 = 12.', 'Half means split into 2 equal parts: half of 12 is 6.'],
    q: (t) => {
      const n = R(1, T(t, 5, 10, 20))
      if (Math.random() < 0.5) return mk('y1-double', `Double ${n}`, n * 2, [n * 2 + 1, n + 2, n * 2 - 2], `${n} + ${n} = ${n * 2}.`)
      return mk('y1-double', `Half of ${n * 2}`, n, [n + 1, n * 2, n - 1], `Split ${n * 2} into 2 equal groups: ${n} each.`)
    },
    divisors: [2],
  },
  {
    id: 'y1-share', year: 1, strand: 'number', title: 'Sharing equally',
    blurb: 'Share things into equal groups.',
    teach: ['Sharing equally means every group gets the same.', '12 shared between 3 friends: give one each until they run out. Each gets 4.'],
    q: (t) => {
      const g = pick(T(t, [2], [2, 5], [2, 3, 5, 10]) as number[]), each = R(1, T(t, 5, 5, 10))
      return mk('y1-share', `${g * each} shared between ${g}`, each, [each + 1, g * each - g, each - 1], `${g} groups of ${each} make ${g * each}.`)
    },
    divisors: [2, 3, 5, 10],
  },
  {
    id: 'y1-money', year: 1, strand: 'measurement', title: 'Counting coins',
    blurb: 'Add up Australian coins.',
    teach: ['Our coins: 5c, 10c, 20c, 50c, $1 and $2.', 'Start with the biggest coin, then count on.'],
    q: (t) => {
      const coins = Array.from({ length: T(t, 2, 3, 4) }, () => pick(T(t, [5, 10], [5, 10, 20], [10, 20, 50]) as number[])).sort((a, b) => b - a)
      const s = coins.reduce((a, b) => a + b, 0)
      return mk('y1-money', coins.map(cents).join(' + '), cents(s), [cents(s + 5), cents(s - 5), cents(s + 10)], `Start with ${cents(coins[0])} and count on.`)
    },
  },
  {
    id: 'y1-time', year: 1, strand: 'measurement', title: "O'clock and half past",
    blurb: 'Read times on the hour and half hour.',
    teach: ["When the long hand points to 12 it's o'clock.", 'When it points to 6 it is half past: 3:30 is half past 3.'],
    q: () => {
      const h = R(1, 12), half = Math.random() < 0.5
      // half the questions show a clock face
      if (Math.random() < 0.5) return clockQ('y1-time', h, half ? 30 : 0, half ? 'The long hand points to 6: half past. The short hand has gone past the ' + h + '.' : `The long hand points to 12: ${h} o'clock.`)
      const say = half ? `half past ${h}` : `${h} o'clock`
      return mk('y1-time', `What time is ${say}?`, TIMES(h, half ? 30 : 0), [TIMES(h, half ? 0 : 30), TIMES(h === 12 ? 1 : h + 1, half ? 30 : 0), TIMES(half ? 6 : h, half ? h : 0)], half ? 'Half past means 30 minutes after the hour.' : "O'clock means 0 minutes: :00.")
    },
  },
  /* ---------------- YEAR 2 ---------------- */
  {
    id: 'y2-place', year: 2, strand: 'number', title: 'Place value to 1000',
    blurb: 'Hundreds, tens and ones.',
    teach: ['347 = 3 hundreds, 4 tens and 7 ones.', 'The value of the 4 in 347 is 40.'],
    q: (t) => {
      // ask about a digit that appears once and isn't 0: "the 2 in 232" could mean 200 or 2
      let n: number, d: string[], pos: number
      do { n = R(T(t, 100, 100, 101), 999); d = [...String(n)]; pos = R(0, 2) } while (t !== 1 && (d[pos] === '0' || d.filter((x) => x === d[pos]).length > 1))
      const val = Number(d[pos]) * 10 ** (2 - pos)
      if (t === 1) return mk('y2-place', `${d[0]} hundreds, ${d[1]} tens, ${d[2]} ones`, n, [Number(d[2] + d[1] + d[0]), n + 100, Number(d[0]) + Number(d[1]) + Number(d[2])], `${d[0]}00 + ${d[1]}0 + ${d[2]} = ${n}.`)
      return mk('y2-place', `Value of the ${d[pos]} in ${n}?`, val, [Number(d[pos]), Number(d[pos]) * 10 ** (pos === 0 ? 1 : 2), Number(d[pos]) * 1000], `The ${d[pos]} is in the ${['hundreds', 'tens', 'ones'][pos]} place.`)
    },
    line: (t) => { const hi = T(t, 100, 1000, 1000); const v = hi === 100 ? R(1, 99) : R(1, 99) * 10; return { skill: 'y2-place', lo: 0, hi, value: v, label: String(v), ticks: T(t, 4, 4, 2), fmt: num } },
  },
  {
    id: 'y2-add', year: 2, strand: 'number', title: 'Adding 2-digit numbers',
    blurb: 'Add numbers like 34 + 25.',
    teach: ['Add the tens, then add the ones.', '34 + 25: 30 + 20 = 50, 4 + 5 = 9, so 59.'],
    prereq: ['y1-add', 'y1-place'], written: 'add',
    q: (t) => {
      let a: number, b: number
      do { a = R(11, T(t, 50, 69, 89)); b = R(10, T(t, 40, 29, 59)) } while (t === 1 && (a % 10) + (b % 10) >= 10)
      return mk('y2-add', `${a} + ${b}`, a + b, [a + b + 10, a + b - 10, a + b + 1], `Tens: ${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10}. Ones: ${a % 10} + ${b % 10}. Then add them.`)
    },
  },
  {
    id: 'y2-sub', year: 2, strand: 'number', title: 'Subtracting 2-digit numbers',
    blurb: 'Take away numbers like 65 − 23.',
    teach: ['Take away the tens, then the ones.', '65 − 23: 65 − 20 = 45, 45 − 3 = 42.'],
    prereq: ['y1-sub', 'y1-place'], written: 'sub',
    q: (t) => {
      let a: number, b: number
      do { a = R(30, 99); b = R(10, a - 5) } while (t === 1 && (a % 10) < (b % 10))
      return mk('y2-sub', `${a} − ${b}`, a - b, [a - b + 10, a - b - 10, a + b], `Take away ${Math.floor(b / 10) * 10} first, then ${b % 10}.`)
    },
  },
  {
    id: 'y2-skip', year: 2, strand: 'algebra', title: 'Number patterns',
    blurb: 'Find the rule and the missing number.',
    teach: ['Look at how much each number goes up or down by.', '3, 6, 9, 12… the rule is "add 3".'],
    prereq: ['y1-count'],
    q: (t) => {
      const step = pick(T(t, [2, 5, 10], [3, 4, 5, 10], [3, 4, 6, 25]) as number[]), s = step * R(0, 6) + T(t, 0, R(0, 2), R(0, 9))
      const seq = [0, 1, 2, 3].map((i) => s + i * step), miss = R(1, 3)
      const shown = seq.map((v, i) => (i === miss ? '?' : String(v))).join(', ')
      return mk('y2-skip', shown, seq[miss], [seq[miss] + 1, seq[miss] + step, seq[miss] - 1], `The rule is "add ${step}".`)
    },
  },
  {
    id: 'y2-groups', year: 2, strand: 'number', title: 'Equal groups',
    blurb: 'Groups and arrays: 2s, 5s and 10s.',
    teach: ['4 groups of 5 is the same as 5 + 5 + 5 + 5.', 'We write it 4 × 5 = 20.'],
    prereq: ['y1-share'],
    q: (t) => {
      const g = pick(T(t, [2, 10], [2, 5, 10], [2, 3, 5, 10]) as number[]), n = R(2, T(t, 5, 10, 10))
      return t === 1
        ? mk('y2-groups', `${n} groups of ${g}`, n * g, [n + g, n * g + g, n * g - 1], `Skip count by ${g}, ${n} times.`)
        : mk('y2-groups', `${n} × ${g}`, n * g, [n + g, n * g + g, n * g - g], `${n} groups of ${g}: skip count by ${g}.`)
    },
    divisors: [2, 5, 10],
  },
  {
    id: 'y2-oddeven', year: 2, strand: 'number', title: 'Odd and even',
    blurb: 'Tell odd and even numbers apart.',
    teach: ['Even numbers end in 0, 2, 4, 6 or 8.', 'Odd numbers end in 1, 3, 5, 7 or 9.'],
    q: (t) => {
      const want = Math.random() < 0.5 ? 'even' : 'odd', max = T(t, 20, 100, 1000)
      const mkN = (even: boolean) => { let v; do { v = R(1, max) } while ((v % 2 === 0) !== even); return v }
      const a = mkN(want === 'even')
      return mk('y2-oddeven', `Which number is ${want}?`, String(a), Array.from({ length: 6 }, () => String(mkN(want !== 'even'))), `${want === 'even' ? 'Even' : 'Odd'} numbers end in ${want === 'even' ? '0, 2, 4, 6, 8' : '1, 3, 5, 7, 9'}.`)
    },
    classify: (t) => { const want = Math.random() < 0.5; return { skill: 'y2-oddeven', rule: want ? 'Eat EVEN numbers' : 'Eat ODD numbers', item: () => { const v = R(1, T(t, 20, 100, 999)); return { label: String(v), ok: (v % 2 === 0) === want } } } },
  },
  {
    id: 'y2-frac', year: 2, strand: 'number', title: 'Halves, quarters, eighths',
    blurb: 'Find half, a quarter or an eighth of a group.',
    teach: ['A quarter means 4 equal parts. ¼ of 12 = 12 ÷ 4 = 3.', 'An eighth means 8 equal parts.'],
    prereq: ['y1-double'],
    q: (t) => {
      const d = pick(T(t, [2], [2, 4], [2, 4, 8]) as number[]), each = R(1, T(t, 6, 6, 5)), n = d * each
      return mk('y2-frac', `1/${d} of ${n}`, each, [each * 2, n - each, each + 1], `Split ${n} into ${d} equal parts: ${n} ÷ ${d} = ${each}.`)
    },
  },
  {
    id: 'y2-money', year: 2, strand: 'measurement', title: 'Dollars and cents',
    blurb: 'Add prices and work out change.',
    teach: ['100 cents = $1.', 'Change from $5: count up from the price to $5.'],
    prereq: ['y1-money'],
    q: (t) => {
      const p = R(1, T(t, 8, 18, 45)) * 10
      if (t === 1) { const q = R(1, 8) * 10; return mk('y2-money', `${cents(p)} + ${cents(q)}`, cents(p + q), [cents(p + q + 10), cents(p + q - 10), cents(p * q / 10)], 'Add the tens of cents together.') }
      const pay = t === 2 ? 200 : 500
      return mk('y2-money', `Change from ${money(pay / 100)} if it costs ${cents(p)}`, cents(pay - p), [cents(pay - p + 10), cents(pay - p - 10), cents(p)], `Count up from ${cents(p)} to ${money(pay / 100)}.`)
    },
  },
  {
    id: 'y2-time', year: 2, strand: 'measurement', title: 'Quarter past and to',
    blurb: 'Read quarter past and quarter to.',
    teach: ['Quarter past 4 is 4:15.', 'Quarter to 5 is 4:45, because it is 15 minutes before 5.'],
    prereq: ['y1-time'],
    q: () => {
      const h = R(1, 11), kind = pick(['past', 'to'])
      if (Math.random() < 0.5) return clockQ('y2-time', h, kind === 'past' ? 15 : 45, kind === 'past' ? `The long hand points to 3: quarter past ${h}.` : `The long hand points to 9: quarter to ${h + 1}. The short hand is nearly at ${h + 1}, but it is still ${h} o'clock and 45 minutes.`)
      return kind === 'past'
        ? mk('y2-time', `What time is quarter past ${h}?`, TIMES(h, 15), [TIMES(h, 45), TIMES(h, 25), TIMES(h - 1 || 12, 15)], 'Quarter past means 15 minutes after.')
        : mk('y2-time', `What time is quarter to ${h + 1}?`, TIMES(h, 45), [TIMES(h + 1, 45), TIMES(h + 1, 15), TIMES(h, 15)], `Quarter to ${h + 1} is 15 minutes before ${h + 1}:00.`)
    },
  },
  /* ---------------- YEAR 3 ---------------- */
  {
    id: 'y3-place', year: 3, strand: 'number', title: 'Numbers to 10 000',
    blurb: 'Place value and rounding.',
    teach: ['In 4 627 the 4 is worth 4 000.', 'Round to the nearest 10: look at the ones. 5 or more rounds up.'],
    prereq: ['y2-place'],
    q: (t) => {
      if (t === 1) { const n = R(1000, 9999); return mk('y3-place', `${n} + 100`, n + 100, [n + 10, n + 1000, n + 1], 'Adding 100 changes the hundreds digit.') }
      const to = t === 2 ? 10 : 100, n = R(101, 9899), r = Math.round(n / to) * to
      return mk('y3-place', `Round ${n} to the nearest ${to}`, r, [r + to, r - to, Math.floor(n / to) * to === r ? r + to : Math.floor(n / to) * to], `Look at the ${to === 10 ? 'ones' : 'tens'} digit: 5 or more rounds up.`)
    },
    line: () => { const v = R(1, 99) * 10 + pick([0, 0, R(1, 9)]); return { skill: 'y3-place', lo: 0, hi: 1000, value: v, label: String(v), ticks: pick([4, 2, 0]), fmt: num } },
  },
  {
    id: 'y3-add', year: 3, strand: 'number', title: 'Adding 3-digit numbers',
    blurb: 'Add bigger numbers using place value.',
    teach: ['Line up hundreds, tens and ones.', 'If a column adds to 10 or more, carry 1 to the next column.'],
    prereq: ['y2-add'], written: 'add',
    q: (t) => { const a = R(100, T(t, 400, 599, 799)), b = R(T(t, 10, 100, 100), T(t, 99, 399, 199)); return mk('y3-add', `${a} + ${b}`, a + b, [a + b + 10, a + b - 10, a + b + 100], 'Add hundreds, then tens, then ones.') },
  },
  {
    id: 'y3-sub', year: 3, strand: 'number', title: 'Subtracting 3-digit numbers',
    blurb: 'Take away bigger numbers.',
    teach: ['Line up the columns.', 'If the top digit is smaller, trade 1 ten for 10 ones.'],
    prereq: ['y2-sub'], written: 'sub',
    q: (t) => { const a = R(T(t, 200, 300, 500), 999), b = R(T(t, 11, 100, 120), a - 50); return mk('y3-sub', `${a} − ${b}`, a - b, [a - b + 10, a - b - 10, a - b + 100], 'Take away hundreds, then tens, then ones.') },
  },
  {
    id: 'y3-times', year: 3, strand: 'number', title: 'Times tables: 2, 3, 4, 5, 10',
    blurb: 'Know your 2s, 3s, 4s, 5s and 10s.',
    teach: ['4 × 3 means 4 groups of 3.', '× 4 is double, then double again.'],
    prereq: ['y2-groups'],
    q: (t) => { const a = pick(T(t, [2, 5, 10], [2, 3, 4, 5, 10], [3, 4]) as number[]), b = R(2, T(t, 10, 10, 12)); return mk('y3-times', `${b} × ${a}`, a * b, [a * (b + 1), a * (b - 1), a + b], `${b} groups of ${a}: skip count by ${a}.`) },
    classify: (t) => { const n = pick(T(t, [2, 5, 10], [3, 4, 5], [3, 4]) as number[]); return { skill: 'y3-times', rule: `Eat MULTIPLES of ${n}`, item: () => { const ok = Math.random() < 0.45; let v; do { v = R(2, n * 12) } while ((v % n === 0) !== ok); return { label: String(v), ok } } } },
    divisors: [2, 3, 4, 5, 10],
  },
  {
    id: 'y3-div', year: 3, strand: 'number', title: 'Division facts',
    blurb: 'Use times tables to divide.',
    teach: ['20 ÷ 4 asks: how many 4s make 20?', 'Since 5 × 4 = 20, 20 ÷ 4 = 5.'],
    prereq: ['y3-times'],
    q: (t) => { const a = pick(T(t, [2, 5, 10], [2, 3, 4, 5, 10], [3, 4]) as number[]), b = R(2, 10); return mk('y3-div', `${a * b} ÷ ${a}`, b, [b + 1, b - 1, a * b - a], `${b} × ${a} = ${a * b}, so ${a * b} ÷ ${a} = ${b}.`) },
    divisors: [2, 3, 4, 5, 10],
  },
  {
    id: 'y3-frac', year: 3, strand: 'number', title: 'Unit fractions',
    blurb: 'Thirds, fifths and comparing fractions.',
    teach: ['1/3 of 15 = 15 ÷ 3 = 5.', 'The bigger the bottom number, the smaller each piece: 1/8 < 1/4.'],
    prereq: ['y2-frac'],
    q: (t) => {
      if (t === 3) { const [a, b] = shuffle([2, 3, 4, 5, 8, 10]).slice(0, 2); const big = Math.min(a, b); return mk('y3-frac', `Which is bigger: 1/${a} or 1/${b}?`, `1/${big}`, [`1/${Math.max(a, b)}`, 'They are equal'], 'Fewer pieces means bigger pieces.') }
      const d = pick(T(t, [2, 3, 4], [3, 5, 10], [3]) as number[]), e = R(2, 10)
      return mk('y3-frac', `1/${d} of ${d * e}`, e, [e + 1, d * e - e, e * 2], `${d * e} ÷ ${d} = ${e}.`)
    },
    line: (t) => { const d = pick(T(t, [2, 4], [3, 4, 5], [5, 8, 10]) as number[]), n = R(1, d - 1); return { skill: 'y3-frac', lo: 0, hi: 1, value: n / d, label: frac(n, d), ticks: T(t, d, 2, 0), fmt: (v) => num(Math.round(v * 100) / 100) } },
  },
  {
    id: 'y3-time', year: 3, strand: 'measurement', title: 'Time to the minute',
    blurb: 'Elapsed time in minutes.',
    teach: ['There are 60 minutes in an hour.', '3:45 + 20 minutes: 15 minutes gets to 4:00, then 5 more is 4:05.'],
    prereq: ['y2-time'],
    q: (t) => {
      // read a clock to 5 minutes (to the minute at the top tier)
      if (Math.random() < 0.4) { const h = R(1, 12), m = t === 3 ? R(1, 59) : R(1, 11) * 5; return clockQ('y3-time', h, m, `The short hand is just past ${h}. Count the long hand in 5s from the 12${t === 3 ? ', then the small marks in 1s' : ''}: ${m} minutes.`) }
      const h = R(1, 11), m = R(0, 11) * 5, add = R(1, T(t, 4, 9, 11)) * 5
      const tot = h * 60 + m + add, H = Math.floor(tot / 60), M = tot % 60
      return mk('y3-time', `${TIMES(h, m)} + ${add} minutes`, TIMES(H > 12 ? H - 12 : H, M), [TIMES(h, (m + add) % 100 >= 60 ? (m + add) % 60 : m + add), TIMES(H > 12 ? H - 12 : H, (M + 10) % 60), TIMES(H > 12 ? H - 12 : H, Math.abs(M - 10))], 'Count on to the next hour first, then the rest.')
    },
  },
  {
    id: 'y3-money', year: 3, strand: 'measurement', title: 'Money problems',
    blurb: 'Totals and change with dollars and cents.',
    teach: ['$2.50 + $1.75: add the dollars, then the cents.', 'For change, count up to the amount paid.'],
    prereq: ['y2-money'],
    q: (t) => {
      const a = R(5, T(t, 40, 80, 150)) * 5 / 100
      if (t === 1) { const b = R(2, 30) * 10 / 100; return mk('y3-money', `${money(a)} + ${money(b)}`, money(a + b), [money(a + b + 1), money(a + b + 0.1), money(a + b - 0.5)], 'Add dollars, then cents.') }
      const pay = a < 5 ? 5 : a < 10 ? 10 : 20
      return mk('y3-money', `Pay ${money(pay)} for ${money(a)}. Change?`, money(pay - a), [money(pay - a + 1), money(pay - a - 0.05 > 0 ? pay - a - 0.05 : pay - a + 0.5), money(pay - a + 0.1)], `Count up from ${money(a)} to ${money(pay)}.`)
    },
  },
  /* ---------------- YEAR 4 ---------------- */
  {
    id: 'y4-times', year: 4, strand: 'number', title: 'Times tables to 10 × 10',
    blurb: 'All the facts up to 10 × 10.',
    teach: ['× 9: times 10, then take one group away. 9 × 7 = 70 − 7 = 63.', '× 6 is × 3 doubled.'],
    prereq: ['y3-times'],
    q: (t) => { const a = pick(T(t, [6, 7], [6, 7, 8, 9], [6, 7, 8, 9]) as number[]), b = R(T(t, 2, 3, 6), 10); return mk('y4-times', `${a} × ${b}`, a * b, [a * (b + 1), (a + 1) * b, a * b + 10], `Use a fact you know: ${a} × ${b - 1} = ${a * (b - 1)}, add one more ${a}.`) },
    classify: () => { const n = pick([6, 7, 8, 9]); return { skill: 'y4-times', rule: `Eat MULTIPLES of ${n}`, item: () => { const ok = Math.random() < 0.45; let v; do { v = R(6, n * 10) } while ((v % n === 0) !== ok); return { label: String(v), ok } } } },
    divisors: [6, 7, 8, 9],
  },
  {
    id: 'y4-div', year: 4, strand: 'number', title: 'Division with remainders',
    blurb: 'Divide and find what is left over.',
    teach: ['23 ÷ 4: 5 fours are 20, 3 left over. 23 ÷ 4 = 5 r 3.', 'The remainder is always smaller than the number you divide by.'],
    prereq: ['y3-div', 'y4-times'],
    q: (t) => {
      const d = R(3, 9), qu = R(2, T(t, 9, 10, 12)), r = t === 1 ? 0 : R(1, d - 1), n = d * qu + r
      return r === 0 ? mk('y4-div', `${n} ÷ ${d}`, qu, [qu + 1, qu - 1, d], `${qu} × ${d} = ${n}.`)
        : mk('y4-div', `${n} ÷ ${d}`, `${qu} r ${r}`, [`${qu + 1} r ${r}`, `${qu} r ${d - r}`, `${qu - 1} r ${r + d}`], `${qu} × ${d} = ${qu * d}, and ${n} − ${qu * d} = ${r} left over.`)
    },
    divisors: [3, 4, 6, 7, 8, 9],
  },
  {
    id: 'y4-mult', year: 4, strand: 'number', title: '2-digit × 1-digit',
    blurb: 'Multiply numbers like 34 × 6.',
    teach: ['Split the big number: 34 × 6 = 30 × 6 + 4 × 6 = 180 + 24 = 204.'],
    prereq: ['y4-times'], written: 'mul',
    q: (t) => { const a = R(T(t, 11, 13, 23), T(t, 29, 49, 99)), b = R(T(t, 2, 3, 6), T(t, 5, 9, 9)); return mk('y4-mult', `${a} × ${b}`, a * b, [a * b + 10, a * b - b, a * b + b], `${Math.floor(a / 10) * 10} × ${b} + ${a % 10} × ${b}.`) },
  },
  {
    id: 'y4-round', year: 4, strand: 'number', title: 'Rounding and estimating',
    blurb: 'Round to 10, 100 or 1000 and estimate.',
    teach: ['Estimate 487 + 312: about 500 + 300 = 800.', 'Rounding helps you check if an answer makes sense.'],
    prereq: ['y3-place'],
    q: (t) => {
      if (t === 3) { const a = R(150, 950), b = R(150, 950), e = Math.round(a / 100) * 100 + Math.round(b / 100) * 100; return mk('y4-round', `Estimate ${a} + ${b}`, `about ${e}`, [`about ${e + 200}`, `about ${e - 200}`, `about ${e + 100}`], `Round each to the nearest 100 first.`) }
      const to = t === 1 ? 100 : 1000, n = R(1050, 98950), r = Math.round(n / to) * to
      return mk('y4-round', `Round ${n} to the nearest ${to}`, r, [r + to, r - to, Math.round(n / (to / 10)) * (to / 10)], `Look at the digit to the right of the ${to === 100 ? 'hundreds' : 'thousands'}.`)
    },
  },
  {
    id: 'y4-dec', year: 4, strand: 'number', title: 'Tenths and hundredths',
    blurb: 'Decimals and place value.',
    teach: ['0.7 means 7 tenths. 0.07 means 7 hundredths.', '0.5 is bigger than 0.45, because 5 tenths beats 4 tenths.'],
    prereq: ['y3-frac'],
    q: (t) => {
      if (t === 1) { const n = R(1, 9); return mk('y4-dec', `${n} tenths as a decimal`, `0.${n}`, [`0.0${n}`, `${n}.0`, `${n}0`], `Tenths go straight after the decimal point.`) }
      if (t === 2) { const n = R(11, 99); return mk('y4-dec', `${n} hundredths as a decimal`, num(n / 100), [num(n / 10), `0.0${n}`, `${n}.0`], 'Hundredths are 2 places after the point.') }
      const vs = new Set<number>()
      while (vs.size < 3) vs.add(pick([R(1, 9) / 10, R(11, 99) / 100, R(101, 999) / 1000]))
      const xs = [...vs]
      return mk('y4-dec', `Biggest: ${xs.map(num).join(', ')}?`, num(Math.max(...xs)), xs.filter((x) => x !== Math.max(...xs)).map(num), 'Compare the tenths digit first, then the hundredths.')
    },
    line: (t) => { const v = t === 1 ? R(1, 9) / 10 : R(1, 99) / 100; return { skill: 'y4-dec', lo: 0, hi: 1, value: v, label: num(v), ticks: T(t, 10, 2, 0), fmt: (x) => num(Math.round(x * 100) / 100) } },
  },
  {
    id: 'y4-frac', year: 4, strand: 'number', title: 'Equivalent fractions',
    blurb: 'Fractions that are worth the same.',
    teach: ['1/2 = 2/4 = 4/8: multiply top and bottom by the same number.', '3/6 simplifies to 1/2.'],
    hands: 'equivalent',
    prereq: ['y3-frac'],
    q: (t) => {
      const d = pick([2, 3, 4, 5]), k = R(2, T(t, 3, 4, 5)), D = d * k
      let n: number
      // simplifying has to end at n/d, so n/d can't simplify further itself (2/4)
      do n = R(1, d - 1); while (t === 3 && gcd(n, d) > 1)
      if (t === 3) return {
        ...mk('y4-frac', `Simplify ${n * k}/${D}`, `${n}/${d}`, [
          { v: `${n * k}/${d}`, why: `You divided the bottom by ${k}, but not the top. Do the same to both.` },
          { v: `${n}/${D}`, why: `You divided the top by ${k}, but not the bottom. Do the same to both.` },
          { v: `${n + 1}/${d}`, why: `The bottom is right. Check the top: what is ${n * k} ÷ ${k}?` },
        ], `Divide top and bottom by ${k}.`),
        bars: { of: [n * k, D], cut: d },
      }
      return {
        ...mk('y4-frac', `${n}/${d} = ?/${D}`, n * k, [
          { v: n + D - d, why: `It looks like you added ${D - d} to the top and the bottom. Adding changes the size. Each piece was cut into ${k}, so multiply.` },
          { v: n, why: `You kept the top the same. Each piece was cut into ${k}, so there are more shaded pieces now.` },
          { v: n + k, why: `It looks like you added ${k}. Every shaded piece was cut into ${k}, so multiply by ${k}.` },
        ], `The bottom was multiplied by ${k}, so the top is too.`),
        bars: { of: [n, d], cut: D },
      }
    },
    classify: () => { const base = pick([[1, 2], [1, 3], [3, 4], [2, 3]]); const g = `${base[0]}/${base[1]}`; return { skill: 'y4-frac', rule: `Eat fractions EQUAL to ${g}`, item: () => { const ok = Math.random() < 0.45; const k = R(2, 6); if (ok) return { label: `${base[0] * k}/${base[1] * k}`, ok }; return { label: `${base[0] * k + pick([1, -1])}/${base[1] * k}`, ok: false } } } },
    line: () => { const d = pick([4, 5, 8, 10]), n = R(1, d - 1); return { skill: 'y4-frac', lo: 0, hi: 1, value: n / d, label: `${n}/${d}`, ticks: pick([2, 4, 0]), fmt: (x) => num(Math.round(x * 100) / 100) } },
  },
  {
    id: 'y4-area', year: 4, strand: 'measurement', title: 'Perimeter and area',
    blurb: 'Distance around and space inside rectangles.',
    teach: ['Perimeter: add up all the sides.', 'Area of a rectangle: length × width, in square units.'],
    prereq: ['y4-times'],
    q: (t) => {
      const l = R(2, T(t, 6, 9, 12)), w = R(2, T(t, 5, 8, 10))
      return Math.random() < 0.5
        ? mk('y4-area', `Area of a ${l} cm × ${w} cm rectangle`, `${l * w} cm²`, [`${2 * (l + w)} cm²`, `${l + w} cm²`, `${l * w + l} cm²`], `Area = length × width = ${l} × ${w}.`)
        : mk('y4-area', `Perimeter of a ${l} cm × ${w} cm rectangle`, `${2 * (l + w)} cm`, [`${l * w} cm`, `${l + w} cm`, `${2 * l + w} cm`], `Add all 4 sides: ${l} + ${w} + ${l} + ${w}.`)
    },
  },
  {
    id: 'y4-time', year: 4, strand: 'measurement', title: '24-hour time',
    blurb: 'Convert between am/pm and 24-hour time.',
    teach: ['After midday, add 12 to the hour: 3:15 pm = 15:15.', 'Times before midday stay the same: 9:40 am = 09:40.'],
    prereq: ['y3-time'],
    q: () => {
      const h = R(1, 11), m = R(0, 11) * 5, pm = Math.random() < 0.6
      const t24 = `${String(pm ? h + 12 : h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
      return Math.random() < 0.5
        ? mk('y4-time', `${TIMES(h, m)} ${pm ? 'pm' : 'am'} in 24-hour time`, t24, [`${String(pm ? h : h + 12).padStart(2, '0')}:${String(m).padStart(2, '0')}`, `${String(h + 10).padStart(2, '0')}:${String(m).padStart(2, '0')}`], pm ? 'Afternoon: add 12 to the hour.' : 'Morning: the hour stays the same.')
        : mk('y4-time', `${t24} in am/pm time`, `${TIMES(h, m)} ${pm ? 'pm' : 'am'}`, [`${TIMES(h, m)} ${pm ? 'am' : 'pm'}`, `${TIMES(h === 12 ? 1 : h + 1, m)} ${pm ? 'pm' : 'am'}`], pm ? 'Hours over 12: take away 12, and it is pm.' : 'Hours under 12 are am.')
    },
  },
]
