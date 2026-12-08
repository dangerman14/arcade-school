import {
  X, lv, W, H, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, shake, spr, skin, ask, solved, bg, TO, TP, pill, heart, fit, burst, ring, floatT, SFX, button, inRect,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'
import { pickRules, waveNumbers, type Rule } from './rules'

const PATH: [number, number][] = [[-30, 120], [180, 120], [180, 340], [400, 340], [400, 140], [560, 140], [560, 320], [670, 320]]
const PADS: [number, number][] = [[100, 196], [108, 290], [262, 230], [330, 196], [290, 406], [480, 240], [470, 86], [624, 226]]
const RANGE = 98, COST = 50, SELL = 30, WAVES = 5, TRAY_Y = 434
const COLS = [TEAL, SUN, CORAL], HUES = [0, 150, 250]
const TRAY = [0, 1, 2].map((i) => ({ x: 12 + i * 128, y: TRAY_Y + 4, w: 120, h: 40 }))
const BIN = { x: 400, y: TRAY_Y + 4, w: 76, h: 40 }
const GO = { x: 488, y: TRAY_Y + 4, w: 140, h: 40 }

const SEGS = PATH.slice(1).map((p, i) => { const a = PATH[i], len = Math.hypot(p[0] - a[0], p[1] - a[1]); return { a, b: p, len } })
const TOTAL = SEGS.reduce((s, g) => s + g.len, 0)
function along(d: number): { x: number; y: number; ang: number } {
  for (const g of SEGS) {
    if (d <= g.len) { const t = d / g.len; return { x: g.a[0] + (g.b[0] - g.a[0]) * t, y: g.a[1] + (g.b[1] - g.a[1]) * t, ang: Math.atan2(g.b[1] - g.a[1], g.b[0] - g.a[0]) } }
    d -= g.len
  }
  const g = SEGS[SEGS.length - 1]; return { x: g.b[0], y: g.b[1], ang: 0 }
}

interface Tower { pad: number; rule: number; cd: number; show: number }
interface Bug { n: number; d: number; hp: number; max: number; flash: number }
interface Coin { label: string; ok: boolean; x: number; y: number; hx: number; hy: number }
type Drag = { kind: 'new'; rule: number; x: number; y: number } | { kind: 'move'; t: Tower; x: number; y: number; sx: number; sy: number } | { kind: 'coin'; i: number; dx: number; dy: number }

class Garrison implements Game {
  c!: GameCtx
  rules: Rule[] = []
  gold = 120; hearts = 5; wave = 0; score = 0
  ph: 'plan' | 'wave' | 'supply' | 'over' = 'plan'
  towers: Tower[] = []; bugs: Bug[] = []; queue: number[] = []; next: number[] = []
  spawnT = 0; bolts: { x0: number; y0: number; x1: number; y1: number; t: number; c: string }[] = []
  drag: Drag | null = null
  supply: { q: TQ; coins: Coin[]; done: number; first: boolean } | null = null
  supRight = 0; supAsked = 0; stopped = 0; leaked = 0
  msg: { t: string; c: string; life: number } | null = null

  init(c: GameCtx) {
    this.c = c
    this.rules = pickRules(c.year)
    // the first wave only needs two of the three towers: read the numbers coming and pick the right two
    const two = [...this.rules].sort(() => Math.random() - 0.5).slice(0, 2)
    this.next = waveNumbers(two, c.year, 8)
    this.msg = { t: 'Check the numbers coming, then drag towers onto pads', c: NAVY, life: 6 }
  }
  get speed() { return 42 * (1 + 0.06 * Math.min(6, lv(this.c))) }
  get hp() { return 2 + Math.floor(lv(this.c) / 3) }
  towerAt(pad: number) { return this.towers.find((t) => t.pad === pad) }
  padNear(x: number, y: number) { let best = -1, bd = 34; PADS.forEach(([px, py], i) => { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = i } }); return best }

  /* ---------- waves ---------- */
  startWave() {
    if (this.ph !== 'plan') return
    if (!this.towers.length) { this.msg = { t: 'Build at least one tower first!', c: CORAL, life: 2 }; SFX.bad(); return }
    this.wave++; this.queue = [...this.next]; this.spawnT = 0.4; this.ph = 'wave'; SFX.whoosh()
  }
  endWave() {
    if (this.wave >= WAVES) { this.finish(true); return }
    this.next = waveNumbers(this.rules, this.c.year, 8 + this.wave * 2)
    this.ph = 'supply'; this.supply = null; this.newSupply(0)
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
      const g = s.first ? 40 : 15
      this.gold += g; SFX.coin(); SFX.good(); burst(320, 336, [SUN, WHITE], 22, 220); floatT(`+${g} gold`, 320, 300, SUN, 26)
      this.msg = { t: solved(ask(s.q.prompt), s.q.answer), c: TEAL, life: 2 }
      if (s.done + 1 >= 2) { this.supply = null; this.ph = 'plan'; return }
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
      lines: [`${this.stopped} creatures stopped · ${this.leaked} got through`, `${this.supRight} of ${this.supAsked} supply answers first try`],
    })
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    this.bolts = this.bolts.filter((b) => (b.t -= dt) > 0)
    for (const t of this.towers) { t.cd = Math.max(0, t.cd - dt); t.show = Math.max(0, t.show - dt) }
    if (this.ph !== 'wave') return
    this.spawnT -= dt
    if (this.queue.length && this.spawnT <= 0) { this.spawnT = Math.max(0.8, 1.4 - 0.06 * lv(this.c)); this.bugs.push({ n: this.queue.shift()!, d: 0, hp: this.hp, max: this.hp, flash: 0 }) }
    for (const b of this.bugs) { b.d += this.speed * dt; b.flash = Math.max(0, b.flash - dt) }
    // towers zap the furthest creature in range that fits their rule
    for (const t of this.towers) {
      if (t.cd > 0) continue
      const [px, py] = PADS[t.pad], rule = this.rules[t.rule]
      let tgt: Bug | null = null
      for (const b of this.bugs) { if (b.hp <= 0 || !rule.test(b.n)) continue; const p = along(b.d); if (Math.hypot(p.x - px, p.y - py) <= RANGE && (!tgt || b.d > tgt.d)) tgt = b }
      if (!tgt) continue
      t.cd = 0.6; tgt.hp--; tgt.flash = 0.15
      const p = along(tgt.d)
      this.bolts.push({ x0: px, y0: py - 26, x1: p.x, y1: p.y, t: 0.12, c: COLS[t.rule] }); SFX.shoot()
      if (tgt.hp <= 0) { this.stopped++; this.gold += 8; this.score += 25; burst(p.x, p.y, [COLS[t.rule], WHITE, '#5d5447'], 16, 200); floatT('+8', p.x, p.y - 20, SUN, 18); SFX.pop() }
    }
    for (const b of this.bugs) if (b.hp > 0 && b.d >= TOTAL) {
      b.hp = 0; this.hearts--; this.leaked++; shake(10); SFX.bad()
      this.msg = { t: `${b.n} got through! Which tower could stop ${b.n}?`, c: CORAL, life: 2.5 }
      if (this.hearts <= 0) { this.finish(false); return }
    }
    this.bugs = this.bugs.filter((b) => b.hp > 0)
    if (!this.queue.length && !this.bugs.length) this.endWave()
  }

  /* ---------- drawing ---------- */
  draw() {
    bg('bg_garrison')
    // path
    X.lineCap = 'square'; X.lineJoin = 'miter'
    X.strokeStyle = NAVY; X.lineWidth = 42; X.beginPath(); PATH.forEach(([x, y], i) => (i ? X.lineTo(x, y) : X.moveTo(x, y))); X.stroke()
    X.strokeStyle = '#8a6f4f'; X.lineWidth = 36; X.stroke()
    X.strokeStyle = '#a08260'; X.lineWidth = 2; X.setLineDash([6, 10]); X.stroke(); X.setLineDash([])
    // gate at the end of the path
    X.fillStyle = NAVY; X.fillRect(606, 282, 34, 76); X.fillStyle = '#6f7890'; X.fillRect(610, 286, 30, 68); X.fillStyle = '#3b2a1c'; X.fillRect(616, 300, 20, 54)
    // pads
    const dragging = this.drag && this.drag.kind !== 'coin'
    PADS.forEach(([x, y], i) => {
      const free = !this.towerAt(i) || (this.drag?.kind === 'move' && this.drag.t.pad === i)
      X.fillStyle = NAVY; X.beginPath(); X.ellipse(x, y + 4, 30, 18, 0, 0, Math.PI * 2); X.fill()
      X.fillStyle = dragging && free ? '#9fb7b0' : '#7d8597'; X.beginPath(); X.ellipse(x, y, 28, 16, 0, 0, Math.PI * 2); X.fill()
    })
    // range preview while dragging over a pad
    if (dragging) {
      const d = this.drag as { x: number; y: number }, p = this.padNear(d.x, d.y)
      if (p >= 0) { X.fillStyle = 'rgba(239,227,200,.12)'; X.strokeStyle = 'rgba(239,227,200,.6)'; X.lineWidth = 2; X.beginPath(); X.arc(PADS[p][0], PADS[p][1], RANGE, 0, Math.PI * 2); X.fill(); X.stroke() }
    }
    for (const t of this.towers) {
      if (this.drag?.kind === 'move' && this.drag.t === t) continue
      if (t.show > 0) { X.globalAlpha = Math.min(1, t.show * 2); X.strokeStyle = COLS[t.rule]; X.lineWidth = 2; X.beginPath(); X.arc(PADS[t.pad][0], PADS[t.pad][1], RANGE, 0, Math.PI * 2); X.stroke(); X.globalAlpha = 1 }
      this.drawTower(PADS[t.pad][0], PADS[t.pad][1], t.rule)
    }
    // creatures
    for (const b of this.bugs) {
      const p = along(b.d)
      spr('beetle', p.x, p.y, 0, { n: 1, r: p.ang + Math.PI / 2, flash: b.flash * 5 })
      const side = Math.abs(Math.sin(p.ang)) > 0.5 // going up or down: label beside the creature so a queue stays readable
      pill(b.n, side ? p.x + 36 : p.x, side ? p.y : p.y - 30, 16, WHITE, NAVY, 8)
      for (let i = 0; i < b.max; i++) { X.fillStyle = NAVY; X.fillRect(p.x - b.max * 5 + i * 10, p.y + 18, 8, 5); X.fillStyle = i < b.hp ? SUN : '#3b4560'; X.fillRect(p.x - b.max * 5 + i * 10 + 1, p.y + 19, 6, 3) }
    }
    for (const b of this.bolts) { X.strokeStyle = b.c; X.lineWidth = 4; X.beginPath(); X.moveTo(b.x0, b.y0); X.lineTo(b.x1, b.y1); X.stroke(); X.strokeStyle = WHITE; X.lineWidth = 1.5; X.stroke() }
    // HUD
    X.fillStyle = 'rgba(20,27,45,.82)'; X.fillRect(0, 0, W, 30)
    for (let i = 0; i < 5; i++) heart(16 + i * 22, 15, 18, i < this.hearts)
    spr('coin', 136, 15, 18); TO(this.gold, 152, 15, 18, SUN, 'left')
    TO(`Wave ${this.ph === 'wave' ? this.wave : Math.min(WAVES, this.wave + 1)} of ${WAVES}`, 632, 15, 16, WHITE, 'right')
    if (this.ph === 'plan') {
      // the numbers coming next
      TP('Coming:', 210, 15, 14, CREAM2, 'left')
      let x = 270
      for (const n of this.next) { const w = Math.max(24, String(n).length * 9 + 10); if (x + w > 505) { TP('…', x + 4, 15, 14, CREAM2, 'left'); break } X.fillStyle = WHITE; X.fillRect(x, 5, w, 20); TP(n, x + w / 2, 15, 14, NAVY); x += w + 4 }
    }
    this.drawTray()
    if (this.drag?.kind === 'new' || this.drag?.kind === 'move') this.drawTower(this.drag.x, this.drag.y, this.drag.kind === 'new' ? this.drag.rule : this.drag.t.rule, 0.8)
    if (this.ph === 'supply' && this.supply) this.drawSupply()
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 320, 52, fit(this.msg.t, 16, 580), this.msg.c, WHITE, 14, 600); X.globalAlpha = 1 }
  }
  drawTower(x: number, y: number, r: number, a = 1) {
    X.globalAlpha = a
    spr(skin('watchtower', HUES[r], r ? 1.2 : 1), x, y - 22, 0, { n: 1 })
    pill(this.rules[r].short, Math.min(x, W - 38), y + 12, fit(this.rules[r].short, 14, 70), COLS[r], NAVY, 8)
    X.globalAlpha = 1
  }
  drawTray() {
    X.fillStyle = 'rgba(20,27,45,.9)'; X.fillRect(0, TRAY_Y, W, H - TRAY_Y)
    this.rules.forEach((r, i) => {
      const b = TRAY[i], can = this.gold >= COST
      X.globalAlpha = can ? 1 : 0.45
      X.fillStyle = INK; X.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); X.fillStyle = PANEL; X.fillRect(b.x, b.y, b.w, b.h)
      X.fillStyle = COLS[i]; X.fillRect(b.x, b.y, 6, b.h)
      TP(r.name, b.x + 64, b.y + 13, fit(r.name, 14, 108), WHITE)
      spr('coin', b.x + 44, b.y + 29, 12); TP(`${COST}`, b.x + 54, b.y + 29, 13, SUN, 'left')
      X.globalAlpha = 1
    })
    X.fillStyle = INK; X.fillRect(BIN.x - 2, BIN.y - 2, BIN.w + 4, BIN.h + 4); X.fillStyle = this.drag?.kind === 'move' ? CORAL : '#3b4560'; X.fillRect(BIN.x, BIN.y, BIN.w, BIN.h)
    TP('Sell', BIN.x + BIN.w / 2, BIN.y + 13, 14, WHITE); TP(`+${SELL}`, BIN.x + BIN.w / 2, BIN.y + 29, 12, SUN)
    if (this.ph === 'plan') button('Start wave ▶', GO.x, GO.y, GO.w, GO.h, SUN, NAVY, 18)
    else if (this.ph === 'wave') TP(`${this.queue.length + this.bugs.length} left`, GO.x + GO.w / 2, GO.y + 20, 16, CREAM2)
  }
  drawSupply() {
    const s = this.supply!
    X.fillStyle = 'rgba(10,14,26,.7)'; X.fillRect(0, 0, W, H)
    X.fillStyle = WHITE; X.fillRect(76, 86, 488, 320); X.fillStyle = NAVY; X.fillRect(80, 90, 480, 312); X.fillStyle = PANEL; X.fillRect(80, 90, 480, 36)
    TP(`Supply drop ${s.done + 1} of 2: drag the right answer into the chest`, 320, 108, 15, SUN)
    pill(ask(s.q.prompt), 320, 160, fit(ask(s.q.prompt), 26, 440), WHITE, NAVY, 16)
    // chest
    X.fillStyle = INK; X.fillRect(268, 312, 104, 64); X.fillStyle = '#7a4f2c'; X.fillRect(272, 316, 96, 56); X.fillStyle = '#5c3a1f'; X.fillRect(272, 334, 96, 6); X.fillStyle = SUN; X.fillRect(312, 330, 16, 14)
    s.coins.forEach((k, i) => {
      if (this.drag?.kind === 'coin' && this.drag.i === i) return
      this.drawCoin(k)
    })
    if (this.drag?.kind === 'coin') this.drawCoin(s.coins[this.drag.i])
  }
  drawCoin(k: Coin) {
    const w = Math.max(70, Math.min(140, k.label.length * 12 + 34))
    X.fillStyle = INK; X.fillRect(k.x - w / 2 - 2, k.y - 22, w + 4, 44); X.fillStyle = SUN; X.fillRect(k.x - w / 2, k.y - 20, w, 40); X.fillStyle = '#c98b2e'; X.fillRect(k.x - w / 2, k.y + 14, w, 6)
    TP(k.label, k.x, k.y - 2, fit(k.label, 20, w - 12), NAVY)
  }

  /* ---------- input: drag towers to build, move and sell; drag answers into the chest ---------- */
  tap(x: number, y: number) {
    if (this.ph === 'over') return
    if (this.ph === 'supply' && this.supply) {
      this.supply.coins.forEach((k, i) => { if (!this.drag && Math.abs(x - k.x) < 70 && Math.abs(y - k.y) < 24) { this.drag = { kind: 'coin', i, dx: k.x - x, dy: k.y - y }; SFX.click() } })
      return
    }
    if (this.ph === 'plan' && inRect(x, y, GO)) { this.startWave(); return }
    const ti = TRAY.findIndex((b) => inRect(x, y, b))
    if (ti >= 0) {
      if (this.gold < COST) { this.msg = { t: 'Not enough gold. Stop creatures and answer supply drops to earn more.', c: CORAL, life: 2.5 }; SFX.bad(); return }
      this.drag = { kind: 'new', rule: ti, x, y }; SFX.click(); return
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
    if (d.kind === 'move' && Math.hypot(x - d.sx, y - d.sy) < 8) { d.t.show = 1.6; return } // a tap shows the tower's range
    if (d.kind === 'move' && inRect(x, y, BIN)) { this.towers = this.towers.filter((t) => t !== d.t); this.gold += SELL; SFX.coin(); floatT(`+${SELL}`, BIN.x + 38, BIN.y - 10, SUN, 20); return }
    const p = this.padNear(x, y)
    const taken = p >= 0 && this.towerAt(p) && !(d.kind === 'move' && this.towerAt(p) === d.t)
    if (p < 0 || taken) { if (d.kind === 'new' && p >= 0) this.msg = { t: 'That pad is taken. Drag a tower to Sell to free it.', c: NAVY, life: 2 }; return }
    if (d.kind === 'new') { this.gold -= COST; this.towers.push({ pad: p, rule: d.rule, cd: 0, show: 1.4 }); ring(PADS[p][0], PADS[p][1], COLS[d.rule], RANGE); SFX.good() }
    else { d.t.pad = p; d.t.show = 1.2; SFX.pop() }
  }
  key(k: string) {
    if (this.ph === 'plan' && (k === 'Enter' || k === ' ')) this.startWave()
    if (this.ph === 'supply' && this.supply && (k === '1' || k === '2' || k === '3')) this.dropCoin(+k - 1)
  }
}

export const GARRISON: GameInfo = {
  id: 'garrison', name: 'Number Garrison', hero: 'watchtower', bg: 'bg_garrison',
  how: ['Drag towers onto the pads. A ×3 tower only zaps', 'multiples of 3! Check the numbers coming.'],
  blurb: 'Tower defence with number rules: multiples, odds and evens, primes and squares. Plan, build and move your towers.',
  harder: 'Creatures are tougher, faster and closer together.',
  make: () => new Garrison(),
}
