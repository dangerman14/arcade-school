import {
  X, lv, W, H, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, shake, spr, skin, ask, solved, bg, TO, TP, pill, heart, fit, burst, ring, floatT, SFX, button, inRect,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'
import { planWave, stops, type Rule, type WavePlan } from './rules'

const PATH: [number, number][] = [[-30, 120], [180, 120], [180, 340], [400, 340], [400, 140], [560, 140], [560, 320], [670, 320]]
const PADS: [number, number][] = [[100, 196], [108, 290], [262, 230], [330, 196], [290, 406], [480, 240], [624, 226]]
const RANGE = 98, WAVES = 5, TRAY_Y = 434
const COLS = [TEAL, SUN, CORAL, '#9b86d6', '#79b85a', '#d78fb8'], HUES = [0, 150, 250, 60, 110, 300]
const GO = { x: 488, y: TRAY_Y + 4, w: 144, h: 40 }

const SEGS = PATH.slice(1).map((p, i) => { const a = PATH[i], len = Math.hypot(p[0] - a[0], p[1] - a[1]); return { a, b: p, len } })
const TOTAL = SEGS.reduce((s, g) => s + g.len, 0)
function along(d: number): { x: number; y: number; ang: number } {
  for (const g of SEGS) {
    if (d <= g.len) { const t = d / g.len; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, y: g.a[1] + (g.b[1] - g.a[1]) * t, ang: Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) } }
    d -= g.len
  }
  const g = SEGS[SEGS.length - 1]; return { x: g.b[0], y: g.b[1], ang: 0 }
}

interface Tower { pad: number; ri: number; cd: number; show: number }
interface Bug { n: number; d: number; hp: number; max: number; flash: number; hit: Set<Tower> }
interface Coin { label: string; ok: boolean; x: number; y: number; hx: number; hy: number }
type Drag = { kind: 'new'; ri: number; x: number; y: number } | { kind: 'move'; t: Tower; x: number; y: number; sx: number; sy: number } | { kind: 'coin'; i: number; dx: number; dy: number }

/**
 * Tower defence as a puzzle. Each wave offers more rule cards than you have towers, and each tower
 * zaps a creature once if its number fits the rule. Pick the rules that stop every number coming:
 * armoured creatures need two different towers that both fit. Sparks, earned in supply drops,
 * let you tap a creature that slips through.
 */
class Garrison implements Game {
  c!: GameCtx
  plan!: WavePlan
  hearts = 5; wave = 0; score = 0; sparks = 2; fast = false
  ph: 'plan' | 'wave' | 'supply' | 'over' = 'plan'
  towers: Tower[] = []; bugs: Bug[] = []; queue: { n: number; hp: number }[] = []
  spawnT = 0; bolts: { x0: number; y0: number; x1: number; y1: number; t: number; c: string }[] = []
  drag: Drag | null = null
  supply: { q: TQ; coins: Coin[]; done: number; first: boolean } | null = null
  supRight = 0; supAsked = 0; stopped = 0; leaked = 0; waveLeaks = 0; perfect = 0; usedSpark = false
  msg: { t: string; c: string; life: number } | null = null

  init(c: GameCtx) {
    this.c = c
    this.sparks = c.relaxed ? 3 : 2
    this.newPlan()
  }
  get d() { return lv(this.c) }
  get maxTowers() { return this.plan.towers }
  /** Sparks are a rescue, not a strategy: you can't hoard enough to skip the planning. */
  get maxSparks() { return this.c.relaxed ? 4 : 3 }
  /** Low levels show which numbers your towers would miss, before the wave starts. */
  get scaffold() { return this.d <= 1 }
  get speed() { return 55 * (1 + 0.05 * Math.min(6, this.d)) * (this.c.relaxed ? 0.8 : 1) }
  towerAt(pad: number) { return this.towers.find((t) => t.pad === pad) }
  padNear(x: number, y: number) { let best = -1, bd = 36; PADS.forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i } }); return best }
  rules(): Rule[] { return this.towers.map((t) => this.plan.options[t.ri]) }
  cards() {
    const n = this.plan.options.length, gap = 6, w = Math.min(116, (470 - gap * (n - 1)) / n)
    return this.plan.options.map((_, i) => ({ x: 10 + i * (w + gap), y: TRAY_Y + 4, w, h: 40 }))
  }

  /* ---------- waves ---------- */
  newPlan() {
    const w = this.wave + 1, d = this.d, towers = d >= 6 ? 4 : 3
    const armoured = d < 3 ? 0 : d < 6 ? (w >= 2 ? 1 : 0) + (w >= 4 ? 1 : 0) : 1 + Math.floor(w / 2)
    this.plan = planWave(this.c.year, { options: towers + (d <= 1 ? 1 : 2), towers, count: 6 + w, armoured })
    this.towers = []; this.ph = 'plan'; this.fast = false
    this.msg = w === 1
      ? { t: `Only ${this.maxTowers} towers! Pick the rules that catch every number coming.`, c: NAVY, life: 6 }
      : { t: `Wave ${w}: new rules! Pick your ${this.maxTowers} towers.`, c: NAVY, life: 3 }
    if (armoured && w >= 2 && this.plan.foes.some((f) => f.hp > 1) && !this.seenArmour) {
      this.seenArmour = true
      this.msg = { t: 'Armoured creatures need 2 different towers that both fit them!', c: CORAL, life: 5 }
    }
  }
  seenArmour = false
  startWave() {
    if (this.ph !== 'plan') return
    if (this.towers.length < this.maxTowers) { this.msg = { t: `Build all ${this.maxTowers} towers first.`, c: CORAL, life: 2 }; SFX.bad(); return }
    this.wave++; this.queue = [...this.plan.foes]; this.spawnT = 0.3; this.ph = 'wave'; this.waveLeaks = 0; this.usedSpark = false; SFX.whoosh()
  }
  endWave() {
    if (!this.waveLeaks) { this.perfect++; this.msg = { t: this.usedSpark ? 'Wave stopped, with a spark or two!' : 'Perfect plan! Every creature stopped.', c: TEAL, life: 2 } }
    if (this.wave >= WAVES) { this.finish(true); return }
    this.ph = 'supply'; this.newSupply(0)
  }
  newSupply(done: number) {
    const q = this.c.q()
    const xs = [170, 320, 470]
    this.supply = { q, done, first: true, coins: q.choices.map((label, i) => ({ label, ok: label === q.answer, x: xs[i], y: 236, hx: xs[i], hy: 236 })) }
    this.supAsked++
  }
  dropCoin(i: number) {
    const s = this.supply!, k = s.coins[i]
    if (s.first) { this.c.report(s.q.skill, k.ok, s.q.tier); if (k.ok) this.supRight++ }
    if (k.ok) {
      SFX.good()
      if (s.first && this.sparks < this.maxSparks) { this.sparks++; SFX.coin(); burst(320, 336, [SUN, WHITE], 22, 220); floatT('+1 spark', 320, 300, SUN, 26) }
      else if (s.first) { this.score += 10; floatT('Sparks full! +10', 320, 300, SUN, 22) }
      this.msg = { t: solved(ask(s.q.prompt), s.q.answer), c: TEAL, life: 2 }
      if (s.done + 1 >= 2) { this.supply = null; this.newPlan(); return }
      this.newSupply(s.done + 1)
    } else {
      s.first = false; k.x = k.hx; k.y = k.hy; SFX.bad(); shake(4)
      this.msg = { t: `Not ${k.label}. ${s.q.hint}`, c: CORAL, life: 3 }
    }
  }
  finish(win: boolean) {
    if (this.ph === 'over') return
    this.ph = 'over'
    const acc = this.supRight / Math.max(1, this.supAsked)
    if (win) SFX.win()
    this.c.end({
      title: win ? 'The garrison held!' : 'The gate fell!',
      stars: win ? (this.hearts >= 4 && acc >= 0.75 ? 3 : this.hearts >= 2 ? 2 : 1) : 0,
      lines: [`${this.perfect} of ${WAVES} waves fully stopped · ${this.leaked} got through`, `${this.supRight} of ${this.supAsked} supply answers first try`],
    })
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    this.bolts = this.bolts.filter((b) => (b.t -= dt) > 0)
    for (const t of this.towers) t.show = Math.max(0, t.show - dt)
    if (this.ph !== 'wave') return
    for (let k = 0; k < (this.fast ? 2 : 1) && this.ph === 'wave'; k++) this.step(dt)
  }
  step(dt: number) {
    for (const t of this.towers) t.cd = Math.max(0, t.cd - dt)
    this.spawnT -= dt
    if (this.queue.length && this.spawnT <= 0) {
      this.spawnT = Math.max(0.9, 1.4 - 0.05 * this.d)
      const f = this.queue.shift()!
      this.bugs.push({ n: f.n, d: 0, hp: f.hp, max: f.hp, flash: 0, hit: new Set() })
    }
    for (const b of this.bugs) { b.d += this.speed * dt; b.flash = Math.max(0, b.flash - dt) }
    // each tower zaps each creature once, if its number fits the tower's rule
    for (const t of this.towers) {
      if (t.cd > 0) continue
      const [px, py] = PADS[t.pad], rule = this.plan.options[t.ri]
      const tgt = this.bugs.find((b) => b.hp > 0 && !b.hit.has(t) && rule.test(b.n) && Math.hypot(along(b.d).x - px, along(b.d).y - py) <= RANGE)
      if (!tgt) continue
      t.cd = 0.25; tgt.hit.add(t)
      this.zap(tgt, px, py - 26, COLS[t.ri % COLS.length])
    }
    for (const b of this.bugs) if (b.hp > 0 && b.d >= TOTAL) {
      b.hp = 0; this.hearts--; this.leaked++; this.waveLeaks++; shake(10); SFX.bad()
      const fits = this.plan.options.filter((r) => r.test(b.n)).map((r) => r.short)
      this.msg = { t: b.max > 1 ? `Armoured ${b.n} got through: it needed 2 towers that fit it.` : fits.length ? `${b.n} got through! It fits: ${fits.join(', ')}.` : `${b.n} got through!`, c: CORAL, life: 3 }
      if (this.hearts <= 0) { this.finish(false); return }
    }
    this.bugs = this.bugs.filter((b) => b.hp > 0)
    if (!this.queue.length && !this.bugs.length) this.endWave()
  }
  zap(b: Bug, x0: number, y0: number, col: string) {
    b.hp--; b.flash = 0.15
    const p = along(b.d)
    this.bolts.push({ x0, y0, x1: p.x, y1: p.y, t: 0.14, c: col }); SFX.shoot()
    if (b.hp <= 0) { this.stopped++; this.score += 25; burst(p.x, p.y, [col, WHITE, '#5d5447'], 16, 200); SFX.pop() }
    else { ring(p.x, p.y, col, 30); floatT('Armour cracked!', p.x, p.y - 34, SUN, 14) }
  }

  /* ---------- drawing ---------- */
  draw() {
    bg('bg_garrison')
    X.lineCap = 'square'; X.lineJoin = 'miter'
    X.strokeStyle = NAVY; X.lineWidth = 42; X.beginPath(); PATH.forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y))); X.stroke()
    X.strokeStyle = '#8a6f4f'; X.lineWidth = 36; X.stroke()
    X.strokeStyle = '#a08260'; X.lineWidth = 2; X.setLineDash([6, 10]); X.stroke(); X.setLineDash([])
    X.fillStyle = NAVY; X.fillRect(606, 282, 34, 76); X.fillStyle = '#6f7890'; X.fillRect(610, 286, 30, 68); X.fillStyle = '#3b2a1c'; X.fillRect(616, 300, 20, 54)
    const dragging = this.drag && this.drag.kind !== 'coin'
    PADS.forEach(([x, y], i) => {
      const free = !this.towerAt(i) || (this.drag?.kind === 'move' && this.drag.t.pad === i)
      X.fillStyle = NAVY; X.beginPath(); X.ellipse(x, y + 4, 30, 18, 0, 0, Math.PI * 2); X.fill()
      X.fillStyle = dragging && free ? '#9fb7b0' : '#7d8597'; X.beginPath(); X.ellipse(x, y, 28, 16, 0, 0, Math.PI * 2); X.fill()
    })
    for (const t of this.towers) {
      if (this.drag?.kind === 'move' && this.drag.t === t) continue
      if (t.show > 0) { X.globalAlpha = Math.min(1, t.show * 2); X.strokeStyle = COLS[t.ri % COLS.length]; X.lineWidth = 2; X.beginPath(); X.arc(PADS[t.pad][0], PADS[t.pad][1], RANGE, 0, Math.PI * 2); X.stroke(); X.globalAlpha = 1 }
      this.drawTower(PADS[t.pad][0], PADS[t.pad][1], t.ri)
    }
    for (const b of this.bugs) {
      const p = along(b.d)
      spr('beetle', p.x, p.y, 0, { n: b.max > 1 ? 1.25 : 1, r: p.ang + Math.PI / 2, flash: b.flash * 5 })
      const side = Math.abs(Math.sin(p.ang)) > 0.5, lx = side ? p.x + 38 : p.x, ly = side ? p.y : p.y - 32
      if (b.max > 1) { X.fillStyle = SUN; X.fillRect(lx - 26, ly - 15, 52, 30) }
      pill(b.n, lx, ly, 16, WHITE, NAVY, 8)
      for (let i = 0; i < b.max; i++) { X.fillStyle = NAVY; X.fillRect(p.x - b.max * 5 + i * 10, p.y + 20, 8, 5); X.fillStyle = i < b.hp ? SUN : '#3b4560'; X.fillRect(p.x - b.max * 5 + i * 10 + 1, p.y + 21, 6, 3) }
    }
    for (const b of this.bolts) { X.strokeStyle = b.c; X.lineWidth = 4; X.beginPath(); X.moveTo(b.x0, b.y0); X.lineTo(b.x1, b.y1); X.stroke(); X.strokeStyle = WHITE; X.lineWidth = 1.5; X.stroke() }
    this.drawHud()
    this.drawTray()
    if (this.drag?.kind === 'new' || this.drag?.kind === 'move') this.drawTower(this.drag.x, this.drag.y, this.drag.kind === 'new' ? this.drag.ri : this.drag.t.ri, 0.8)
    if (this.ph === 'supply' && this.supply) this.drawSupply()
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 320, this.ph === 'plan' ? 84 : 52, fit(this.msg.t, 16, 580), this.msg.c, WHITE, 14, 600); X.globalAlpha = 1 }
  }
  drawHud() {
    X.fillStyle = 'rgba(20,27,45,.85)'; X.fillRect(0, 0, W, 30)
    for (let i = 0; i < 5; i++) heart(16 + i * 22, 15, 18, i < this.hearts)
    this.bolt(138, 15); TO(`${this.sparks}`, 150, 15, 18, SUN, 'left')
    TO(`Towers ${this.towers.length}/${this.maxTowers}`, 200, 15, 15, CREAM2, 'left')
    TO(`Wave ${this.ph === 'wave' ? this.wave : Math.min(WAVES, this.wave + 1)} of ${WAVES}`, 632, 15, 16, WHITE, 'right')
    if (this.ph !== 'plan') return
    // the numbers coming, with help at low levels: red ones would get through
    X.fillStyle = 'rgba(20,27,45,.85)'; X.fillRect(0, 30, W, 34)
    const foes = this.plan.foes, rules = this.rules(), dr = this.drag?.kind === 'new' ? this.plan.options[this.drag.ri] : null
    const ws = foes.map((f) => Math.max(26, String(f.n).length * 9 + 12)), total = ws.reduce((a, b) => a + b + 5, 0) - 5
    let x = Math.max(8, (W - total) / 2)
    TP('Coming:', x - 6, 47, 13, CREAM2, 'right')
    foes.forEach((f, i) => {
      const w = ws[i], miss = this.scaffold && rules.length > 0 && rules.filter((r) => r.test(f.n)).length < f.hp
      const lit = this.scaffold && dr?.test(f.n)
      if (f.hp > 1) { X.fillStyle = SUN; X.fillRect(x - 3, 34, w + 6, 26) }
      X.fillStyle = lit ? SUN : miss ? CORAL : WHITE; X.fillRect(x, 37, w, 20)
      TP(f.n, x + w / 2, 47, 14, miss && !lit ? WHITE : NAVY)
      x += w + 5
    })
  }
  bolt(x: number, y: number) {
    X.fillStyle = NAVY; X.beginPath(); X.moveTo(x + 3, y - 10); X.lineTo(x - 6, y + 2); X.lineTo(x, y + 2); X.lineTo(x - 3, y + 11); X.lineTo(x + 7, y - 2); X.lineTo(x + 1, y - 2); X.closePath(); X.fill()
    X.fillStyle = SUN; X.beginPath(); X.moveTo(x + 2, y - 7); X.lineTo(x - 4, y + 1); X.lineTo(x + 1, y + 1); X.lineTo(x - 1, y + 8); X.lineTo(x + 5, y - 1); X.lineTo(x, y - 1); X.closePath(); X.fill()
  }
  drawTower(x: number, y: number, ri: number, a = 1) {
    const r = this.plan.options[ri], col = COLS[ri % COLS.length]
    X.globalAlpha = a
    spr(skin('watchtower', HUES[ri % HUES.length], ri ? 1.2 : 1), x, y - 22, 0, { n: 1 })
    pill(r.short, Math.min(x, W - 38), y + 12, fit(r.short, 14, 70), col, NAVY, 8)
    X.globalAlpha = 1
  }
  drawTray() {
    X.fillStyle = 'rgba(20,27,45,.92)'; X.fillRect(0, TRAY_Y, W, H - TRAY_Y)
    const full = this.towers.length >= this.maxTowers
    this.cards().forEach((b, i) => {
      const r = this.plan.options[i], col = COLS[i % COLS.length]
      X.globalAlpha = this.ph === 'plan' && !full ? 1 : 0.55
      X.fillStyle = INK; X.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); X.fillStyle = PANEL; X.fillRect(b.x, b.y, b.w, b.h)
      X.fillStyle = col; X.fillRect(b.x, b.y, b.w, 5)
      TP(r.short, b.x + b.w / 2, b.y + 17, fit(r.short, 17, b.w - 8), WHITE)
      TP(r.name, b.x + b.w / 2, b.y + 32, fit(r.name, 11, b.w - 6, 8), CREAM2)
      X.globalAlpha = 1
    })
    if (this.ph === 'plan') button(this.towers.length < this.maxTowers ? `Build ${this.maxTowers - this.towers.length} more` : 'Start wave ▶', GO.x, GO.y, GO.w, GO.h, this.towers.length < this.maxTowers ? '#55617f' : SUN, this.towers.length < this.maxTowers ? CREAM2 : NAVY, 17)
    else if (this.ph === 'wave') button(this.fast ? 'Normal speed' : 'Fast ⏩', GO.x, GO.y, GO.w, GO.h, this.fast ? TEAL : '#55617f', WHITE, 17)
  }
  drawSupply() {
    const s = this.supply!
    X.fillStyle = 'rgba(10,14,26,.7)'; X.fillRect(0, 0, W, H)
    X.fillStyle = WHITE; X.fillRect(76, 86, 488, 320); X.fillStyle = NAVY; X.fillRect(80, 90, 480, 312); X.fillStyle = PANEL; X.fillRect(80, 90, 480, 36)
    TP(`Supply drop ${s.done + 1} of 2: right first time earns a spark`, 320, 108, 15, SUN)
    pill(ask(s.q.prompt), 320, 160, fit(ask(s.q.prompt), 26, 440), WHITE, NAVY, 16)
    X.fillStyle = INK; X.fillRect(268, 312, 104, 64); X.fillStyle = '#7a4f2c'; X.fillRect(272, 316, 96, 56); X.fillStyle = '#5c3a1f'; X.fillRect(272, 334, 96, 6); X.fillStyle = SUN; X.fillRect(312, 330, 16, 14)
    TP('Drag the answer into the chest', 320, 392, 13, CREAM2)
    s.coins.forEach((k, i) => { if (!(this.drag?.kind === 'coin' && this.drag.i === i)) this.drawCoin(k) })
    if (this.drag?.kind === 'coin') this.drawCoin(s.coins[this.drag.i])
  }
  drawCoin(k: Coin) {
    const w = Math.max(70, Math.min(140, k.label.length * 12 + 34))
    X.fillStyle = INK; X.fillRect(k.x - w / 2 - 2, k.y - 22, w + 4, 44); X.fillStyle = SUN; X.fillRect(k.x - w / 2, k.y - 20, w, 40); X.fillStyle = '#c98b2e'; X.fillRect(k.x - w / 2, k.y + 14, w, 6)
    TP(k.label, k.x, k.y - 2, fit(k.label, 20, w - 12), NAVY)
  }

  /* ---------- input: drag rule cards onto pads; tap creatures to spend sparks ---------- */
  tap(x: number, y: number) {
    if (this.ph === 'over') return
    if (this.ph === 'supply' && this.supply) {
      this.supply.coins.forEach((k, i) => { if (!this.drag && Math.abs(x - k.x) < 70 && Math.abs(y - k.y) < 24) { this.drag = { kind: 'coin', i, dx: k.x - x, dy: k.y - y }; SFX.click() } })
      return
    }
    if (inRect(x, y, GO)) { if (this.ph === 'plan') this.startWave(); else if (this.ph === 'wave') this.fast = !this.fast; return }
    if (this.ph === 'wave') {
      // spend a spark on a creature
      let best: Bug | null = null, bd = 34
      for (const b of this.bugs) { const p = along(b.d), dd = Math.hypot(p.x - x, p.y - y); if (dd < bd) { bd = dd; best = b } }
      if (best) {
        if (this.sparks <= 0) { this.msg = { t: 'No sparks left. Supply drops earn more.', c: CORAL, life: 2 }; SFX.bad(); return }
        this.sparks--; this.usedSpark = true; const p = along(best.d)
        this.zap(best, p.x, 0, SUN); shake(3)
        return
      }
    }
    if (this.ph !== 'plan') { const p = this.padNear(x, y + 10), t = p >= 0 ? this.towerAt(p) : undefined; if (t) t.show = 1.6; return }
    const ci = this.cards().findIndex((b) => inRect(x, y, b))
    if (ci >= 0) {
      if (this.towers.length >= this.maxTowers) { this.msg = { t: `Only ${this.maxTowers} towers! Drag one back to the tray to swap it.`, c: CORAL, life: 2.5 }; SFX.bad(); return }
      this.drag = { kind: 'new', ri: ci, x, y }; SFX.click(); return
    }
    const p = this.padNear(x, y + 10), t = p >= 0 ? this.towerAt(p) : undefined
    if (t) { this.drag = { kind: 'move', t, x, y, sx: x, sy: y }; SFX.click() }
  }
  move(x: number, y: number, down: boolean) {
    const d = this.drag
    if (!d || !down) return
    if (d.kind === 'coin') { const k = this.supply!.coins[d.i]; k.x = x + d.dx; k.y = y + d.dy } else { d.x = x; d.y = y }
  }
  up(x: number, y: number) {
    const d = this.drag
    if (!d) return
    this.drag = null
    if (d.kind === 'coin') {
      const k = this.supply!.coins[d.i]
      if (Math.abs(x - 320) < 90 && y > 270) this.dropCoin(d.i)
      else { k.x = k.hx; k.y = k.hy }
      return
    }
    if (d.kind === 'move' && Math.hypot(x - d.sx, y - d.sy) < 8) { d.t.show = 1.6; return } // a tap shows the range
    if (d.kind === 'move' && y > TRAY_Y - 6) { this.towers = this.towers.filter((t) => t !== d.t); SFX.pop(); return } // back to the tray
    const p = this.padNear(x, y)
    const taken = p >= 0 && this.towerAt(p) && !(d.kind === 'move' && this.towerAt(p) === d.t)
    if (p < 0 || taken) { if (d.kind === 'new' && taken) this.msg = { t: 'That pad is taken. Pick an empty one.', c: NAVY, life: 2 }; return }
    if (d.kind === 'new') { this.towers.push({ pad: p, ri: d.ri, cd: 0, show: 1.2 }); ring(PADS[p][0], PADS[p][1], COLS[d.ri % COLS.length], 60); SFX.good(); this.checkCover() }
    else { d.t.pad = p; SFX.pop() }
  }
  /** At low levels, say when the towers chosen will catch everything. */
  checkCover() {
    if (this.scaffold && this.towers.length === this.maxTowers && stops(this.rules(), this.plan.foes)) this.msg = { t: '✓ Every number will be caught. Start the wave!', c: TEAL, life: 4 }
  }
  key(k: string) {
    if (this.ph === 'plan' && (k === 'Enter' || k === ' ')) this.startWave()
    else if (this.ph === 'wave' && k === ' ') this.fast = !this.fast
    if (this.ph === 'supply' && this.supply && (k === '1' || k === '2' || k === '3')) this.dropCoin(+k - 1)
    // keyboard building: 1-6 puts that rule on the next empty pad
    if (this.ph === 'plan' && /^[1-6]$/.test(k) && +k <= this.plan.options.length && this.towers.length < this.maxTowers) {
      const p = PADS.findIndex((_, i) => !this.towerAt(i))
      if (p >= 0) { this.towers.push({ pad: p, ri: +k - 1, cd: 0, show: 1 }); SFX.good(); this.checkCover() }
    }
    if (this.ph === 'plan' && k === 'Backspace' && this.towers.length) this.towers.pop()
  }
}

export const GARRISON: GameInfo = {
  id: 'garrison', name: 'Number Garrison', hero: 'watchtower', bg: 'bg_garrison',
  how: ['You only get 3 towers. Pick the rules that', 'catch every number coming, then start the wave!'],
  blurb: 'Tower defence as a number puzzle: more rules than towers, so choose the ones that stop every creature.',
  harder: 'More rules to choose from, armoured creatures that need two towers, faster waves and less help.',
  make: () => new Garrison(),
}
