import type { WordProblem, WordStep } from './types'
import { R, pick, shuffle, money, num, round } from './util'

/** Reading band: 1 = Y1–2, 2 = Y3–4, 3 = Y5–6, 4 = Y7–8 */
export type Band = 1 | 2 | 3 | 4
export const bandFor = (year: number): Band => (year <= 2 ? 1 : year <= 4 ? 2 : year <= 6 ? 3 : 4)

const NAMES = ['Mia', 'Leo', 'Ava', 'Noah', 'Zara', 'Kai', 'Isla', 'Jack', 'Ruby', 'Eli', 'Ivy', 'Sam']
const OPS = ['Add', 'Subtract', 'Multiply', 'Divide']

type Fmt = (v: number) => string
const plain: Fmt = (v) => num(v)

function step(
  planPrompt: string,
  plan: string,
  planHint: string,
  expr: string,
  ans: number,
  wrong: number[],
  fmt: Fmt = plain,
  planWrong?: string[],
): WordStep {
  const A = fmt(ans)
  const ws = [...new Set(wrong.filter((w) => Number.isFinite(w) && fmt(w) !== A).map(fmt))]
  let k = 1
  while (ws.length < 2) { const s = fmt(ans + k); if (s !== A && !ws.includes(s)) ws.push(s); k++ }
  return {
    planPrompt,
    plan,
    planWrong: planWrong ?? shuffle(OPS.filter((o) => o !== plan)).slice(0, 2),
    planHint,
    calcPrompt: expr + ' = ?',
    expr,
    answer: A,
    wrong: shuffle(ws).slice(0, 2),
    numeric: ans,
  }
}

type Template = (skill: string) => WordProblem

const T1: Template[] = [
  (skill) => {
    const n = pick(NAMES), a = R(3, 9), b = R(2, 9)
    return { skill, text: `${n} has ${a} shells. A friend gives ${n} ${b} more. How many shells does ${n} have now?`,
      steps: [step('More shells arrive. What do we do?', 'Add', '"Gives more" means the amount gets bigger: add.', `${a} + ${b}`, a + b, [a - b, a + b + 1])], final: `${a + b} shells` }
  },
  (skill) => {
    const a = R(8, 19), b = R(2, 7)
    return { skill, text: `There are ${a} birds on a fence. ${b} fly away. How many birds are left?`,
      steps: [step('Birds fly away. What do we do?', 'Subtract', '"Fly away" means fewer are left: subtract.', `${a} − ${b}`, a - b, [a + b, a - b - 1])], final: `${a - b} birds` }
  },
  (skill) => {
    const n = pick(NAMES), g = R(2, 5), e = pick([2, 5, 10])
    return { skill, text: `${n} has ${g} bags. Each bag has ${e} marbles. How many marbles altogether?`,
      steps: [step(`${g} bags with ${e} in each. What do we do?`, 'Multiply', `Equal groups: ${g} lots of ${e}.`, `${g} × ${e}`, g * e, [g + e, g * e + e])], final: `${g * e} marbles` }
  },
  (skill) => {
    const k = pick([2, 5, 10]), each = R(2, 6), tot = k * each, n = pick(NAMES)
    return { skill, text: `${n} shares ${tot} stickers equally between ${k} friends. How many does each friend get?`,
      steps: [step('Share equally. What do we do?', 'Divide', 'Sharing equally means divide.', `${tot} ÷ ${k}`, each, [tot - k, each + 1])], final: `${each} stickers each` }
  },
]

const T2: Template[] = [
  (skill) => {
    const n = pick(NAMES), boxes = R(3, 8), per = R(4, 12), eaten = R(3, 9)
    const tot = boxes * per
    return { skill, text: `${n} buys ${boxes} boxes of muffins with ${per} muffins in each box. The family eats ${eaten} muffins at breakfast. How many muffins are left?`,
      steps: [
        step('First: how many muffins were bought?', `${boxes} × ${per}`, `${boxes} boxes with ${per} in each is ${boxes} lots of ${per}.`, `${boxes} × ${per}`, tot, [boxes + per, tot + per], plain, [`${boxes} + ${per}`, `${per} − ${boxes}`]),
        step(`Then ${eaten} get eaten. What next?`, `${tot} − ${eaten}`, 'Eaten means fewer are left: subtract.', `${tot} − ${eaten}`, tot - eaten, [tot + eaten, tot - eaten - 10], plain, [`${tot} + ${eaten}`, `${tot} ÷ ${eaten}`]),
      ], final: `${tot - eaten} muffins` }
  },
  (skill) => {
    const n = pick(NAMES), price = R(3, 9), qty = R(2, 5), paid = qty * price < 20 ? 20 : 50
    const cost = qty * price
    return { skill, text: `${n} buys ${qty} comics that cost $${price} each and pays with a $${paid} note. How much change does ${n} get?`,
      steps: [
        step('First: what is the total cost?', `${qty} × $${price}`, `${qty} comics at $${price} each.`, `${qty} × ${price}`, cost, [qty + price, cost + price], (v) => `$${v}`, [`${qty} + $${price}`, `$${paid} − $${price}`]),
        step('Then: how much change?', `$${paid} − $${cost}`, 'Change = money paid − cost.', `${paid} − ${cost}`, paid - cost, [paid + cost, paid - price], (v) => `$${v}`, [`$${paid} + $${cost}`, `$${cost} − $${price}`]),
      ], final: `$${paid - cost} change` }
  },
  (skill) => {
    const n = pick(NAMES), m = pick(NAMES.filter((x) => x !== n)), a = R(24, 68), more = R(12, 35)
    const b = a + more
    return { skill, text: `${n} scored ${a} points in a game. ${m} scored ${more} more than ${n}. How many points did they score together?`,
      steps: [
        step(`First: how many did ${m} score?`, `${a} + ${more}`, `"${more} more than" means add ${more}.`, `${a} + ${more}`, b, [a - more, b + 10], plain, [`${a} − ${more}`, `${a} × ${more}`]),
        step(`Then: how many did ${n} and ${m} score together?`, `${a} + ${b}`, `Together means add both scores: ${n}'s ${a} and ${m}'s ${b}.`, `${a} + ${b}`, a + b, [b - a, a + b + 10], plain, [`${b} − ${a}`, `${b} + ${more}`]),
      ], final: `${a + b} points` }
  },
  (skill) => {
    const teams = R(3, 7), per = R(4, 8), left = R(1, per - 1), kids = teams * per + left
    return { skill, text: `${kids} children want to play. Each team needs exactly ${per} players. How many full teams can be made, and how many children are left over?`,
      steps: [step('Make equal teams. What do we do?', 'Divide', `Split ${kids} into groups of ${per}: divide.`, `${kids} ÷ ${per}`, teams, [teams + 1, kids - per])], final: `${teams} teams, ${left} left over` }
  },
]

const T3: Template[] = [
  (skill) => {
    const n = pick(NAMES), price = R(12, 48) * 5, pc = pick([10, 20, 25, 50])
    const off = price * pc / 100
    return { skill, text: `A pair of runners costs ${money(price)}. ${n} has a voucher for ${pc}% off. How much does ${n} pay?`,
      steps: [
        step(`First: what is ${pc}% of ${money(price)}?`, `${pc}% of ${money(price)}`, `${pc}% is the discount, so find ${pc}% of the price first.`, `${pc}% of ${price}`, off, [price - off, off * 2, price / pc], money, [`${money(price)} − ${pc}`, `${money(price)} ÷ ${pc}`]),
        step('Then: the price after the discount?', `${money(price)} − ${money(off)}`, 'Take the discount away from the price.', `${num(price)} − ${num(off)}`, price - off, [price + off, off], money, [`${money(price)} + ${money(off)}`, `${money(off)} × ${pc}`]),
      ], final: `${money(price - off)}` }
  },
  (skill) => {
    const n = pick(NAMES), laps = R(4, 9), len = pick([250, 400, 500, 800]), target = R(5, 10)
    const ran = laps * len / 1000
    return { skill, text: `${n} runs ${laps} laps of a ${len} m track. ${n}'s goal was ${target} km. How many more kilometres does ${n} still need to run?`,
      steps: [
        step('First: how far did they run, in km?', `${laps} × ${len} m`, `${laps} laps of ${len} m. Then change m to km (÷ 1000).`, `${laps} × ${len} m in km`, ran, [laps * len, ran * 10, laps + len / 1000], (v) => `${num(round(v, 3))} km`, [`${laps} + ${len} m`, `${len} m ÷ ${laps}`]),
        step('Then: how much further to the goal?', `${target} − ${num(ran)}`, 'Distance still to go = goal − distance run.', `${target} − ${num(ran)}`, round(target - ran, 3), [round(target + ran, 3), round(ran - target, 3)], (v) => `${num(round(v, 3))} km`, [`${target} + ${num(ran)}`, `${num(ran)} ÷ ${target}`]),
      ], final: `${num(round(target - ran, 3))} km` }
  },
  (skill) => {
    const d = pick([3, 4, 5, 8]), n = R(1, d - 1), k = R(3, 8), tot = d * k
    const used = n * k
    return { skill, text: `A pizza shop made ${tot} pizzas. By 8 pm, ${n}/${d} of them were sold. How many pizzas were not sold?`,
      steps: [
        step(`First: how many is ${n}/${d} of ${tot}?`, `${tot} ÷ ${d} × ${n}`, `Find 1/${d} (divide by ${d}), then times by ${n}.`, `${tot} ÷ ${d} × ${n}`, used, [k, tot - k, used + k], plain, [`${tot} × ${d} ÷ ${n}`, `${tot} − ${n}`]),
        step('Then: how many were NOT sold?', `${tot} − ${used}`, 'Not sold = total − sold.', `${tot} − ${used}`, tot - used, [tot + used, used], plain, [`${tot} + ${used}`, `${used} − ${n}`]),
      ], final: `${tot - used} pizzas` }
  },
  (skill) => {
    const rows = R(6, 14), seats = R(12, 25), taken = R(30, rows * seats - 20)
    return { skill, text: `A cinema has ${rows} rows with ${seats} seats in each row. ${taken} tickets have been sold. How many seats are still free?`,
      steps: [
        step('First: how many seats in total?', `${rows} × ${seats}`, `${rows} rows of ${seats}.`, `${rows} × ${seats}`, rows * seats, [rows + seats, rows * seats - seats], plain, [`${rows} + ${seats}`, `${seats} − ${rows}`]),
        step('Then: how many are free?', `${rows * seats} − ${taken}`, 'Free = total − sold.', `${rows * seats} − ${taken}`, rows * seats - taken, [rows * seats + taken, taken], plain, [`${rows * seats} + ${taken}`, `${taken} ÷ ${rows}`]),
      ], final: `${rows * seats - taken} seats` }
  },
]

const T4: Template[] = [
  (skill) => {
    const n = pick(NAMES), a = R(2, 5), b = pick([1, 2, 3, 4, 5, 6].filter((x) => x !== a)), k = R(4, 12) * 5, tot = (a + b) * k
    return { skill, text: `${n} and a friend share $${tot} prize money in the ratio ${a}:${b}. How much does ${n} get?`,
      steps: [
        step('First: what is one part worth?', `$${tot} ÷ ${a + b}`, `Ratio ${a}:${b} has ${a + b} parts in total.`, `${tot} ÷ ${a + b}`, k, [tot / a, tot / b, tot - a - b], (v) => `$${num(round(v, 2))}`, [`$${tot} ÷ ${a}`, `$${tot} × ${a}`]),
        step(`Then: how much are ${n}'s ${a} parts worth?`, `${a} × $${k}`, `${n} gets ${a} parts.`, `${a} × ${k}`, a * k, [b * k, k], (v) => `$${v}`, [`${b} × $${k}`, `$${k} + ${a}`]),
      ], final: `$${a * k}` }
  },
  (skill) => {
    const speed = R(6, 22) * 5, h = R(2, 4), extra = R(20, 90), n = pick(NAMES)
    const d = speed * h
    return { skill, text: `${n}'s family drives at ${speed} km/h for ${h} hours, then drives another ${extra} km to the campsite. How far is the campsite?`,
      steps: [
        step('First: distance in the first part?', `${speed} × ${h}`, 'Distance = speed × time.', `${speed} × ${h}`, d, [speed / h, speed + h], (v) => `${num(round(v, 1))} km`, [`${speed} ÷ ${h}`, `${speed} + ${h}`]),
        step('Then: the total distance?', `${d} + ${extra}`, 'Add the extra part of the trip.', `${d} + ${extra}`, d + extra, [d - extra, d + extra * h], (v) => `${v} km`, [`${d} − ${extra}`, `${d} × ${extra}`]),
      ], final: `${d + extra} km` }
  },
  (skill) => {
    const n = pick(NAMES), cost = R(3, 9), fee = R(5, 20), x = R(4, 12), tot = fee + cost * x
    return { skill, text: `Hiring a kayak costs $${fee} plus $${cost} per hour. ${n} paid $${tot}. For how many hours did ${n} hire the kayak?`,
      steps: [
        step('First: how much was paid for the hours, without the fixed fee?', `$${tot} − $${fee}`, `The $${fee} is paid once. The rest is for the hours.`, `${tot} − ${fee}`, tot - fee, [tot + fee, tot / cost], (v) => `$${num(round(v, 2))}`, [`$${tot} ÷ $${fee}`, `$${tot} + $${fee}`]),
        step('Then: how many hours?', `$${tot - fee} ÷ $${cost}`, `Each hour costs $${cost}.`, `${tot - fee} ÷ ${cost}`, x, [x + 1, (tot - fee) * cost, tot / cost], (v) => `${num(round(v, 2))} h`, [`$${tot - fee} × $${cost}`, `$${tot - fee} − $${cost}`]),
      ], final: `${x} hours` }
  },
  (skill) => {
    const old = R(8, 30) * 10, pc = pick([10, 15, 20, 25, 30]), up = Math.random() < 0.5
    const ch = old * pc / 100, nw = up ? old + ch : old - ch
    return { skill, text: `A game console cost $${old} last year. This year the price went ${up ? 'up' : 'down'} by ${pc}%. What is the new price?`,
      steps: [
        step(`First: find ${pc}% of $${old}.`, `${pc}% of $${old}`, `Find the change first: ${pc}/100 × ${old}.`, `${pc}% of ${old}`, ch, [old / pc, old - ch], money, [`$${old} − ${pc}`, `$${old} ÷ ${pc}`]),
        step(`Then: what is the new price, ${up ? 'after it went up' : 'after it went down'}?`, `$${old} ${up ? '+' : '−'} ${money(ch)}`, `The price went ${up ? 'up, so add' : 'down, so subtract'}.`, `${old} ${up ? '+' : '−'} ${num(ch)}`, nw, [up ? old - ch : old + ch, ch], money, [`$${old} ${up ? '−' : '+'} ${money(ch)}`, `${money(ch)} × ${pc}`]),
      ], final: money(nw) }
  },
]

const BANDS: Record<Band, Template[]> = { 1: T1, 2: T2, 3: T3, 4: T4 }

export function wordProblem(band: Band, skill = `words-b${band}`): WordProblem {
  return pick(BANDS[band])(skill)
}
