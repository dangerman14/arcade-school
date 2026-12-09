import {
  X, lv, NAVY, SUN, CORAL, TEAL, WHITE, clock, spr, bg, TO, pill, fit, burst, ring, floatT, SFX,
  type Game, type GameCtx, type GameInfo,
} from './engine'
import type { NumberLineQ, Tier } from '../curriculum'

const L0 = 255, L1 = 620, LY = 250, ROUNDS = 8
// The archer sprite is drawn at (AX, AY) at 2x; the bow grip and limb tips are mapped from its pixels.
const AX = 150, AY = 350, BOW: [number, number] = [206, 318], TIP1: [number, number] = [190, 274], TIP2: [number, number] = [186, 374]
const G = 900, VMAX = 800, PMAX = 170, K = VMAX / PMAX, STEP = 1 / 60, FLY = 1.4

type Shot = { pts: [number, number][]; land: number | null }

/** Follows the arrow from the bow under gravity until it comes down onto the number line. */
function simulate(vx: number, vy: number): Shot {
  let [x, y] = BOW
  const pts: [number, number][] = []
  for (let i = 0; i < 900; i++) {
    const nx = x + vx * STEP, ny = y + vy * STEP + 0.5 * G * STEP * STEP
    if (vy > 0 && y < LY && ny >= LY) {
      const lx = x + ((LY - y) / (ny - y)) * (nx - x)
      pts.push([lx, LY])
      return { pts, land: lx >= L0 - 3 && lx <= L1 + 3 ? Math.max(L0, Math.min(L1, lx)) : null }
    }
    x = nx; y = ny; vy += G * STEP
    pts.push([x, y])
    if (y > 500 || x > 680 || x < -40) break
  }
  return { pts, land: null }
}

/** How much of the aiming arc shows at each level (from 0): less as levels go up, never under half. */
const arcShown = (d: number) => [1, 0.85, 0.75, 0.65, 0.55, 0.5][Math.min(5, d)]

class Archer implements Game {
  c!: GameCtx
  r!: NumberLineQ & { tier: Tier }
  i = 0; score = 0; close = 0; ph: 'aim' | 'fly' | 'show' = 'aim'; msg = ''; bal = 0; ax = 0; pts = 0; popped = false; guess = ''; over = false
  /** Launch velocity being aimed, or null when the bow is at rest. */
  v: [number, number] | null = null
  shot: Shot = { pts: [], land: null }
  drag: [number, number] | null = null
  hint = ''
  /** Arrow in flight: position and velocity. */
  a = { x: 0, y: 0, vx: 0, vy: 0 }

  init(c: GameCtx) { this.c = c; this.r = c.line() }
  px(v: number) { return L0 + ((v - this.r.lo) / (this.r.hi - this.r.lo)) * (L1 - L0) }
  setV(vx: number, vy: number) {
    const sp = Math.hypot(vx, vy)
    if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp }
    this.v = [vx, vy]; this.shot = simulate(vx, vy)
  }
  update(dt: number) {
    if (this.ph === 'fly') {
      const a = this.a
      for (let t = dt * FLY; t > 0; t -= STEP) {
        const h = Math.min(STEP, t), ny = a.y + a.vy * h + 0.5 * G * h * h, nx = a.x + a.vx * h
        if (a.vy > 0 && a.y < LY && ny >= LY) { a.x = this.ax; a.y = LY; this.ph = 'show'; this.bal = 0; this.judge(); break }
        a.x = nx; a.y = ny; a.vy += G * h
      }
    }
    if (this.ph === 'show') {
      this.bal = Math.min(1, this.bal + dt * 1.8)
      if (this.bal >= 1 && this.pts === 100 && !this.popped) { this.popped = true; const x = this.px(this.r.value); burst(x, 150, [CORAL, SUN, WHITE, TEAL], 30, 280); ring(x, 150, SUN); SFX.pop(); SFX.win() }
    }
  }
  judge() {
    const r = this.r, v = r.lo + ((this.ax - L0) / (L1 - L0)) * (r.hi - r.lo), err = (Math.abs(v - r.value) / (r.hi - r.lo)) * 100
    const p = err <= 2 ? 100 : err <= 5 ? 50 : err <= 10 ? 20 : 0
    this.score += p; if (p >= 50) this.close++
    this.pts = p; this.popped = false
    const span = r.hi - r.lo, dp = span >= 20 ? 0 : span >= 2 ? 1 : 2
    this.guess = r.fmt(Math.round(v * 10 ** dp) / 10 ** dp)
    this.c.report(r.skill, p >= 50, r.tier)
    const mid = (r.lo + r.hi) / 2, shown = r.fmt(r.value), dec = r.label !== shown ? `${r.label} = ${shown}. ` : ''
    this.msg = p === 100 ? 'Bullseye! +100' : p === 50 ? 'So close! +50' : p === 20 ? `${dec}Not bad! +20` : `${dec}It's ${r.value < mid ? 'less' : 'more'} than halfway (${r.fmt(mid)}).`
    if (p >= 50 && p < 100) SFX.coin(); else if (p < 50) SFX.bad()
    if (p) floatT('+' + p, this.ax, LY - 40)
  }
  fire() {
    if (this.ph !== 'aim' || !this.v) return
    if (this.shot.land === null) { this.hint = Math.hypot(...this.v) < 200 ? 'Pull back further' : 'Aim so the dots land on the line'; SFX.bad(); return }
    const [vx, vy] = this.v
    this.ax = this.shot.land; this.a = { x: BOW[0], y: BOW[1], vx, vy }
    this.ph = 'fly'; this.v = null; this.drag = null; this.hint = ''; SFX.whoosh()
  }
  next() {
    this.i++
    if (this.i >= ROUNDS) {
      if (this.over) return
      this.over = true
      const s = this.score / (ROUNDS * 100); SFX.win()
      this.c.end({ title: `Score ${this.score}`, stars: s >= 0.6 ? 3 : s >= 0.35 ? 2 : 1, lines: [`${this.close} of ${ROUNDS} arrows landed close`, 'Bullseye = within 2% of the spot'] })
    } else { this.r = this.c.line(); this.ph = 'aim'; this.msg = ''; this.v = null; this.shot = { pts: [], land: null } }
  }
  arrow(x: number, y: number, ang: number) {
    X.save(); X.translate(x, y); X.rotate(ang)
    X.fillStyle = '#6b4423'; X.fillRect(-34, -2, 34, 4)
    X.beginPath(); X.moveTo(0, -6); X.lineTo(12, 0); X.lineTo(0, 6); X.closePath(); X.fillStyle = '#9aa3c7'; X.fill()
    X.fillStyle = SUN; X.fillRect(-38, -6, 8, 4); X.fillRect(-38, 2, 8, 4); X.restore()
  }
  /** Flying arrow: drawn behind the number line on the way up, in front of it on the way down. */
  flying(front: boolean) {
    if (this.ph === 'fly' && (this.a.vy > 0) === front) this.arrow(this.a.x, this.a.y, Math.atan2(this.a.vy, this.a.vx))
  }
  line() {
    const r = this.r
    X.fillStyle = NAVY; for (const x of [L0, L1]) X.fillRect(x - 7, LY - 28, 14, 60)
    X.fillRect(L0 - 10, LY - 10, L1 - L0 + 20, 20)
    X.fillStyle = '#7a4f2c'; for (const x of [L0, L1]) X.fillRect(x - 5, LY - 26, 10, 56)
    X.fillRect(L0 - 8, LY - 8, L1 - L0 + 16, 16); X.fillStyle = '#a8743f'; X.fillRect(L0 - 8, LY - 8, L1 - L0 + 16, 4)
    // zero marker for lines that cross zero
    if (r.lo < 0 && r.hi > 0) { const x = Math.round(this.px(0)); X.fillStyle = NAVY; X.fillRect(x - 5, LY - 24, 10, 48); X.fillStyle = SUN; X.fillRect(x - 3, LY - 22, 6, 44); TO('0', x, LY + 48, 20, SUN) }
    for (let k = 1; k < r.ticks; k++) { const x = Math.round(L0 + ((L1 - L0) * k) / r.ticks); X.fillStyle = NAVY; X.fillRect(x - 4, LY - 18, 8, 36); X.fillStyle = '#7a4f2c'; X.fillRect(x - 2, LY - 16, 4, 32) }
    TO(r.fmt(r.lo), L0, LY + 48, 22, WHITE); TO(r.fmt(r.hi), L1, LY + 48, 22, WHITE)
  }
  /** Dotted arc, landing marker and the drawn-back bowstring with its arrow. */
  aiming() {
    const v = this.v
    if (!v) {
      X.strokeStyle = 'rgba(239,227,200,.8)'; X.lineWidth = 2; X.beginPath(); X.moveTo(...TIP1); X.lineTo(...BOW); X.lineTo(...TIP2); X.stroke()
      return
    }
    // Higher levels show less of the arc, fading out (and no landing marker), so the estimate matters more.
    const ok = this.shot.land !== null, all = this.shot.pts, d = lv(this.c), part = arcShown(d)
    const pts = all.slice(0, Math.ceil(all.length * part)), fade = part < 1 ? pts.length * 0.3 : 0
    for (let k = 3; k < pts.length; k += 3) {
      const x = Math.round(pts[k][0]), y = Math.round(pts[k][1])
      X.globalAlpha = (ok ? 1 : 0.45) * (fade ? Math.min(1, (pts.length - k) / fade) : 1)
      X.fillStyle = NAVY; X.fillRect(x - 5, y - 5, 10, 10)
      X.fillStyle = WHITE; X.fillRect(x - 3, y - 3, 6, 6)
    }
    X.globalAlpha = 1
    if (ok && d < 2) {
      const x = this.shot.land!
      X.beginPath(); X.moveTo(x - 10, LY - 28); X.lineTo(x + 10, LY - 28); X.lineTo(x, LY - 14); X.closePath(); X.fillStyle = CORAL; X.fill()
      X.strokeStyle = NAVY; X.lineWidth = 2; X.stroke()
    }
    const sp = Math.hypot(v[0], v[1]), ux = v[0] / sp, uy = v[1] / sp, back = 10 + 40 * (sp / VMAX)
    const nx = BOW[0] - ux * back, ny = BOW[1] - uy * back
    X.strokeStyle = 'rgba(239,227,200,.95)'; X.lineWidth = 2; X.beginPath(); X.moveTo(...TIP1); X.lineTo(nx, ny); X.lineTo(...TIP2); X.stroke()
    this.arrow(nx + ux * 40, ny + uy * 40, Math.atan2(uy, ux))
    // power meter under the archer
    X.fillStyle = NAVY; X.fillRect(AX - 52, 436, 104, 14); X.fillStyle = sp / VMAX > 0.97 ? CORAL : SUN; X.fillRect(AX - 50, 438, Math.round(100 * (sp / VMAX)), 10)
  }
  draw() {
    const r = this.r
    bg('bg_field')
    const lab = `Shoot at ${r.label}`
    pill(lab, 380, 46, fit(lab, 34, 420), WHITE, NAVY, 24)
    pill(`Round ${Math.min(this.i + 1, ROUNDS)} of ${ROUNDS}`, 72, 24, 15, 'rgba(239,227,200,.92)'); pill(`Score ${this.score}`, 72, 60, 15, 'rgba(239,227,200,.92)')
    this.flying(false)
    this.line()
    if (this.ph === 'show') {
      const tx = this.px(r.value), by = 480 - (480 - 150) * Math.min(1, this.bal * 1.2) + Math.sin(clock.t * 3) * 4
      if (!(this.pts === 100 && this.popped)) {
        X.strokeStyle = 'rgba(27,28,58,.6)'; X.lineWidth = 2; X.beginPath(); X.moveTo(tx, by + 38); X.quadraticCurveTo(tx + 8, (by + LY) / 2 + 20, tx, LY); X.stroke()
        spr('balloon', tx, by, 0, { n: 2 }); TO(r.label, tx, by - 6, 20, WHITE)
      }
      if (this.pts < 100) { const a = Math.min(tx, this.ax), b = Math.max(tx, this.ax); X.strokeStyle = CORAL; X.lineWidth = 3; X.beginPath(); X.moveTo(a, LY + 20); X.lineTo(a, LY + 28); X.lineTo(b, LY + 28); X.lineTo(b, LY + 20); X.stroke() }
      TO(`You: ${this.guess}`, Math.max(L0 + 40, Math.min(L1 - 40, this.ax)), LY + 76, 18, SUN)
      this.arrow(this.ax, LY - 4, Math.atan2(this.a.vy, this.a.vx))
    }
    spr(this.c.skins.archer, AX, AY, 0, { n: 2 })
    if (this.ph === 'aim') {
      this.aiming()
      // say why the dots stop early, for the first arrows of a run
      const d = lv(this.c)
      if (arcShown(d) < 1 && this.i < 3) { const n = d < 2 ? `Level ${d + 1}: the red mark shows where it lands.` : `Level ${d + 1}: the dots fade out. Guess where it lands!`; TO(n, 400, 92, fit(n, 17, 460), WHITE) }
      const tip = this.hint || (this.v ? 'Let go to shoot!' : this.i < 2 ? 'Drag back to draw the bow' : '')
      if (tip) pill(tip, 440, 400, 19, this.hint ? CORAL : 'rgba(239,227,200,.92)', this.hint ? WHITE : NAVY)
    }
    this.flying(true)
    if (this.ph === 'show') { pill(this.msg, 430, 392, 19, this.pts ? TEAL : CORAL, WHITE, 18, 480); TO('Tap for the next arrow', 430, 446, 17, WHITE) }
  }
  tap(x: number, y: number) {
    if (this.ph === 'show') { this.next(); return }
    if (this.ph === 'aim') { this.drag = [x, y]; this.v = null; this.hint = '' }
  }
  move(x: number, y: number, down: boolean) {
    if (this.ph !== 'aim' || !this.drag || !down) return
    const dx = this.drag[0] - x, dy = this.drag[1] - y
    if (Math.hypot(dx, dy) < 6) { this.v = null; return }
    this.setV(dx * K, dy * K)
  }
  up() {
    if (this.ph !== 'aim' || !this.drag) return
    this.drag = null
    if (this.v) this.fire()
    else this.hint = 'Drag back, then let go'
  }
  key(k: string, sh: boolean) {
    if (this.ph === 'show' && (k === ' ' || k === 'Enter')) { this.next(); return }
    if (this.ph !== 'aim') return
    if (!this.v && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(k)) { const a = (-55 * Math.PI) / 180; this.setV(Math.cos(a) * 560, Math.sin(a) * 560); this.hint = ''; return }
    if (!this.v) { if (k === ' ' || k === 'Enter') this.hint = 'Use the arrow keys to aim'; return }
    const sp = Math.hypot(...this.v), ang = Math.atan2(this.v[1], this.v[0]), da = ((sh ? 4 : 1) * Math.PI) / 180, ds = sh ? 20 : 4
    if (k === 'ArrowUp') this.setV(Math.cos(ang - da) * sp, Math.sin(ang - da) * sp)
    if (k === 'ArrowDown') this.setV(Math.cos(ang + da) * sp, Math.sin(ang + da) * sp)
    if (k === 'ArrowRight') this.setV(Math.cos(ang) * (sp + ds), Math.sin(ang) * (sp + ds))
    if (k === 'ArrowLeft') this.setV(Math.cos(ang) * Math.max(60, sp - ds), Math.sin(ang) * Math.max(60, sp - ds))
    if (k === ' ' || k === 'Enter') this.fire()
  }
}

export const ARCHER: GameInfo = {
  id: 'archer', name: 'Number Line Archer', hero: 'archer', bg: 'bg_field',
  harder: 'The dotted arc fades out sooner, so you guess where it lands.',
  how: ['Drag back to draw the bow. The dotted arc', 'shows where it lands. Let go to shoot!'],
  blurb: 'Estimate where numbers, fractions, decimals and negatives sit on a number line.',
  make: () => new Archer(),
}
