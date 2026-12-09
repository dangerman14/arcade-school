import {
  X, lv, W, H, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, INK, spr, bg, TO, TP, pill, fit, burst, ring, SFX, button, inRect, pstar, shake,
  type Game, type GameCtx, type GameInfo,
} from './engine'
import { Sheet, readDigit, loadDigits, digitsReady, gridNumbers, struck, lent, type Cell, type Kind, type Mode, type Fixed as GridFixed } from '../learn/gridpaper'

const ROUNDS = 3
/** A stacked carry row moves the rows below down by this share of its height: the rest overhangs */
const STACK = 0.68
/** A written method is guided box by box for its first goes, whatever the level. */
export const GUIDED_GOES = 2
/** Where the grid paper starts: with the whole canyon showing, and at most this high up while writing */
const PAPER_FULL = 204, PAPER_MIN = 124
/** The biggest box on the paper */
const BOX_MAX = 70
const PAPER = '#f3ead6', GRIDLINE = '#e2d6bb', PEN = '#1d2a5f'
const ROCK = '#7a4530', ROCK_DK = '#5a3122', ROCK_LT = '#b8693f', STONE = '#a2988a'
const CHECK = { x: 516, y: 424, w: 112, h: 40 }
/** The number pad shown on a computer (clicking a box picks it; drawing digits with a mouse is too hard) */
const PAD = { x: 516, w: 112, k: 34, g: 5, keys: [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['0', '⌫']] }
const PAD_Y = CHECK.y - 10 - (4 * PAD.k + 3 * PAD.g)
/** A computer with a mouse or trackpad and no touch screen as its main pointer */
const mouseFirst = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches

interface Box { c: Cell; x: number; y: number; w: number; h: number; col: number; small: boolean; top?: boolean }
/** The colour of the child's own writing, for regrouping marks */
const PENCIL = '#1d2a5f'
interface Fixed { x: number; y: number; text: string; op: boolean; h: number; bar?: boolean; w?: number; f?: GridFixed }
/** One bridge: which written method, and its tier in gridNumbers. */
interface Step { k: Kind; t: number }
interface Crate { x0: number; x1: number; t: number; label: string }

/**
 * Written methods on grid paper build a bridge. Each column of the sum stands over a pillar in the canyon:
 * every box written correctly adds a stone to its column's pillar, and every carry (or regroup) is swung
 * across by the crane. Finish the sum and the deck goes down so the critters can cross.
 */
class Bridge implements Game {
  c!: GameCtx
  sheet!: Sheet
  kind: Kind = 'add'; tier = 1; dp = 0; plan: Step[] = []
  round = 0; fixesAll = 0; perfect = 0; stars: number[] = []
  boxes: Box[] = []; fixed: Fixed[] = []; lines: { y: number; x0: number; x1: number }[] = []; cs = 50; x0 = 0; cols: number[] = []
  /** The top of the paper while writing (from the layout), and where it is drawn now: it slides down to show the whole canyon once the sum is done. */
  top = PAPER_FULL; P = PAPER_FULL
  get deck() { return Math.round(30 + (this.P - 30) * 0.55) }
  get river() { return this.P - 10 }
  /** How far the paper is drawn below where it was laid out */
  get dy() { return this.P - this.top }
  /** "Did you write 5 or 8?": a panel above or below the box it asks about, so it never covers it */
  askRect() {
    const b = this.sheet.ask && this.boxOf(this.sheet.ask.c), low = !!b && b.y + b.h / 2 < (this.top + H) / 2
    return { x: 180, y: low ? H - 162 : 44, w: 280, h: 150 }
  }
  askBtn(i: number) { const a = this.askRect(); return { x: 226 + i * 118, y: a.y + 40, w: 70, h: 66 } }
  again() { const a = this.askRect(); return { x: 230, y: a.y + 114, w: 180, h: 28 } }
  excuse() { return { x: 200, y: Math.max(40, this.top - 58), w: 240, h: 34 } }
  ph: 'write' | 'deck' | 'cross' | 'done' | 'over' = 'write'; pt = 0; t = 0
  pen: Box | null = null; pending: Box | null = null; pendT = 0; focus: Box | null = null
  okAt = new Map<number, number>(); crates: Crate[] = []; bad = false
  critters: { x: number; delay: number; home: boolean }[] = []
  note: { t: string; c: string; life: number } | null = null

  /** Show the number pad: on a computer, or once a box is clicked with a mouse */
  pad = mouseFirst()
  init(c: GameCtx) { this.c = c; void loadDigits(); this.plan = this.makePlan(); this.next() }
  get d() { return lv(this.c) }
  /** Low levels guide box by box; then each box is checked as you go; at the top, you check at the end. */
  get mode(): Mode { return this.c.relaxed || this.d <= 1 ? 'guided' : this.d <= 3 ? 'live' : 'end' }
  /** Each written method is new at first: it is guided box by box until it has been done GUIDED_GOES times. */
  method(k: Kind, t: number) {
    if (k === 'div') return t === 1 ? 'div' : 'div-r'
    if (k === 'mul') return t <= 2 ? 'mul1' : 'mul2'
    if (k === 'add') return t >= 4 ? 'dec-add' : 'add'
    return t >= 5 ? 'dec-sub' : t === 4 ? 'sub-zeros' : 'sub'
  }
  fresh(k: Kind, t: number) { return (this.c.methodSeen?.(this.method(k, t)) ?? GUIDED_GOES) < GUIDED_GOES }

  /**
   * Three bridges, chosen by working year; the level adds digits, then the harder written methods:
   * borrowing across zeros, decimals, and 3-digit × 2-digit long multiplication.
   */
  makePlan(): Step[] {
    const y = this.c.year, d = this.d
    const either = (a: Step, b: Step) => (Math.random() < 0.5 ? a : b)
    const add = (t: number): Step => ({ k: 'add', t }), sub = (t: number): Step => ({ k: 'sub', t }), mul = (t: number): Step => ({ k: 'mul', t }), div = (t: number): Step => ({ k: 'div', t })
    const dec = () => either(add(4), sub(5))
    if (y <= 2) { const t = d >= 4 ? 2 : 1; return [add(t), sub(t), add(t)] }
    if (y === 3) { const t = d >= 2 ? 2 : 1; return [add(t), sub(t), either(add(t), sub(t))] }
    if (y === 4) return [add(d >= 3 ? 3 : 2), sub(d >= 5 ? 4 : d >= 3 ? 3 : 2), mul(d >= 3 ? 2 : 1)]
    if (y === 5) return [mul(d >= 5 ? 4 : d >= 3 ? 3 : 2), div(d >= 3 ? 2 : 1), d >= 2 ? either(dec(), sub(d >= 3 ? 4 : 3)) : either(add(3), sub(3))]
    if (y === 6) return [mul(d >= 3 ? 4 : 3), div(d >= 3 ? 3 : 2), either(dec(), sub(4))]
    return [mul(4), div(3), either(dec(), sub(4))]
  }
  skillFor(k: Kind, t: number) {
    if (k === 'mul') return t === 1 ? 'y4-mult' : 'y5-mult'
    if (k === 'div') return 'y5-div'
    if ((k === 'add' && t >= 4) || (k === 'sub' && t >= 5)) return 'y5-dec'
    return `${t === 1 ? 'y2' : 'y3'}-${k}`
  }

  /* ---------- flow ---------- */
  next() {
    this.round++
    if (this.round > ROUNDS) { this.finish(); return }
    const step = this.plan[this.round - 1]
    this.kind = step.k; this.tier = step.t
    const [a, b, dp] = gridNumbers(this.kind, this.tier)
    this.dp = dp
    const fresh = this.fresh(this.kind, this.tier)
    this.sheet = new Sheet(fresh ? 'guided' : this.mode)
    this.sheet.solved = (f) => this.solved(f)
    this.sheet.set(this.kind, a, b, dp)
    this.layout()
    this.okAt.clear(); this.crates = []; this.bad = false; this.pen = null; this.pending = null
    // without step-by-step guidance, the first box to fill (a regrouping before the answer it's for) is highlighted
    this.focus = this.boxOf(this.sheet.active) ?? this.boxOf(this.sheet.order.find((o) => o.val === null))
    this.critters = [0, 1, 2].map((i) => ({ x: this.gapR() + 34 + i * 34, delay: i * 0.35, home: false }))
    this.ph = 'write'; this.pt = 0
    const how = this.kind === 'mul' ? 'Multiply' : this.kind === 'add' ? 'Add' : this.kind === 'div' ? 'Divide' : 'Take away'
    const sum = this.sheet.title.split(' = ')[0]
    this.note = fresh && this.mode !== 'guided' ? { t: `Bridge ${this.round}: ${sum}. ${this.c.methodSeen?.(this.method(this.kind, this.tier)) ? 'One more guided go: I' : 'I'}'ll guide you one box at a time.`, c: NAVY, life: 4 }
      : this.kind === 'div' ? { t: `Bridge ${this.round}: ${sum}. Short division works from the left: answers go on top, and what's left over is carried to the next digit.`, c: NAVY, life: 5 }
      : this.dp ? { t: `Bridge ${this.round}: ${sum}. The decimal points are lined up for you. Start with the hundredths!`, c: NAVY, life: 4 }
      : this.round === 1 ? { t: `${how} on the grid paper: write one digit in each box with your finger. Start with the ones!`, c: NAVY, life: 5 }
      : { t: `Bridge ${this.round}: ${sum}`, c: NAVY, life: 2.5 }
  }
  solved(fixes: number) {
    this.fixesAll += fixes; if (!fixes) this.perfect++
    const s = fixes === 0 ? 3 : fixes <= 2 ? 2 : 1
    this.stars.push(s)
    this.c.report(this.skillFor(this.kind, this.tier), fixes === 0, Math.min(3, this.tier) as 1 | 2 | 3)
    this.c.methodDone?.(this.method(this.kind, this.tier))
    this.ph = 'deck'; this.pt = 0; this.pen = null; this.pending = null
    SFX.win()
  }
  finish() {
    if (this.ph === 'over') return
    this.ph = 'over'
    this.c.end({
      title: 'All the critters are home!',
      stars: this.fixesAll <= 1 ? 3 : this.fixesAll <= 4 ? 2 : 1,
      lines: [`${ROUNDS} bridges built · ${this.perfect} perfect`, this.fixesAll ? `${this.fixesAll} box${this.fixesAll > 1 ? 'es' : ''} needed fixing` : 'Every box right first time!'],
    })
  }

  /* ---------- layout: the sheet's rows become boxes on the paper ---------- */
  layout() {
    // a stacked carry row takes only part of its height: its boxes overhang the carry boxes below
    const s = this.sheet, U = s.rows.reduce((u, r) => u + (r.type === 'line' ? 0.2 : r.type === 'carry' ? (r.stack ? 0.62 * STACK : 0.62) : 1), 0)
    // the canyon shrinks as far as it needs to (down to a strip) so the boxes can be big
    // checking at the end: keep the sum clear of the Check button in the bottom right corner
    // the number pad takes the right-hand side (with checking at the end, the sum is on the left already)
    const side = this.pad && s.mode !== 'end' ? PAD.w + 16 : 0
    const end = s.mode === 'end', room = (end ? 450 : 520) - side, mid = end ? 262 : W / 2 - side / 2
    const want = Math.min(BOX_MAX, room / s.W)
    this.top = Math.max(PAPER_MIN, Math.min(PAPER_FULL, Math.round(H - 26 - U * want)))
    const cs = (this.cs = Math.floor(Math.min(BOX_MAX, (H - this.top - 26) / U, room / s.W)))
    this.x0 = Math.round(mid - (s.W * cs) / 2)
    let y = this.top + 12 + Math.max(0, (H - this.top - 26 - U * cs) / 2)
    this.boxes = []; this.fixed = []; this.lines = []
    for (const r of s.rows) {
      if (r.type === 'line') { this.lines.push({ y: y + cs * 0.1, x0: this.x0 + (r.from ? r.from * cs - 2 : 4), x1: this.x0 + (r.to ?? s.W) * cs - 4 }); y += cs * 0.2; continue }
      const rh = r.type === 'carry' ? cs * 0.62 : cs, small = r.type === 'carry'
      r.cells.forEach((k, j) => {
        if (!k) return
        const cx = this.x0 + j * cs
        if ('kind' in k && (k.kind === 'given' || k.kind === 'op')) { this.fixed.push({ x: cx + cs / 2, y: y + rh / 2, text: String(k.text), op: k.kind === 'op', h: rh, bar: k.bar, w: cs, f: k }); return }
        // a carried digit in short division sits up and in front of the next digit, as it is written on paper
        const c = k as Cell, w = small ? cs * 0.62 : cs - 6, h = rh - (small ? 4 : 6), lead = c.lead ? cs * 0.36 : 0
        this.boxes.push({ c, x: cx + (cs - w) / 2 - lead - (r.stack ? w * 0.28 : 0), y: y + (rh - h) / 2 + lead * 0.45, w, h, col: j, small, top: r.stack })
      })
      y += r.stack ? rh * STACK : rh
    }
    // stacked boxes are drawn last, over the boxes they overhang (and taps find them first)
    this.boxes.sort((a, b) => Number(!!a.top) - Number(!!b.top))
    // laid out again mid-sum (the number pad appeared): keep hold of the same boxes
    this.focus = this.focus && this.boxOf(this.focus.c); this.pen = this.pen && this.boxOf(this.pen.c); this.pending = this.pending && this.boxOf(this.pending.c)
    const orderIds = new Set(s.order.map((c) => c.id))
    this.cols = [...new Set(this.boxes.filter((b) => orderIds.has(b.c.id)).map((b) => b.col))].sort((a, b) => a - b)
  }
  boxOf(c: Cell | null | undefined) { return c ? this.boxes.find((b) => b.c === c) ?? null : null }
  colX(j: number) { return this.x0 + (j + 0.5) * this.cs }
  gapL() { return this.x0 + this.cols[0] * this.cs - 4 }
  gapR() { return this.x0 + (this.cols[this.cols.length - 1] + 1) * this.cs + 4 }

  /* ---------- writing ---------- */
  recog(b: Box) {
    this.pending = null
    const c = b.c
    if (!c.strokes.length || c.val !== null) return
    const r = readDigit(c.strokes)
    if (!r) {
      if (!digitsReady()) { this.sheet.read = 'Loading the handwriting reader…'; this.pending = b; this.pendT = 0.5 }
      else c.strokes = []
      return
    }
    this.judge(() => this.sheet.take(c, r))
    if (c.val !== null) this.advance(c)
  }
  /**
   * Without step-by-step guidance, move the highlight on to the first box still empty, in the order the method
   * goes (so a regrouping skipped is next, before the next answer), but stay on a box marked wrong.
   */
  advance(c: Cell) {
    if (this.sheet.mode === 'guided' || c.st === 'bad') return
    const nx = this.sheet.order.find((o) => o.val === null)
    this.focus = this.boxOf(nx) ?? this.focus
  }
  /** Run a check on the sheet, then turn what changed into stones, crates and tumbles. */
  judge(run: () => void) {
    const before = new Map(this.boxes.map((b) => [b.c.id, b.c.st]))
    run()
    this.note = null
    this.bad = false
    for (const b of this.boxes) {
      const was = before.get(b.c.id), now = b.c.st
      if (now === was) continue
      if (now === 'ok' && this.sheet.order.includes(b.c)) {
        this.okAt.set(b.c.id, this.t); SFX.pop()
        if (b.c.kind === 'carry' && b.c.exp !== '') this.crate(b)
      } else if (now === 'bad') {
        this.bad = true; SFX.bad(); shake(4)
        const x = this.colX(b.col); burst(x, this.deck + 10, [STONE, '#6d655a', WHITE], 14, 160); ring(x, this.river, TEAL, 30)
      }
    }
    if (this.sheet.mode === 'guided') this.focus = this.boxOf(this.sheet.active) ?? this.focus
  }
  /** A carry swings left into the next column; a regroup lends a ten to the column on its right. */
  crate(b: Box) {
    // a carry swings left; a regroup lends to the right; a division remainder moves right to the next digit
    const k = this.kind, from = k === 'sub' ? b.col : k === 'div' ? b.col - 1 : b.col + 1, to = k === 'sub' ? b.col + 1 : b.col
    this.crates.push({ x0: this.colX(from), x1: this.colX(to), t: 0, label: k === 'sub' ? '10' : b.c.exp })
    SFX.whoosh()
  }
  check() {
    if (this.sheet.mode !== 'end' || this.ph !== 'write') return
    this.judge(() => this.sheet.checkAll())
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    this.t += dt
    if (this.note) { this.note.life -= dt; if (this.note.life <= 0) this.note = null }
    if (this.pending && !this.pen) { this.pendT -= dt; if (this.pendT <= 0) this.recog(this.pending) }
    this.crates = this.crates.filter((k) => (k.t += dt) < 1.1)
    // the paper slides up to make room while writing, and down to show the canyon when the bridge goes down
    const to = this.ph === 'write' ? this.top : PAPER_FULL
    this.P += (to - this.P) * Math.min(1, dt * 7); if (Math.abs(to - this.P) < 0.5) this.P = to
    if (this.ph === 'deck') { this.pt += dt; if (this.pt > 1.1) { this.ph = 'cross'; this.pt = 0 } }
    else if (this.ph === 'cross') {
      this.pt += dt
      for (const k of this.critters) if (!k.home && this.pt > k.delay) { k.x -= 150 * dt; if (k.x <= 52) { k.home = true; SFX.coin(); burst(52, this.deck - 20, [SUN, WHITE], 8, 120) } }
      if (this.critters.every((k) => k.home)) { this.ph = 'done'; this.pt = 0 }
    } else if (this.ph === 'done') { this.pt += dt; if (this.pt > 2.4) this.next() }
  }

  /* ---------- drawing ---------- */
  draw() {
    bg('bg_canyon')
    this.drawCanyon()
    this.drawHud()
    this.drawPaper()
    const msg = this.message()
    if (msg) pill(msg.t, W / 2, 58, fit(msg.t, 16, 600), msg.c, WHITE, 14, 616)
    if (this.ph === 'write') this.drawAsk()
  }
  message(): { t: string; c: string } | null {
    if (this.ph === 'done') {
      const s = this.stars[this.stars.length - 1]
      return { t: s === 3 ? 'Perfect bridge! Every box right first time.' : `Bridge built! ${this.sheet.fixes} box${this.sheet.fixes > 1 ? 'es' : ''} needed fixing.`, c: TEAL }
    }
    if (this.ph !== 'write' || this.sheet.ask) return null
    if (this.note) return this.note
    return this.sheet.msg ? { t: this.sheet.msg, c: this.bad ? CORAL : NAVY } : null
  }
  drawCanyon() {
    const L = this.gapL(), R = this.gapR()
    // the gap, the river and both cliffs
    X.fillStyle = '#3b2b30'; X.fillRect(L, this.deck, R - L, this.P - this.deck)
    X.fillStyle = '#2f6f7a'; X.fillRect(L, this.river - 6, R - L, this.P - this.river + 6)
    X.fillStyle = '#5fa6a8'; for (let i = 0; i < 4; i++) X.fillRect(L + ((i * 53 + this.t * 30) % Math.max(20, R - L - 16)), this.river - 2 + (i % 2) * 5, 12, 2)
    const cliff = (x0: number, x1: number) => {
      X.fillStyle = ROCK; X.fillRect(x0, this.deck, x1 - x0, this.P - this.deck)
      X.fillStyle = ROCK_DK; for (let y = this.deck + 18; y < this.P; y += 16) X.fillRect(x0, y, x1 - x0, 3)
      X.fillStyle = ROCK_LT; X.fillRect(x0, this.deck, x1 - x0, 5)
      X.fillStyle = '#6f8a4a'; X.fillRect(x0, this.deck - 3, x1 - x0, 4)
    }
    cliff(0, L); cliff(R, W)
    X.fillStyle = INK; X.fillRect(L - 2, this.deck, 2, this.P - this.deck); X.fillRect(R, this.deck, 2, this.P - this.deck)
    spr('burrow', 52, this.deck - 24, 0, { n: 0.66 })
    spr('crane', W - 44, this.deck - 34, 0, { n: 0.9 })
    // pillars: one per column of the sum, a stone for every box done right
    const top = this.deck + 8, orderIds = new Set(this.sheet.order.map((c) => c.id))
    for (const j of this.cols) {
      const x = this.colX(j), pw = Math.min(this.cs * 0.8, 46)
      const mine = this.boxes.filter((b) => b.col === j && orderIds.has(b.c.id))
      const sh = (this.river - top) / mine.length
      X.globalAlpha = 0.28; X.strokeStyle = WHITE; X.lineWidth = 1; X.setLineDash([3, 3]); X.strokeRect(x - pw / 2, top, pw, this.river - top); X.setLineDash([]); X.globalAlpha = 1
      const done = mine.filter((b) => b.c.st === 'ok').sort((a, b) => (this.okAt.get(a.c.id) ?? 0) - (this.okAt.get(b.c.id) ?? 0))
      done.forEach((b, i) => {
        const age = this.t - (this.okAt.get(b.c.id) ?? -9), drop = age < 0.3 ? (1 - age / 0.3) * 70 : 0
        const y = this.river - (i + 1) * sh - drop
        X.fillStyle = INK; X.fillRect(x - pw / 2 - 1, y - 1, pw + 2, sh + 1)
        X.fillStyle = STONE; X.fillRect(x - pw / 2, y, pw, sh - 1)
        X.fillStyle = '#c4baa9'; X.fillRect(x - pw / 2, y, pw, 2)
        if (sh >= 11) TP(b.c.val ?? '', x, y + sh / 2, Math.min(15, sh - 3), NAVY)
      })
    }
    // the deck goes down from the ones side when the sum is solved
    if (this.ph !== 'write') {
      const k = this.ph === 'deck' ? Math.min(1, this.pt / 0.9) : 1, x1 = R - (R - L) * k
      X.fillStyle = INK; X.fillRect(x1, this.deck - 1, R - x1, 10)
      for (let x = R - 12; x >= x1; x -= 12) { X.fillStyle = '#8a5a33'; X.fillRect(x, this.deck, 11, 8); X.fillStyle = '#a8743f'; X.fillRect(x, this.deck, 11, 2) }
    }
    for (const k of this.crates) {
      const u = Math.min(1, k.t / 0.9), x = k.x0 + (k.x1 - k.x0) * u, y = this.deck - 34 - Math.sin(Math.PI * u) * 26
      X.strokeStyle = NAVY; X.lineWidth = 2; X.beginPath(); X.moveTo(x, 32); X.lineTo(x, y - 10); X.stroke()
      X.fillStyle = INK; X.fillRect(x - 12, y - 10, 24, 20); X.fillStyle = SUN; X.fillRect(x - 10, y - 8, 20, 16)
      TP(k.label, x, y, k.label.length > 1 ? 11 : 14, NAVY)
    }
    for (const k of this.critters) if (!k.home) spr('critter', k.x, this.deck - 15 - (this.ph === 'cross' && this.pt > k.delay ? Math.abs(Math.sin(this.t * 14)) * 3 : 0), 0, { n: 1, sx: -1 })
  }
  drawHud() {
    X.fillStyle = 'rgba(20,27,45,.85)'; X.fillRect(0, 0, W, 30)
    TO(`Bridge ${Math.min(ROUNDS, this.round)} of ${ROUNDS}`, 10, 15, 16, WHITE, 'left')
    this.stars.forEach((s, i) => { for (let k = 0; k < 3; k++) pstar(180 + i * 56 + k * 16, 15, k < s ? SUN : '#3b4560') })
    const mode = this.sheet.mode === 'guided' ? 'Guided' : this.sheet.mode === 'live' ? 'Checked as you go' : 'Check at the end'
    TO(mode, 630, 15, 14, CREAM2, 'right')
  }
  drawPaper() {
    X.fillStyle = INK; X.fillRect(0, this.P - 4, W, H - this.P + 4)
    X.fillStyle = PAPER; X.fillRect(8, this.P, W - 16, H - this.P - 6)
    X.fillStyle = GRIDLINE
    for (let x = 8 + 16; x < W - 8; x += 16) X.fillRect(x, this.P, 1, H - this.P - 6)
    for (let y = this.P + 16; y < H - 6; y += 16) X.fillRect(8, y, W - 16, 1)
    // the sum moves with the paper
    X.save(); X.beginPath(); X.rect(8, this.P, W - 16, H - this.P - 6); X.clip(); X.translate(0, this.dy)
    for (const f of this.fixed) {
      if (f.text) TP(f.text, f.x, f.y, Math.round(f.h * (f.op ? 0.5 : 0.56)), f.op ? TEAL : NAVY)
      // regrouping, as on paper: the digit that lent 1 is crossed out, and the one it lent to gets a small 1 in front
      // (a digit already crossed out gets its small 1 in front of its new small digit above)
      if (f.f && struck(f.f)) { const r = f.h * 0.3; X.strokeStyle = PENCIL; X.lineWidth = 3; X.beginPath(); X.moveTo(f.x - r, f.y + r); X.lineTo(f.x + r, f.y - r); X.stroke() }
      if (f.f && lent(f.f)) TP('1', f.x - f.h * (f.f.by ? 0.42 : 0.34), f.y - f.h * (f.f.by ? 0.8 : 0.12), Math.round(f.h * 0.34), PENCIL)
      // the upright of the short-division bracket
      if (f.bar) { const up = f.w! * 0.12; X.fillStyle = NAVY; X.fillRect(f.x + f.w! / 2 - 2, f.y - f.h / 2 - up, 3, f.h + up) }
    }
    for (const l of this.lines) { X.fillStyle = NAVY; X.fillRect(l.x0, l.y - 1, l.x1 - l.x0, 3) }
    const act = this.ph === 'write' ? (this.sheet.ask ? this.boxOf(this.sheet.ask.c) : this.pad && this.focus ? this.focus : this.sheet.mode === 'guided' ? this.boxOf(this.sheet.active) : this.focus) : null
    for (const b of this.boxes) {
      if (this.sheet.hidden(b.c)) continue
      // a later part of a long multiplication is greyed out until the part before is done
      const later = this.sheet.locked(b.c)
      if (later) X.globalAlpha = 0.3
      this.drawBox(b, b === act && !later)
      X.globalAlpha = 1
    }
    X.restore()
    if (this.ph === 'write' && this.sheet.read) TP(this.sheet.read, 20, H - 18, 13, NAVY, 'left')
    if (this.ph === 'write' && this.sheet.mode === 'end') button('Check ✓', CHECK.x, CHECK.y, CHECK.w, CHECK.h, SUN, NAVY, 18)
    if (this.ph === 'write' && this.pad && !this.sheet.ask) {
      TP('Click a box,', PAD.x + PAD.w / 2, PAD_Y - 34, 12, NAVY); TP('then a number', PAD.x + PAD.w / 2, PAD_Y - 18, 12, NAVY)
      for (const k of this.padKeys()) button(k.k, k.x, k.y, k.w, k.h, k.k === '⌫' ? '#3a6b72' : '#2f4f63', WHITE, 22)
    }
  }
  padKeys() {
    return PAD.keys.flatMap((row, j) => row.map((k, i) => {
      const w = row.length === 2 ? (i === 0 ? PAD.k * 2 + PAD.g : PAD.k) : PAD.k
      return { k, x: PAD.x + (row.length === 2 && i === 1 ? 2 * (PAD.k + PAD.g) : i * (PAD.k + PAD.g)), y: PAD_Y + j * (PAD.k + PAD.g), w, h: PAD.k }
    }))
  }
  /** Ask which digit was meant when the reader can't tell, and let a misread be undone. */
  drawAsk() {
    const a = this.sheet.ask
    if (a) {
      const A = this.askRect(), G = this.again()
      X.fillStyle = 'rgba(20,27,45,.92)'; X.fillRect(A.x - 3, A.y - 3, A.w + 6, A.h + 6)
      X.fillStyle = CREAM2; X.fillRect(A.x, A.y, A.w, A.h)
      TP('Did you write…', A.x + A.w / 2, A.y + 20, 17, NAVY)
      a.opts.forEach((d, i) => { const r = this.askBtn(i); button(String(d), r.x, r.y, r.w, r.h, SUN, NAVY, 40) })
      TP('or', A.x + A.w / 2, this.askBtn(0).y + 33, 15, NAVY)
      button('✎ Write it again', G.x, G.y, G.w, G.h, WHITE, NAVY, 14)
      // point at the box being asked about
      const b = this.boxOf(a.c)
      if (b) { const below = A.y > b.y; X.strokeStyle = SUN; X.lineWidth = 3; X.setLineDash([6, 5]); X.beginPath(); X.moveTo(A.x + A.w / 2, below ? A.y - 3 : A.y + A.h + 3); X.lineTo(b.x + b.w / 2, below ? b.y + b.h + 4 : b.y - 4); X.stroke(); X.setLineDash([]) }
      return
    }
    const c = this.sheet.excusable()
    const E = this.excuse()
    if (c) button(`I didn't write ${c.val}`, E.x, E.y, E.w, E.h, WHITE, NAVY, 15)
  }
  drawBox(b: Box, active: boolean) {
    const c = b.c, scratch = c.kind === 'scratch'
    X.fillStyle = active ? SUN : c.st === 'ok' ? TEAL : c.st === 'bad' ? CORAL : scratch ? '#9fb7b0' : '#5d7d86'
    X.fillRect(b.x - (active ? 3 : 2), b.y - (active ? 3 : 2), b.w + (active ? 6 : 4), b.h + (active ? 6 : 4))
    X.fillStyle = c.st === 'ok' ? '#dcefd9' : c.st === 'bad' ? '#f6d5cc' : scratch ? '#f3ead6' : '#fffaf0'
    X.fillRect(b.x, b.y, b.w, b.h)
    X.save(); X.beginPath(); X.rect(b.x, b.y, b.w, b.h); X.clip()
    X.globalAlpha = c.x ? 0.2 : c.val !== null ? 0.22 : 1
    X.strokeStyle = PEN; X.lineWidth = b.small ? 2 : 2.6; X.lineCap = 'round'; X.lineJoin = 'round'
    for (const s of c.strokes) { X.beginPath(); s.forEach((p, i) => (i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1]))); if (s.length === 1) X.lineTo(s[0][0] + 0.1, s[0][1]); X.stroke() }
    X.globalAlpha = 1; X.restore()
    if (c.val !== null) TP(c.val, b.x + b.w / 2, b.y + b.h / 2, Math.round(b.h * 0.62), c.x ? '#9a9080' : PEN)
    if (c.x) { X.strokeStyle = PENCIL; X.lineWidth = 2; X.beginPath(); X.moveTo(b.x + b.w * 0.2, b.y + b.h * 0.8); X.lineTo(b.x + b.w * 0.8, b.y + b.h * 0.2); X.stroke() }
  }

  /* ---------- input ---------- */
  boxAt(x: number, y: number) { return this.boxes.findLast((b) => !this.sheet.hidden(b.c) && x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 4 && y <= b.y + b.h + 4) }
  tap(x: number, y0: number, kind?: string) {
    if (this.ph !== 'write') return
    const mouse = kind === 'mouse'
    // a mouse click: from now on show the number pad (the sum moves over to make room for it)
    if (mouse && !this.pad) { this.pad = true; this.layout(); this.note = { t: 'Click a box, then click a number (or type it on the keyboard).', c: NAVY, life: 4 }; return }
    if (this.pad && !this.sheet.ask) {
      const k = this.padKeys().find((r) => inRect(x, y0, r))
      if (k) { SFX.click(); this.key(k.k === '⌫' ? 'Backspace' : k.k); return }
    }
    // the buttons stay put; the boxes are where the paper is now
    const y = y0 - this.dy
    const a = this.sheet.ask
    if (a) {
      const i = a.opts.findIndex((_, k) => inRect(x, y0, this.askBtn(k)))
      if (i >= 0) { SFX.click(); this.judge(() => this.sheet.choose(a.opts[i])); this.advance(a.c); return }
      if (inRect(x, y0, this.again()) || inRect(x, y0, this.askRect())) { if (inRect(x, y0, this.again())) { SFX.click(); this.sheet.choose(null); this.focus = this.boxOf(a.c) } return }
    } else {
      const ex = this.sheet.excusable()
      if (ex && inRect(x, y0, this.excuse())) { SFX.click(); this.sheet.misread(ex); this.okAt.delete(ex.id); this.bad = false; this.focus = this.boxOf(ex); return }
    }
    if (this.sheet.mode === 'end' && inRect(x, y0, CHECK)) { if (this.pending) this.recog(this.pending); this.check(); return }
    const b = this.boxAt(x, y)
    if (this.pending && this.pending !== b) this.recog(this.pending)
    if (!b || this.sheet.hidden(b.c)) return
    const c = b.c
    if (this.sheet.locked(c)) { SFX.bad(); this.note = { t: this.sheet.lockedMsg(c), c: CORAL, life: 2.5 }; return }
    // a mouse click picks the box for the number pad or the keyboard: digits drawn with a mouse are too hard to read
    if (mouse) { if (this.sheet.ask?.c === c) this.sheet.choose(null); this.focus = b; SFX.click(); return }
    // writing over the box that asked "5 or 8?" means "I'll write it again"
    if (this.sheet.ask?.c === c) this.sheet.choose(null)
    if (c.val !== null || c.x) { c.val = null; c.strokes = []; c.st = ''; c.x = false; c.hand = false; this.okAt.delete(c.id) }
    c.strokes.push([[x, y]])
    if (this.note && this.note.life < 4) this.note = null
    this.pen = b; this.focus = b; this.pending = null
  }
  move(x: number, y0: number, down: boolean) {
    if (!this.pen || !down) return
    const y = y0 - this.dy
    const s = this.pen.c.strokes[this.pen.c.strokes.length - 1], p = s[s.length - 1]
    if (Math.hypot(x - p[0], y - p[1]) >= 0.6) s.push([x, y])
  }
  up() {
    if (!this.pen) return
    this.pending = this.pen; this.pendT = 0.7; this.pen = null
  }
  key(k: string) {
    if (this.ph !== 'write') return
    const b = this.focus ?? this.boxOf(this.sheet.active) ?? this.boxOf(this.sheet.order.find((o) => o.val === null))
    if (b && this.sheet.locked(b.c)) { this.note = { t: this.sheet.lockedMsg(b.c), c: CORAL, life: 2.5 }; return }
    if (/^[0-9]$/.test(k) && b) {
      const c = b.c
      if (this.sheet.ask?.c === c) this.sheet.ask = null
      c.x = false; c.hand = false; c.val = k; c.conf = 1; c.strokes = []; this.sheet.read = `Typed ${k}.`
      this.judge(() => this.sheet.judge(c))
      this.advance(c)
    } else if ((k === 'Backspace' || k === 'Delete') && b) { b.c.val = null; b.c.strokes = []; b.c.st = ''; b.c.x = false; this.okAt.delete(b.c.id) }
    else if (k === 'Enter') this.check()
  }
}

export const BRIDGE: GameInfo = {
  id: 'bridge', name: 'Bridge Builders', hero: 'crane', bg: 'bg_canyon', minYear: 2,
  how: ['Do the sum on grid paper, one digit per box.', 'Each right box adds a stone to the bridge!'],
  blurb: 'Column addition, subtraction and multiplication on grid paper. Every right box builds the bridge.',
  harder: 'Bigger numbers, borrowing across zeros, decimals, short division and 3-digit × 2-digit long multiplication; and less help: step-by-step, then boxes checked as you go, then checking it all yourself at the end.',
  make: () => new Bridge(),
}
