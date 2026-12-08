import {
  X, NAVY, SUN, CORAL, TEAL, WHITE, clock, spr, bg, TO, pill, fit, burst, ring, floatT, SFX,
  type Game, type GameCtx, type GameInfo,
} from './engine'
import type { NumberLineQ, Tier } from '../curriculum'

const L0 = 150, L1 = 610, LY = 250, BOW: [number, number] = [118, 352], ROUNDS = 8

class Archer implements Game {
  c!: GameCtx
  r!: NumberLineQ & { tier: Tier }
  i = 0; score = 0; close = 0; aim = 380; ph: 'aim' | 'fly' | 'show' = 'aim'; t = 0; msg = ''; bal = 0; ax = 0; pts = 0; popped = false; guess = ''; over = false

  init(c: GameCtx) { this.c = c; this.r = c.line() }
  px(v: number) { return L0 + ((v - this.r.lo) / (this.r.hi - this.r.lo)) * (L1 - L0) }
  path(t: number) {
    const [x0, y0] = BOW, x1 = this.ax, y1 = LY, xc = (x0 + x1) / 2, yc = 40
    return [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * xc + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * yc + t * t * y1, 2 * (1 - t) * (xc - x0) + 2 * t * (x1 - xc), 2 * (1 - t) * (yc - y0) + 2 * t * (y1 - yc)]
  }
  update(dt: number) {
    if (this.ph === 'fly') { this.t += dt * 1.6; if (this.t >= 1) { this.t = 1; this.ph = 'show'; this.bal = 0; this.judge() } }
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
  fire() { if (this.ph !== 'aim') return; this.ax = this.aim; this.ph = 'fly'; this.t = 0; SFX.whoosh() }
  next() {
    this.i++
    if (this.i >= ROUNDS) {
      if (this.over) return
      this.over = true
      const s = this.score / (ROUNDS * 100); SFX.win()
      this.c.end({ title: `Score ${this.score}`, stars: s >= 0.6 ? 3 : s >= 0.35 ? 2 : 1, lines: [`${this.close} of ${ROUNDS} arrows landed close`, 'Bullseye = within 2% of the spot'] })
    } else { this.r = this.c.line(); this.ph = 'aim'; this.msg = '' }
  }
  draw() {
    const r = this.r
    bg('bg_field')
    const lab = `Shoot at ${r.label}`
    pill(lab, 380, 46, fit(lab, 34, 420), WHITE, NAVY, 24)
    pill(`Round ${Math.min(this.i + 1, ROUNDS)} of ${ROUNDS}`, 72, 24, 15, 'rgba(239,227,200,.92)'); pill(`Score ${this.score}`, 72, 60, 15, 'rgba(239,227,200,.92)')
    X.fillStyle = NAVY; for (const x of [L0, L1]) X.fillRect(x - 7, LY - 28, 14, 60)
    X.fillRect(L0 - 10, LY - 10, L1 - L0 + 20, 20)
    X.fillStyle = '#7a4f2c'; for (const x of [L0, L1]) X.fillRect(x - 5, LY - 26, 10, 56)
    X.fillRect(L0 - 8, LY - 8, L1 - L0 + 16, 16); X.fillStyle = '#a8743f'; X.fillRect(L0 - 8, LY - 8, L1 - L0 + 16, 4)
    // zero marker for lines that cross zero
    if (r.lo < 0 && r.hi > 0) { const x = Math.round(this.px(0)); X.fillStyle = NAVY; X.fillRect(x - 5, LY - 24, 10, 48); X.fillStyle = SUN; X.fillRect(x - 3, LY - 22, 6, 44); TO('0', x, LY + 48, 20, SUN) }
    for (let k = 1; k < r.ticks; k++) { const x = Math.round(L0 + ((L1 - L0) * k) / r.ticks); X.fillStyle = NAVY; X.fillRect(x - 4, LY - 18, 8, 36); X.fillStyle = '#7a4f2c'; X.fillRect(x - 2, LY - 16, 4, 32) }
    TO(r.fmt(r.lo), L0, LY + 48, 22, WHITE); TO(r.fmt(r.hi), L1, LY + 48, 22, WHITE)
    if (this.ph === 'aim') {
      const x = this.aim
      X.setLineDash([7, 7]); X.strokeStyle = 'rgba(27,28,58,.55)'; X.lineWidth = 3; X.beginPath(); X.moveTo(x, LY - 60); X.lineTo(x, LY - 14); X.stroke(); X.setLineDash([])
      X.beginPath(); X.moveTo(x - 10, LY - 28); X.lineTo(x + 10, LY - 28); X.lineTo(x, LY - 14); X.closePath(); X.fillStyle = CORAL; X.fill()
    }
    if (this.ph === 'show') {
      const tx = this.px(r.value), by = 480 - (480 - 150) * Math.min(1, this.bal * 1.2) + Math.sin(clock.t * 3) * 4
      if (!(this.pts === 100 && this.popped)) {
        X.strokeStyle = 'rgba(27,28,58,.6)'; X.lineWidth = 2; X.beginPath(); X.moveTo(tx, by + 38); X.quadraticCurveTo(tx + 8, (by + LY) / 2 + 20, tx, LY); X.stroke()
        spr('balloon', tx, by, 0, { n: 2 }); TO(r.label, tx, by - 6, 20, WHITE)
      }
      if (this.pts < 100) { const a = Math.min(tx, this.ax), b = Math.max(tx, this.ax); X.strokeStyle = CORAL; X.lineWidth = 3; X.beginPath(); X.moveTo(a, LY + 20); X.lineTo(a, LY + 28); X.lineTo(b, LY + 28); X.lineTo(b, LY + 20); X.stroke() }
      TO(`You: ${this.guess}`, Math.max(L0 + 40, Math.min(L1 - 40, this.ax)), LY + 76, 18, SUN)
    }
    if (this.ph !== 'aim') {
      const [x, y, dx, dy] = this.path(this.t)
      X.save(); X.translate(x, y); X.rotate(Math.atan2(dy, dx))
      X.fillStyle = '#6b4423'; X.fillRect(-34, -2, 34, 4)
      X.beginPath(); X.moveTo(0, -6); X.lineTo(12, 0); X.lineTo(0, 6); X.closePath(); X.fillStyle = '#9aa3c7'; X.fill()
      X.fillStyle = SUN; X.fillRect(-38, -6, 8, 4); X.fillRect(-38, 2, 8, 4); X.restore()
    }
    spr(this.c.skins.archer, 92, 370, 0, { n: 2 })
    if (this.ph === 'show') { pill(this.msg, 385, 392, 19, this.pts ? TEAL : CORAL, WHITE, 18, 480); TO('Tap for the next arrow', 385, 446, 17, WHITE) }
  }
  tap(x: number) {
    if (this.ph === 'show') { this.next(); return }
    if (this.ph === 'aim') { this.aim = Math.max(L0, Math.min(L1, x)); this.fire() }
  }
  move(x: number) { if (this.ph === 'aim') this.aim = Math.max(L0, Math.min(L1, x)) }
  key(k: string, sh: boolean) {
    if (this.ph === 'show' && (k === ' ' || k === 'Enter')) { this.next(); return }
    if (k === 'ArrowLeft') this.aim = Math.max(L0, this.aim - (sh ? 23 : 5))
    if (k === 'ArrowRight') this.aim = Math.min(L1, this.aim + (sh ? 23 : 5))
    if (k === ' ' || k === 'Enter') this.fire()
  }
}

export const ARCHER: GameInfo = {
  id: 'archer', name: 'Number Line Archer', hero: 'archer', bg: 'bg_field',
  how: ['Tap the number line where you think', 'the number sits. Closer scores more!'],
  blurb: 'Estimate where numbers, fractions, decimals and negatives sit on a number line.',
  make: () => new Archer(),
}
