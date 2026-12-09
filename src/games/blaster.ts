import {
  X, lv, W, H, askPill, NAVY, BLUE, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, clock, shake, spr, ask, solved, bg, TO, TP, pill, heart, wrap, burst, ring, floatT, SFX, speak, hush, shuffle,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'
import type { WordProblem } from '../curriculum'

export interface BQ { plan: boolean; en?: boolean; q: string; a: string; opts: string[]; h?: string; l?: string; skill?: string; tier?: 1 | 2 | 3 }
interface Alien { i: number; x: number; y: number; v: number; val: string; ok: boolean; k: string; wob: number; wrong: boolean; flash: number; gone: boolean; flee: boolean; a: number }

const LANES = [170, 320, 470]
/** about how long a child needs to read a short line: a second and a half, plus a third of a second a word, at most six */
const readTime = (t: string) => Math.min(6, 1.5 + t.split(/\s+/).length / 3)
const TOTAL = 8

/**
 * A word problem as boss steps: for each step, choose the sum, then work it out.
 * An English boss asks what kind of mistake each sentence has, then fixes it.
 */
export function bossSteps(P: WordProblem): BQ[] {
  const out: BQ[] = []
  P.steps.forEach((s, i) => {
    const last = i === P.steps.length - 1
    const ask = P.english ? s.planPrompt : P.steps.length > 1 ? (i === 0 ? 'Which sum do you need first?' : 'Which sum finishes it?') : 'Which sum solves it?'
    out.push({ plan: true, en: P.english, q: ask, a: s.plan, opts: shuffle([s.plan, ...s.planWrong]), h: s.planHint })
    out.push({ plan: false, en: P.english, l: P.english ? 'Fix it' : last ? 'Finish it' : 'Work it out', q: s.expr, a: s.answer, opts: shuffle([s.answer, ...s.wrong]), h: P.english ? s.planHint : undefined })
  })
  return out
}

class Blaster implements Game {
  c!: GameCtx
  sx = 320; lane = 1; shields = 3; score = 0; combo = 0; right = 0; asked = 0; qn = 0
  bolts: { x: number; y: number; hit?: boolean }[] = []
  al: Alien[] = []
  boss: { P: WordProblem; steps: BQ[]; y: number; s: number; step: number; flash: number; dead: number; clean: boolean } | null = null
  brief: { t: number } | null = null
  msg: { t: string; c: string; life: number; wrap?: boolean; tip?: boolean } | null = null
  wait = 0.8; q: BQ | null = null; cool = 0; done = false; firstTry = true
  /** boss fight: where the answers start (just under the question), and whether new ones still need putting there */
  top = 220; place = false
  /** seconds the answers wait before they start falling: time to read a tip or a hint */
  hold = 0
  stars = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 1.8 + 0.4 }))
  bb: [number, string][] = []

  init(c: GameCtx) { this.c = c }

  next() {
    this.al = []; this.done = false; this.firstTry = true; this.hold = 0
    if (this.qn < TOTAL) {
      this.qn++
      const t: TQ = this.c.q()
      this.q = { plan: false, q: t.prompt, a: t.answer, opts: t.choices, h: t.hint, skill: t.skill, tier: t.tier }
      this.place = true
      this.spawn(100, (this.c.relaxed ? 26 : 34) * (1 + this.qn * 0.04) * (1 + 0.08 * lv(this.c)))
    } else {
      if (!this.boss) {
        const P = this.c.word()
        this.boss = { P, steps: bossSteps(P), y: -140, s: 2, step: 0, flash: 0, dead: 0, clean: true }
        this.brief = { t: 0 }; SFX.whoosh(); return
      }
      this.q = this.boss.steps[this.boss.step]
      if (this.q.plan && this.c.support >= 4) { this.msg = { t: 'Tip: ' + this.q.h, c: BLUE, life: 99, wrap: true, tip: true }; this.hold = readTime(this.msg.t) }
      this.place = true
      this.spawn(250, (this.c.relaxed ? 12 : 17) * (this.q.plan ? 0.85 : 1) * (1 + 0.05 * lv(this.c)))
    }
    this.asked++
  }
  spawn(y: number, v: number) {
    SFX.whoosh()
    const q = this.q!
    this.al = q.opts.map((o, i) => ({ i, x: LANES[i], y: y - 30, v, val: o, ok: o === q.a, k: ['alien1', 'alien2', 'alien3'][(i + this.qn) % 3], wob: Math.random() * 6, wrong: false, flash: 0, gone: false, flee: false, a: 0 }))
  }
  fire(i: number) {
    if (this.done || this.cool > 0 || !this.al.length) return
    this.lane = i; this.cool = 0.25; this.bolts.push({ x: LANES[i], y: 400 }); SFX.shoot()
  }
  hit(al: Alien) {
    const q = this.q!
    if (al.ok) {
      this.done = true; SFX.boom(); SFX.good(); shake(8); burst(al.x, al.y, [SUN, CORAL, WHITE, TEAL], 28, 300); ring(al.x, al.y, SUN); al.gone = true
      if (this.firstTry) { this.combo++; this.right++; const pts = 100 + 50 * (this.combo - 1); this.score += pts; floatT('+' + pts, al.x, al.y - 40) }
      if (q.skill) this.c.report(q.skill, this.firstTry, q.tier!)
      this.al.forEach((o) => { if (o !== al) o.flee = true })
      this.msg = { t: q.plan ? (q.en ? `Yes! ${q.a}` : `Yes! ${q.a} is the right sum`) : solved(q.q, q.a), c: TEAL, life: 1.3 }
      const B = this.boss
      if (B) {
        B.flash = 0.4; B.step++; burst(320, B.y, [SUN, CORAL, WHITE], 30, 340)
        if (B.step >= B.steps.length) {
          B.dead = clock.t; shake(18); SFX.win(); this.wait = 99
          this.c.reportWord(B.clean)
          setTimeout(() => this.finish(true), 1400)
          return
        }
      }
      this.wait = 1
    } else if (!al.wrong) {
      al.wrong = true; al.flash = 0.5; this.combo = 0; SFX.bad(); shake(6); floatT('✗', al.x, al.y - 40, CORAL, 40)
      if (this.boss) this.boss.clean = false
      if (this.firstTry) { this.firstTry = false; this.loseShield() }
      this.msg = q.plan ? { t: q.h ?? '', c: CORAL, life: 4, wrap: true } : { t: q.h ? q.h : `Not ${al.val}.`, c: CORAL, life: 2.4, wrap: true }
      if (q.h) this.hold = Math.max(this.hold, Math.min(this.msg.life, readTime(q.h)))
    }
  }
  loseShield() {
    this.shields--
    if (this.shields <= 0) { this.done = true; setTimeout(() => this.finish(false), 900) }
  }
  finished = false
  finish(win: boolean) {
    if (this.finished) return
    this.finished = true
    const acc = this.right / Math.max(1, this.asked), s = win ? (acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1) : 0
    this.c.end({ title: win ? 'Boss defeated!' : 'Shields down!', stars: s, lines: [`${this.right} of ${this.asked} right first time`, `Score ${this.score}`], boss: win, words: win ? 1 : 0 })
  }
  update(dt: number) {
    this.sx += (LANES[this.lane] - this.sx) * Math.min(1, dt * 14); this.cool -= dt
    for (const s of this.stars) { s.y += s.s * 40 * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W } }
    const B = this.boss
    // once the fight starts the boss shrinks into the top-left corner, to leave the screen to the question and the answers
    if (B && !B.dead) { const k = Math.min(1, dt * 3); B.y += ((this.brief ? 80 : 44) - B.y) * k; B.s += ((this.brief ? 2 : 1) - B.s) * k }
    if (B) B.flash = Math.max(0, B.flash - dt)
    if (this.brief) { this.brief.t += dt; return }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.next() }
    for (const b of this.bolts) {
      b.y -= 950 * dt
      for (const al of this.al) if (!al.gone && !al.flee && !b.hit && Math.abs(b.x - al.x) < 40 && Math.abs(b.y - al.y) < 36) { b.hit = true; this.hit(al) }
    }
    this.bolts = this.bolts.filter((b) => !b.hit && b.y > -30)
    this.hold = Math.max(0, this.hold - dt)
    for (const al of this.al) {
      al.wob += dt * 3; al.flash = Math.max(0, al.flash - dt)
      if (al.flee) { al.y -= 320 * dt; al.a -= dt * 2 } else { al.a = Math.min(1, al.a + dt * 4); if (!al.gone && !this.done && !this.hold) al.y += al.v * dt }
    }
    if (!this.done && this.al.some((al) => !al.gone && !al.flee && al.y > 375)) {
      this.done = true
      const q = this.q!, c = this.al.find((a) => a.ok)!
      this.msg = { t: q.plan ? (q.en ? `It needed: ${q.a}` : `The sum was ${q.a}`) : solved(q.q, q.a), c: CORAL, life: 1.8 }
      shake(10); SFX.bad(); this.combo = 0
      if (this.boss) this.boss.clean = false
      if (q.skill && this.firstTry) this.c.report(q.skill, false, q.tier!, true)
      if (this.firstTry) this.loseShield()
      if (this.shields > 0) {
        burst(c.x, c.y, [SUN, WHITE], 14, 160); this.al.forEach((o) => (o.flee = true)); this.wait = 1.8
        if (B) B.step++ // move on; the boss still needs every remaining step
        if (B && B.step >= B.steps.length) { B.dead = clock.t; this.wait = 99; this.c.reportWord(false); setTimeout(() => this.finish(true), 1400) }
      }
    }
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
  }
  draw() {
    bg('bg_space')
    X.fillStyle = 'rgba(239,227,200,.7)'
    for (const s of this.stars) X.fillRect(Math.round(s.x), Math.round(s.y), s.s > 1.4 ? 3 : 2, s.s > 1.4 ? 3 : 2)
    const B = this.boss
    if (B) {
      // calm the busy backdrop so the sentence and the answers stand out
      X.fillStyle = 'rgba(10,14,26,.4)'; X.fillRect(0, 0, W, H)
      spr('boss', 58 + (B.s - 1) * 52, Math.round(B.y + Math.sin(clock.t * 2) * 2 * B.s), 0, { n: B.s, flash: B.flash * 2, a: B.dead ? Math.max(0, 1 - (clock.t - B.dead)) : 1 })
      if (!B.dead) {
        const n = B.steps.length, bw = Math.min(50, 200 / n), by = Math.round(B.y + 32 * B.s + 8)
        for (let i = 0; i < n; i++) { X.fillStyle = NAVY; X.fillRect(10 + i * (bw + 2), by, bw, 14); X.fillStyle = i < n - B.step ? CORAL : '#3b4560'; X.fillRect(12 + i * (bw + 2), by + 2, bw - 4, 10) }
        const fight = !!this.q && !this.brief
        if (fight) TP(`Hit ${B.step + 1} of ${B.steps.length}`, 12, by + 28, 15, SUN, 'left')
        let bottom = 12
        if (B.P.english && fight) {
          // English: the story was only the briefing, so the sentence takes its place, top right
          const r = askPill(this.q!.q, 423, 14, 22, 410, this.q!.plan ? SUN : WHITE, NAVY, 16, true)
          bottom = 14 + r.h
        } else {
          // a word problem: the story stays up in a panel just big enough for it, with the question as its last lines
          let sz = fight ? 16 : 18, ls = wrap(B.P.text, 380, sz)
          while (ls.length > 5 && sz > 13) { sz--; ls = wrap(B.P.text, 380, sz) }
          const label = fight ? (this.q!.plan ? this.q!.q : `${this.q!.l}: ${ask(this.q!.q)}`) : ''
          let qs = 20, ql = label ? wrap(label, 380, qs) : []
          while (ql.length > 2 && qs > 14) { qs--; ql = wrap(label, 380, qs) }
          const ph = 24 + ls.length * (sz + 6) + (ql.length ? 8 + ql.length * (qs + 6) : 0)
          X.fillStyle = NAVY; X.fillRect(218, 12, 410, ph); X.fillStyle = 'rgba(30,42,66,.95)'; X.fillRect(221, 15, 404, ph - 6)
          ls.forEach((l, i) => TP(l, 234, 34 + i * (sz + 6), sz, WHITE, 'left'))
          const qy = 34 + ls.length * (sz + 6) + 8
          ql.forEach((l, i) => TP(l, 234, qy + i * (qs + 6), qs, this.q!.plan ? SUN : WHITE, 'left'))
          bottom = 12 + ph
        }
        if (this.msg?.tip && fight) {
          // the tip sits under the question, not across the answers' path
          X.globalAlpha = Math.min(1, this.msg.life * 3)
          bottom += 8 + pill(this.msg.t, 423, bottom + 8, 16, BLUE, WHITE, 10, 410, true).h
          X.globalAlpha = 1
        }
        // answers start just under the question, and clear of the boss's health bar
        this.top = Math.max(bottom + 34, by + 66)
        if (this.place) { for (const al of this.al) al.y = this.top; this.place = false }
      }
    }
    if (this.q && !this.brief && !B) {
      // between the score (left) and the hearts (right); a long question wraps, and the answers start under it
      const r = askPill(ask(this.q.q), 320, 8, 32, 420, WHITE, NAVY, 16, true)
      if (this.place) { for (const al of this.al) al.y = Math.max(70, 8 + r.h + 40); this.place = false }
    }
    for (const al of this.al) {
      if (al.gone || al.a <= 0) continue
      const x = al.x + Math.sin(al.wob) * 10, y = al.y
      X.globalAlpha = Math.max(0, al.a) * (al.wrong ? 0.45 : 1)
      if (al.ok && !this.firstTry && !this.done) { const g = Math.round(46 + Math.sin(clock.t * 8) * 4); X.fillStyle = 'rgba(240,165,69,.3)'; X.fillRect(x - g, y - g, g * 2, g * 2) }
      // smaller aliens in the boss fight, so the screen is less crowded
      spr(al.k, x, y, 0, { n: B ? 1.4 : 2, flash: al.flash * 2 })
      pill(al.val, x, y + (B ? 40 : 52), this.q?.plan ? 16 : 22, al.wrong ? '#ffd7d3' : WHITE, NAVY, 10, 146)
      if (al.wrong) TO('✗', x, y, 48, CORAL)
      X.globalAlpha = 1
    }
    const laser = this.c.skins.laser
    for (const b of this.bolts) { X.globalAlpha = 0.45; X.fillStyle = laser; X.fillRect(b.x - 6, b.y - 20, 12, 40); X.globalAlpha = 1; X.fillStyle = '#fff2c4'; X.fillRect(b.x - 2, b.y - 18, 4, 36) }
    const fl = Math.round(Math.random() * 3) * 4, sx = Math.round(this.sx)
    X.fillStyle = laser; X.fillRect(sx - 6, 446, 12, 8 + fl); X.fillStyle = '#fff2c4'; X.fillRect(sx - 2, 446, 4, 5 + fl)
    spr(this.c.skins.ship, sx, 408, 0, { n: 2 })
    pill(`Score ${this.score}`, 64, B ? 460 : 30, 16, 'rgba(239,227,200,.92)')
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 64, B ? 430 : 62, 18, SUN)
    for (let i = 0; i < 3; i++) heart(572 + i * 26, B ? 460 : 30, 22, i < this.shields)
    if (!B) TO(`${Math.min(this.qn, TOTAL)} / ${TOTAL}`, 600, 62, 16, WHITE)
    if (this.msg && !this.msg.tip) {
      X.globalAlpha = Math.min(1, this.msg.life * 3)
      if (this.msg.wrap) {
        const ls = wrap(this.msg.t, 500, 19)
        X.fillStyle = NAVY; X.fillRect(56, 318, 528, ls.length * 25 + 20); X.fillStyle = this.msg.c; X.fillRect(59, 321, 522, ls.length * 25 + 14)
        ls.forEach((l, i) => TP(l, 320, 338 + i * 25, 19, WHITE))
      } else pill(this.msg.t, 320, 330, 22, this.msg.c, WHITE, 18, 600)
      X.globalAlpha = 1
    }
    if (this.brief) this.drawBrief()
  }
  drawBrief() {
    const B = this.boss!, txt = B.P.text, n = Math.min(txt.length, Math.floor(this.brief!.t * 38)), done = n >= txt.length
    X.fillStyle = 'rgba(10,14,26,.72)'; X.fillRect(0, 0, W, H)
    X.fillStyle = WHITE; X.fillRect(36, 50, 568, 380); X.fillStyle = NAVY; X.fillRect(40, 54, 560, 372); X.fillStyle = PANEL; X.fillRect(40, 54, 560, 40)
    TP(Math.floor(clock.t * 2) % 2 ? 'INCOMING TRANSMISSION' : 'INCOMING TRANSMISSION _', 60, 75, 20, SUN, 'left')
    spr('boss', 560, 74, 34)
    let sz = 24, ls = wrap(txt, 510, sz)
    while (ls.length > 6 && sz > 16) { sz--; ls = wrap(txt, 510, sz) }
    let left = n
    ls.forEach((l, i) => { const show = l.slice(0, Math.max(0, left)); left -= l.length + 1; TP(show, 65, 128 + i * (sz + 10), sz, WHITE, 'left') })
    this.bb = []
    if (done) {
      ;([['Read it to me', 190, BLUE, WHITE], ['Ready!', 450, SUN, NAVY]] as const).forEach(([t, x, c, f]) => {
        X.fillStyle = INK; X.fillRect(x - 104, 356, 208, 52); X.fillStyle = c; X.fillRect(x - 100, 360, 200, 44); TP(t, x, 382, 22, f); this.bb.push([x, t])
      })
    } else TP('Tap to skip', 320, 382, 16, CREAM2)
  }
  closeBrief() { hush(); this.brief = null; this.wait = 0.4 }
  tap(x: number, y: number) {
    if (this.brief) {
      const txt = this.boss!.P.text
      if (this.brief.t * 38 < txt.length) { this.brief.t = 99; return }
      if (y >= 356 && y <= 410) { if (x < 320) speak(txt); else this.closeBrief() }
      return
    }
    let best = 0, bd = 1e9
    LANES.forEach((lx, i) => { const d = Math.abs(lx - x); if (d < bd) { bd = d; best = i } })
    this.fire(best)
  }
  key(k: string) {
    if (this.brief) { if (k === ' ' || k === 'Enter') { if (this.brief.t * 38 < this.boss!.P.text.length) this.brief.t = 99; else this.closeBrief() } return }
    if (k === '1' || k === '2' || k === '3') this.fire(+k - 1)
    if (k === 'ArrowLeft') this.lane = Math.max(0, this.lane - 1)
    if (k === 'ArrowRight') this.lane = Math.min(2, this.lane + 1)
    if (k === ' ' || k === 'Enter') this.fire(this.lane)
  }
}

export const BLASTER: GameInfo = {
  english: true,
  id: 'blaster', name: 'Star Blaster', hero: 'ship', bg: 'bg_space',
  harder: 'Aliens fly in faster.',
  how: ['Blast the alien carrying the right answer.', 'Then read the boss message to beat it.'],
  blurb: 'Answer to blast aliens, then read the boss transmission and plan the sums to win.',
  make: () => new Blaster(),
}
