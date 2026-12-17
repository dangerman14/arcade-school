import Matter from 'matter-js'
import {
  askPill, X, lv, W, H, NAVY, BLUE, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, clock, shake, spr, ask, solved, bg, TO, TP, pill, wrap, fit, tw, burst, ring, floatT, SFX, speak, hush, heart, shuffle,
  type Game, type GameCtx, type GameInfo,
  qPic,
} from './engine'
import { bossSteps, type BQ } from './blaster'
import type { WordProblem } from '../curriculum'

const { Engine, Bodies, Body, Composite, Events } = Matter

const GY = 420 // ground top
const LP: [number, number] = [116, 352] // where the boulder leaves the catapult arm
const BW = 24, BH = 14, CH = BH * 2 // block size; a chunk is two rows of blocks
const VMAX = 820, PMAX = 170, K = VMAX / PMAX
const ROUNDS = 8, HEARTS = 3
/** The castle: four columns of chunks, near and low to far and tall, so every shot is different. */
const COLS = [{ x: 306, nw: 2, n: 3 }, { x: 384, nw: 2, n: 5 }, { x: 470, nw: 4, n: 6 }, { x: 560, nw: 2, n: 4 }]
const CANNON: [number, number] = [612, GY - 14]
const WORLD = 0x0001, BOULDER = 0x0002, DEBRIS = 0x0004

type Shot = { pts: [number, number][]; flag: number | null; at?: [number, number] }
interface Chunk { bodies: Matter.Body[] }
interface Col { x: number; nw: number; chunks: Chunk[]; lost: number; rise: number }
interface Flag { col: Col; label: string; ok: boolean; x: number; y: number; w: number; h: number; top: number; body: Matter.Body; shield: number; pop: number }

class Catapult implements Game {
  c!: GameCtx
  eng = Engine.create()
  /** A second, empty world that flies a ghost boulder for the aiming arc, so the arc matches the real flight exactly. */
  ghostEng = Engine.create()
  ghost = Bodies.circle(LP[0], LP[1], 11, { density: 0.02, frictionAir: 0, isSensor: true })
  cols: Col[] = []
  flags: Flag[] = []
  debris: { b: Matter.Body; t: number }[] = []
  boulder: Matter.Body | null = null
  q!: BQ
  qn = 0; hearts = HEARTS; score = 0; combo = 0; right = 0; asked = 0; first = true; blocked = 0
  ph: 'rise' | 'aim' | 'fly' | 'fall' | 'brief' | 'over' = 'rise'
  t = 0; acc = 0; flyT = 0; hit: number | null = null
  v: [number, number] | null = null
  shot: Shot = { pts: [], flag: null }
  drag: [number, number] | null = null
  hint = ''
  msg: { t: string; c: string; life: number } | null = null
  boss: { P: WordProblem; steps: BQ[]; step: number; clean: boolean } | null = null
  briefT = 0; bb: [number, string][] = []
  arm = 0 // catapult arm swing, 0..1
  hurt = 0
  /** The Keep Lord's cannon: its fuse burns while you aim, and a wrong answer lights it at once. */
  fuseMax = Infinity; fuse = Infinity; fb: { t: number; T: number } | null = null; fbCount = 0
  wind = 0

  init(c: GameCtx) {
    this.c = c
    const d = lv(c)
    this.fuseMax = c.relaxed ? Infinity : Math.max(8, 16 - 1.2 * d)
    this.eng.gravity.y = 1; this.ghostEng.gravity.y = 1
    Composite.add(this.ghostEng.world, this.ghost)
    Composite.add(this.eng.world, Bodies.rectangle(W / 2, GY + 40, W * 3, 80, { isStatic: true, label: 'ground' }))
    Events.on(this.eng, 'beforeUpdate', () => { if (this.boulder && this.wind) Body.applyForce(this.boulder, this.boulder.position, { x: this.boulder.mass * this.wind * 0.001, y: 0 }) })
    Events.on(this.eng, 'collisionStart', (e) => {
      for (const p of e.pairs) {
        const o = p.bodyA === this.boulder ? p.bodyB : p.bodyB === this.boulder ? p.bodyA : null
        if (o && this.ph === 'fly' && this.hit === null) this.impact(o)
      }
    })
    this.cols = COLS.map((s) => ({ x: s.x, nw: s.nw, chunks: [], lost: 0, rise: 1 }))
    this.cols.forEach((col, i) => { for (let k = 0; k < COLS[i].n; k++) this.addChunk(col) })
    this.next()
  }

  /* ---------- the castle ---------- */
  top(col: Col) { return GY - col.chunks.length * CH }
  addChunk(col: Col) {
    const y0 = this.top(col), bodies: Matter.Body[] = []
    for (let r = 0; r < 2; r++) for (let j = 0; j < col.nw; j++) {
      const x = col.x - (col.nw * BW) / 2 + BW / 2 + j * BW
      bodies.push(Bodies.rectangle(x, y0 - BH / 2 - r * BH, BW - 1, BH - 1, { label: 'b', friction: 0.8, density: 0.002 }))
    }
    // made as normal blocks so they keep their mass, then frozen until a right answer breaks them off
    for (const b of bodies) { Body.setStatic(b, true); b.plugin = { col: this.cols.indexOf(col) } }
    Composite.add(this.eng.world, bodies)
    col.chunks.push({ bodies })
  }
  breakChunk(col: Col, power = 1) {
    const ch = col.chunks.pop()
    if (!ch) return
    col.lost++
    for (const b of ch.bodies) {
      Body.setStatic(b, false)
      b.collisionFilter = { group: 0, category: DEBRIS, mask: WORLD | DEBRIS } // rubble never blocks the next shot
      b.plugin = {}
      Body.setVelocity(b, { x: (1 + Math.random() * 3) * power, y: -(1 + Math.random() * 3.5) * power })
      Body.setAngularVelocity(b, (Math.random() - 0.4) * 0.25 * power)
      this.debris.push({ b, t: 0 })
    }
  }
  clearFlags() { for (const f of this.flags) Composite.remove(this.eng.world, f.body); this.flags = [] }

  /* ---------- rounds ---------- */
  next() {
    this.first = true
    if (this.qn < ROUNDS) {
      this.qn++
      const t = this.c.q()
      this.q = { plan: false, q: t.prompt, a: t.answer, opts: t.choices, h: t.hint, skill: t.skill, tier: t.tier, pic: t.pic }
      this.asked++
      this.placeFlags()
      return
    }
    if (!this.boss) {
      const P = this.c.word()
      this.boss = { P, steps: bossSteps(P), step: 0, clean: true }
      this.ph = 'brief'; this.briefT = 0; this.clearFlags(); SFX.whoosh()
      return
    }
    this.q = this.boss.steps[this.boss.step]
    this.placeFlags()
  }
  /** Flags go on the top chunk of three different columns, so the answers sit near, far, high and low. */
  placeFlags() {
    this.clearFlags()
    let live = this.cols.filter((c) => c.chunks.length)
    while (live.length < 3) {
      const e = this.cols.find((c) => !c.chunks.length)!
      this.addChunk(e); this.addChunk(e); e.rise = 1
      this.msg = { t: 'The Keep Lord rebuilt a tower!', c: CORAL, life: 2.2 }
      live = this.cols.filter((c) => c.chunks.length)
    }
    const pick = shuffle([...live]).slice(0, 3).sort((a, b) => a.x - b.x)
    this.flags = this.q.opts.map((label, i) => {
      const col = pick[i], top = this.top(col)
      const w = Math.min(96, Math.max(44, tw(label, 18) + 16)), h = 26, x = col.x - w / 2, y = top - 46
      const body = Bodies.rectangle(col.x, (y + top) / 2, w, top - y, { isStatic: true, isSensor: true, label: 'flag' })
      body.plugin = { flag: i }
      Composite.add(this.eng.world, body)
      return { col, label, ok: label === this.q.a, x, y, w, h, top, body, shield: 0, pop: 0 }
    })
    const d = lv(this.c)
    this.wind = d < 2 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5) * [0, 0, 0.025, 0.04, 0.055][Math.min(4, d)]
    this.fuse = this.fuseMax
    this.ph = this.cols.some((c) => c.rise > 0) ? 'rise' : 'aim'; this.v = null; this.drag = null; this.hint = ''
  }

  /* ---------- aiming ---------- */
  setV(vx: number, vy: number) {
    const sp = Math.hypot(vx, vy)
    if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp }
    this.v = [vx, vy]; this.shot = this.simulate(vx, vy)
  }
  /** Flies the ghost boulder (wind included), stopping at the castle, a flag or the ground. flag -1 means castle with no flag. */
  simulate(vx: number, vy: number): Shot {
    const gb = this.ghost
    Body.setPosition(gb, { x: LP[0], y: LP[1] }); Body.setAngle(gb, 0); Body.setVelocity(gb, { x: vx / 60, y: vy / 60 }); Body.setAngularVelocity(gb, 0)
    const pts: [number, number][] = []
    const near = (m: Matter.Bounds, x: number, y: number) => { const cx = Math.max(m.min.x, Math.min(x, m.max.x)), cy = Math.max(m.min.y, Math.min(y, m.max.y)); return (x - cx) ** 2 + (y - cy) ** 2 < 11 * 11 }
    for (let i = 0; i < 400; i++) {
      if (this.wind) Body.applyForce(gb, gb.position, { x: gb.mass * this.wind * 0.001, y: 0 })
      Engine.update(this.ghostEng, 1000 / 60)
      const { x, y } = gb.position
      pts.push([x, y])
      if (y >= GY - 11 || x > W + 30 || x < -30) break // the ground comes first, as in the real flight
      for (let f = 0; f < this.flags.length; f++) if (near(this.flags[f].body.bounds, x, y)) return { pts, flag: f, at: [x, y] }
      for (const col of this.cols) for (const ch of col.chunks) for (const b of ch.bodies) if (near(b.bounds, x, y)) {
        return { pts, flag: this.flags.findIndex((f) => f.col === col), at: [x, y] }
      }
    }
    return { pts, flag: null }
  }
  fire() {
    if (this.ph !== 'aim' || !this.v) return
    if (Math.hypot(...this.v) < 160) { this.hint = 'Pull back further'; SFX.bad(); this.v = null; return }
    const [vx, vy] = this.v
    const b = Bodies.circle(LP[0], LP[1], 11, { label: 'boulder', density: 0.02, restitution: 0.2, friction: 0.4, frictionAir: 0, collisionFilter: { group: 0, category: BOULDER, mask: 0xffff } })
    Composite.add(this.eng.world, b)
    Body.setVelocity(b, { x: vx / 60, y: vy / 60 })
    this.boulder = b; this.hit = null; this.flyT = 0
    this.ph = 'fly'; this.v = null; this.drag = null; this.hint = ''; this.arm = 1
    SFX.whoosh()
  }
  impact(o: Matter.Body) {
    const pl = o.plugin as { flag?: number; col?: number }
    let i = pl?.flag
    if (i === undefined && pl?.col !== undefined) {
      i = this.flags.findIndex((f) => f.col === this.cols[pl.col!])
      if (i < 0) { this.hit = -1; this.thud(); return }
    }
    if (i === undefined) { this.hit = -1; this.miss(); return }
    this.hit = i
    const f = this.flags[i], q = this.q
    if (f.ok) {
      const first = this.first
      if (q.skill) this.c.report(q.skill, first, q.tier!)
      if (first) { if (q.skill) this.right++; this.combo++ } else this.combo = 0
      const pts = first ? 100 + 40 * (Math.max(1, this.combo) - 1) : 40; this.score += pts
      const last = !!this.boss && this.boss.step === this.boss.steps.length - 1
      this.clearFlags()
      if (last) {
        // the final blow: the whole keep comes down
        for (const col of this.cols) while (col.chunks.length) this.breakChunk(col, 1.4)
        SFX.crumble(); shake(18)
        burst(470, GY - 90, [SUN, CREAM2, '#8a7a66', CORAL], 60, 420)
        this.fb = null
      } else {
        this.breakChunk(f.col)
        shake(10)
      }
      SFX.boom(); SFX.good()
      burst(f.col.x, f.top, [SUN, CREAM2, '#8a7a66'], 30, 300); ring(f.col.x, f.top + 10, SUN, 90)
      floatT('+' + pts, f.col.x, f.top - 60, SUN, 26)
      this.msg = { t: q.plan ? `Yes: ${q.a}` : solved(ask(q.q), q.a), c: TEAL, life: 1.8 }
      this.ph = 'fall'; this.t = 0
    } else {
      if (this.first && q.skill) this.c.report(q.skill, false, q.tier!)
      if (this.boss) this.boss.clean = false
      this.first = false; this.combo = 0
      f.shield = 1
      SFX.bad(); shake(5)
      this.msg = { t: q.plan ? (q.h ?? (q.en ? 'Read the sentence again.' : 'Read the story again.')) : `Not ${f.label}. ${q.h ?? ''}`.trim(), c: CORAL, life: 3 }
      for (const o2 of this.flags) if (o2.ok) o2.shield = -1.6 // the right answer flashes
      setTimeout(() => this.fireCannon(), 450) // and the Keep Lord fires back
      setTimeout(() => this.reload(), 900)
    }
  }
  thud() { SFX.crumble(); this.hint = 'Hit a tower with a flag on it'; setTimeout(() => this.reload(), 700) }
  miss() { SFX.crumble(); this.msg = { t: 'Missed! Pull back and try again.', c: NAVY, life: 1.6 }; setTimeout(() => this.reload(), 700) }
  reload() {
    if (this.boulder) { Composite.remove(this.eng.world, this.boulder); this.boulder = null }
    if (this.ph === 'over' || this.ph === 'fall') return
    this.ph = 'aim'
  }

  /* ---------- the cannon fires back ---------- */
  fireCannon() {
    if (this.fb || this.ph === 'over' || this.ph === 'brief' || !this.cols.some((c) => c.chunks.length)) return
    this.fb = { t: 0, T: Math.max(1.25, 2.1 - 0.1 * lv(this.c)) }
    this.fuse = this.fuseMax; this.fbCount++
    SFX.boom(); burst(CANNON[0] - 22, CANNON[1] - 14, ['#5d5447', CREAM2], 14, 120)
    if (this.fbCount <= 2) this.msg = { t: 'Cannonball! Tap it to smash it!', c: CORAL, life: 2 }
  }
  fbPos() {
    const u = this.fb!.t / this.fb!.T
    return { x: CANNON[0] - 24 + (90 - (CANNON[0] - 24)) * u, y: CANNON[1] - 14 + (380 - (CANNON[1] - 14)) * u - 4 * 240 * u * (1 - u) }
  }
  block() {
    const p = this.fbPos()
    this.fb = null; this.blocked++; this.score += 20
    SFX.pop(); burst(p.x, p.y, [SUN, CORAL, WHITE], 20, 220); floatT('Smashed! +20', p.x, p.y - 20, SUN, 20)
  }
  finish(win: boolean) {
    if (this.ph === 'over') return
    this.ph = 'over'; this.fb = null
    const acc = this.right / Math.max(1, this.asked)
    if (win) { SFX.win(); this.c.reportWord(this.boss!.clean) }
    this.c.end({
      title: win ? 'The keep has fallen!' : 'Your catapult is smashed!',
      stars: win ? (acc >= 0.9 && this.hearts === HEARTS ? 3 : acc >= 0.7 && this.hearts >= 2 ? 2 : 1) : 0,
      lines: [`${this.right} of ${this.asked} right first time`, `${this.blocked} cannonball${this.blocked === 1 ? '' : 's'} smashed · score ${this.score}`],
      boss: win, words: win ? 1 : 0,
    })
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    this.arm = Math.max(0, this.arm - dt * 3); this.hurt = Math.max(0, this.hurt - dt)
    for (const f of this.flags) { f.shield = f.shield > 0 ? Math.max(0, f.shield - dt) : Math.min(0, f.shield + dt); f.pop = Math.min(1, f.pop + dt * 4) }
    for (const col of this.cols) col.rise = Math.max(0, col.rise - dt * 2.2)
    this.debris = this.debris.filter((d) => { d.t += dt; if (d.t > 3.2) { Composite.remove(this.eng.world, d.b); return false } return true })
    if (this.ph === 'brief' || this.ph === 'over') return
    if (this.ph === 'rise' && !this.cols.some((c) => c.rise > 0)) this.ph = 'aim'
    this.acc += dt
    while (this.acc >= 1 / 60) { Engine.update(this.eng, 1000 / 60); this.acc -= 1 / 60 }
    // the fuse burns only while you aim
    if (this.ph === 'aim' && !this.fb && this.fuse < Infinity) {
      const was = this.fuse
      this.fuse -= dt
      if (was > 4 && this.fuse <= 4 && !this.msg) this.msg = { t: 'The cannon is nearly loaded!', c: CORAL, life: 1.6 }
      if (this.fuse <= 0) this.fireCannon()
    }
    if (this.fb) {
      this.fb.t += dt
      if (this.fb.t >= this.fb.T) {
        this.fb = null; this.hearts--; this.hurt = 0.6; this.combo = 0
        SFX.crumble(); shake(14); burst(84, GY - 40, [CORAL, SUN, '#5d5447'], 28, 260)
        if (this.hearts <= 0) { this.finish(false); return }
        this.msg = { t: 'Ouch! Tap cannonballs to smash them.', c: CORAL, life: 2 }
      }
    }
    if (this.ph === 'fly' && this.boulder) {
      this.flyT += dt
      const p = this.boulder.position
      if (this.hit === null && (p.x > W + 40 || p.y > H + 40 || this.flyT > 4)) { this.hit = -1; this.miss() }
    }
    if (this.ph === 'fall') {
      this.t += dt
      if (this.t > 1.8) {
        if (this.boulder) { Composite.remove(this.eng.world, this.boulder); this.boulder = null }
        if (this.boss) {
          this.boss.step++
          if (this.boss.step >= this.boss.steps.length) { this.finish(true); return }
        }
        this.next()
      }
    }
  }

  /* ---------- drawing ---------- */
  drawBlock(b: Matter.Body, fill: string, rise = 0) {
    const v = b.vertices
    X.beginPath(); X.moveTo(v[0].x, v[0].y + rise); for (const p of v.slice(1)) X.lineTo(p.x, p.y + rise); X.closePath()
    X.fillStyle = fill; X.fill(); X.lineWidth = 2; X.strokeStyle = NAVY; X.stroke()
  }
  drawCastle() {
    const aimed = this.ph === 'aim' && this.v && lv(this.c) < 2 ? this.shot.flag : null
    for (const col of this.cols) {
      if (!col.chunks.length) continue
      const rise = col.rise * col.chunks.length * CH, f = this.flags.find((g) => g.col === col)
      const glow = f && f.shield > 0 ? CORAL : f && f.shield < 0 && Math.floor(clock.t * 8) % 2 ? SUN : null
      col.chunks.forEach((ch, k) => {
        const fill = k % 2 ? '#7d8597' : '#6f7890'
        for (const b of ch.bodies) {
          this.drawBlock(b, fill, rise)
          X.fillStyle = 'rgba(255,255,255,.14)'; X.fillRect(Math.round(b.bounds.min.x) + 2, Math.round(b.bounds.min.y + rise) + 2, BW - 5, 2)
        }
      })
      const top = this.top(col) + rise, x0 = col.x - (col.nw * BW) / 2, w = col.nw * BW
      // battlements on the top chunk
      for (let mx = x0; mx < x0 + w - 4; mx += 12) { X.fillStyle = NAVY; X.fillRect(mx, top - 8, 8, 9); X.fillStyle = '#7d8597'; X.fillRect(mx + 1, top - 7, 6, 7) }
      // a window in each chunk of the keep
      if (col.nw >= 4) col.chunks.forEach((_, k) => { const wy = GY - k * CH - CH + 7 + rise; X.fillStyle = NAVY; X.fillRect(col.x - 4, wy, 8, 14) })
      // cracks where chunks have been broken off
      if (col.lost) {
        X.strokeStyle = '#2b3247'; X.lineWidth = 2; X.beginPath()
        for (let i = 0; i < Math.min(3, col.lost); i++) { const cx = x0 + 8 + ((i * 17 + col.lost * 7) % (w - 14)); X.moveTo(cx, top + 1); X.lineTo(cx + 4, top + 8); X.lineTo(cx - 2, top + 14); X.lineTo(cx + 3, top + 22) }
        X.stroke()
      }
      if (glow) { X.strokeStyle = glow; X.lineWidth = 3; X.strokeRect(x0 - 2, top - 10, w + 4, GY - top + 10) }
      if (f && f.shield > 0) { X.globalAlpha = f.shield; X.strokeStyle = TEAL; X.lineWidth = 4; X.beginPath(); X.arc(col.x, (top + GY) / 2, (GY - top) / 2 + 26, 0, Math.PI * 2); X.stroke(); X.globalAlpha = 1 }
    }
    for (const d of this.debris) { X.globalAlpha = Math.min(1, (3.2 - d.t) * 1.5); this.drawBlock(d.b, '#6f7890'); X.globalAlpha = 1 }
    // flags
    this.flags.forEach((f, i) => {
      if (f.col.rise > 0) return
      const s = f.pop, glow = f.shield > 0 ? CORAL : f.shield < 0 && Math.floor(clock.t * 8) % 2 ? SUN : null
      const fy = f.top - (f.top - f.y) * s
      X.fillStyle = NAVY; X.fillRect(f.col.x - 2, fy, 4, f.top - fy)
      if (s < 1) return
      X.fillStyle = NAVY; X.fillRect(f.x - 2, f.y - 2, f.w + 4, f.h + 4)
      X.fillStyle = glow ?? (aimed === i ? SUN : WHITE); X.fillRect(f.x, f.y, f.w, f.h)
      TP(f.label, f.x + f.w / 2, f.y + f.h / 2, fit(f.label, 18, f.w - 8, 10), NAVY)
    })
  }
  drawCannon() {
    const [cx, cy] = CANNON
    X.save(); X.translate(cx, cy); X.rotate(-0.45)
    X.fillStyle = NAVY; X.fillRect(-30, -9, 34, 18); X.fillStyle = '#3b4560'; X.fillRect(-28, -7, 30, 14); X.fillStyle = '#55617f'; X.fillRect(-28, -7, 30, 4)
    X.restore()
    X.fillStyle = NAVY; X.beginPath(); X.arc(cx, cy + 4, 9, 0, Math.PI * 2); X.fill(); X.fillStyle = '#7a4f2c'; X.beginPath(); X.arc(cx, cy + 4, 6, 0, Math.PI * 2); X.fill()
    if (this.fuse < Infinity && this.ph !== 'over' && this.ph !== 'brief') {
      const k = Math.max(0, this.fuse / this.fuseMax), low = k < 0.3
      X.fillStyle = NAVY; X.fillRect(cx - 26, cy - 46, 52, 10); X.fillStyle = low && Math.floor(clock.t * 6) % 2 ? CORAL : SUN; X.fillRect(cx - 24, cy - 44, Math.round(48 * k), 6)
      if (!this.fb) { X.fillStyle = Math.floor(clock.t * 12) % 2 ? SUN : WHITE; X.fillRect(cx - 24 + Math.round(48 * k) - 2, cy - 47, 4, 4) }
    }
  }
  drawFireball() {
    if (!this.fb) return
    const p = this.fbPos(), u = this.fb.t / this.fb.T
    for (let k = 4; k >= 1; k--) {
      const t0 = this.fb.t; this.fb.t = Math.max(0, t0 - k * 0.04); const q = this.fbPos(); this.fb.t = t0
      X.globalAlpha = 0.18 * (5 - k); X.fillStyle = SUN; X.beginPath(); X.arc(q.x, q.y, 10 - k, 0, Math.PI * 2); X.fill()
    }
    X.globalAlpha = 1
    X.fillStyle = NAVY; X.beginPath(); X.arc(p.x, p.y, 13, 0, Math.PI * 2); X.fill()
    X.fillStyle = CORAL; X.beginPath(); X.arc(p.x, p.y, 11, 0, Math.PI * 2); X.fill()
    X.fillStyle = SUN; X.fillRect(p.x - 5, p.y - 6, 6, 5)
    if (this.fbCount <= 2) { X.strokeStyle = WHITE; X.lineWidth = 2; X.beginPath(); X.arc(p.x, p.y, 22 + 6 * Math.sin(clock.t * 10), 0, Math.PI * 2); X.stroke() }
    if (u > 0.75) { X.strokeStyle = CORAL; X.lineWidth = 2; X.strokeRect(50, GY - 76, 70, 76) }
  }
  draw() {
    bg('bg_keep')
    this.drawCastle()
    this.drawCannon()
    // a picture question's picture: in the sky over the catapult, behind the boulder
    if (!this.boss && this.q?.pic && this.ph !== 'brief' && this.ph !== 'over') qPic(this.q.pic, 10, 100, 222, 140)
    X.fillStyle = 'rgba(20,27,45,.35)'; X.fillRect(0, GY, W, H - GY)
    // catapult and the aim
    spr('catapult', 80, GY - 36 - this.arm * 3, 0, { n: 1, flash: this.hurt * 3 })
    if (this.ph === 'aim') this.drawAim()
    if (this.boulder) this.drawBoulder(this.boulder.position.x, this.boulder.position.y, this.boulder.angle)
    else if (this.ph === 'aim' || this.ph === 'rise') this.drawBoulder(LP[0], LP[1], 0)
    this.drawFireball()
    // HUD
    if (this.boss && this.ph !== 'brief') {
      const txt = this.boss.P.text
      X.fillStyle = NAVY; X.fillRect(150, 8, 480, 116); X.fillStyle = PANEL; X.fillRect(153, 11, 474, 110)
      let sz = 17, ls = wrap(txt, 440, sz)
      while (ls.length > 4 && sz > 12) { sz--; ls = wrap(txt, 440, sz) }
      ls.forEach((l, i) => TP(l, 166, 28 + i * (sz + 6), sz, WHITE, 'left'))
      TP('🔊', 612, 110, 14, WHITE)
      if (this.q && this.ph !== 'over') {
        const p = this.q.plan ? this.q.q : `${this.q.l ?? 'Work it out'}: ${ask(this.q.q)}`
        askPill(p, 390, 146, 22, 480, this.q.plan ? SUN : WHITE)
      }
    } else if (this.ph !== 'brief' && this.ph !== 'over') {
      const p = ask(this.q.q)
      askPill(p, 390, 44, 30, 480, WHITE, NAVY, 20)
    }
    for (let i = 0; i < HEARTS; i++) heart(18 + i * 24, 20, 18, i < this.hearts)
    pill(`Score ${this.score}`, 62, 52, 15, 'rgba(239,227,200,.92)')
    if (!this.boss) TO(`Round ${Math.min(this.qn, ROUNDS)} of ${ROUNDS}`, 62, 82, 15, WHITE)
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 62, 106, 16, SUN)
    if (this.wind && this.ph !== 'brief' && this.ph !== 'over') {
      const dir = Math.sign(this.wind), n = Math.abs(this.wind) > 0.04 ? 3 : Math.abs(this.wind) > 0.028 ? 2 : 1
      TO('Wind', 34, 132, 14, CREAM2)
      TO((dir > 0 ? '>' : '<').repeat(n), 76 + Math.sin(clock.t * 6) * 2 * dir, 132, 18, WHITE, 'left')
    }
    if (this.ph === 'aim' && !this.msg) {
      const tip = this.hint || (this.v ? 'Let go to launch!' : this.qn <= 2 && !this.boss ? 'Drag back to load the catapult' : '')
      if (tip) pill(tip, 250, 456, 17, this.hint ? CORAL : 'rgba(239,227,200,.92)', this.hint ? WHITE : NAVY)
    }
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 390, 456, 17, this.msg.c, WHITE, 14, 470); X.globalAlpha = 1 }
    if (this.ph === 'brief') this.drawBrief()
  }
  drawBoulder(x: number, y: number, a: number) {
    X.save(); X.translate(x, y); X.rotate(a)
    X.fillStyle = NAVY; X.beginPath(); X.arc(0, 0, 13, 0, Math.PI * 2); X.fill()
    X.fillStyle = '#8f97a8'; X.beginPath(); X.arc(0, 0, 11, 0, Math.PI * 2); X.fill()
    X.fillStyle = '#b8bfcc'; X.fillRect(-6, -7, 6, 4); X.fillStyle = '#6f7890'; X.fillRect(2, 3, 5, 4)
    X.restore()
  }
  drawAim() {
    const v = this.v
    if (!v) return
    const all = this.shot.pts, d = lv(this.c), ok = Math.hypot(v[0], v[1]) >= 160
    const pts = all.slice(0, Math.ceil(all.length * [1, 0.75, 0.6, 0.5, 0.4, 0.33][Math.min(5, d)]))
    X.globalAlpha = ok ? 1 : 0.45
    for (let k = 3; k < pts.length; k += 3) {
      const x = Math.round(pts[k][0]), y = Math.round(pts[k][1])
      X.fillStyle = NAVY; X.fillRect(x - 5, y - 5, 10, 10); X.fillStyle = WHITE; X.fillRect(x - 3, y - 3, 6, 6)
    }
    X.globalAlpha = 1
    // sling pulled back
    const sp = Math.hypot(v[0], v[1]), ux = v[0] / sp, uy = v[1] / sp, back = 6 + 22 * (sp / VMAX)
    X.strokeStyle = 'rgba(239,227,200,.9)'; X.lineWidth = 2; X.beginPath(); X.moveTo(LP[0] - 8, LP[1]); X.lineTo(LP[0] - ux * back, LP[1] - uy * back); X.lineTo(LP[0] + 8, LP[1]); X.stroke()
    X.fillStyle = NAVY; X.fillRect(20, 440, 104, 14); X.fillStyle = sp / VMAX > 0.97 ? CORAL : SUN; X.fillRect(22, 442, Math.round(100 * (sp / VMAX)), 10)
  }
  drawBrief() {
    const B = this.boss!, txt = B.P.text, n = Math.min(txt.length, Math.floor(this.briefT * 38)), done = n >= txt.length
    X.fillStyle = 'rgba(10,14,26,.72)'; X.fillRect(0, 0, W, H)
    X.fillStyle = WHITE; X.fillRect(36, 50, 568, 380); X.fillStyle = NAVY; X.fillRect(40, 54, 560, 372); X.fillStyle = PANEL; X.fillRect(40, 54, 560, 40)
    TP('A riddle from the Keep Lord', 60, 75, 20, SUN, 'left')
    let sz = 24, ls = wrap(txt, 510, sz)
    while (ls.length > 6 && sz > 16) { sz--; ls = wrap(txt, 510, sz) }
    let left = n
    ls.forEach((l, i) => { const show = l.slice(0, Math.max(0, left)); left -= l.length + 1; TP(show, 65, 128 + i * (sz + 10), sz, WHITE, 'left') })
    this.bb = []
    if (done) {
      TP('Solve it step by step. The last right answer brings the whole keep down!', 320, 336, 15, CREAM2)
      ;([['Read it to me', 190, BLUE, WHITE], ['Ready!', 450, SUN, NAVY]] as const).forEach(([t, x, c, f]) => {
        X.fillStyle = INK; X.fillRect(x - 104, 356, 208, 52); X.fillStyle = c; X.fillRect(x - 100, 360, 200, 44); TP(t, x, 382, 22, f); this.bb.push([x, t])
      })
    } else TP('Tap to skip', 320, 382, 16, CREAM2)
  }
  closeBrief() { hush(); this.next() }

  /* ---------- input ---------- */
  tap(x: number, y: number) {
    if (this.ph === 'brief') {
      const txt = this.boss!.P.text
      if (this.briefT * 38 < txt.length) { this.briefT = 99; return }
      if (y >= 356 && y <= 410) { if (x < 320) speak(txt); else this.closeBrief() }
      return
    }
    if (this.fb) { const p = this.fbPos(); if (Math.hypot(x - p.x, y - p.y) < 44) { this.block(); return } }
    if (this.boss && x > 590 && y > 90 && y < 126) { speak(this.boss.P.text); return }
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
  /** Keyboard: 1, 2 or 3 aims at that flag; arrows fine-tune; Space launches; B smashes a cannonball. */
  aimAt(i: number) {
    // aim for the flag: among the shots that reach it, the one that strikes highest
    let best: [number, number] | null = null, by = 1e9
    for (let a = 20; a <= 75; a += 3) for (let s = 300; s <= VMAX; s += 10) {
      const r = (a * Math.PI) / 180, sh = this.simulate(Math.cos(r) * s, -Math.sin(r) * s)
      if (sh.flag === i && sh.at![1] < by) { by = sh.at![1]; best = [Math.cos(r) * s, -Math.sin(r) * s] }
    }
    if (best) this.setV(...best)
  }
  key(k: string, sh: boolean) {
    if (this.ph === 'brief') { if (k === ' ' || k === 'Enter') { if (this.briefT * 38 < this.boss!.P.text.length) this.briefT = 99; else this.closeBrief() } return }
    if ((k === 'b' || k === 'B') && this.fb) { this.block(); return }
    if (this.ph !== 'aim') return
    if (k === '1' || k === '2' || k === '3') { this.aimAt(+k - 1); return }
    if (!this.v) { if (k.startsWith('Arrow')) this.setV(Math.cos(-0.9) * 600, Math.sin(-0.9) * 600); return }
    const sp = Math.hypot(...this.v), ang = Math.atan2(this.v[1], this.v[0]), da = ((sh ? 4 : 1) * Math.PI) / 180, ds = sh ? 20 : 4
    if (k === 'ArrowUp') this.setV(Math.cos(ang - da) * sp, Math.sin(ang - da) * sp)
    if (k === 'ArrowDown') this.setV(Math.cos(ang + da) * sp, Math.sin(ang + da) * sp)
    if (k === 'ArrowRight') this.setV(Math.cos(ang) * (sp + ds), Math.sin(ang) * (sp + ds))
    if (k === 'ArrowLeft') this.setV(Math.cos(ang) * Math.max(60, sp - ds), Math.sin(ang) * Math.max(60, sp - ds))
    if (k === ' ' || k === 'Enter') this.fire()
  }
}

export const CATAPULT: GameInfo = {
  english: true,
  id: 'catapult', name: 'Catapult Keep', hero: 'catapult', bg: 'bg_keep',
  how: ['Drag back and let go: hit the flag with the right answer.', 'Each hit breaks off a piece. Tap cannonballs to smash them!'],
  blurb: 'Smash the castle piece by piece with right answers while the Keep Lord fires back. Finish with a word-problem riddle.',
  harder: 'The cannon fires sooner and faster, the wind blows, and you see less of the arc.',
  make: () => new Catapult(),
}
