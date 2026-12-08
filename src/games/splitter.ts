import {
  X, lv, W, NAVY, BLUE, SUN, CORAL, TEAL, WHITE, INK, clock, shake, spr, bg, TO, TP, pill, heart, tw, artH, burst, ring, floatT, SFX, R, pick,
  type Game, type GameCtx, type GameInfo,
} from './engine'
import type { Tier } from '../curriculum'

interface Mon { x: number; n: number; mini: boolean; k: string; b: number; fl: number }

class Splitter implements Game {
  c!: GameCtx
  btn: number[] = []; skill = ''; tier: Tier = 1
  mons: Mon[] = []; kids: { x: number; y: number; vx: number; vy: number; life: number; lab: number }[] = []
  hearts = 5; wave = 1; waves = 3; per = 5; spawned = 0; spawnT = 1.6; exact = 0; tries = 0; score = 0; combo = 0; press = -1; pt = 0
  sel: Mon | null = null
  msg: { t: string; c: string; fg: string; life: number } | null = { t: 'Tap a divider to split the monster with the arrow.', c: WHITE, fg: NAVY, life: 99 }
  banner: { t: string; life: number } | null = { t: 'Wave 1', life: 1.8 }
  over = false

  init(c: GameCtx) { this.c = c; this.newWave() }
  newWave() {
    const d = this.c.divisors()
    this.btn = [...d.divisors].sort((a, b) => a - b); this.skill = d.skill; this.tier = d.tier
  }
  target() {
    if (this.sel && this.mons.includes(this.sel)) return this.sel
    return this.mons.filter((m) => !m.mini).reduce<Mon | null>((a, b) => (!a || b.x < a.x ? b : a), null)
  }
  update(dt: number) {
    if (this.over) return
    const sp = (this.c.relaxed ? 15 : 21) * (1 + 0.15 * (this.wave - 1)) * (1 + 0.08 * lv(this.c))
    if (this.spawned < this.per) {
      this.spawnT -= dt
      if (this.spawnT <= 0) {
        const d = pick(this.btn), q = this.tier === 1 ? R(2, 10) : this.tier === 2 ? R(3, 12) : R(6, 15)
        this.mons.push({ x: 700, n: d * q, mini: false, k: pick(['slime1', 'slime2']), b: Math.random() * 6, fl: 0 })
        this.spawned++; this.spawnT = Math.max(2.4, (this.c.relaxed ? 6 : 4.8) - 0.4 * (this.wave - 1) - 0.2 * lv(this.c))
      }
    }
    for (const m of this.mons) { m.x -= sp * dt * (m.mini ? 1.7 : 1); m.b += dt * (m.mini ? 12 : 7); m.fl = Math.max(0, m.fl - dt) }
    this.mons = this.mons.filter((m) => {
      if (m.x < 150) { this.hearts--; shake(10); SFX.bad(); floatT('−1', 150, 200, CORAL, 34); burst(150, 290, [CORAL, WHITE], 14, 180); return false }
      return true
    })
    for (const k of this.kids) { k.x += k.vx * dt; k.y += k.vy * dt; k.vy += 520 * dt; k.life -= dt; if (k.y > 312 && k.vy > 0) { k.y = 312; k.vy *= -0.45 } }
    this.kids = this.kids.filter((k) => k.life > 0)
    if (this.pt > 0) this.pt -= dt
    if (this.banner) { this.banner.life -= dt; if (this.banner.life <= 0) this.banner = null }
    if (this.msg && this.msg.life < 90) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    if (this.hearts <= 0) { this.over = true; this.c.end({ title: 'The castle fell!', stars: 0, lines: [`${this.exact} perfect splits`, 'Look for a divider with no leftovers.'] }); return }
    if (this.spawned >= this.per && !this.mons.length) {
      if (this.wave < this.waves) { this.wave++; this.spawned = 0; this.spawnT = 1.4; this.banner = { t: `Wave ${this.wave}`, life: 1.8 }; SFX.whoosh(); this.newWave() }
      else {
        this.over = true
        const acc = this.exact / Math.max(1, this.tries); SFX.win()
        this.c.end({ title: 'Castle saved!', stars: acc >= 0.9 && this.hearts >= 4 ? 3 : acc >= 0.7 ? 2 : 1, lines: [`${this.exact} perfect splits in ${this.tries} tries`, `${this.hearts} hearts left · score ${this.score}`] })
      }
    }
  }
  split(d: number) {
    const m = this.target()
    if (!m) { this.msg = { t: 'Wait for the next monster!', c: WHITE, fg: NAVY, life: 1.2 }; return }
    if (d > m.n) { this.msg = { t: `${d} is bigger than ${m.n}. Try a smaller divider.`, c: CORAL, fg: WHITE, life: 1.6 }; SFX.bad(); return }
    this.tries++
    const q = Math.floor(m.n / d), r = m.n % d, y = 286
    for (let i = 0; i < d; i++) this.kids.push({ x: m.x, y: y - 10, vx: (i - (d - 1) / 2) * (240 / d + 18), vy: -R(260, 380), life: 1.5, lab: q })
    SFX.pop(); ring(m.x, y, WHITE, 60)
    this.c.report(this.skill, !r, this.tier)
    if (!r) {
      this.exact++; this.combo++
      const pts = 100 + 25 * (this.combo - 1); this.score += pts
      floatT('+' + pts, m.x, y - 80); burst(m.x, y, [SUN, TEAL, WHITE], 22, 260); SFX.good()
      this.mons.splice(this.mons.indexOf(m), 1)
      this.msg = { t: `${m.n} ÷ ${d} = ${q}. ${d} equal groups of ${q}!`, c: TEAL, fg: WHITE, life: 2 }
    } else {
      this.combo = 0; SFX.bad(); shake(5)
      this.msg = { t: `${m.n} ÷ ${d} = ${q} r ${r}. Tap the leftover ${r} to zap it!`, c: CORAL, fg: WHITE, life: 2.6 }
      m.n = r; m.mini = true; m.k = 'slime_mini'; m.fl = 0.4
    }
    this.sel = null
  }
  draw() {
    bg('bg_meadow'); spr('castle', 92, 240, 0, { n: 2 })
    const tg = this.target()
    for (const m of [...this.mons].sort((a, b) => a.x - b.x)) {
      const h = artH(m.k, 42) * 2, y = Math.round(326 - h / 2 + (m.mini ? -Math.abs(Math.sin(m.b)) * 14 - 6 : Math.abs(Math.sin(m.b)) * -3))
      X.fillStyle = 'rgba(0,0,0,.3)'; X.fillRect(Math.round(m.x - h * 0.32), 326, Math.round(h * 0.64), 5)
      spr(m.k, m.x, y, h, { sx: m.k === 'slime1' ? -1 : 1, flash: m.fl * 2 })
      const bw2 = m.mini ? 26 : Math.max(40, tw(m.n, 22) + 16), bh = m.mini ? 24 : 32, by2 = Math.round(y - h / 2 - bh / 2 - 6)
      X.fillStyle = NAVY; X.fillRect(Math.round(m.x - bw2 / 2) - 2, by2 - 2, bw2 + 4, bh + 4); X.fillStyle = m.mini ? TEAL : WHITE; X.fillRect(Math.round(m.x - bw2 / 2), by2, bw2, bh)
      TP(m.n, m.x, by2 + bh / 2, m.mini ? 17 : 22, NAVY)
      if (m === tg) {
        const by = Math.round(y - h / 2 - 44 + Math.sin(clock.t * 7) * 4)
        X.beginPath(); X.moveTo(m.x - 12, by - 12); X.lineTo(m.x + 12, by - 12); X.lineTo(m.x, by + 4); X.closePath(); X.fillStyle = SUN; X.fill(); X.lineWidth = 3; X.strokeStyle = NAVY; X.stroke()
      }
    }
    for (const k of this.kids) { X.globalAlpha = Math.min(1, k.life * 2); spr('slime_mini', k.x, k.y, 0, { n: 1 }); TO(k.lab, k.x, k.y - 24, 16, WHITE); X.globalAlpha = 1 }
    for (let i = 0; i < 5; i++) heart(26 + i * 28, 26, 24, i < this.hearts)
    pill(`Wave ${this.wave} of ${this.waves}`, 560, 26, 16, 'rgba(239,227,200,.92)'); pill(`Score ${this.score}`, 560, 60, 16, 'rgba(239,227,200,.92)')
    if (this.combo > 1) TO(`Combo ×${this.combo}`, 320, 70, 22, SUN)
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, 320, 378, 18, this.msg.c, this.msg.fg, 16, 620); X.globalAlpha = 1 }
    const n = this.btn.length, bw = (W - 24) / n
    X.fillStyle = 'rgba(20,27,45,.92)'; X.fillRect(0, 404, W, 76); X.fillStyle = BLUE; X.fillRect(0, 404, W, 2)
    this.btn.forEach((d, i) => {
      const x = 12 + i * bw + 5, w = bw - 10, p = this.press === i && this.pt > 0 ? 5 : 0
      X.fillStyle = INK; X.fillRect(x - 2, 409, w + 4, 63); X.fillStyle = '#1d4652'; X.fillRect(x, 416, w, 54); X.fillStyle = BLUE; X.fillRect(x, 411 + p, w, 54 - p)
      X.fillStyle = 'rgba(255,255,255,.16)'; X.fillRect(x, 411 + p, w, 5); TO('÷ ' + d, x + w / 2, 438 + p, 26, WHITE)
    })
    if (this.banner) { X.globalAlpha = Math.min(1, this.banner.life * 2); TO(this.banner.t, 320, 180, 56, SUN); X.globalAlpha = 1 }
  }
  tap(x: number, y: number) {
    if (y >= 404) {
      const i = Math.floor((x - 12) / ((W - 24) / this.btn.length))
      if (i >= 0 && i < this.btn.length) { this.press = i; this.pt = 0.12; this.split(this.btn[i]) }
      return
    }
    let best: Mon | null = null, bd = 64
    for (const m of this.mons) { const d = Math.hypot(m.x - x, (m.mini ? 296 : 282) - y); if (d < bd) { bd = d; best = m } }
    if (!best) return
    if (best.mini) { burst(best.x, 296, [TEAL, WHITE], 16, 200); SFX.pop(); floatT('zap!', best.x, 270, TEAL, 24); this.mons.splice(this.mons.indexOf(best), 1) }
    else this.sel = best
  }
  key(k: string) {
    const d = k === '0' ? 10 : +k
    const i = this.btn.indexOf(d)
    if (i >= 0) { this.press = i; this.pt = 0.12; this.split(d) }
  }
}

export const SPLITTER: GameInfo = {
  id: 'splitter', name: 'Splitter Defence', hero: 'slime1', bg: 'bg_meadow',
  harder: 'Monsters march faster and closer together.',
  how: ['Pick a divider that splits the monster', 'into equal groups with nothing left over.'],
  blurb: 'Defend the tower by splitting monsters into equal groups. Division, factors and remainders.',
  make: () => new Splitter(),
}
