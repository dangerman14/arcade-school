import {
  askPill, X, W, NAVY, SUN, CORAL, TEAL, WHITE, PANEL, clock, shake, spr, ask, bg, TO, TP, pill, heart, fit, wrap, burst, ring, floatT, SFX, shuffle, speak,
  type Game, type GameCtx, type GameInfo,
  thinkTime,
} from './engine'
import type { WordProblem } from '../curriculum'

const XS = [130, 320, 510], GAP = 190, BASE = 400
interface Opt { label: string; ok: boolean; broken: number; x: number }
interface Row { prompt: string; opts: Opt[]; hint: string; skill?: string; tier?: 1 | 2 | 3; plan?: boolean }

class Hopper implements Game {
  c!: GameCtx
  row = 0; rows: Row[] = []; cam = 0; camTo = 0
  hero = { x: 320, y: BASE, fromX: 320, fromY: BASE, toX: 320, toY: BASE, t: 1, fall: false, face: 1 }
  ROWS = 10; maxH = 3
  /** Seconds allowed per jump on timed levels (0 = untimed), and the time left now. */
  limit = 0; left = 0
  /** This jump's whole time: the level's time, and more for a bigger sum or a long question */
  full = 0
  hearts = 3; score = 0; combo = 0; right = 0; asked = 0; first = true; busy = false
  word: WordProblem | null = null; wordClean = true
  msg: { t: string; c: string; life: number } | null = null
  clouds = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * 2000 - 1600, w: 40 + Math.random() * 80, z: 0.3 + Math.random() * 0.5 }))
  over = false; won = 0

  init(c: GameCtx) {
    this.c = c
    // Odd levels step the difficulty up (a longer climb, later one less heart);
    // the even level after each is the same climb against a jump timer.
    const step = Math.ceil(c.level / 2) - 1
    this.ROWS = 10 + Math.min(5, step); this.maxH = this.hearts = step >= 3 ? 2 : 3
    if (c.level % 2 === 0 && !c.relaxed) this.limit = Math.max(6, 12 - step)
    this.rows.push(this.makeRow())
    this.restart()
  }
  worldY(r: number) { return -r * GAP }
  makeRow(): Row {
    if (this.rows.length < this.ROWS) {
      const q = this.c.q()
      return { prompt: ask(q.prompt), hint: q.hint, skill: q.skill, tier: q.tier, opts: q.choices.map((ch, i) => ({ label: ch, ok: ch === q.answer, broken: 0, x: XS[i] })) }
    }
    if (!this.word) { this.word = this.c.word(); this.msg = { t: this.word.english ? 'Summit! Fix the sentences to finish the climb.' : 'Summit! Read the story to finish the climb.', c: SUN, life: 3 }; SFX.whoosh() }
    const k = this.rows.length - this.ROWS, s = this.word.steps[Math.floor(k / 2)], en = !!this.word.english
    const plan = k % 2 === 0
    const opts = plan ? shuffle([s.plan, ...s.planWrong]) : shuffle([s.answer, ...s.wrong])
    return { prompt: plan ? (en ? s.planPrompt : 'Which sum next?') : ask(s.expr), hint: en ? s.planHint : plan ? s.planHint : `Work out ${s.expr}.`, plan, opts: opts.map((o, i) => ({ label: o, ok: o === (plan ? s.plan : s.answer), broken: 0, x: XS[i] })) }
  }
  get total() { return this.ROWS + (this.word ? this.word.steps.length * 2 : 2) }
  jump(i: number) {
    if (this.busy || this.over || this.won) return
    const r = this.rows[this.row], o = r.opts[i]
    if (!o || o.broken) return
    this.busy = true
    const h = this.hero
    h.fromX = h.x; h.fromY = h.y; h.toX = o.x; h.toY = this.worldY(this.row + 1) + BASE; h.t = 0; h.fall = !o.ok; h.face = o.x >= h.x ? 1 : -1
    SFX.jump()
  }
  land() {
    const r = this.rows[this.row], h = this.hero
    const o = r.opts.find((p) => Math.abs(p.x - h.x) < 5)!
    if (o.ok) {
      if (r.skill) this.c.report(r.skill, this.first, r.tier!)
      if (this.first) { if (r.skill) this.right++; this.combo++; const pts = 100 + 40 * (this.combo - 1); this.score += pts; floatT('+' + pts, h.x, h.y - 80) } else this.combo = 0
      if (r.skill) this.asked++
      SFX.good(); burst(h.x, h.y, [SUN, TEAL, WHITE], 14, 180)
      this.row++; this.first = true; this.busy = false
      this.camTo = this.worldY(this.row)
      if (this.word && this.row >= this.total) { this.won = clock.t; SFX.win(); ring(h.x, h.y - 40, SUN, 120); this.c.reportWord(this.wordClean); setTimeout(() => this.finish(true), 1600); return }
      this.rows.push(this.makeRow())
      this.restart()
    }
  }
  /** Start the jump timer for the row being asked */
  restart() { this.full = this.limit ? this.limit + thinkTime(this.rows[this.row]?.prompt ?? '') : 0; this.left = this.full }
  crumble() {
    const r = this.rows[this.row], h = this.hero
    const o = r.opts.find((p) => Math.abs(p.x - h.toX) < 5)!
    o.broken = clock.t
    burst(o.x, this.worldY(this.row + 1) + BASE - this.cam + 10, ['#8a7a66', '#5d5447', TEAL], 26, 220)
    SFX.crumble(); shake(8)
    if (this.first && r.skill) { this.c.report(r.skill, false, r.tier!); this.asked++ }
    if (this.word) this.wordClean = false
    this.first = false; this.combo = 0; this.hearts--
    this.msg = { t: r.plan ? r.hint : `Not ${o.label}. ${r.hint}`, c: CORAL, life: 3.5 }
    // fall back down
    h.fromX = h.x; h.fromY = h.y; h.toX = h.fromX; h.toY = this.worldY(this.row) + BASE; h.t = 0; h.fall = false
    if (this.hearts <= 0) setTimeout(() => this.finish(false), 900)
  }
  tooSlow() {
    const r = this.rows[this.row], h = this.hero
    if (this.first && r.skill) { this.c.report(r.skill, false, r.tier!, true); this.asked++ }
    this.first = false; this.combo = 0; this.hearts--; this.left = this.full
    burst(h.x, h.y - this.cam + 10, ['#8a7a66', '#5d5447', TEAL], 20, 200); SFX.crumble(); shake(8)
    this.msg = { t: `Too slow! ${r.hint}`, c: CORAL, life: 3.5 }
    if (this.hearts <= 0) setTimeout(() => this.finish(false), 900)
  }
  finish(win: boolean) {
    if (this.over) return
    this.over = true
    const acc = this.right / Math.max(1, this.asked)
    this.c.end({ title: win ? 'You reached the summit!' : 'Out of hearts!', stars: win ? (acc >= 0.9 && this.hearts >= this.maxH - 1 ? 3 : acc >= 0.7 ? 2 : 1) : 0, lines: [`${this.right} of ${this.asked} right first time`, `Height ${this.row * 10} m · score ${this.score}`], words: win ? 1 : 0 })
  }
  update(dt: number) {
    this.cam += (this.camTo - this.cam) * Math.min(1, dt * 4)
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    // Jump timer: runs while waiting for a jump, but not during the summit word problem.
    if (this.limit && !this.busy && !this.over && !this.won && this.hearts > 0 && this.row < this.ROWS) {
      this.left -= dt
      if (this.left <= 0) this.tooSlow()
    }
    const h = this.hero
    if (h.t < 1) {
      h.t = Math.min(1, h.t + dt * 1.8)
      const e = h.t, up = 120
      h.x = h.fromX + (h.toX - h.fromX) * e
      h.y = h.fromY + (h.toY - h.fromY) * e - Math.sin(e * Math.PI) * up
      if (h.t >= 1) {
        if (h.fall) this.crumble()
        else if (h.y < this.worldY(this.row) + BASE - 10) this.land()
        else this.busy = false
      }
    }
  }
  drawPlatform(o: Opt, y: number, r: Row, active: boolean) {
    const sy = y - this.cam
    if (o.broken) { const a = 1 - (clock.t - o.broken) * 2; if (a <= 0) return; X.globalAlpha = a }
    const glow = active && !this.first && o.ok
    if (glow) { const g = 80 + Math.sin(clock.t * 8) * 4; X.fillStyle = 'rgba(240,165,69,.3)'; X.fillRect(o.x - g, sy - 30, g * 2, 70) }
    spr('platform', o.x, sy + 26, 0, { n: 1.1 })
    if (active || o.ok) pill(o.label, o.x, sy + 34, r.plan ? 15 : 22, o.broken ? '#ffd7d3' : WHITE, NAVY, 10, 176)
    X.globalAlpha = 1
  }
  draw() {
    bg('bg_hopper')
    // drifting sparks give a sense of climbing
    X.fillStyle = 'rgba(240,165,69,.55)'
    for (const c of this.clouds) { const y = (((c.y - this.cam * c.z) % 900) + 900) % 900 - 200; const s = c.z > 0.6 ? 3 : 2; X.fillRect(Math.round(c.x), Math.round(y), s, s) }
    // ground row and passed rows
    for (let r = Math.max(0, this.row - 2); r <= this.row; r++) {
      const y = this.worldY(r) + BASE
      if (r === 0) spr('platform', 320, y - this.cam + 26, 0, { n: 1.1 })
      else { const row = this.rows[r - 1]; for (const o of row.opts) if (o.ok) this.drawPlatform(o, y, row, false) }
    }
    const cur = this.rows[this.row]
    if (cur && !this.won) for (const o of cur.opts) this.drawPlatform(o, this.worldY(this.row + 1) + BASE, cur, true)
    // hero
    const h = this.hero
    spr(this.c.skins.hero, h.x, h.y - this.cam - 30, 0, { n: 1.5, sx: h.face })
    // HUD
    for (let i = 0; i < this.maxH; i++) heart(24 + i * 28, 24, 22, i < this.hearts)
    const meter = Math.min(1, this.row / this.total)
    X.fillStyle = NAVY; X.fillRect(612, 60, 16, 360); X.fillStyle = '#3b4560'; X.fillRect(615, 63, 10, 354); X.fillStyle = SUN; X.fillRect(615, 63 + 354 * (1 - meter), 10, 354 * meter)
    TO('▲', 620, 48, 16, SUN)
    TO(`Score ${this.score}`, 20, 58, 16, WHITE, 'left')
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 20, 82, 16, SUN, 'left')
    if (cur && !this.won) {
      if (this.word && this.row >= this.ROWS) {
        X.fillStyle = NAVY; X.fillRect(110, 8, 490, 136); X.fillStyle = PANEL; X.fillRect(113, 11, 484, 130)
        let sz = 17, ls = wrap(this.word.text, 460, sz)
        while (ls.length > 5 && sz > 12) { sz--; ls = wrap(this.word.text, 460, sz) }
        ls.forEach((l, i) => TP(l, 126, 28 + i * (sz + 6), sz, WHITE, 'left'))
        TP('🔊', 582, 128, 14, WHITE)
        askPill(cur.prompt, 330, 178, 22, 480, cur.plan ? SUN : WHITE)
      } else {
        pill(cur.prompt, 330, 40, fit(cur.prompt, 32, 440), WHITE, NAVY, 20)
        if (this.limit) {
          const f = Math.max(0, this.left / this.full)
          X.fillStyle = NAVY; X.fillRect(210, 76, 240, 14); X.fillStyle = '#3b4560'; X.fillRect(212, 78, 236, 10)
          X.fillStyle = f > 0.35 ? TEAL : CORAL; X.fillRect(212, 78, Math.round(236 * f), 10)
          TP(`${Math.ceil(this.left)}s`, 470, 83, 14, f > 0.35 ? WHITE : CORAL, 'left')
        }
      }
    }
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 320, 452, 17, this.msg.c, WHITE, 14, 580); X.globalAlpha = 1 }
    if (this.won) TO('SUMMIT!', 320, 200, 56, SUN)
  }
  tap(x: number, y: number) {
    if (this.word && this.row >= this.ROWS && x > 560 && y < 150) { speak(this.word.text); return }
    const cur = this.rows[this.row]
    if (!cur) return
    const py = this.worldY(this.row + 1) + BASE - this.cam
    if (y < py - 90 || y > py + 90) return
    let best = -1, bd = 100
    XS.forEach((px, i) => { const d = Math.abs(px - x); if (d < bd) { bd = d; best = i } })
    if (best >= 0) this.jump(best)
  }
  key(k: string) { if (k === '1' || k === '2' || k === '3') this.jump(+k - 1) }
}

export const HOPPER: GameInfo = {
  english: true,
  id: 'hopper', name: 'Sky Hopper', hero: 'hero_robot', bg: 'bg_hopper',
  levelName: (l: number) => (l % 2 === 0 ? `Level ${l} · timed` : `Level ${l}`),
  harder: (l: number) => (l % 2 === 0 ? 'Same climb, now with a jump timer!' : 'A longer climb. No timer this time.'),
  how: ['Jump onto the platform with the right answer.', 'Wrong ones crumble! Climb to the summit.'],
  blurb: 'Climb the sky tower by jumping to the right answer. The summit is a word problem.',
  make: () => new Hopper(),
}
