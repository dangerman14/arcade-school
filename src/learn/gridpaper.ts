/* Handwriting grid paper for written methods: column addition, subtraction (with regrouping) and long multiplication.
   Each input box is a tiny canvas; strokes are read by an on-device digit recogniser (digits.json). */

import { loadMlp, probabilities, type Mlp } from '../lib/mlp'

const PL = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands']
const PS = ['one', 'ten', 'hundred', 'thousand', 'ten thousand']
const DPL = ['tenths', 'hundredths'], DPS = ['tenth', 'hundredth']
export type Kind = 'add' | 'sub' | 'mul' | 'div'
export type Mode = 'guided' | 'live' | 'end'

export interface Cell {
  kind: 'in' | 'carry' | 'scratch'
  id: number
  strokes: [number, number][][]
  val: string | null
  conf: number
  st: '' | 'ok' | 'bad'
  cin: number
  exp: string
  label: string
  ask: string
  explain: string
  /** Why the right answer is right, said once it is written (when the sum is checked as you go) */
  why?: string
  grp?: number
  /**
   * Long multiplication: which part of the sum the box belongs to (1: first row, 2: the tens row, 3: adding them).
   * A later part's boxes are greyed out until the part before is done; its scratch boxes appear only then.
   */
  stage?: number
  /** Short division: a carried digit, written small in front of the next digit so 2 and 5 read as 25 */
  lead?: boolean
  x?: boolean
  /** Read from handwriting (not typed or chosen), so it may have been misread. */
  hand?: boolean
  el?: HTMLElement
  ctx?: CanvasRenderingContext2D
  timer?: ReturnType<typeof setTimeout>
}
/** A printed cell; bar draws the upright of the short-division bracket down its right edge. */
export type Fixed = {
  kind: 'given' | 'op'; text: string | number; bar?: boolean
  /** Subtraction: crossed out once this box (the digit's new value after it lends) is written */
  by?: Cell
  /** Subtraction: a small 1 written in front (it has been lent a ten) once this box is written */
  ten?: Cell
}
/** A top digit crossed out because it lent 1, as on paper. */
export const struck = (f: Fixed) => !!f.by && f.by.val !== null
/** A top digit that has been lent a ten: written with a small 1 in front, so 1 reads as 11. */
export const lent = (f: Fixed) => !!f.ten && f.ten.val !== null
/** A line under a row of the sum; from/to (column indexes, to exclusive) default to the whole width. */
/** stack: a carry row stacked on the row below it, its boxes overhanging the boxes there (used in turn, never together) */
export type Row = { type: 'carry' | 'num'; cells: (Cell | Fixed | null)[]; stack?: boolean } | { type: 'line'; from?: number; to?: number }

let MODEL: Mlp | null = null
let MODEL_P: Promise<Mlp | null> | null = null
export function loadDigits(url = './digits.json') {
  return (MODEL_P ??= loadMlp(url, (m) => { MODEL = m }))
}

const digs = (n: number) => [...String(n)].map(Number).reverse()

export interface GridEvents { onMsg(msg: string, read: string, done: boolean): void; onDone?(fixes: number): void; /** a box was clicked with a mouse */ onMouse?(): void }

function toInput(strokes: [number, number][][]) {
  const pts = strokes.flat()
  if (pts.length < 2) return null
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  for (const p of pts) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]) }
  const w = x1 - x0, h = y1 - y0
  if (Math.max(w, h) < 4) return null
  const s = 18 / Math.max(w, h), cv = document.createElement('canvas')
  cv.width = cv.height = 28
  const x = cv.getContext('2d', { willReadFrequently: true })!
  const dr = (dx: number, dy: number) => {
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, 28, 28)
    x.setTransform(s, 0, 0, s, 14 - (w * s) / 2 - x0 * s + dx, 14 - (h * s) / 2 - y0 * s + dy)
    x.lineWidth = 2.5 / s; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'
    for (const st of strokes) { x.beginPath(); st.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (st.length === 1) x.lineTo(st[0][0] + 0.1, st[0][1]); x.stroke() }
    return x.getImageData(0, 0, 28, 28).data
  }
  let d = dr(0, 0), sm = 0, sx = 0, sy = 0
  for (let i = 0; i < 784; i++) { const v = d[i * 4] / 255; sm += v; sx += v * (i % 28); sy += v * Math.floor(i / 28) }
  if (sm > 0) d = dr(14 - sx / sm, 14 - sy / sm)
  const o = new Float32Array(784)
  for (let i = 0; i < 784; i++) o[i] = d[i * 4] / 255
  return o
}
function predict(v: Float32Array) {
  const [a, b] = probabilities(MODEL!, v).map((p, d) => ({ d, p })).sort((x, y) => y.p - x.p)
  return { d: a.d, p: a.p, alt: b }
}
export interface Reading { d: number; p: number; alt: { d: number; p: number } }
/** Read one handwritten digit from strokes (any coordinate scale). Null if there is too little ink or no model yet. */
export function readDigit(strokes: [number, number][][]): Reading | null {
  if (!MODEL) return null
  const v = toInput(strokes)
  return v ? predict(v) : null
}
export const digitsReady = () => !!MODEL
/** The reader can't separate its top two guesses, e.g. a quick 8 that might be a 5: ask instead of guessing. */
export const unsure = (r: Reading) => r.p < 0.9 && r.alt.p >= 0.08

/**
 * The written method itself, with no drawing: the boxes of the sum, the order to fill them, the
 * guidance for each, and checking. GridPaper draws it as HTML; games draw it on their canvas.
 */
export class Sheet {
  W = 4; rows: Row[] = []; cells: Cell[] = []; order: Cell[] = []; active: Cell | null = null
  msg = ''; read = ''; done = false; fixes = 0; crossed = false; title = ''
  /** A box written in but not yet read. */
  pending: Cell | null = null
  /** The reader wasn't sure: "Did you write 5 or 8?" */
  ask: { c: Cell; opts: number[] } | null = null
  /** Misreads forgiven on this sum: one per sum, so it can't stand in for checking your work. */
  excused = 0
  constructor(public mode: Mode = 'guided') {}
  /* hooks for whoever draws the sheet */
  render() {}
  paint(_c: Cell) {}
  ui() {}
  solved(_fixes: number) {}

  protected cell(kind: Cell['kind'], o: Partial<Cell>): Cell {
    const c: Cell = { kind, id: this.cells.length, strokes: [], val: null, conf: 0, st: '', cin: 0, exp: '', label: '', ask: '', explain: '', ...o }
    this.cells.push(c)
    return c
  }
  protected row(type: 'carry' | 'num'): { type: 'carry' | 'num'; cells: (Cell | Fixed | null)[]; stack?: boolean } { return { type, cells: Array(this.W).fill(null) } }
  protected pc = (i: number) => this.W - 1 - i

  /** Decimal places: a, b and every box are in units of 10^-dp, and a point column is added. */
  dp = 0
  /** Place name of column i (0 = rightmost), counting decimal places. */
  protected pl = (i: number) => (i < this.dp ? DPL[this.dp - 1 - i] : PL[i - this.dp])
  protected ps = (i: number) => (i < this.dp ? DPS[this.dp - 1 - i] : PS[i - this.dp])
  protected fmt = (x: number) => (this.dp ? String(+(x / 10 ** this.dp).toFixed(this.dp)) : String(x))

  set(kind: Kind, a: number, b: number, dp = 0) {
    this.cells = []; this.order = []; this.dp = kind === 'add' || kind === 'sub' ? dp : 0
    if (kind === 'add') this.mkAdd(a, b)
    else if (kind === 'sub') this.mkSub(a, b)
    else if (kind === 'div') this.mkDiv(a, b)
    else this.mkMul(a, b)
    if (this.dp) this.point()
    this.done = false; this.crossed = false; this.fixes = 0; this.read = ''; this.pending = null; this.ask = null; this.excused = 0
    this.active = this.mode === 'guided' ? this.order[0] : null
    this.msg = this.mode === 'guided' ? this.order[0].ask : this.mode === 'live' ? 'Work through the sum. Each box is checked as soon as you write in it.' : 'Work through the whole sum, then press "Check my working".'
    this.render()
  }
  setMode(m: Mode) { this.mode = m }

  /** Put the decimal point in its own column, lined up in every number. */
  protected point() {
    const at = this.pc(this.dp - 1)
    for (const r of this.rows) if (r.type !== 'line') r.cells.splice(at, 0, r.type === 'num' ? { kind: 'given', text: '.' } : null)
    this.W++
  }

  protected mkAdd(a: number, b: number) {
    const n = Math.max(String(a).length, String(b).length, String(a + b).length, this.dp + 1)
    this.W = n + 1
    const ad = digs(a), bd = digs(b), cols: { x: number; y: number; cin: number; s: number }[] = []
    let c = 0
    for (let i = 0; i < n; i++) { const x = ad[i] || 0, y = bd[i] || 0, s = x + y + c; cols.push({ x, y, cin: c, s }); c = s >= 10 ? 1 : 0 }
    const cr = this.row('carry'), ar = this.row('num'), br = this.row('num'), an = this.row('num')
    ad.forEach((d, i) => (ar.cells[this.pc(i)] = { kind: 'given', text: d }))
    bd.forEach((d, i) => (br.cells[this.pc(i)] = { kind: 'given', text: d }))
    br.cells[0] = { kind: 'op', text: '+' }
    for (let i = 1; i < n; i++) {
      const k = cols[i].cin, p = cols[i - 1]
      cr.cells[this.pc(i)] = this.cell('carry', {
        exp: k ? '1' : '', label: `carry into the ${this.pl(i)}`,
        ask: `The ${this.pl(i - 1)} added up to ${p.s}. Is there anything to carry to the ${this.pl(i)}?`,
        explain: k ? `${p.s} ${this.pl(i - 1)} is 1 ${this.ps(i)} and ${p.s % 10} ${this.pl(i - 1)}, so write a small 1 here.` : `Nothing to carry here: the ${this.pl(i - 1)} added up to less than 10.`,
      })
    }
    const last = Math.max(String(a + b).length, this.dp + 1)
    cols.forEach((o, i) => {
      if (i >= last) return
      const t = `${o.x} + ${o.y}${o.cin ? ' + 1 carried' : ''}`
      an.cells[this.pc(i)] = this.cell('in', { exp: String(o.s % 10), cin: o.cin, label: `answer ${this.pl(i)}`, ask: `Add the ${this.pl(i)}: ${t} = ?`, explain: `${t} = ${o.s}. Write ${o.s % 10} here${o.s >= 10 ? ` and carry the 1 to the top of the ${this.pl(i + 1)} column` : ''}.` })
    })
    for (let i = 0; i < last; i++) { if (i && cols[i].cin) this.order.push(cr.cells[this.pc(i)] as Cell); this.order.push(an.cells[this.pc(i)] as Cell) }
    this.rows = [cr, ar, br, { type: 'line' }, an]
    this.title = `${this.fmt(a)} + ${this.fmt(b)} = ${this.fmt(a + b)}`
  }

  /** Subtraction by regrouping: the small box above a column holds the new top digit after it lends 1. */
  protected mkSub(a: number, b: number) {
    const n = Math.max(String(a).length, this.dp + 1)
    this.W = n + 1
    const ad = digs(a), bd = digs(b)
    while (ad.length < n) ad.push(0)
    while (bd.length < this.dp + 1) bd.push(0)
    const cr = this.row('carry'), ar = this.row('num'), br = this.row('num'), an = this.row('num')
    ad.forEach((d, i) => (ar.cells[this.pc(i)] = { kind: 'given', text: d }))
    bd.forEach((d, i) => (br.cells[this.pc(i)] = { kind: 'given', text: d }))
    br.cells[0] = { kind: 'op', text: '−' }
    const top = [...ad]
    const res = digs(a - b), rl = Math.max(String(a - b).length, this.dp + 1)
    while (res.length < rl) res.push(0)
    const lenders = new Map<number, Cell>()
    for (let i = 0; i < n; i++) {
      const y = bd[i] || 0
      let note = ''
      if (top[i] < y) {
        // borrow from the nearest column to the left with something to lend; zeros on the way become 9
        let j = i + 1
        while (top[j] === 0) j++
        const was = top[j], skipped = [...Array(j - i - 1)].map((_, k) => this.pl(i + 1 + k))
        top[j] -= 1
        const L = this.cell('carry', {
          exp: String(top[j]), label: `new ${this.pl(j)} digit after regrouping`,
          ask: skipped.length
            ? `${top[i]} take away ${y} won't work, and there are no ${skipped.join(' or ')} to borrow from. Go to the ${this.pl(j)}: the ${was} becomes what?`
            : `${top[i]} take away ${y} won't work, so regroup: take 1 ${this.ps(j)} from the ${this.pl(j)}. The ${was} becomes what?`,
          explain: skipped.length
            ? `${was} − 1 = ${top[j]}. Cross out the ${was} and write ${top[j]} small above it. That 1 ${this.ps(j)} becomes 10 ${this.pl(j - 1)}.`
            : `${was} − 1 = ${top[j]}. Cross out the ${was} and write ${top[j]} small above it. The ${this.pl(i)} column now has ${top[i] + 10}.`,
        })
        lenders.set(j, L)
        cr.cells[this.pc(j)] = L
        ;(ar.cells[this.pc(j)] as Fixed).by = L
        if (j === i + 1) (ar.cells[this.pc(i)] as Fixed).ten = L
        this.order.push(L)
        for (let k = j - 1; k > i; k--) {
          top[k] = 9
          const Z = this.cell('carry', {
            exp: '9', label: `new ${this.pl(k)} digit after regrouping`,
            ask: `The 0 ${this.pl(k)} now has 10 ${this.pl(k)}. It lends 1 ${this.ps(k)} to the ${this.pl(k - 1)}. How many ${this.pl(k)} are left?`,
            explain: `10 − 1 = 9. Cross out the 0 and write 9 small above it.${k === i + 1 ? ` The ${this.pl(i)} column now has ${top[i] + 10}.` : ''}`,
          })
          lenders.set(k, Z)
          cr.cells[this.pc(k)] = Z
          ;(ar.cells[this.pc(k)] as Fixed).by = Z
          if (k === i + 1) (ar.cells[this.pc(i)] as Fixed).ten = Z
          this.order.push(Z)
        }
        top[i] += 10
        note = ` (after regrouping, the top is ${top[i]})`
      }
      if (i < rl) {
        const ans = this.cell('in', { exp: String(res[i]), label: `answer ${this.pl(i)}`, ask: `Take away the ${this.pl(i)}: ${top[i]} − ${y} = ?${note ? '' : ''}`, explain: `${top[i]} − ${y} = ${top[i] - y}. Write ${top[i] - y} here.` })
        an.cells[this.pc(i)] = ans
        this.order.push(ans)
      }
    }
    // unused carry boxes are not needed for subtraction
    this.rows = [cr, ar, br, { type: 'line' }, an]
    this.title = `${this.fmt(a)} − ${this.fmt(b)} = ${this.fmt(a - b)}`
  }

  protected partial(r: { cells: (Cell | Fixed | null)[] }, m: number, ad: number[], shift: number) {
    let c = 0
    const out: Cell[] = []
    ad.forEach((d, i) => {
      const p = m * d + c, last = i === ad.length - 1, hasC = c > 0
      const t = `${m} × ${d}${hasC ? ` + the ${c} you carried` : ''}`
      const cl = this.cell('in', {
        exp: String(p % 10), cin: c, label: `${PL[i + shift]} of ${m} times`, ask: `${t} = ?`,
        explain: `${m} × ${d} = ${m * d}${hasC ? `, plus ${c} carried = ${p}` : ''}. Write ${p % 10} here${p >= 10 ? (last ? ` and the ${Math.floor(p / 10)} in the next box to the left` : ` and carry the ${Math.floor(p / 10)} (jot it small in the box above the next column)`) : ''}.`,
        why: `${t} = ${p}${p >= 10 ? `: the ${p % 10} goes here${last ? '' : ` and the ${Math.floor(p / 10)} is carried`}` : ''}.`,
      })
      r.cells[this.pc(i + shift)] = cl; out.push(cl)
      c = Math.floor(p / 10)
      if (last && c) {
        // nothing is left to multiply, so what's left over goes straight in the next box: no small carry box
        const e = this.cell('in', {
          exp: String(c), cin: 0, label: `${PL[i + shift + 1]} of ${m} times`,
          ask: `You wrote the ${p % 10} of ${p}. There are no digits left to multiply, so the rest of ${p} goes straight in this box. What is it?`,
          explain: `${p} is ${c} ten${c > 1 ? 's' : ''} and ${p % 10}. The ${p % 10} is written already, and with nothing left to multiply the ${c} doesn't need a small box: write it straight here.`,
          why: `there are no digits left to multiply, so the ${c} from ${p} goes straight in this box.`,
        })
        r.cells[this.pc(i + shift + 1)] = e; out.push(e)
      }
    })
    return out
  }
  protected mkMul(a: number, b: number) {
    const ad = digs(a), bdg = digs(b)
    this.W = Math.max(5, String(a * b).length + 1)
    const sr = this.row('carry'), ar = this.row('num'), br = this.row('num'), p1 = this.row('num')
    for (let i = 1; i < ad.length; i++) sr.cells[this.pc(i)] = this.cell('scratch', { label: 'scratch box for carries' })
    ad.forEach((d, i) => (ar.cells[this.pc(i)] = { kind: 'given', text: d }))
    bdg.forEach((d, i) => (br.cells[this.pc(i)] = { kind: 'given', text: d }))
    br.cells[0] = { kind: 'op', text: '×' }
    const o1 = this.partial(p1, bdg[0], ad, 0)
    if (bdg.length === 1) {
      this.order = o1
      this.rows = [sr, ar, br, { type: 'line' }, p1]
      this.title = `${a} × ${b} = ${a * b}`
      return
    }
    const b0 = bdg[0], b1 = bdg[1]
    const p2 = this.row('num'), sm = this.row('num')
    const z = this.cell('in', { exp: '0', label: 'placeholder zero', ask: `Now multiply by the ${b1} in the tens place. The old carries are crossed out, and new small boxes are on top for this row's carries. What goes in the ones box first?`, explain: `The ${b1} is really ${b1 * 10}, so write 0 here first as a placeholder. The carries from the first row are crossed out; this row's carries go in the new small boxes on top.` })
    p2.cells[this.pc(0)] = z
    const o2 = this.partial(p2, b1, ad, 1)
    ;[z, ...o2].forEach((c) => (c.grp = 2))
    // this row's carries get their own scratch boxes, stacked on the first row's (crossed out by then); they appear when
    // the row starts. Like the first row's, each sits above the column it is added into: this row is shifted one
    // place left by the 0, so 3 × 3 = 9 plus the carried 1 lands in the hundreds, and its box is above the hundreds.
    const sr2 = this.row('carry'); sr2.stack = true
    for (let i = 1; i < ad.length; i++) sr2.cells[this.pc(i + 1)] = this.cell('scratch', { label: 'scratch box for the tens row\'s carries', stage: 2 })
    for (const c of [...o1, ...sr.cells]) if (c && 'id' in c) c.stage = 1
    ;[z, ...o2].forEach((c) => (c.stage = 2))
    p2.cells[0] = { kind: 'op', text: '+' }
    const x1 = digs(a * b0), x2 = digs(a * b1 * 10), n = String(a * b).length
    // adding the two rows: small carry boxes just above the total, as for column addition
    const cr = this.row('carry')
    let c = 0, was = 0
    const o3: Cell[] = []
    for (let i = 0; i < n; i++) {
      const x = x1[i] || 0, y = x2[i] || 0, s = x + y + c, t = `${x} + ${y}${c ? ' + 1 carried' : ''}`
      if (i) {
        const k = this.cell('carry', {
          exp: c ? '1' : '', label: `carry into the total ${PL[i]}`, stage: 3,
          ask: `The ${PL[i - 1]} added up to ${was}. Is there anything to carry to the ${PL[i]}?`,
          explain: c ? `${was} ${PL[i - 1]} is 1 ${PL[i].replace(/s$/, '')} and ${was % 10} ${PL[i - 1]}, so write a small 1 here.` : `Nothing to carry here: the ${PL[i - 1]} added up to less than 10.`,
        })
        cr.cells[this.pc(i)] = k
        if (c) o3.push(k)
      }
      const cl = this.cell('in', { exp: String(s % 10), cin: c, label: `total ${PL[i]}`, ask: `Add the ${PL[i]}: ${t} = ?`, explain: `${t} = ${s}. Write ${s % 10} here${s >= 10 ? ` and carry the 1 to the small box above the ${PL[i + 1]}` : ''}.`, stage: 3 })
      sm.cells[this.pc(i)] = cl; o3.push(cl)
      c = s >= 10 ? 1 : 0; was = s
    }
    this.order = [...o1, z, ...o2, ...o3]
    this.rows = [sr2, sr, ar, br, { type: 'line' }, p1, p2, { type: 'line' }, cr, sm]
    this.title = `${a} × ${b} = ${a * b}`
  }

  /**
   * Short division ("bus stop"), worked from the left: each answer digit goes on top, and what is left over
   * is carried as a small digit in front of the next one. a ÷ b, with any remainder after an "r".
   */
  protected mkDiv(a: number, b: number) {
    const ad = [...String(a)].map(Number), n = ad.length, q = Math.floor(a / b), rem = a % b
    this.W = n + 1 + (rem ? 2 : 0)
    const an = this.row('num'), cr = this.row('carry'), dv = this.row('num')
    dv.cells[0] = { kind: 'given', text: b, bar: true }
    cr.cells[0] = { kind: 'given', text: '', bar: true }
    ad.forEach((d, i) => (dv.cells[1 + i] = { kind: 'given', text: d }))
    const place = (i: number) => PL[n - 1 - i]
    const left = (cur: number) => { const k = Math.floor(cur / b); return `${b} × ${k} = ${b * k}, and ${cur} − ${b * k} = ${cur - b * k}` }
    let carry = 0, last = 0
    for (let i = 0; i < n; i++) {
      const d = ad[i], cur = carry * 10 + d, qd = Math.floor(cur / b), r = cur - qd * b
      if (i > 0) {
        const first = i === 1 && ad[0] < b // b didn't go into the first digit, so all of it is left over
        const k = this.cell('carry', {
          exp: carry ? String(carry) : '', label: `carry into the ${place(i)}`, lead: true,
          ask: first ? `${b} went into ${ad[0]} 0 times, so all of the ${ad[0]} is left over. What small number goes next to the ${d}?` : `What is left over from ${last}? Carry it to the next digit.`,
          explain: carry ? `${first ? `${b} doesn't go into ${ad[0]}, so all of the ${ad[0]} is left over: w` : `${left(last)}. W`}rite a small ${carry} by the ${d}, so you now divide ${cur}.` : 'Nothing is left over, so nothing to carry here.',
          why: first ? `all of the ${ad[0]} is left over, so it moves across to the ${d}, making ${cur}.` : `${left(last)}, so the ${carry} left over moves across to the ${d}, making ${cur}.`,
        })
        cr.cells[1 + i] = k
        if (carry) this.order.push(k)
      }
      last = cur; carry = r
      const t = this.cell('in', {
        exp: String(qd), label: `answer ${place(i)}`, ask: `How many ${b}s go into ${cur}?`,
        explain: qd === 0 && i === 0
          ? `${b} is bigger than ${cur}, so it goes 0 times. Write 0 on top (a 0 at the front doesn't change the answer), and all of the ${cur} is left over.`
          : `${b} × ${qd} = ${b * qd}${r ? `, with ${r} left over` : ''}, and ${b} × ${qd + 1} = ${b * (qd + 1)} is too big. Write ${qd} on top.`,
        why: `${cur} ÷ ${b} = ${qd}${r ? ` with ${r} left over` : ''}${r ? (i < n - 1 ? ', which moves across to the next digit' : ', which is the remainder') : ''}.`,
      })
      an.cells[1 + i] = t
      this.order.push(t)
    }
    if (rem) {
      an.cells[n + 1] = { kind: 'op', text: 'r' }
      const rc = this.cell('in', { exp: String(rem), label: 'remainder', ask: 'There are no digits left. What is left over at the end?', explain: `${left(last)}. Write ${rem} after the r.`, why: `${left(last)}, and there are no digits left, so ${rem} is the remainder.` })
      an.cells[n + 2] = rc
      this.order.push(rc)
    }
    this.rows = [an, { type: 'line', from: 1, to: n + 1 }, cr, dv]
    this.title = `${a} ÷ ${b} = ${q}${rem ? ` r ${rem}` : ''}`
  }

  /**
   * Which part of a long multiplication is being worked on: the part of the first box still to do (in guided mode,
   * the first not yet right). Sums without parts are always on part 0.
   */
  stageNow(): number {
    const c = this.order.find((o) => (this.mode === 'guided' ? !this.okv(o) : o.val === null))
    return c?.stage ?? Math.max(0, ...this.order.map((o) => o.stage ?? 0))
  }
  /** A box of a later part, greyed out and not written in yet */
  locked(c: Cell) { return c.stage !== undefined && c.stage > this.stageNow() }
  /** A scratch box for a part not started yet: not shown */
  hidden(c: Cell) { return c.kind === 'scratch' && this.locked(c) }
  /** What to say when a child taps a box of a later part */
  lockedMsg(c: Cell) { return c.stage === 3 ? 'Finish both multiplication rows first, then add them up.' : 'Finish the first row first: multiply by the ones digit.' }

  /* ---------- checking ---------- */
  okv(c: Cell) { return c.kind === 'carry' && c.exp === '' ? c.val === null || c.val === '0' : c.val === c.exp }
  diag(c: Cell) {
    if (c.cin && c.val !== null && (+c.exp - c.cin + 10) % 10 === +c.val) return `It looks like the carried ${c.cin} was missed. ` + c.explain
    return c.explain
  }
  protected crossOut() {
    if (this.crossed) return
    this.crossed = true
    for (const o of this.cells) if (o.kind === 'scratch' && (o.val !== null || o.strokes.length)) { o.x = true; this.paint(o) }
  }
  /** Take what the reader saw in a box: use it, or ask which of two digits was meant. */
  take(c: Cell, r: Reading) {
    if (unsure(r)) {
      const opts = [r.d, r.alt.d].sort((a, b) => a - b)
      this.ask = { c, opts }; c.val = null; c.st = ''
      this.read = `Did you write ${opts[0]} or ${opts[1]}?`
      this.paint(c); this.ui(); return
    }
    c.val = String(r.d); c.conf = r.p; c.hand = true
    this.read = `Read as ${r.d}.`
    this.judge(c)
  }
  /** Answer "Did you write 5 or 8?": a digit, or null to write it again. */
  choose(d: number | null) {
    const a = this.ask
    if (!a) return
    this.ask = null
    const c = a.c
    if (d === null) { c.strokes = []; c.val = null; this.read = 'Write it again, nice and big.'; this.paint(c); this.ui(); return }
    c.val = String(d); c.conf = 1; c.hand = false
    this.read = `You chose ${d}.`
    this.judge(c)
  }
  /** A box marked wrong that may just have been misread, and can still be forgiven. */
  excusable(): Cell | null {
    if (this.excused >= 1 || this.done) return null
    return this.cells.find((c) => c.st === 'bad' && c.hand) ?? null
  }
  /** "That's not what I wrote": clear the box and don't count it as a mistake. */
  misread(c: Cell) {
    if (this.excusable() !== c) return
    this.excused++
    this.fixes = Math.max(0, this.fixes - 1)
    c.val = null; c.strokes = []; c.st = ''; c.hand = false
    this.msg = 'Sorry, I read that wrong! Write it again, nice and big.'
    this.read = ''
    if (this.mode === 'guided') this.active = c
    this.cells.forEach((x) => this.paint(x))
    this.ui()
  }
  /** Check a box once it holds a value, and move the guidance on. */
  judge(c: Cell) {
    if (c.grp === 2 && c.val !== null) this.crossOut()
    if (c.kind === 'scratch') { c.st = ''; this.paint(c); this.ui(); return }
    if (this.mode === 'end') { c.st = ''; this.done = false; this.paint(c); this.ui(); return }
    const good = this.okv(c)
    c.st = good ? 'ok' : 'bad'
    if (!good) this.fixes++
    if (this.mode === 'guided') {
      if (good) {
        const nx = this.order.find((o) => !this.okv(o))
        this.active = nx ?? null; this.msg = nx ? nx.ask : ''
        if (nx && nx.grp === 2) this.crossOut()
      } else this.msg = `That box reads as ${c.val}. ${this.diag(c)}`
    } else this.msg = good ? (c.why ? `Right: ${c.why}` : 'Looks right. Keep going.') : `That box reads as ${c.val}. Hint: ${c.ask}`
    this.finish()
    this.cells.forEach((x) => this.paint(x))
    this.ui()
  }
  protected finish() {
    const all = this.order.every((o) => this.okv(o)) && this.cells.filter((c) => c.kind === 'carry').every((o) => this.okv(o))
    if (all && !this.done) {
      this.done = true; this.active = null
      this.msg = `Solved: ${this.title}. ` + (this.fixes ? `${this.fixes} box${this.fixes > 1 ? 'es' : ''} needed fixing along the way.` : 'Every box right first time!')
      this.solved(this.fixes)
    }
  }
  checkAll() {
    for (const c of this.cells) if (c.kind !== 'scratch' && (c.val !== null || this.order.includes(c))) c.st = this.okv(c) ? 'ok' : c.val === null ? '' : 'bad'
    const bad = this.order.find((o) => !this.okv(o)) ?? this.cells.find((c) => c.kind === 'carry' && !this.okv(c))
    if (!bad) this.finish()
    else {
      this.fixes++
      this.done = false
      this.msg = bad.val === null ? `Some boxes are still empty. Next: ${bad.ask}` : `The first box to look at is the ${bad.label} (marked red). ${this.diag(bad)}`
    }
    this.cells.forEach((c) => this.paint(c))
    this.ui()
  }
}

export class GridPaper extends Sheet {
  draw: { c: Cell; r: DOMRect; id: number } | null = null
  ro: ResizeObserver
  /** The box picked with a mouse click, for typing or the number pad */
  picked: Cell | null = null

  /** Digits that get crossed out or a small 1, in the order rendered */
  private marked: Fixed[] = []
  constructor(public root: HTMLElement, public ev: GridEvents, mode: Mode = 'guided') {
    super(mode)
    root.addEventListener('pointerdown', this.onDown)
    root.addEventListener('pointermove', this.onMove)
    root.addEventListener('pointerup', this.onUp)
    root.addEventListener('pointercancel', this.onUp)
    root.addEventListener('keydown', this.onKey)
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(root)
    void loadDigits().then(() => this.ui())
  }
  solved(fixes: number) { this.ev.onDone?.(fixes) }
  destroy() {
    this.ro.disconnect()
    this.root.removeEventListener('pointerdown', this.onDown)
    this.root.removeEventListener('pointermove', this.onMove)
    this.root.removeEventListener('pointerup', this.onUp)
    this.root.removeEventListener('pointercancel', this.onUp)
    this.root.removeEventListener('keydown', this.onKey)
    this.cells.forEach((c) => clearTimeout(c.timer))
  }

  /* ---------- drawing ---------- */
  render() {
    const g = this.root
    g.style.setProperty('--w', String(this.W))
    this.marked = []; this.picked = null
    g.innerHTML = this.rows.map((r) => r.type === 'line' ? `<div class="gl" style="margin-left: calc(var(--s) * ${r.from ?? 0}); margin-right: calc(var(--s) * ${r.to !== undefined ? this.W - r.to : 0})"></div>` : r.cells.map((c) => {
      const st = r.stack ? ' stack' : ''
      if (!c) return `<div class="gc ${r.type}${st}"></div>`
      if (c.kind === 'given' || c.kind === 'op') {
        const g = c.by || c.ten ? ` data-g="${this.marked.push(c) - 1}"` : ''
        return `<div class="gc ${r.type} gv${c.kind === 'op' ? ' op' : ''}${c.bar ? ' bstop' : ''}"${g}>${c.ten ? '<i class="ten">1</i>' : ''}<b>${c.text}</b></div>`
      }
      const k = c as Cell
      return `<div class="gc ${r.type}${st} in${k.kind === 'scratch' ? ' sc' : ''}${k.lead ? ' lead' : ''}" data-id="${k.id}" tabindex="0" role="textbox" aria-label="${k.label}"><canvas></canvas><span></span></div>`
    }).join('')).join('')
    g.querySelectorAll<HTMLElement>('.in').forEach((el) => {
      const c = this.cells[+el.dataset.id!]
      c.el = el
      const cv = el.firstChild as HTMLCanvasElement, r = el.getBoundingClientRect(), dp = devicePixelRatio || 1
      cv.width = Math.max(1, r.width * dp); cv.height = Math.max(1, r.height * dp)
      c.ctx = cv.getContext('2d')!; c.ctx.scale(dp, dp)
      this.paint(c)
    })
    this.ui()
  }
  resize() {
    if (this.draw) return
    for (const c of this.cells) {
      if (!c.el || !c.ctx) continue
      const r = c.el.getBoundingClientRect(), dp = devicePixelRatio || 1, cv = c.el.firstChild as HTMLCanvasElement
      if (Math.abs(cv.width - r.width * dp) > 2) { cv.width = r.width * dp; cv.height = r.height * dp; c.ctx.scale(dp, dp); this.paint(c) }
    }
  }
  paint(c: Cell) {
    const x = c.ctx
    if (!x || !c.el) return
    const r = c.el.getBoundingClientRect()
    x.clearRect(0, 0, r.width, r.height)
    x.lineCap = x.lineJoin = 'round'; x.lineWidth = c.kind === 'in' ? 3.2 : 2.4
    x.strokeStyle = c.x ? 'rgba(20,27,45,.18)' : c.val !== null ? 'rgba(47,111,122,.25)' : '#1d2a5f'
    for (const s of c.strokes) { x.beginPath(); s.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1]); x.stroke() }
    if (c.x) { const w = r.width, h = r.height; x.strokeStyle = '#1d2a5f'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(w * 0.18, h * 0.82); x.lineTo(w * 0.82, h * 0.18); x.stroke() }
    ;(c.el.lastChild as HTMLElement).textContent = c.val ?? ''
    c.el.classList.toggle('xd', !!c.x)
    c.el.classList.toggle('ok', c.st === 'ok'); c.el.classList.toggle('bad', c.st === 'bad')
    c.el.classList.toggle('act', this.active === c || this.ask?.c === c || this.picked === c); c.el.classList.toggle('unsure', c.val !== null && c.conf < 0.6)
    this.marks()
    this.stages()
  }
  /** Grey out the boxes of later parts, and hide their scratch boxes */
  private stages() {
    for (const k of this.cells) if (k.el && k.stage !== undefined) { k.el.classList.toggle('later', this.locked(k)); k.el.classList.toggle('unseen', this.hidden(k)) }
  }
  /** Cross out the digits that lent 1, and put a small 1 in front of the ones they lent to. */
  private marks() {
    this.root.querySelectorAll<HTMLElement>('[data-g]').forEach((el) => {
      const f = this.marked[+el.dataset.g!]
      el.classList.toggle('xo', struck(f)); el.classList.toggle('tn', lent(f))
    })
  }
  ui() {
    const status = MODEL ? '' : 'Loading the handwriting reader… you can tap a box and type meanwhile.'
    this.ev.onMsg(this.msg, this.read || status, this.done)
  }

  private recog(c: Cell) {
    clearTimeout(c.timer)
    if (this.pending === c) this.pending = null
    if (!c.strokes.length || c.val !== null) return
    if (!MODEL) { this.read = 'The reader is still loading. Tap the box and type the digit.'; this.ui(); return }
    const r = readDigit(c.strokes)
    if (!r) { c.strokes = []; this.paint(c); return }
    this.take(c, r)
  }

  /* ---------- input ---------- */
  private onDown = (e: PointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.in')
    if (!el) return
    e.preventDefault()
    const c = this.cells[+el.dataset.id!]
    if (this.locked(c)) { this.msg = this.lockedMsg(c); this.ui(); return }
    if (this.pending && this.pending !== c) this.recog(this.pending)
    // a mouse click picks the box to type into: digits drawn with a mouse are too hard to read
    if (e.pointerType === 'mouse') { this.pick(c); this.ev.onMouse?.(); return }
    // writing over a box that asked "5 or 8?" means "I'll write it again"
    if (this.ask?.c === c) this.choose(null)
    clearTimeout(c.timer)
    if (c.val !== null || c.x) { c.val = null; c.strokes = []; c.st = ''; c.x = false; c.hand = false }
    const r = el.getBoundingClientRect()
    c.strokes.push([[e.clientX - r.left, e.clientY - r.top]])
    this.draw = { c, r, id: e.pointerId }
    el.setPointerCapture(e.pointerId)
    this.paint(c)
  }
  private onMove = (e: PointerEvent) => {
    const d = this.draw
    if (!d || d.id !== e.pointerId) return
    const s = d.c.strokes[d.c.strokes.length - 1]
    s.push([e.clientX - d.r.left, e.clientY - d.r.top])
    const x = d.c.ctx!, p = s[s.length - 2], q = s[s.length - 1]
    x.lineCap = 'round'; x.lineWidth = d.c.kind === 'in' ? 3.2 : 2.4; x.strokeStyle = '#1d2a5f'
    x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke()
  }
  private onUp = (e: PointerEvent) => {
    const d = this.draw
    if (!d || d.id !== e.pointerId) return
    this.draw = null; this.pending = d.c
    d.c.timer = setTimeout(() => this.recog(d.c), 750)
  }
  private onKey = (e: KeyboardEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.in')
    if (!el) return
    if (/^[0-9]$/.test(e.key) || e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); this.put(this.cells[+el.dataset.id!], e.key) }
  }
  /** Pick a box to type into, and put the keyboard focus on it. */
  pick(c: Cell | null) {
    this.picked = c
    c?.el?.focus({ preventScroll: true })
    this.cells.forEach((x) => this.paint(x))
  }
  /** The number pad: type into the picked box (or the one the guidance is on, or the next empty one). */
  type(k: string) {
    const c = this.picked ?? this.active ?? this.order.find((o) => o.val === null)
    if (c) this.put(c, k)
  }
  /** A typed digit (or a deletion) in a box; the focus then moves on to the box to fill next. */
  put(c: Cell, k: string) {
    if (this.locked(c)) { this.msg = this.lockedMsg(c); this.ui(); return }
    if (/^[0-9]$/.test(k)) {
      if (this.ask?.c === c) this.ask = null
      c.x = false; c.hand = false; c.val = k; c.conf = 1; c.strokes = []; this.read = `Typed ${k}.`
      this.judge(c)
      if (c.st === 'bad') { this.pick(c); return }
      // then the first box still empty, in the method's order (a scratch box, not in the order, keeps the focus)
      this.pick(this.mode === 'guided' ? this.active : !this.order.includes(c) ? c : this.order.find((o) => o.val === null) ?? null)
    } else { c.x = false; c.val = null; c.strokes = []; c.st = ''; this.paint(c) }
  }
}

/**
 * Numbers for a written-method practice sum, sized by tier, as [a, b, decimal places].
 * add: 1-3 = 2-4 digits, 4 = decimals. sub: 1-3 = 2-4 digits, 4 = borrowing across zeros, 5 = decimals.
 * mul: 1 = 2-digit × 1, 2 = 3-digit × 1, 3 = 2-digit × 2-digit, 4 = 3-digit × 2-digit.
 * div (short division by 1 digit): 1 = exact; 2 = 2-3 digits with a remainder; 3 = 3-4 digits with a remainder.
 */
export function gridNumbers(kind: Kind, tier: number): [number, number, number] {
  const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
  // a decimal to 1 or 2 places, in hundredths
  const dec = () => R(1, 60) * 100 + (Math.random() < 0.4 ? R(1, 9) * 10 : R(1, 99))
  if (kind === 'add') {
    if (tier >= 4) {
      for (;;) { const a = dec(), b = dec(); if ((a % 10) + (b % 10) >= 10 || (a % 100) + (b % 100) >= 100) return [a, b, 2] }
    }
    const lo = tier === 1 ? 12 : tier === 2 ? 120 : 1200, hi = lo * 8
    let a, b
    do { a = R(lo, hi); b = R(lo, hi) } while ((a % 10) + (b % 10) < 10)
    return [a, b, 0]
  }
  if (kind === 'sub') {
    if (tier >= 5) {
      for (;;) { const a = dec(), b = dec(); if (a - b >= 100 && (a % 10 < b % 10 || a % 100 < b % 100)) return [a, b, 2] }
    }
    if (tier === 4) {
      // a zero in the tens (and sometimes the hundreds) that the ones must borrow across: 4003 − 1287
      for (;;) {
        const o = R(0, 7), a = R(2, 9) * 1000 + (Math.random() < 0.5 ? 0 : R(1, 9) * 100) + o, b = R(101, a - 1)
        if (b % 10 > o) return [a, b, 0]
      }
    }
    const digits = tier === 1 ? 2 : tier === 2 ? 3 : 4
    for (;;) {
      const a = R(10 ** (digits - 1) + 1, 10 ** digits - 1), b = R(10 ** (digits - 2) + 1, a - 1)
      const ad = digs(a)
      if (ad.slice(1).some((d) => d === 0)) continue // no lending through zeros
      if (ad[0] >= (b % 10)) continue // make sure there is at least one regroup
      return [a, b, 0]
    }
  }
  if (kind === 'div') {
    // like y5-div: exact at tier 1, then with a remainder; at least one carry along the way
    for (;;) {
      const d = R(3, 9), qu = tier === 1 ? R(12, 30) : tier === 2 ? R(21, 99) : R(102, 199), r = tier === 1 ? 0 : R(1, d - 1), n = d * qu + r
      let c = 0, carried = false
      for (const x of [...String(n)].map(Number).slice(0, -1)) { c = (c * 10 + x) % d; if (c) carried = true }
      if (carried) return [n, d, 0]
    }
  }
  if (tier === 1) return [R(12, 99), R(3, 9), 0]
  if (tier === 2) return [R(102, 499), R(3, 9), 0]
  if (tier === 3) return [R(23, 98), R(12, 49), 0]
  return [R(123, 789), R(12, 49), 0]
}

/**
 * The written method for a sum such as "30 ÷ 8" or "7 − 5.6", for grid paper in a word problem, or null when
 * there is none worth writing out (a times-table fact, a sum to do in your head, or one grid paper can't set out).
 * Decimals (adding and taking away only) come back in tenths or hundredths, with their places in dp.
 */
export function gridSum(expr: string): { kind: Kind; a: number; b: number; dp: number } | null {
  const m = /^\s*(\d+(?:\.\d{1,2})?)\s*([+−\-×÷])\s*(\d+(?:\.\d{1,2})?)\s*$/.exec(expr)
  if (!m) return null
  const [, x, op, y] = m, places = (s: string) => s.split('.')[1]?.length ?? 0
  const dp = Math.max(places(x), places(y)), sc = (s: string) => Math.round(parseFloat(s) * 10 ** dp)
  const kind: Kind = op === '+' ? 'add' : op === '×' ? 'mul' : op === '÷' ? 'div' : 'sub'
  if (dp && (kind === 'mul' || kind === 'div')) return null
  let a = sc(x), b = sc(y)
  const big = Math.max(a, b) / 10 ** dp
  // a decimal is worth setting out even when small: lining up the points is the point
  if (kind === 'add') return dp || (big >= 10 && (a + b) >= 20) ? { kind, a, b, dp } : null
  if (kind === 'sub') return a > b && (dp || a >= 10) ? { kind, a, b, dp } : null
  if (kind === 'mul') {
    if (a < b) [a, b] = [b, a]
    // a times-table fact is for remembering, and grid paper sets out at most a two-digit multiplier
    return a > 12 && b >= 2 && b <= 99 && a < 10000 ? { kind, a, b, dp: 0 } : null
  }
  // short division: one-digit divisors, and not a times-table fact
  return b >= 2 && b <= 9 && a >= 20 && a < 100000 && !(a % b === 0 && a / b <= 12) ? { kind, a, b, dp: 0 } : null
}
