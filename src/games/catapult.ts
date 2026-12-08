import Matter from 'matter-js'
import {
  X, lv, W, H, NAVY, BLUE, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, clock, shake, spr, ask, solved, bg, TO, TP, pill, wrap, fit, tw, burst, ring, floatT, SFX, speak, hush,
  type Game, type GameCtx, type GameInfo,
} from './engine'
import { bossSteps, type BQ } from './blaster'
import type { WordProblem } from '../curriculum'

const { Engine, Bodies, Body, Composite, Events } = Matter

const GY = 420 // ground top
const LP: [number, number] = [116, 352] // where the boulder leaves the catapult arm
const TX = [350, 460, 570] // tower centres
const BW = 24, BH = 18, CAP = 12
const VMAX = 820, PMAX = 170, K = VMAX / PMAX
const CASTLES = 8

type Shot = { pts: [number, number][]; tower: number | null; at?: [number, number] }
interface Tower { bodies: Matter.Body[]; flag: { x: number; y: number; w: number; h: number }; label: string; ok: boolean; shield: number; fallen: boolean; top: number }

class Catapult implements Game {
  c!: GameCtx
  eng = Engine.create()
  /** A second, empty world that flies a ghost boulder for the aiming arc, so the arc matches the real flight exactly. */
  ghostEng = Engine.create()
  ghost = Bodies.circle(LP[0], LP[1], 11, { density: 0.02, frictionAir: 0, isSensor: true })
  towers: Tower[] = []
  boulder: Matter.Body | null = null
  q!: BQ
  qn = 0; ammo = 14; score = 0; combo = 0; right = 0; asked = 0; first = true
  ph: 'rise' | 'aim' | 'fly' | 'fall' | 'brief' | 'over' = 'rise'
  t = 0; acc = 0; flyT = 0; hit: number | null = null
  v: [number, number] | null = null
  shot: Shot = { pts: [], tower: null }
  drag: [number, number] | null = null
  hint = ''
  msg: { t: string; c: string; life: number } | null = null
  boss: { P: WordProblem; steps: BQ[]; step: number; clean: boolean } | null = null
  briefT = 0; bb: [number, string][] = []
  arm = 0 // catapult arm swing, 0..1

  init(c: GameCtx) {
    this.c = c
    this.ammo = 14 - Math.min(4, lv(c))
    this.eng.gravity.y = 1; this.ghostEng.gravity.y = 1
    Composite.add(this.ghostEng.world, this.ghost)
    Composite.add(this.eng.world, Bodies.rectangle(W / 2, GY + 40, W * 3, 80, { isStatic: true, label: 'ground' }))
    Events.on(this.eng, 'collisionStart', (e) => {
      for (const p of e.pairs) {
        const o = p.bodyA === this.boulder ? p.bodyB : p.bodyB === this.boulder ? p.bodyA : null
        if (o && this.ph === 'fly' && this.hit === null) this.impact(o)
      }
    })
    this.next()
  }

  /* ---------- rounds ---------- */
  next() {
    this.first = true
    if (this.qn < CASTLES) {
      this.qn++
      const t = this.c.q()
      this.q = { plan: false, q: t.prompt, a: t.answer, opts: t.choices, h: t.hint, skill: t.skill, tier: t.tier }
      this.asked++
      this.build()
      return
    }
    if (!this.boss) {
      const P = this.c.word()
      this.boss = { P, steps: bossSteps(P), step: 0, clean: true }
      this.ph = 'brief'; this.briefT = 0; this.clearTowers(); SFX.whoosh()
      return
    }
    this.q = this.boss.steps[this.boss.step]
    this.build()
  }
  clearTowers() {
    for (const t of this.towers) Composite.remove(this.eng.world, t.bodies)
    this.towers = []
  }
  build() {
    this.clearTowers()
    const heights = [3, 4, 5].sort(() => Math.random() - 0.5)
    this.towers = this.q.opts.map((label, i) => {
      const x = TX[i], rows = heights[i] + (this.boss ? 1 : 0), bodies: Matter.Body[] = []
      for (let r = 0; r < rows; r++) for (const dx of [-BW / 2, BW / 2]) bodies.push(Bodies.rectangle(x + dx, GY - BH / 2 - r * BH, BW - 1, BH - 1, { label: 'b', friction: 0.8, density: 0.002 }))
      const top = GY - rows * BH - CAP
      bodies.push(Bodies.rectangle(x, top + CAP / 2, BW * 2 + 8, CAP, { label: 'b', friction: 0.8, density: 0.002 }))
      // made as normal blocks so they keep their mass, then frozen until the right shot frees them
      for (const b of bodies) Body.setStatic(b, true)
      const fw = Math.min(110, Math.max(46, tw(label, 18) + 18)), flag = { x: x - 2, y: top - 52, w: fw, h: 28 }
      // the flag counts as part of its tower: hitting it picks that answer
      bodies.push(Bodies.rectangle(flag.x + fw / 2, flag.y + flag.h / 2, fw, flag.h + 20, { isStatic: true, isSensor: true, label: 'flag' }))
      for (const b of bodies) b.plugin = { tower: i }
      Composite.add(this.eng.world, bodies)
      return { bodies, flag, label, ok: label === this.q.a, shield: 0, fallen: false, top }
    })
    this.ph = 'rise'; this.t = 0; this.v = null; this.drag = null; this.hint = ''
  }

  /* ---------- aiming ---------- */
  setV(vx: number, vy: number) {
    const sp = Math.hypot(vx, vy)
    if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp }
    this.v = [vx, vy]; this.shot = this.simulate(vx, vy)
  }
  /** Flies the ghost boulder, stopping at the first tower, flag or the ground. */
  simulate(vx: number, vy: number): Shot {
    const gb = this.ghost
    Body.setPosition(gb, { x: LP[0], y: LP[1] }); Body.setAngle(gb, 0); Body.setVelocity(gb, { x: vx / 60, y: vy / 60 }); Body.setAngularVelocity(gb, 0)
    const pts: [number, number][] = []
    for (let i = 0; i < 400; i++) {
      Engine.update(this.ghostEng, 1000 / 60)
      const { x, y } = gb.position
      pts.push([x, y])
      if (y >= GY - 11 || x > W + 30) break // the ground comes first, as in the real flight
      for (const t of this.towers) {
        for (const b of t.bodies) {
          // circle against the block's box
          const m = b.bounds, cx = Math.max(m.min.x, Math.min(x, m.max.x)), cy = Math.max(m.min.y, Math.min(y, m.max.y))
          if ((x - cx) ** 2 + (y - cy) ** 2 < 11 * 11) return { pts, tower: this.towers.indexOf(t), at: [x, y] }
        }
      }
    }
    return { pts, tower: null }
  }
  fire() {
    if (this.ph !== 'aim' || !this.v) return
    if (Math.hypot(...this.v) < 160) { this.hint = 'Pull back further'; SFX.bad(); this.v = null; return }
    const [vx, vy] = this.v
    const b = Bodies.circle(LP[0], LP[1], 11, { label: 'boulder', density: 0.02, restitution: 0.2, friction: 0.4, frictionAir: 0 })
    Composite.add(this.eng.world, b)
    Body.setVelocity(b, { x: vx / 60, y: vy / 60 })
    this.boulder = b; this.ammo--; this.hit = null; this.flyT = 0
    this.ph = 'fly'; this.v = null; this.drag = null; this.hint = ''; this.arm = 1
    SFX.whoosh()
  }
  impact(o: Matter.Body) {
    const i = (o.plugin as { tower?: number })?.tower
    if (i === undefined) { this.hit = -1; this.miss(); return }
    this.hit = i
    const t = this.towers[i], q = this.q
    if (t.ok) {
      const first = this.first
      if (q.skill) this.c.report(q.skill, first, q.tier!)
      if (first) { if (q.skill) this.right++; this.combo++ } else this.combo = 0
      const pts = first ? 100 + 40 * (Math.max(1, this.combo) - 1) : 40; this.score += pts
      for (const b of t.bodies) {
        if (b.label === 'flag') { Composite.remove(this.eng.world, b); continue }
        Body.setStatic(b, false)
        Body.setVelocity(b, { x: 2 + Math.random() * 3, y: -Math.random() * 3 })
        Body.setAngularVelocity(b, (Math.random() - 0.3) * 0.2)
      }
      t.fallen = true
      SFX.boom(); SFX.good(); shake(10)
      burst(t.flag.x + t.flag.w / 2, t.top, [SUN, CREAM2, '#8a7a66'], 30, 300); ring(TX[i], t.top + 20, SUN, 90)
      floatT('+' + pts, TX[i], t.top - 60, SUN, 26)
      this.msg = { t: q.plan ? `Yes: ${q.a}` : solved(ask(q.q), q.a), c: TEAL, life: 1.8 }
      this.ph = 'fall'; this.t = 0
    } else {
      if (this.first && q.skill) this.c.report(q.skill, false, q.tier!)
      if (this.boss) this.boss.clean = false
      this.first = false; this.combo = 0
      t.shield = 1
      SFX.bad(); shake(5)
      this.msg = { t: q.plan ? (q.h ?? 'Read the story again.') : `Not ${t.label}. ${q.h ?? ''}`.trim(), c: CORAL, life: 3 }
      for (const o2 of this.towers) if (o2.ok) o2.shield = -1.6 // the right answer flashes
      setTimeout(() => this.reload(), 900)
    }
  }
  miss() { SFX.crumble(); this.msg = { t: 'Missed! Pull back and try again.', c: NAVY, life: 1.6 }; setTimeout(() => this.reload(), 700) }
  reload() {
    if (this.boulder) { Composite.remove(this.eng.world, this.boulder); this.boulder = null }
    if (this.ph === 'over') return
    if (this.ammo <= 0) { this.finish(false); return }
    this.ph = 'aim'
  }
  finish(win: boolean) {
    if (this.ph === 'over') return
    this.ph = 'over'
    const acc = this.right / Math.max(1, this.asked)
    if (win) { SFX.win(); this.c.reportWord(this.boss!.clean) }
    this.c.end({
      title: win ? 'The keep has fallen!' : 'Out of boulders!',
      stars: win ? (acc >= 0.9 && this.ammo >= 2 ? 3 : acc >= 0.7 ? 2 : 1) : 0,
      lines: [`${this.right} of ${this.asked} right first time`, `${this.ammo} boulder${this.ammo === 1 ? '' : 's'} left · score ${this.score}`],
      boss: win, words: win ? 1 : 0,
    })
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    this.arm = Math.max(0, this.arm - dt * 3)
    for (const t of this.towers) t.shield = t.shield > 0 ? Math.max(0, t.shield - dt) : Math.min(0, t.shield + dt)
    if (this.ph === 'brief') { this.briefT += dt; return }
    if (this.ph === 'rise') { this.t += dt * 2.2; if (this.t >= 1) { this.t = 1; this.ph = 'aim' } }
    this.acc += dt
    while (this.acc >= 1 / 60) { Engine.update(this.eng, 1000 / 60); this.acc -= 1 / 60 }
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
          if (this.boss.step >= this.boss.steps.length) { this.clearTowers(); this.finish(true); return }
        }
        if (this.ammo <= 0 && (!this.boss || this.boss.step < this.boss.steps.length)) { this.finish(false); return }
        this.next()
      }
    }
  }

  /* ---------- drawing ---------- */
  drawTower(t: Tower, i: number, rise: number) {
    const glow = t.shield > 0 ? CORAL : t.shield < 0 && Math.floor(clock.t * 8) % 2 ? SUN : null
    const aimed = this.ph === 'aim' && this.v && this.shot.tower === i && lv(this.c) < 2
    for (const b of t.bodies) {
      if (b.label === 'flag') continue
      const v = b.vertices
      X.beginPath(); X.moveTo(v[0].x, v[0].y + rise); for (const p of v.slice(1)) X.lineTo(p.x, p.y + rise); X.closePath()
      X.fillStyle = '#6f7890'; X.fill(); X.lineWidth = 2; X.strokeStyle = glow ?? NAVY; X.stroke()
      if (!t.fallen) { X.fillStyle = 'rgba(255,255,255,.16)'; X.fillRect(Math.round(b.bounds.min.x) + 2, Math.round(b.bounds.min.y + rise) + 2, Math.round(b.bounds.max.x - b.bounds.min.x) - 4, 3) }
    }
    if (t.fallen) return
    const f = t.flag, fy = f.y + rise
    X.fillStyle = NAVY; X.fillRect(TX[i] - 2, fy, 4, t.top - f.y + 2)
    X.fillStyle = NAVY; X.fillRect(f.x - 2, fy - 2, f.w + 4, f.h + 4)
    X.fillStyle = glow ?? (aimed ? SUN : WHITE); X.fillRect(f.x, fy, f.w, f.h)
    X.beginPath(); X.moveTo(f.x + f.w, fy); X.lineTo(f.x + f.w + 10, fy + f.h / 2); X.lineTo(f.x + f.w, fy + f.h); X.closePath(); X.fill()
    TP(t.label, f.x + f.w / 2, fy + f.h / 2, fit(t.label, 18, f.w - 8), NAVY)
    if (t.shield > 0) { X.globalAlpha = t.shield; X.strokeStyle = TEAL; X.lineWidth = 4; X.beginPath(); X.arc(TX[i], (t.top + GY) / 2 + rise, (GY - t.top) / 2 + 24, 0, Math.PI * 2); X.stroke(); X.globalAlpha = 1 }
  }
  draw() {
    bg('bg_keep')
    const rise = this.ph === 'rise' ? (1 - this.t) * 160 : 0
    this.towers.forEach((t, i) => this.drawTower(t, i, rise))
    X.fillStyle = 'rgba(20,27,45,.35)'; X.fillRect(0, GY, W, H - GY)
    // catapult and the aim
    spr('catapult', 80, GY - 36 - this.arm * 3, 0, { n: 1 })
    if (this.ph === 'aim') this.drawAim()
    if (this.boulder) this.drawBoulder(this.boulder.position.x, this.boulder.position.y, this.boulder.angle)
    else if (this.ph === 'aim' || this.ph === 'rise') this.drawBoulder(LP[0], LP[1], 0)
    // HUD
    if (this.boss && this.ph !== 'brief') {
      const txt = this.boss.P.text
      X.fillStyle = NAVY; X.fillRect(150, 8, 480, 116); X.fillStyle = PANEL; X.fillRect(153, 11, 474, 110)
      let sz = 17, ls = wrap(txt, 440, sz)
      while (ls.length > 4 && sz > 12) { sz--; ls = wrap(txt, 440, sz) }
      ls.forEach((l, i) => TP(l, 166, 28 + i * (sz + 6), sz, WHITE, 'left'))
      TP('🔊', 612, 110, 14, WHITE)
      const p = this.q.plan ? this.q.q : `${this.q.l ?? 'Work it out'}: ${ask(this.q.q)}`
      pill(p, 390, 146, fit(p, 22, 440), this.q.plan ? SUN : WHITE, NAVY, 16)
    } else if (this.ph !== 'brief' && this.ph !== 'over') {
      const p = ask(this.q.q)
      pill(p, 390, 40, fit(p, 30, 440), WHITE, NAVY, 20)
    }
    for (let i = 0; i < this.ammo; i++) { const x = 18 + (i % 8) * 18, y = 20 + Math.floor(i / 8) * 18; X.fillStyle = NAVY; X.beginPath(); X.arc(x, y, 8, 0, Math.PI * 2); X.fill(); X.fillStyle = '#8f97a8'; X.beginPath(); X.arc(x, y, 6, 0, Math.PI * 2); X.fill(); X.fillStyle = '#b8bfcc'; X.fillRect(x - 4, y - 4, 3, 2) }
    pill(`Score ${this.score}`, 62, 64, 15, 'rgba(239,227,200,.92)')
    if (!this.boss) TO(`Castle ${Math.min(this.qn, CASTLES)} of ${CASTLES}`, 62, 96, 15, WHITE)
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 62, 120, 16, SUN)
    if (this.ph === 'aim') {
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
      TP('Knock down the right answer at each step to take the keep.', 320, 336, 16, CREAM2)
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
  /** Keyboard: 1, 2 or 3 aims at that flag; arrows fine-tune; Space launches. */
  aimAt(i: number) {
    // aim for the flag: among the shots that reach this tower, the one that strikes highest
    let best: [number, number] | null = null, by = 1e9
    for (let a = 30; a <= 72; a += 3) for (let s = 300; s <= VMAX; s += 10) {
      const r = (a * Math.PI) / 180, sh = this.simulate(Math.cos(r) * s, -Math.sin(r) * s)
      if (sh.tower === i && sh.at![1] < by) { by = sh.at![1]; best = [Math.cos(r) * s, -Math.sin(r) * s] }
    }
    if (best) this.setV(...best)
  }
  key(k: string, sh: boolean) {
    if (this.ph === 'brief') { if (k === ' ' || k === 'Enter') { if (this.briefT * 38 < this.boss!.P.text.length) this.briefT = 99; else this.closeBrief() } return }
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
  id: 'catapult', name: 'Catapult Keep', hero: 'catapult', bg: 'bg_keep',
  how: ['Drag back to load the catapult, then let go.', 'Knock down the tower flying the right answer!'],
  blurb: 'Hurl boulders at the castle tower with the right answer. Finish by taking the Keep Lord\'s word-problem keep.',
  harder: 'Fewer boulders, and you see less of the aiming arc.',
  make: () => new Catapult(),
}
