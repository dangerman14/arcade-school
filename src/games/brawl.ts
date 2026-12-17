import {
  askPill, X, lv, W, H, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, shake, spr, ask, solved, bg, TO, TP, pill, heart, fit, burst, ring, floatT, SFX, button, inRect, artH, artW, wrap, pstar,
  type Game, type GameCtx, type GameInfo, type TQ,
  thinkTime,
  qPic, PIC_TIME,
} from './engine'
import { DEF, CAP, ROUNDS, dealCards, applyCard, enemyArmy, plan, apply, outcome, autoOrder, type Unit, type Card, type Act, type Tier } from './brawlcore'

/** How long a correction stays up, in seconds, unless tapped away */
const FIX_LIFE = 12
const FEET = 300, PANEL_Y = 338, PICKS = 3, HEARTS = 3
const BRONZE = '#b9814f', SILVER = '#b9c3d2'
const TIER_COL = ['', BRONZE, SILVER, SUN]
const TIER_NAME = ['', 'Bronze', 'Silver', 'Gold']
const ANS = [0, 1, 2].map((i) => ({ x: 24 + i * 202, y: 420, w: 186, h: 48 }))
const CARDS = [0, 1, 2].map((i) => ({ x: 14 + i * 210, y: 344, w: 192, h: 128 }))
const GO = { x: 470, y: 424, w: 156, h: 44 }
const CANCEL = { x: 14, y: 424, w: 120, h: 44 }

interface Vis { x: number; flash: number }
type Phase = 'q' | 'cards' | 'swap' | 'arrange' | 'battle' | 'result' | 'over'

/**
 * Draft, then battle. Each pick starts with a question on a countdown: right inside the gold zone
 * deals gold cards, right but slower deals silver, wrong or too slow deals bronze. Pick a card to
 * recruit, train or equip, set the line-up, then watch the armies fight. Five rounds, a troll at the end.
 */
class Brawl implements Game {
  c!: GameCtx
  ph: Phase = 'q'
  round = 0; hearts = HEARTS; wins = 0
  army: Unit[] = []; enemy: Unit[] = []
  q!: TQ; qt = 0; ready = 0; pick = 0; roundGolds = 0
  cards: Card[] = []; tier: Tier = 1; pending: Card | null = null
  asked = 0; right = 0; golds = 0
  vis = new Map<number, Vis>()
  drag: { u: Unit; x: number; sx: number; moved: boolean } | null = null
  battle: [Unit[], Unit[]] = [[], []]; acts: Act[] = []; bt = 0; turn = 0; applied = false; fast = false; won = false
  /** fix: the correction after a wrong answer; it stays until it times out or is tapped away, and the next question waits for it */
  msg: { t: string; c: string; life: number; fix?: boolean; r?: { x: number; y: number; w: number; h: number } } | null = null

  init(c: GameCtx) { this.c = c; this.startRound() }
  get d() { return lv(this.c) }
  /** Seconds to answer, and the share of it that is the gold zone. */
  get limit() { return this.c.relaxed ? Infinity : Math.max(5, 9.5 - 0.5 * this.d) }
  /** This question's time: more for a bigger sum, or carrying, or a long question to read */
  lim = 0
  get goldFrac() { return Math.max(0.35, 0.55 - 0.03 * this.d) }
  say(t: string, c = NAVY, life = 2.5) { this.msg = { t, c, life } }

  /* ---------- flow ---------- */
  startRound() {
    this.round++; this.pick = 0; this.roundGolds = 0
    this.enemy = enemyArmy(this.round, this.d)
    for (const u of this.enemy) this.vis.set(u.id, { x: W + 80, flash: 0 })
    this.say(this.round === ROUNDS ? 'Final round: the Troll Warlord! Draft your best army.' : this.round === 1 ? 'Answer fast for better cards. Gold zone = gold cards!' : `Round ${this.round}: scout the enemy, then draft.`, this.round === ROUNDS ? CORAL : NAVY, 3.5)
    this.nextQ()
  }
  nextQ() { this.q = this.c.q(); this.lim = this.limit + thinkTime(this.q.prompt) + (this.q.pic ? PIC_TIME : 0); this.qt = 0; this.ready = 0.7; this.ph = 'q' }
  answer(i: number) {
    if (this.ph !== 'q' || this.ready > 0) return
    const ok = i >= 0 && this.q.choices[i] === this.q.answer
    this.asked++; this.c.report(this.q.skill, ok, this.q.tier, i < 0)
    if (ok) {
      this.right++
      this.tier = this.c.relaxed || this.qt <= this.lim * this.goldFrac ? 3 : 2
      if (this.tier === 3) { this.golds++; this.roundGolds++ }
      SFX.good(); if (this.tier === 3) SFX.coin()
      this.say(`${this.tier === 3 ? 'Gold' : 'Silver'} cards! Pick one.`, TIER_COL[this.tier], 2)
    } else {
      this.tier = 1; SFX.bad()
      const fix = solved(ask(this.q.prompt), this.q.answer)
      this.msg = { t: `${i < 0 ? 'Out of time!' : `Not ${this.q.choices[i]}.`} ${/[.!?]$/.test(fix) ? fix : fix + '.'} ${this.q.hint}`, c: CORAL, life: FIX_LIFE, fix: true }
    }
    this.cards = dealCards(this.army, this.tier); this.ph = 'cards'
  }
  choose(i: number) {
    const c = this.cards[i]
    if (!c) return
    if (c.type === 'unit' && this.army.length >= CAP) { this.pending = c; this.ph = 'swap'; this.say('Your army is full. Tap one of your units to swap out.', NAVY, 99); return }
    this.take(c)
  }
  take(c: Card, replace?: number) {
    const before = new Set(this.army.map((u) => u.id))
    this.army = applyCard(this.army, c, replace)
    if (c.type === 'unit') this.army = autoOrder(this.army)
    for (const u of this.army) if (!before.has(u.id)) { this.vis.set(u.id, { x: -60, flash: 0 }); SFX.whoosh() }
    if (c.type !== 'unit') for (const u of this.army) if (c.all || u.id === c.target) { const v = this.vis.get(u.id); if (v) { v.flash = 0.4; ring(v.x, FEET - 26, TIER_COL[c.tier], 40) } }
    SFX.pop(); this.pending = null; if (!this.msg?.fix) this.msg = null
    this.pick++
    if (this.pick < PICKS) { this.nextQ(); return }
    if (this.roundGolds === PICKS) {
      this.army = this.army.map((u) => ({ ...u, hp: u.hp + 2, max: u.max + 2 }))
      this.say('Perfect draft: three gold picks! Everyone gets +2 health.', SUN, 3.5); SFX.win()
    } else this.say('Drag your units to set the line-up, then fight!', NAVY, 4)
    this.ph = 'arrange'
  }
  fight() {
    if (this.ph !== 'arrange') return
    this.battle = [this.army.map((u) => ({ ...u })), this.enemy.map((u) => ({ ...u }))]
    this.turn = 0; this.ph = 'battle'; if (!this.msg?.fix) this.msg = null; this.startTurn(); SFX.alarm()
  }
  startTurn() { this.acts = plan(this.battle); this.bt = 0; this.applied = false }
  endBattle(win: boolean) {
    this.ph = 'result'; this.won = win
    if (win) { this.wins++; SFX.win(); burst(160, FEET - 60, [SUN, WHITE, TEAL], 30, 260) }
    else { this.hearts--; SFX.bad(); shake(8) }
  }
  next() {
    if (this.hearts <= 0 || this.round >= ROUNDS) { this.finish(); return }
    this.startRound()
  }
  finish() {
    if (this.ph === 'over') return
    this.ph = 'over'
    const acc = this.right / Math.max(1, this.asked), survived = this.hearts > 0
    this.c.end({
      title: !survived ? 'Your army retreats!' : this.won ? 'You beat the Troll Warlord!' : 'The campaign is over!',
      stars: !survived ? 0 : this.wins >= 4 && acc >= 0.75 ? 3 : this.wins >= 3 ? 2 : 1,
      lines: [`${this.wins} of ${ROUNDS} battles won`, `${this.right} of ${this.asked} answers right · ${this.golds} gold picks`],
    })
  }

  /* ---------- loop ---------- */
  update(dt: number) {
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    // everyone walks to their place in the line
    const place = (units: Unit[], side: 0 | 1) => this.slots(units, side).forEach((x, i) => {
      const v = this.vis.get(units[i].id); if (!v) return
      if (!(this.drag && this.drag.u.id === units[i].id)) v.x += (x - v.x) * Math.min(1, dt * 7)
      v.flash = Math.max(0, v.flash - dt)
    })
    const live = this.ph === 'battle' || this.ph === 'result'
    place(live ? this.battle[0] : this.army, 0); place(live ? this.battle[1] : this.enemy, 1)
    // the next question waits while a correction is still being read
    if (this.ph === 'q' && !this.msg?.fix) {
      if (this.ready > 0) this.ready -= dt
      else { this.qt += dt; if (this.qt >= this.lim) this.answer(-1) }
    }
    if (this.ph === 'battle') {
      const T = 0.95
      this.bt += dt * (this.fast ? 2.2 : 1)
      if (!this.applied && this.bt >= 0.42) { this.applied = true; this.hit() }
      if (this.bt >= T) {
        this.turn++
        const o = outcome(this.battle, this.turn)
        if (o) this.endBattle(o === 1); else this.startTurn()
      }
    }
  }
  hit() {
    const B = this.battle
    for (const a of this.acts) for (const h of a.hits) {
      const u = B[h.side][h.idx], v = u && this.vis.get(u.id)
      if (!u || !v) continue
      const top = FEET - artH(DEF[u.kind].art)
      if (a.role === 'heal') { if (h.amt && u.hp < u.max) floatT(`+${Math.min(h.amt, u.max - u.hp)}`, v.x + 10, top, TEAL, 16) }
      else { v.flash = 0.18; floatT(h.amt ? `-${h.amt}` : 'blocked', v.x + (Math.random() - 0.5) * 16, top - 4, h.amt ? CORAL : CREAM2, h.amt ? 18 : 13) }
    }
    if (this.acts.some((a) => a.role !== 'heal')) SFX.shoot()
    const alive = new Set<number>()
    this.battle = apply(B, this.acts)
    for (const s of this.battle) for (const u of s) alive.add(u.id)
    for (const s of B) for (const u of s) if (!alive.has(u.id)) {
      const v = this.vis.get(u.id); if (v) burst(v.x, FEET - 24, ['#5d5447', WHITE, CREAM2], 16, 200)
      SFX.pop(); shake(3)
    }
  }
  /** Line positions: side 0 faces right from the middle, side 1 faces left. Front first. */
  slots(units: Unit[], side: 0 | 1): number[] {
    // every unit gets room for its two stat badges, however thin its sprite
    const ws = units.map((u) => Math.max(58, artW(DEF[u.kind].art, 40))), total = ws.reduce((a, b) => a + b, 0)
    const room = 300, gap = units.length > 1 ? Math.min(10, (room - total) / (units.length - 1)) : 0
    const xs: number[] = []; let x = side === 0 ? 312 : 328
    ws.forEach((w, i) => { if (i) x += (side === 0 ? -1 : 1) * (ws[i - 1] / 2 + gap + w / 2); else x += (side === 0 ? -1 : 1) * w / 2; xs.push(x) })
    return xs
  }

  /* ---------- drawing ---------- */
  draw() {
    bg('bg_arena')
    const live = this.ph === 'battle' || this.ph === 'result'
    const sides: [Unit[], Unit[]] = live ? this.battle : [this.army, this.enemy]
    sides.forEach((units, s) => units.forEach((u, i) => this.drawUnit(u, s as 0 | 1, i, live)))
    if (this.ph === 'battle') this.drawShots()
    if (!this.army.length && this.ph !== 'battle') TO('Your army', 160, FEET - 24, 18, CREAM2)
    this.drawHud()
    this.drawPanel()
    if (this.ph === 'result') this.drawResult()
    if (this.msg) {
      const m = this.msg
      X.globalAlpha = Math.min(1, m.life * 3)
      const r = pill(m.t, W / 2, m.fix ? 38 : 56, fit(m.t, m.fix ? 17 : 16, 600), m.c, m.c === SUN || m.c === SILVER || m.c === BRONZE ? NAVY : WHITE, m.fix ? 30 : 14, 610, m.fix)
      if (m.fix) {
        // a close button on the correction, and how long it stays
        const x0 = W / 2 - r.w / 2, y0 = 38
        m.r = { x: x0, y: y0, w: r.w, h: r.h }
        X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x0 + r.w - 26, y0 + 4, 22, 22); TP('✕', x0 + r.w - 15, y0 + 15, 14, WHITE)
        X.fillStyle = 'rgba(255,255,255,.5)'; X.fillRect(x0 + 4, y0 + r.h - 4, (r.w - 8) * Math.min(1, m.life / FIX_LIFE), 2)
      }
      X.globalAlpha = 1
    }
  }
  pos(u: Unit) { return this.vis.get(u.id)?.x ?? 0 }
  drawUnit(u: Unit, side: 0 | 1, i: number, live: boolean) {
    const d = DEF[u.kind], v = this.vis.get(u.id); if (!v) return
    const h = artH(d.art, 48)
    let x = v.x
    if (this.ph === 'battle' && !this.applied) {
      const a = this.acts.find((a) => a.side === side && a.from === i && (a.role === 'melee' || a.role === 'smash'))
      if (a) x += (side === 0 ? 1 : -1) * 18 * Math.sin(Math.PI * Math.min(1, this.bt / 0.42))
    }
    const lifted = this.drag?.u.id === u.id
    X.fillStyle = 'rgba(0,0,0,.28)'; X.beginPath(); X.ellipse(x, FEET, artW(d.art) / 2.4, 5, 0, 0, Math.PI * 2); X.fill()
    spr(d.art, x, FEET - h / 2 - (lifted ? 10 : 0), 0, { n: 1, flash: v.flash * 5 })
    if (u.kind === 'troll') TO('BOSS', x, FEET - h - 10, 14, CORAL)
    for (let s = 0; s < u.stars; s++) pstar(x - (u.stars - 1) * 8 + s * 16, FEET - h - 9)
    // stats under their feet: attack (or heal) and health
    const heal = d.role === 'heal'
    this.badge(x - 14, FEET + 14, heal ? 'heal' : 'atk', u.atk)
    this.badge(x + 15, FEET + 14, 'hp', u.hp)
    if (live && u.hp < u.max) { X.fillStyle = NAVY; X.fillRect(x - 18, FEET + 26, 36, 5); X.fillStyle = CORAL; X.fillRect(x - 17, FEET + 27, Math.max(0, 34 * u.hp / u.max), 3) }
    if (i === 0 && this.ph !== 'battle' && this.ph !== 'result' && (side === 0 ? this.army : this.enemy).length) TP('front', x, FEET + 34, 11, CREAM2)
  }
  badge(x: number, y: number, kind: 'atk' | 'hp' | 'heal', n: number) {
    X.fillStyle = 'rgba(11,16,32,.8)'; X.fillRect(x - 14, y - 8, 28, 17)
    if (kind === 'hp') heart(x - 8, y, 9, true)
    else if (kind === 'heal') { X.fillStyle = TEAL; X.fillRect(x - 12, y - 2, 9, 4); X.fillRect(x - 10, y - 5, 4, 10) }
    else this.sword(x - 8, y)
    TP(n, x + 6, y, n >= 10 ? 11 : 13, kind === 'hp' ? WHITE : kind === 'heal' ? '#9fe0d8' : SUN)
  }
  sword(x: number, y: number) {
    X.fillStyle = NAVY; X.fillRect(x - 2, y - 7, 5, 15)
    X.fillStyle = WHITE; X.fillRect(x - 1, y - 6, 3, 8)
    X.fillStyle = SUN; X.fillRect(x - 4, y + 2, 9, 2); X.fillRect(x - 1, y + 4, 3, 3)
  }
  drawShots() {
    if (this.applied) return
    const t = Math.max(0, Math.min(1, (this.bt - 0.1) / 0.32))
    for (const a of this.acts) {
      if (a.role === 'melee' || a.role === 'smash') continue
      const from = this.battle[a.side][a.from]; if (!from) continue
      const x0 = this.pos(from), y0 = FEET - artH(DEF[from.kind].art) * 0.6
      for (const h of a.hits) {
        const to = this.battle[h.side][h.idx]; if (!to) continue
        const x1 = this.pos(to), y1 = FEET - 26
        const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * (a.role === 'ranged' ? 30 : 14)
        if (a.role === 'heal') { X.globalAlpha = 1 - t * 0.5; X.fillStyle = TEAL; X.fillRect(x1 - 6, FEET - 60 - t * 20, 12, 4); X.fillRect(x1 - 2, FEET - 64 - t * 20, 4, 12); X.globalAlpha = 1 }
        else if (a.role === 'ranged') { const dir = Math.sign(x1 - x0); X.strokeStyle = NAVY; X.lineWidth = 4; X.beginPath(); X.moveTo(x - dir * 12, y); X.lineTo(x, y); X.stroke(); X.strokeStyle = WHITE; X.lineWidth = 2; X.stroke() }
        else { X.fillStyle = NAVY; X.fillRect(x - 6, y - 6, 12, 12); X.fillStyle = a.side === 0 ? SUN : CORAL; X.fillRect(x - 4, y - 4, 8, 8) }
      }
    }
  }
  drawHud() {
    X.fillStyle = 'rgba(20,27,45,.85)'; X.fillRect(0, 0, W, 30)
    for (let i = 0; i < HEARTS; i++) heart(16 + i * 22, 15, 18, i < this.hearts)
    TO(`Wins ${this.wins}`, 92, 15, 16, SUN, 'left')
    TO(`Army ${this.army.length}/${CAP}`, 170, 15, 15, CREAM2, 'left')
    TO(`Round ${Math.min(ROUNDS, this.round)} of ${ROUNDS}`, 632, 15, 16, WHITE, 'right')
    if (this.ph === 'q' || this.ph === 'cards' || this.ph === 'swap') TO(`Pick ${Math.min(PICKS, this.pick + 1)} of ${PICKS}`, 470, 15, 15, CREAM2, 'right')
  }
  drawPanel() {
    X.fillStyle = 'rgba(20,27,45,.93)'; X.fillRect(0, PANEL_Y, W, H - PANEL_Y)
    X.fillStyle = PANEL; X.fillRect(0, PANEL_Y, W, 3)
    if (this.ph === 'q') this.drawQuestion()
    else if (this.ph === 'cards') this.cards.forEach((c, i) => this.drawCard(c, CARDS[i]))
    else if (this.ph === 'swap') {
      TP('Tap one of your units to send home.', W / 2, 372, 18, WHITE)
      if (this.pending) TP(`${this.pending.title} joins in its place.`, W / 2, 398, 14, CREAM2)
      button('Cancel', CANCEL.x, CANCEL.y, CANCEL.w, CANCEL.h, '#55617f', WHITE, 17)
    } else if (this.ph === 'arrange') {
      const tips = wrap('Drag units to change the line-up. Fighters only hit from the front. Archers, mages and healers work from anywhere. Tap any unit to see what it does.', 420, 14)
      tips.slice(0, 4).forEach((l, i) => TP(l, 24, 362 + i * 20, 14, i ? CREAM2 : WHITE, 'left'))
      button('Fight! ▶', GO.x, GO.y, GO.w, GO.h, SUN, NAVY, 20)
    } else if (this.ph === 'battle') {
      TP(`Battle! Turn ${this.turn + 1}`, 24, 376, 20, WHITE, 'left')
      TP('Your army on the left, theirs on the right.', 24, 402, 14, CREAM2, 'left')
      button(this.fast ? 'Normal speed' : 'Fast ⏩', GO.x, GO.y, GO.w, GO.h, this.fast ? TEAL : '#55617f', WHITE, 17)
    } else if (this.ph === 'result') {
      TP(this.won ? 'Victory!' : this.hearts > 0 ? 'Defeat: you lost a heart.' : 'Defeat: no hearts left.', 24, 376, 20, this.won ? SUN : CORAL, 'left')
      TP(this.round >= ROUNDS || this.hearts <= 0 ? 'The campaign is over.' : 'Your army heals up for the next round.', 24, 402, 14, CREAM2, 'left')
      button(this.round >= ROUNDS || this.hearts <= 0 ? 'See results' : 'Next round ▶', GO.x, GO.y, GO.w, GO.h, SUN, NAVY, 19)
    }
  }
  drawQuestion() {
    if (this.msg?.fix) { pill('Read the red box, then tap it to go on.', W / 2, 380, 18, PANEL, WHITE, 16); return }
    const p = ask(this.q.prompt)
    // a picture question's picture: in the sky above the armies
    qPic(this.q.pic, W / 2 - 126, 78, 252, 168)
    // between the army's badges and the countdown bar: a three-line reading question shrinks to fit
    askPill(p, W / 2, p.includes('\n') ? 356 : 368, 26, 600, WHITE, NAVY, 16, false, 66)
    // countdown: gold zone first, then silver, then bronze when it runs out
    const bx = 120, bw = 400, by = 394
    X.fillStyle = INK; X.fillRect(bx - 2, by - 2, bw + 4, 14)
    if (this.lim === Infinity) { X.fillStyle = SUN; X.fillRect(bx, by, bw, 10); TP('Right answers get gold cards', W / 2, by + 5, 11, NAVY) }
    else {
      const left = Math.max(0, 1 - this.qt / this.lim), g = this.goldFrac, gold = this.qt <= this.lim * g
      X.fillStyle = '#2a3550'; X.fillRect(bx, by, bw, 10)
      X.fillStyle = gold ? SUN : SILVER; X.fillRect(bx, by, bw * left, 10)
      const gx = bx + bw * (1 - g); X.fillStyle = NAVY; X.fillRect(gx - 1, by - 3, 3, 16)
      TP('Gold', bx + bw + 8, by + 5, 12, gold ? SUN : '#55617f', 'left')
      TP('Silver', bx - 8, by + 5, 12, !gold && left > 0 ? SILVER : '#55617f', 'right')
    }
    this.q.choices.forEach((ch, i) => button(ch, ANS[i].x, ANS[i].y, ANS[i].w, ANS[i].h, this.ready > 0 ? '#55617f' : WHITE, NAVY, 24))
  }
  drawCard(c: Card, b: { x: number; y: number; w: number; h: number }) {
    const col = TIER_COL[c.tier]
    X.fillStyle = INK; X.fillRect(b.x - 3, b.y - 3, b.w + 6, b.h + 6); X.fillStyle = col; X.fillRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2)
    X.fillStyle = PANEL; X.fillRect(b.x + 2, b.y + 18, b.w - 4, b.h - 20)
    TP(TIER_NAME[c.tier], b.x + 8, b.y + 9, 12, NAVY, 'left')
    for (let s = 0; s < c.tier; s++) pstar(b.x + b.w - 14 - s * 16, b.y + 9, WHITE)
    const kind = c.kind, ix = b.x + 32
    if (kind) spr(DEF[kind].art, ix, b.y + 62, 0, { n: Math.min(1, 62 / artH(DEF[kind].art)) })
    else { this.sword(ix - 8, b.y + 56); heart(ix + 10, b.y + 58, 16, true) }
    const tx = b.x + 64, tw = b.w - 70
    TP(c.title, tx, b.y + 34, fit(c.title, 17, tw), WHITE, 'left')
    const label = c.type === 'unit' ? (this.army.length >= CAP ? 'Swap in' : 'Recruit') : c.type === 'train' ? 'Train' : 'Gear for all'
    TP(label, tx, b.y + 52, 12, col, 'left')
    const heal = kind && DEF[kind].role === 'heal'
    const plus = c.type === 'unit' ? '' : '+'
    if (c.atk) { if (heal) { X.fillStyle = TEAL; X.fillRect(tx, b.y + 70, 9, 4); X.fillRect(tx + 2, b.y + 67, 4, 10) } else this.sword(tx + 4, b.y + 72); TP(`${plus}${c.atk}`, tx + 14, b.y + 72, 16, heal ? '#9fe0d8' : SUN, 'left') }
    const hx = c.atk ? tx + 56 : tx + 4
    heart(hx + 4, b.y + 72, 12, true); TP(`${plus}${c.hp}`, hx + 14, b.y + 72, 16, WHITE, 'left')
    const text = kind && c.type === 'unit' ? DEF[kind].text : c.text
    wrap(text, b.w - 16, 12).slice(0, 2).forEach((l, i) => TP(l, b.x + 8, b.y + 98 + i * 15, 12, CREAM2, 'left'))
  }
  drawResult() {
    const t = this.won ? 'Victory!' : 'Defeat'
    TO(t, W / 2, 150, 48, this.won ? SUN : CORAL)
  }

  /* ---------- input ---------- */
  unitAt(x: number, y: number, side: 0 | 1): Unit | undefined {
    const units = side === 0 ? this.army : this.enemy
    return units.find((u) => { const v = this.vis.get(u.id), d = DEF[u.kind]; return v && Math.abs(x - v.x) < artW(d.art) / 2 + 6 && y > FEET - artH(d.art) - 10 && y < FEET + 26 })
  }
  info(u: Unit) {
    const d = DEF[u.kind]
    this.say(`${d.name}: ${d.text} ${d.role === 'heal' ? `Heals ${u.atk}` : `Attack ${u.atk}`}, health ${u.hp}.`, PANEL, 3.5)
  }
  tap(x: number, y: number) {
    if (this.ph === 'over') return
    // tapping the correction closes it (or anywhere, while the next question waits for it)
    if (this.msg?.fix && ((this.msg.r && inRect(x, y, this.msg.r)) || this.ph === 'q')) { this.msg = null; SFX.click(); return }
    if (this.ph === 'q') { const i = ANS.findIndex((b) => inRect(x, y, b)); if (i >= 0) this.answer(i); return }
    if (this.ph === 'cards') { const i = CARDS.findIndex((b) => inRect(x, y, b)); if (i >= 0) this.choose(i); else this.tapUnit(x, y); return }
    if (this.ph === 'swap') {
      if (inRect(x, y, CANCEL)) { this.ph = 'cards'; this.pending = null; if (!this.msg?.fix) this.msg = null; return }
      const u = this.unitAt(x, y, 0); if (u && this.pending) { const v = this.vis.get(u.id); if (v) burst(v.x, FEET - 24, [CREAM2, WHITE], 12, 160); this.take(this.pending, u.id) }
      return
    }
    if (this.ph === 'arrange') {
      if (inRect(x, y, GO)) { this.fight(); return }
      const u = this.unitAt(x, y, 0)
      if (u) { this.drag = { u, x, sx: x, moved: false }; SFX.click(); return }
      this.tapUnit(x, y); return
    }
    if (this.ph === 'battle') { if (inRect(x, y, GO)) this.fast = !this.fast; return }
    if (this.ph === 'result' && inRect(x, y, GO)) this.next()
  }
  tapUnit(x: number, y: number) { const u = this.unitAt(x, y, 0) ?? this.unitAt(x, y, 1); if (u) this.info(u) }
  move(x: number, _y: number, down: boolean) {
    const d = this.drag
    if (!d || !down) return
    const v = this.vis.get(d.u.id); if (!v) return
    if (Math.abs(x - d.sx) > 6) d.moved = true
    v.x = Math.max(20, Math.min(310, x))
    // reorder live: front is the rightmost
    const others = this.army.filter((u) => u.id !== d.u.id)
    const idx = others.filter((u) => this.pos(u) > v.x).length
    const next = [...others.slice(0, idx), d.u, ...others.slice(idx)]
    if (next.some((u, i) => u !== this.army[i])) { this.army = next; SFX.click() }
  }
  up() {
    const d = this.drag
    if (!d) return
    this.drag = null
    if (!d.moved) this.info(d.u)
  }
  key(k: string) {
    if (this.ph === 'q' && /^[1-3]$/.test(k)) this.answer(+k - 1)
    else if (this.ph === 'cards' && /^[1-3]$/.test(k)) this.choose(+k - 1)
    else if (this.ph === 'swap' && /^[1-5]$/.test(k) && this.pending) { const u = this.army[+k - 1]; if (u) this.take(this.pending, u.id) }
    else if (this.ph === 'swap' && k === 'Escape') { this.ph = 'cards'; this.pending = null }
    else if (this.ph === 'arrange' && k === 'Enter') this.fight()
    else if (this.ph === 'battle' && k === ' ') this.fast = !this.fast
    else if (this.ph === 'result' && (k === 'Enter' || k === ' ')) this.next()
  }
}

export const BRAWL: GameInfo = {
  english: true,
  id: 'brawl', name: 'Banner Brawl', hero: 'u_knight', bg: 'bg_arena',
  how: ['Answer fast for gold cards, build your army,', 'then watch it battle. Beat the troll in round 5!'],
  blurb: 'Draft an army with quick answers: fast and right earns gold cards. Five battles, one troll warlord.',
  harder: 'A shorter countdown, a smaller gold zone and tougher enemy armies.',
  make: () => new Brawl(),
}
