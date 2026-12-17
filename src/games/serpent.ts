import {
  askPill, X, lv, W, NAVY, SUN, CORAL, TEAL, WHITE, clock, shake, bg, ask, solved, TO, TP, pill, heart, fit, burst, ring, floatT, SFX, R,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'
import type { ClassifyRound, Tier } from '../curriculum'

const C = 32, COLS = 20, TOP = 3, ROWS = 15 // play rows TOP..ROWS-1
type V = { x: number; y: number }
interface Item { x: number; y: number; label: string; ok: boolean; born: number }
type Phase = { kind: 'rule'; round: ClassifyRound & { tier: Tier }; need: number; got: number } | { kind: 'quiz'; q: TQ; n: number; of: number; first: boolean }

const DIRS: Record<string, V> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }

class Serpent implements Game {
  c!: GameCtx
  body: V[] = []; prev: V[] = []; dir: V = DIRS.right; queue: V[] = []
  grow = 0; stepT = 0.22; minStep = 0.16; acc = 0; hearts = 3; score = 0; combo = 0; right = 0; tries = 0; invuln = 0; ready = 1.2
  items: Item[] = []
  phases: (() => Phase)[] = []
  ph!: Phase
  msg: { t: string; c: string; life: number } | null = null
  banner: { t: string; life: number } | null = null
  down: V | null = null
  swiped = false
  over = false

  init(c: GameCtx) {
    this.c = c
    // steady enough to steer with a finger on a tablet; levels speed it up
    this.stepT = (c.relaxed ? 0.27 : 0.22) * Math.max(0.65, 1 - 0.035 * lv(c))
    this.minStep = this.stepT * 0.8
    const mid = Math.floor((TOP + ROWS) / 2)
    this.body = [3, 2, 1, 0].map((i) => ({ x: 4 + i, y: mid }))
    this.prev = this.body.map((p) => ({ ...p }))
    const rule = (): Phase => ({ kind: 'rule', round: c.classify(), need: 6, got: 0 })
    const quiz = (): Phase => ({ kind: 'quiz', q: c.q(), n: 1, of: 3, first: true })
    this.phases = [rule, quiz, rule, quiz]
    this.nextPhase()
  }
  nextPhase() {
    const f = this.phases.shift()
    if (!f) return this.finish()
    this.ph = f()
    this.items = []
    this.banner = { t: this.ph.kind === 'rule' ? this.ph.round.rule : 'Eat the answer!', life: 2 }
    this.ready = Math.max(this.ready, 1.4) // hold still while the new rule is read
    SFX.whoosh()
    this.fill()
  }
  finish() {
    if (this.over) return
    this.over = true
    const acc = this.right / Math.max(1, this.tries)
    SFX.win()
    this.c.end({ title: this.hearts > 0 ? 'Serpent feast!' : 'Out of hearts!', stars: this.hearts <= 0 ? 0 : acc >= 0.9 && this.hearts === 3 ? 3 : acc >= 0.7 ? 2 : 1, lines: [`${this.right} of ${this.tries} good bites`, `Length ${this.body.length} · score ${this.score}`] })
  }
  free(x: number, y: number) {
    const h = this.body[0]
    if (this.body.some((b) => b.x === x && b.y === y)) return false
    if (Math.abs(h.x - x) + Math.abs(h.y - y) < 4) return false
    return this.items.every((it) => Math.abs(it.x - x) >= 3 || Math.abs(it.y - y) >= 2)
  }
  spot(): V | null {
    for (let i = 0; i < 200; i++) { const x = R(1, COLS - 2), y = R(TOP, ROWS - 1); if (this.free(x, y)) return { x, y } }
    return null
  }
  fill() {
    const ph = this.ph
    if (ph.kind === 'quiz') {
      this.items = []
      for (const ch of ph.q.choices) { const p = this.spot(); if (p) this.items.push({ ...p, label: ch, ok: ch === ph.q.answer, born: clock.t }) }
      if (!this.items.some((i) => i.ok)) { const p = this.spot() ?? { x: 10, y: 6 }; this.items.push({ ...p, label: ph.q.answer, ok: true, born: clock.t }) }
      return
    }
    let guard = 0
    while (this.items.length < 5 && guard++ < 50) {
      const p = this.spot(); if (!p) break
      const goods = this.items.filter((i) => i.ok).length
      let it = ph.round.item(), k = 0
      while (k++ < 30 && ((goods < 2 && !it.ok) || this.items.some((i) => i.label === it.label))) it = ph.round.item()
      this.items.push({ ...p, label: it.label, ok: it.ok, born: clock.t })
    }
  }
  turn(d: V) {
    const last = this.queue[this.queue.length - 1] ?? this.dir
    if (d.x === -last.x && d.y === -last.y) return
    if (d.x === last.x && d.y === last.y) return
    if (this.queue.length < 2) this.queue.push(d)
  }
  update(dt: number) {
    if (this.over) return
    if (this.banner) { this.banner.life -= dt; if (this.banner.life <= 0) this.banner = null }
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    this.invuln = Math.max(0, this.invuln - dt)
    if (this.ready > 0) { this.ready -= dt; return }
    this.acc += dt
    while (this.acc >= this.stepT) { this.acc -= this.stepT; this.step(); if (this.over) return }
  }
  step() {
    if (this.queue.length) this.dir = this.queue.shift()!
    this.prev = this.body.map((p) => ({ ...p }))
    const h = this.body[0]
    const n = { x: (h.x + this.dir.x + COLS) % COLS, y: h.y + this.dir.y }
    if (n.y < TOP) n.y = ROWS - 1
    if (n.y >= ROWS) n.y = TOP
    this.body.unshift(n)
    if (this.grow > 0) { this.grow--; this.prev.push({ ...this.prev[this.prev.length - 1] }) } else this.body.pop()
    // bite own body: cut it off and lose a heart
    const hit = this.body.findIndex((b, i) => i > 0 && b.x === n.x && b.y === n.y)
    if (hit > 0 && this.invuln <= 0) {
      const cut = this.body.splice(hit)
      this.prev.splice(hit)
      cut.forEach((b) => burst(b.x * C + C / 2, b.y * C + C / 2, this.c.skins.serpent, 4, 120))
      this.hurt('Ouch! You bit your tail.')
    }
    const it = this.items.find((i) => i.x === n.x && i.y === n.y)
    if (it) this.eat(it)
  }
  hurt(t: string) {
    this.hearts--; this.combo = 0; this.invuln = 1.5; shake(8); SFX.bad()
    this.msg = { t, c: CORAL, life: 2.6 }
    if (this.hearts <= 0) setTimeout(() => this.finish(), 600)
  }
  eat(it: Item) {
    const ph = this.ph, cx = it.x * C + C / 2, cy = it.y * C + C / 2
    this.items.splice(this.items.indexOf(it), 1)
    if (ph.kind === 'rule') {
      this.tries++
      this.c.report(ph.round.skill, it.ok, ph.round.tier)
      if (it.ok) {
        this.right++; this.combo++; ph.got++; this.grow += 1
        const pts = 50 + 25 * (this.combo - 1); this.score += pts
        SFX.coin(); burst(cx, cy, [SUN, TEAL, WHITE], 16, 200); floatT('+' + pts, cx, cy - 20, SUN, 22)
        this.stepT = Math.max(this.minStep, this.stepT - 0.002)
        if (ph.got >= ph.need) { ring(cx, cy, SUN, 90); SFX.good(); return this.nextPhase() }
      } else {
        floatT('✗', cx, cy - 20, CORAL, 30)
        this.hurt(`${it.label} doesn't fit. ${ph.round.rule}!`)
      }
      this.fill()
    } else {
      if (it.ok) {
        this.tries++
        if (ph.first) { this.right++; this.combo++ }
        this.c.report(ph.q.skill, ph.first, ph.q.tier)
        this.grow += 2
        const pts = ph.first ? 100 + 50 * (this.combo - 1) : 25; this.score += pts
        SFX.good(); burst(cx, cy, [SUN, TEAL, WHITE], 22, 240); floatT('+' + pts, cx, cy - 20, SUN, 22)
        this.msg = { t: solved(ph.q.prompt, ph.q.answer), c: TEAL, life: 1.6 }
        if (ph.n >= ph.of) return this.nextPhase()
        ph.n++; ph.q = this.c.q(); ph.first = true; this.fill()
      } else {
        if (ph.first) { this.tries++; this.c.report(ph.q.skill, false, ph.q.tier) }
        ph.first = false
        floatT('✗', cx, cy - 20, CORAL, 30)
        this.hurt(ph.q.hint || `Not ${it.label}.`)
      }
    }
  }
  draw() {
    bg('bg_serpent')
    X.fillStyle = 'rgba(20,27,45,.35)'; X.fillRect(0, TOP * C, W, (ROWS - TOP) * C)
    X.fillStyle = 'rgba(20,27,45,.9)'; X.fillRect(0, 0, W, TOP * C - 4)
    // items
    for (const it of this.items) {
      const a = Math.min(1, (clock.t - it.born) * 4), cx = it.x * C + C / 2, cy = it.y * C + C / 2 + Math.sin(clock.t * 3 + it.x) * 2
      X.globalAlpha = a
      X.fillStyle = 'rgba(240,165,69,.25)'; X.fillRect(it.x * C + 2, it.y * C + 2, C - 4, C - 4)
      pill(it.label, cx, cy, fit(it.label, 18, 86), WHITE, NAVY, 7)
      X.globalAlpha = 1
    }
    // snake, interpolated between steps
    const t = this.ready > 0 ? 1 : Math.min(1, this.acc / this.stepT), cols = this.c.skins.serpent
    for (let i = this.body.length - 1; i >= 0; i--) {
      const b = this.body[i], p = this.prev[i] ?? b
      let x = b.x, y = b.y
      if (Math.abs(b.x - p.x) <= 1 && Math.abs(b.y - p.y) <= 1) { x = p.x + (b.x - p.x) * t; y = p.y + (b.y - p.y) * t }
      const px = Math.round(x * C), py = Math.round(y * C), blink = this.invuln > 0 && Math.floor(clock.t * 10) % 2
      if (blink) continue
      const s = i === 0 ? 0 : 3
      X.fillStyle = NAVY; X.fillRect(px + s - 2, py + s - 2, C - 2 * s + 4, C - 2 * s + 4)
      X.fillStyle = cols[i % cols.length]; X.fillRect(px + s, py + s, C - 2 * s, C - 2 * s)
      X.fillStyle = 'rgba(255,255,255,.18)'; X.fillRect(px + s, py + s, C - 2 * s, 4)
      if (i === 0) {
        const d = this.dir, ex = d.x === 0 ? [9, 19] : [d.x > 0 ? 19 : 9, d.x > 0 ? 19 : 9], ey = d.y === 0 ? [9, 19] : [d.y > 0 ? 19 : 9, d.y > 0 ? 19 : 9]
        for (let k = 0; k < 2; k++) { X.fillStyle = WHITE; X.fillRect(px + ex[k] - 1, py + ey[k] - 1, 7, 7); X.fillStyle = NAVY; X.fillRect(px + ex[k] + 1 + d.x, py + ey[k] + 1 + d.y, 3, 3) }
      }
    }
    // HUD
    for (let i = 0; i < 3; i++) heart(24 + i * 28, 24, 22, i < this.hearts)
    TO(`Score ${this.score}`, 20, 62, 16, WHITE, 'left')
    const ph = this.ph
    if (ph.kind === 'rule') {
      pill(ph.round.rule, 330, 30, fit(ph.round.rule, 24, 380), SUN, NAVY, 16)
      TO(`${ph.got} / ${ph.need}`, 600, 30, 20, WHITE)
    }
    let comboY = 68
    if (ph.kind !== 'rule') {
      const label = ask(ph.q.prompt)
      comboY = Math.max(comboY, 6 + askPill(label, 330, 6, 24, 440, WHITE, NAVY, 16, true, 84).h + 14)
      TO(`${ph.n} / ${ph.of}`, 600, 30, 20, WHITE)
    }
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 330, comboY, 16, SUN)
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 320, 446, 18, this.msg.c, WHITE, 14, 600); X.globalAlpha = 1 }
    if (this.banner) { X.globalAlpha = Math.min(1, this.banner.life * 2); TO(this.banner.t, 320, 230, fit(this.banner.t, 40, 600), SUN); X.globalAlpha = 1 }
    if (this.ready > 0 && !this.banner) TP('Swipe or tap to steer', 320, 300, 20, WHITE)
  }
  tap(x: number, y: number) { this.down = { x, y }; this.swiped = false }
  /** Swipes turn as soon as the finger has moved a little, without waiting for it to lift; keep dragging to turn again. */
  move(x: number, y: number, isDown: boolean) {
    const d = this.down
    if (!d || !isDown) return
    const dx = x - d.x, dy = y - d.y
    if (Math.hypot(dx, dy) < 16) return
    this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : dy > 0 ? DIRS.down : DIRS.up)
    this.down = { x, y }; this.swiped = true
  }
  up(x: number, y: number) {
    const d = this.down; this.down = null
    if (!d || this.swiped) return
    const dx = x - d.x, dy = y - d.y
    if (Math.hypot(dx, dy) > 16) { this.turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : dy > 0 ? DIRS.down : DIRS.up); return }
    // tap: steer toward the tap, across the current direction
    const h = this.body[0], hx = h.x * C + C / 2, hy = h.y * C + C / 2
    const cur = this.queue[this.queue.length - 1] ?? this.dir
    if (cur.x !== 0) this.turn(y < hy ? DIRS.up : DIRS.down)
    else this.turn(x < hx ? DIRS.left : DIRS.right)
  }
  key(k: string) {
    const m: Record<string, V> = { ArrowUp: DIRS.up, w: DIRS.up, ArrowDown: DIRS.down, s: DIRS.down, ArrowLeft: DIRS.left, a: DIRS.left, ArrowRight: DIRS.right, d: DIRS.right }
    if (m[k]) this.turn(m[k])
  }
}

export const SERPENT: GameInfo = {
  english: true,
  id: 'serpent', name: 'Number Serpent', hero: 'serpent', bg: 'bg_serpent',
  harder: 'The serpent moves faster.',
  how: ['Eat the numbers that match the rule.', 'Swipe, tap or use the arrow keys to steer.'],
  blurb: 'Steer the serpent to gobble numbers that fit the rule: multiples, primes, fractions and more.',
  make: () => new Serpent(),
}
