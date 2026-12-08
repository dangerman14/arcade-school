import {
  X, lv, W, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, shake, spr, ask, solved, bg, TO, TP, pill, wrap, fit, burst, ring, floatT, SFX, R, pick, shuffle, button, inRect,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'
import type { NumberLineQ, Tier } from '../curriculum'

const GY = 330 // top of the path
const ZX = [190, 350, 510] // obstacle zone centres
const START = 44, HOME = 600, PER = 10, STAGES = 3
const TRAY = { x: 14, y: 352, w: 74, h: 118 } // stop signs live here
const LIFT_T = 116, LIFT_B = 318 // lift track, top and bottom

type Kind = 'gate' | 'gap' | 'lift'
interface Ob {
  kind: Kind; x: number; done: boolean; open: number; tries: number
  q?: TQ; keys?: { label: string; ok: boolean; x: number; y: number; hx: number; hy: number; shake: number }[]
  d?: number; len?: number; count?: number; skill?: string; tier?: Tier; fall?: number
  line?: NumberLineQ & { tier: Tier }; car?: number; set?: number | null
}
interface Critter { x: number; y: number; dir: 1 | -1; vy: number; state: 'walk' | 'fall' | 'home'; t: number; b: number }
type Drag =
  | { kind: 'key'; ob: Ob; i: number; dx: number; dy: number }
  | { kind: 'plank'; ob: Ob; x: number; y: number; from: 'pile' | 'crate' }
  | { kind: 'car'; ob: Ob }
  | { kind: 'sign'; i: number; x: number; y: number }

class Crossing implements Game {
  c!: GameCtx
  stage = 0; obs: Ob[] = []; crit: Critter[] = []
  released = 0; relT = 2.5; saved = 0; lost = 0; savedAll = 0; lostAll = 0
  puzzles = 0; firstTry = 0
  signs: { x: number; placed: boolean }[] = []
  drag: Drag | null = null; px = 0; py = 0
  msg: { t: string; c: string; life: number } | null = null
  banner: { t: string; life: number } | null = null
  btns: { id: string; ob: Ob; r: { x: number; y: number; w: number; h: number } }[] = []
  over = false; speed = 40; every = 1.8

  init(c: GameCtx) {
    this.c = c
    this.speed = 40 + 4 * Math.min(5, lv(c)); this.every = Math.max(1.1, 1.8 - 0.1 * lv(c))
    this.newStage()
  }
  newStage() {
    this.stage++
    this.crit = []; this.released = 0; this.relT = 2.5; this.saved = 0; this.lost = 0
    this.signs = Array.from({ length: lv(this.c) >= 3 ? 1 : 2 }, () => ({ x: 0, placed: false }))
    const kinds = shuffle<Kind>(['gate', 'gap', 'lift'])
    this.obs = kinds.map((k, i) => this.make(k, ZX[i]))
    this.banner = { t: `Stage ${this.stage} of ${STAGES}`, life: 2 }
  }
  make(kind: Kind, x: number): Ob {
    const ob: Ob = { kind, x, done: false, open: 0, tries: 0 }
    if (kind === 'gate') {
      ob.q = this.c.q()
      ob.keys = ob.q.choices.map((label, i) => ({ label, ok: label === ob.q!.answer, x: x, y: 366 + i * 34, hx: x, hy: 366 + i * 34, shake: 0 }))
    } else if (kind === 'gap') {
      const d = this.c.divisors()
      ob.d = pick(d.divisors); ob.count = 0; ob.skill = d.skill; ob.tier = d.tier
      ob.len = ob.d * R(2, d.tier === 1 ? 6 : d.tier === 2 ? 9 : 12)
    } else {
      ob.line = this.c.line(); ob.car = LIFT_B; ob.set = null
    }
    return ob
  }

  /* ---------- helpers ---------- */
  liftY(ob: Ob, v: number) { const l = ob.line!; return LIFT_B - ((v - l.lo) / (l.hi - l.lo)) * (LIFT_B - LIFT_T) }
  liftV(ob: Ob, y: number) { const l = ob.line!; return l.lo + ((LIFT_B - y) / (LIFT_B - LIFT_T)) * (l.hi - l.lo) }
  /** Reports a puzzle's first attempt and counts first-try solves. */
  attempt(ob: Ob, ok: boolean, skill: string, tier: Tier) {
    if (ob.tries === 0) { this.c.report(skill, ok, tier); this.puzzles++; if (ok) this.firstTry++ }
    ob.tries++
  }
  solve(ob: Ob, text: string) {
    ob.done = true; SFX.good(); SFX.coin()
    burst(ob.x, GY - 20, [SUN, TEAL, WHITE], 22, 240); ring(ob.x, GY - 20, SUN, 80)
    this.msg = { t: text, c: TEAL, life: 2.4 }
  }
  fail(text: string) { SFX.bad(); shake(5); this.msg = { t: text, c: CORAL, life: 3 } }

  /* ---------- puzzles ---------- */
  useKey(ob: Ob, i: number) {
    const k = ob.keys![i], q = ob.q!
    this.attempt(ob, k.ok, q.skill, q.tier)
    if (k.ok) { this.solve(ob, solved(ask(q.prompt), q.answer)); ob.keys = ob.keys!.filter((x) => x === k); k.x = ob.x; k.y = GY - 30 }
    else { k.x = k.hx; k.y = k.hy; k.shake = 0.5; this.fail(`Not ${k.label}. ${q.hint}`) }
  }
  build(ob: Ob) {
    const n = ob.count!, need = ob.len! / ob.d!
    if (!n) { this.fail('Drag some planks into the crate first.'); return }
    const ok = n === need
    this.attempt(ob, ok, ob.skill!, ob.tier!)
    if (ok) { this.solve(ob, `${ob.len} ÷ ${ob.d} = ${need}. ${need} planks span the gap!`); return }
    ob.fall = 1; ob.count = 0
    this.fail(n < need ? `${n} × ${ob.d} m = ${n * ob.d!} m. Too short for ${ob.len} m!` : `${n} × ${ob.d} m = ${n * ob.d!} m. Too long for ${ob.len} m!`)
  }
  setLift(ob: Ob) {
    const l = ob.line!, v = this.liftV(ob, ob.car!), err = Math.abs(v - l.value) / (l.hi - l.lo)
    const ok = err <= (lv(this.c) >= 2 ? 0.04 : 0.05)
    this.attempt(ob, ok, l.skill, l.tier)
    if (ok) { ob.car = this.liftY(ob, l.value); this.solve(ob, `${l.label} is right there. Up they go!`); return }
    ob.set = v
    const mid = (l.lo + l.hi) / 2, shown = l.fmt(l.value), dec = l.label !== shown ? `${l.label} = ${shown}. ` : ''
    this.fail(ob.tries >= 2 ? `${dec}Look where the marker is.` : `${dec}${l.value > v ? 'Higher' : 'Lower'}! ${l.label} is ${l.value < mid ? 'less' : 'more'} than halfway.`)
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.over) return
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    if (this.banner) { this.banner.life -= dt; if (this.banner.life <= 0) this.banner = null }
    for (const ob of this.obs) {
      if (ob.done) ob.open = Math.min(1, ob.open + dt * 2)
      if (ob.fall) ob.fall = Math.max(0, ob.fall - dt)
      for (const k of ob.keys ?? []) k.shake = Math.max(0, k.shake - dt)
    }
    // release
    if (this.released < PER) { this.relT -= dt; if (this.relT <= 0) { this.relT = this.every; this.released++; this.crit.push({ x: START, y: GY, dir: 1, vy: 0, state: 'walk', t: 0, b: Math.random() * 6 }) } }
    for (const k of this.crit) {
      k.t += dt; k.b += dt * 10
      if (k.state === 'fall') { k.vy += 900 * dt; k.y += k.vy * dt; continue }
      if (k.state !== 'walk') continue
      const nx = k.x + k.dir * this.speed * dt
      let turn = false
      for (const ob of this.obs) {
        if (ob.done) continue
        const edge = ob.x - (ob.kind === 'gap' ? 46 : ob.kind === 'gate' ? 32 : 52)
        if (ob.kind === 'gap' && k.dir === 1 && k.x < edge && nx >= edge) { k.state = 'fall'; k.vy = -60; this.lost++; this.lostAll++; SFX.crumble(); this.msg ??= { t: 'Oh no! Build the bridge, or drag a stop sign in front of the gap.', c: CORAL, life: 3 }; break }
        if (ob.kind !== 'gap' && k.dir === 1 && k.x < edge && nx >= edge) turn = true
      }
      if (k.state !== 'walk') continue
      for (const s of this.signs) if (s.placed && ((k.dir === 1 && k.x < s.x - 14 && nx >= s.x - 14) || (k.dir === -1 && k.x > s.x + 14 && nx <= s.x + 14))) turn = true
      if (k.dir === -1 && nx <= START) turn = true
      if (turn) { k.dir = (k.dir * -1) as 1 | -1; continue }
      k.x = nx
      if (k.x >= HOME) { k.state = 'home'; this.saved++; this.savedAll++; SFX.pop(); floatT('+1', HOME, GY - 50, SUN, 22) }
    }
    this.crit = this.crit.filter((k) => k.state === 'walk' || (k.state === 'fall' && k.y < 520))
    if (this.released >= PER && this.saved + this.lost >= PER) {
      if (this.stage < STAGES) this.newStage()
      else this.finish()
    }
  }
  finish() {
    if (this.over) return
    this.over = true
    const total = PER * STAGES, ft = this.firstTry / Math.max(1, this.puzzles)
    SFX.win()
    this.c.end({
      title: this.savedAll >= total * 0.9 ? 'Everyone made it home!' : this.savedAll >= total / 2 ? 'Critters saved!' : 'Some critters got lost',
      stars: this.savedAll >= total * 0.9 && ft >= 0.75 ? 3 : this.savedAll >= total * 0.65 ? 2 : this.savedAll >= total / 3 ? 1 : 0,
      lines: [`${this.savedAll} of ${total} critters home`, `${this.firstTry} of ${this.puzzles} puzzles first try`],
    })
  }

  /* ---------- drawing ---------- */
  draw() {
    bg('bg_crossing')
    // earth and path
    X.fillStyle = '#26222c'; X.fillRect(0, GY + 12, W, 480 - GY)
    X.fillStyle = '#5b4a3a'; X.fillRect(0, GY, W, 12); X.fillStyle = '#4f7a5a'; X.fillRect(0, GY - 3, W, 5)
    this.btns = []
    for (const ob of this.obs) this.drawOb(ob)
    spr('burrow', START - 6, GY - 30, 0, { n: 1, sx: -1 }); spr('burrow', HOME + 6, GY - 30, 0, { n: 1 })
    for (const k of this.crit) spr('critter', k.x, k.y - 16 - (k.state === 'walk' ? Math.abs(Math.sin(k.b)) * 3 : 0), 0, { n: 1, sx: k.dir })
    // stop-sign tray
    X.fillStyle = NAVY; X.fillRect(TRAY.x - 2, TRAY.y - 2, TRAY.w + 4, TRAY.h + 4); X.fillStyle = PANEL; X.fillRect(TRAY.x, TRAY.y, TRAY.w, TRAY.h)
    TP('Stop', TRAY.x + TRAY.w / 2, TRAY.y + 12, 13, CREAM2)
    this.signs.forEach((s, i) => { if (!s.placed && !(this.drag?.kind === 'sign' && this.drag.i === i)) this.drawSign(TRAY.x + TRAY.w / 2, TRAY.y + 50 + i * 46, 0.8) })
    for (const [i, s] of this.signs.entries()) if (s.placed && !(this.drag?.kind === 'sign' && this.drag.i === i)) this.drawSign(s.x, GY - 22, 1)
    // dragged things on top
    const d = this.drag
    if (d?.kind === 'sign') this.drawSign(d.x, d.y, 1)
    if (d?.kind === 'plank') this.drawPlank(d.x, d.y)
    if (d?.kind === 'key') { const k = d.ob.keys![d.i]; this.drawKey(k.x, k.y, k.label, true) }
    // HUD
    pill(`Home ${this.saved}`, 586, 22, 15, 'rgba(239,227,200,.92)')
    if (this.lost) pill(`Lost ${this.lost}`, 586, 54, 15, CORAL, WHITE)
    TO(`Stage ${this.stage} of ${STAGES} · critters left ${PER - this.released}`, 20, 22, 15, WHITE, 'left')
    if (this.banner) { X.globalAlpha = Math.min(1, this.banner.life * 2); TO(this.banner.t, 320, 60, 40, SUN); X.globalAlpha = 1 }
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 340, 52, 16, this.msg.c, WHITE, 14, 540); X.globalAlpha = 1 }
  }
  sign(x: number, y: number, w: number, text: string, col = WHITE) {
    let sz = 15, ls = wrap(text, w - 16, sz)
    while (ls.length > 4 && sz > 11) { sz--; ls = wrap(text, w - 16, sz) }
    const h = ls.length * (sz + 5) + 12
    X.fillStyle = '#6b4423'; X.fillRect(x - 3, y + h, 6, GY - 40 - (y + h))
    X.fillStyle = NAVY; X.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4); X.fillStyle = col; X.fillRect(x - w / 2, y, w, h)
    ls.forEach((l, i) => TP(l, x, y + 8 + sz / 2 + i * (sz + 5), sz, NAVY))
  }
  drawOb(ob: Ob) {
    const x = ob.x
    if (ob.kind === 'gate') {
      if (!ob.done) this.sign(x, 132, 140, ask(ob.q!.prompt))
      const lift = ob.open * 70
      X.fillStyle = NAVY; X.fillRect(x - 30, GY - 70, 8, 70); X.fillRect(x + 22, GY - 70, 8, 70)
      X.globalAlpha = 1 - ob.open; X.fillStyle = '#7a4f2c'; for (let i = 0; i < 4; i++) X.fillRect(x - 24, GY - 66 + i * 16 - lift, 48, 9); X.globalAlpha = 1
      if (!ob.done) { X.fillStyle = NAVY; X.beginPath(); X.arc(x, GY - 34, 13, 0, Math.PI * 2); X.fill(); X.fillStyle = SUN; X.beginPath(); X.arc(x, GY - 34, 10, 0, Math.PI * 2); X.fill(); X.fillStyle = NAVY; X.fillRect(x - 2, GY - 38, 4, 9) }
      for (const [i, k] of (ob.keys ?? []).entries()) if (!(this.drag?.kind === 'key' && this.drag.ob === ob && this.drag.i === i) && !ob.done) this.drawKey(k.x + Math.sin(k.shake * 40) * 5 * k.shake, k.y, k.label, false)
      if (!ob.done) TP('Drag a key to the lock', x, 471, 11, CREAM2)
    } else if (ob.kind === 'gap') {
      X.fillStyle = '#120f16'; X.fillRect(x - 46, GY - 3, 92, 64)
      X.fillStyle = '#5b4a3a'; X.fillRect(x - 50, GY, 4, 40); X.fillRect(x + 46, GY, 4, 40)
      if (ob.done) {
        const n = ob.len! / ob.d!, pw = 92 / n
        for (let i = 0; i < n; i++) { X.fillStyle = NAVY; X.fillRect(x - 46 + i * pw, GY - 2, pw, 12); X.fillStyle = '#a8743f'; X.fillRect(x - 45 + i * pw, GY - 1, pw - 2, 9) }
        return
      }
      if (ob.fall) for (let i = 0; i < 4; i++) { const t = 1 - ob.fall; this.drawPlank(x - 30 + i * 20, GY + t * 140, t * 2 + i) }
      this.sign(x, 132, 140, `Gap: ${ob.len} m. Planks: ${ob.d} m each. How many planks?`)
      // plank pile and crate
      for (let i = 0; i < 4; i++) this.drawPlank(x - 48, 372 + i * 7)
      TP('Planks', x - 48, 412, 12, CREAM2)
      X.fillStyle = NAVY; X.fillRect(x + 8, 352, 64, 58); X.fillStyle = '#7a4f2c'; X.fillRect(x + 11, 355, 58, 52); X.fillStyle = '#5c3a1f'; X.fillRect(x + 11, 371, 58, 4); X.fillRect(x + 11, 389, 58, 4)
      TO(ob.count!, x + 40, 381, 26, WHITE)
      TP('Crate', x + 40, 418, 12, CREAM2)
      this.btns.push({ id: 'build', ob, r: button('Build', x - 40, 432, 80, 32, SUN, NAVY, 16) })
    } else {
      // tall wall with a lift beside it
      const sink = ob.open * 80
      const wx = x - 34
      if (sink < 80) { X.fillStyle = NAVY; X.fillRect(wx - 16, GY - 80 + sink, 32, 80 - sink); X.fillStyle = '#6f7890'; for (let r = 0; r < 4; r++) X.fillRect(wx - 14 + (r % 2) * 4, GY - 78 + sink + r * 20, 24, 16) }
      const tx = x + 18
      if (!ob.done) {
        const l = ob.line!
        pill(`Lift to ${l.label}`, x, 92, fit(`Lift to ${l.label}`, 22, 140), WHITE, NAVY, 14)
        X.fillStyle = NAVY; X.fillRect(tx - 4, LIFT_T - 6, 8, LIFT_B - LIFT_T + 12)
        for (let k = 0; k <= l.ticks; k++) { const y = LIFT_B - (k / l.ticks) * (LIFT_B - LIFT_T); X.fillStyle = WHITE; X.fillRect(tx + 6, Math.round(y) - 1, k === 0 || k === l.ticks ? 14 : 8, 3) }
        TP(l.fmt(l.hi), tx + 24, LIFT_T, 14, WHITE, 'left'); TP(l.fmt(l.lo), tx + 24, LIFT_B, 14, WHITE, 'left')
        if (l.lo < 0 && l.hi > 0) { const y = this.liftY(ob, 0); X.fillStyle = SUN; X.fillRect(tx + 6, y - 2, 16, 4); TP('0', tx + 24, y, 13, SUN, 'left') }
        if (ob.set != null) { const y = this.liftY(ob, ob.set); TP(`You: ${l.fmt(Math.round(ob.set * 100) / 100)}`, tx - 12, y, 12, CORAL, 'right') }
        if (ob.tries >= 2) { const y = this.liftY(ob, l.value); X.fillStyle = SUN; X.beginPath(); X.moveTo(tx + 8, y); X.lineTo(tx + 22, y - 7); X.lineTo(tx + 22, y + 7); X.closePath(); X.fill() }
      }
      // the car
      const cy = ob.done ? GY - 8 : ob.car!
      X.fillStyle = NAVY; X.fillRect(tx - 22, cy - 8, 44, 16); X.fillStyle = ob.done ? TEAL : SUN; X.fillRect(tx - 20, cy - 6, 40, 12)
      if (!ob.done) { X.fillStyle = NAVY; X.fillRect(tx - 6, cy - 2, 12, 4); TP('Drag the lift', x + 18, 471, 11, CREAM2) }
    }
  }
  drawKey(x: number, y: number, label: string, lifted: boolean) {
    const sz = fit(label, 16, 84), w = 120
    X.fillStyle = NAVY; X.fillRect(x - w / 2 - 2, y - 15, w + 4, 30)
    X.fillStyle = lifted ? SUN : '#d9b45a'; X.beginPath(); X.arc(x - w / 2 + 14, y, 11, 0, Math.PI * 2); X.fill()
    X.fillStyle = NAVY; X.beginPath(); X.arc(x - w / 2 + 14, y, 4, 0, Math.PI * 2); X.fill()
    X.fillStyle = lifted ? SUN : '#d9b45a'; X.fillRect(x - w / 2 + 24, y - 4, 10, 8)
    X.fillStyle = WHITE; X.fillRect(x - w / 2 + 34, y - 12, w - 36, 24)
    TP(label, x + 16, y, sz, NAVY)
  }
  drawPlank(x: number, y: number, a = 0) {
    X.save(); X.translate(x, y); X.rotate(a)
    X.fillStyle = NAVY; X.fillRect(-24, -5, 48, 10); X.fillStyle = '#a8743f'; X.fillRect(-22, -3, 44, 6)
    X.restore()
  }
  drawSign(x: number, y: number, s: number) {
    X.save(); X.translate(x, y); X.scale(s, s)
    X.fillStyle = NAVY; X.fillRect(-2, 0, 4, 22)
    X.fillStyle = NAVY; X.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; X.lineTo(Math.cos(a) * 17, -6 + Math.sin(a) * 17) } X.closePath(); X.fill()
    X.fillStyle = CORAL; X.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; X.lineTo(Math.cos(a) * 14, -6 + Math.sin(a) * 14) } X.closePath(); X.fill()
    TP('STOP', 0, -6, 9, WHITE)
    X.restore()
  }

  /* ---------- input: everything is drag and drop ---------- */
  tap(x: number, y: number) {
    if (this.over) return
    this.px = x; this.py = y
    for (const b of this.btns) if (inRect(x, y, b.r)) { if (b.id === 'build') this.build(b.ob); return }
    // stop signs: from the tray or picked up off the path
    for (const [i, s] of this.signs.entries()) {
      const sx = s.placed ? s.x : TRAY.x + TRAY.w / 2, sy = s.placed ? GY - 28 : TRAY.y + 44 + i * 46
      if (Math.abs(x - sx) < 24 && Math.abs(y - sy) < 28) { s.placed = false; this.drag = { kind: 'sign', i, x, y }; SFX.click(); return }
    }
    for (const ob of this.obs) {
      if (ob.done) continue
      if (ob.kind === 'gate') {
        for (const [i, k] of ob.keys!.entries()) if (Math.abs(x - k.x) < 62 && Math.abs(y - k.y) < 16) { this.drag = { kind: 'key', ob, i, dx: k.x - x, dy: k.y - y }; SFX.click(); return }
      } else if (ob.kind === 'gap') {
        if (Math.abs(x - (ob.x - 48)) < 30 && y > 360 && y < 420) { this.drag = { kind: 'plank', ob, x, y, from: 'pile' }; SFX.click(); return }
        if (x > ob.x + 8 && x < ob.x + 72 && y > 350 && y < 412 && ob.count! > 0) { ob.count!--; this.drag = { kind: 'plank', ob, x, y, from: 'crate' }; SFX.click(); return }
      } else if (Math.abs(x - (ob.x + 18)) < 32 && Math.abs(y - ob.car!) < 26) { this.drag = { kind: 'car', ob }; SFX.click(); return }
    }
  }
  move(x: number, y: number, down: boolean) {
    const d = this.drag
    if (!d || !down) return
    if (d.kind === 'key') { const k = d.ob.keys![d.i]; k.x = x + d.dx; k.y = y + d.dy }
    else if (d.kind === 'plank' || d.kind === 'sign') { d.x = x; d.y = y }
    else d.ob.car = Math.max(LIFT_T, Math.min(LIFT_B, y))
  }
  up(x: number, y: number) {
    const d = this.drag
    if (!d) return
    this.drag = null
    if (d.kind === 'key') {
      const k = d.ob.keys![d.i]
      // dropped anywhere near the gate counts
      if (Math.abs(x - d.ob.x) < 70 && y > GY - 110 && y < GY + 14) this.useKey(d.ob, d.i)
      else { k.x = k.hx; k.y = k.hy }
    } else if (d.kind === 'plank') {
      const ob = d.ob, inCrate = x > ob.x - 2 && x < ob.x + 82 && y > 340 && y < 422
      if (inCrate) { ob.count!++; SFX.pop() }
    } else if (d.kind === 'sign') {
      const s = this.signs[d.i], onPath = y > GY - 90 && y < GY + 30 && x > START + 30 && x < HOME - 20
      const inGap = this.obs.some((o) => o.kind === 'gap' && !o.done && Math.abs(x - o.x) < 60)
      if (onPath && !inGap) { s.placed = true; s.x = x; SFX.pop() }
      else if (onPath) this.msg = { t: 'Put the stop sign on solid ground, before the gap.', c: NAVY, life: 2 }
    } else if (Math.hypot(x - this.px, y - this.py) > 4) this.setLift(d.ob)
  }
  key(k: string) {
    // keyboard: 1-3 picks a key at the first unsolved gate
    const g = this.obs.find((o) => o.kind === 'gate' && !o.done)
    if (g && (k === '1' || k === '2' || k === '3') && g.keys![+k - 1]) this.useKey(g, +k - 1)
  }
}

export const CROSSING: GameInfo = {
  id: 'crossing', name: 'Critter Crossing', hero: 'critter', bg: 'bg_crossing',
  how: ['Get the critters home! Drag keys into locks,', 'planks into crates and lifts to the right height.'],
  blurb: 'Solve the gate, the gap and the lift before the critters reach them. Drag stop signs to hold them back.',
  harder: 'Critters walk faster and come sooner, and later you get one stop sign.',
  make: () => new Crossing(),
}
