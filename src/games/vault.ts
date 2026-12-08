import {
  X, lv, NAVY, SUN, CORAL, TEAL, WHITE, CREAM2, PANEL, INK, clock, shake, spr, ask, solved, bg, TO, TP, pill, heart, fit, wrap, burst, ring, floatT, SFX, button, inRect, normAns,
  type Game, type GameCtx, type GameInfo, type TQ,
} from './engine'

const KEYS = [['7', '8', '9', '⌫'], ['4', '5', '6', '−'], ['1', '2', '3', '.'], ['0', '✓']]
const KX = 336, KY = 214, KW = 68, KH = 54, KG = 8
const DOOR = { x: 170, y: 214 }
const TRACK = { x0: 30, x1: 300, y: 432 }

class Vault implements Game {
  c!: GameCtx
  q!: TQ
  typed = ''; misses = 0; lives = 3; vault = 1; vaults = 3; locks = 0; need = 4; score = 0; combo = 0; right = 0; asked = 0
  alert = 0; open = 0; opening = false; press = ''; pt = 0; flash = 0; over = false; wait = 0
  msg: { t: string; c: string; life: number } | null = null
  rects: { k: string; x: number; y: number; w: number; h: number }[] = []

  init(c: GameCtx) { this.c = c; this.nextQ() }
  nextQ() { this.q = this.c.qNumeric(); this.typed = ''; this.misses = 0; this.asked++ }
  submit() {
    if (!this.typed || this.opening || this.wait > 0) return
    if (normAns(this.typed) === normAns(this.q.answer)) {
      const first = this.misses === 0
      this.c.report(this.q.skill, first, this.q.tier)
      if (first) { this.right++; this.combo++ } else this.combo = 0
      const pts = first ? 100 + 50 * (this.combo - 1) : 40; this.score += pts
      this.locks++; this.alert = Math.max(0, this.alert - 0.15)
      SFX.good(); SFX.coin(); burst(DOOR.x, DOOR.y - 112, [SUN, TEAL, WHITE], 18, 200); floatT('+' + pts, 470, 140, SUN, 26)
      this.msg = { t: solved(this.q.prompt, this.q.answer), c: TEAL, life: 1.6 }
      if (this.locks >= this.need) { this.opening = true; this.open = 0; SFX.win(); shake(6) }
      else this.nextQ()
    } else {
      this.misses++; this.combo = 0; this.flash = 0.6; shake(8); SFX.alarm()
      this.alert = Math.min(1, this.alert + 0.2)
      if (this.misses === 1) this.c.report(this.q.skill, false, this.q.tier)
      if (this.misses >= 2) { this.msg = { t: `The code was ${this.q.answer}. ${this.q.hint}`, c: CORAL, life: 3.2 }; this.wait = 2.2 }
      else this.msg = { t: `Not ${this.typed}. ${this.q.hint}`, c: CORAL, life: 3 }
      this.typed = ''
    }
  }
  press_(k: string) {
    if (this.over || this.opening) return
    this.press = k; this.pt = 0.12; SFX.click()
    if (k === '✓') return this.submit()
    if (k === '⌫') { this.typed = this.typed.slice(0, -1); return }
    if (this.typed.length >= 8) return
    if (k === '−') { this.typed = this.typed.startsWith('−') ? this.typed.slice(1) : '−' + this.typed; return }
    if (k === '.' && this.typed.includes('.')) return
    this.typed += k
  }
  update(dt: number) {
    if (this.over) return
    this.pt -= dt; this.flash = Math.max(0, this.flash - dt)
    if (this.msg) { this.msg.life -= dt; if (this.msg.life <= 0) this.msg = null }
    if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.nextQ() }
    if (this.opening) {
      this.open += dt * 0.8
      if (this.open >= 1.6) {
        this.opening = false
        if (this.vault >= this.vaults) return this.finish(true)
        this.vault++; this.locks = 0; this.need = 3 + this.vault; this.alert = Math.max(0, this.alert - 0.3); this.nextQ()
        this.msg = { t: `Vault ${this.vault}: ${this.need} locks`, c: SUN, life: 2 }
      }
      return
    }
    if (!this.c.relaxed) this.alert += (dt * (1 + 0.12 * lv(this.c))) / (50 + 10 * this.vault)
    if (this.alert >= 1) {
      this.lives--; this.alert = 0.35; shake(14); SFX.bad()
      this.msg = { t: this.lives > 0 ? 'Spotted! The guard chased you off. Keep going!' : 'Caught!', c: CORAL, life: 2.4 }
      if (this.lives <= 0) this.finish(false)
    }
  }
  finish(win: boolean) {
    if (this.over) return
    this.over = true
    const acc = this.right / Math.max(1, this.asked)
    this.c.end({ title: win ? 'Heist complete!' : 'Caught by the guard!', stars: win ? (acc >= 0.85 ? 3 : acc >= 0.65 ? 2 : 1) : 0, lines: [`${this.right} codes cracked first try`, `Score ${this.score}`] })
  }
  draw() {
    bg('bg_vault')
    if (this.flash > 0) { X.fillStyle = `rgba(217,87,63,${this.flash * 0.35})`; X.fillRect(0, 0, 640, 480) }
    // vault door, swinging open
    const o = this.opening ? Math.min(1, this.open) : 0
    if (o > 0) { X.fillStyle = INK; X.beginPath(); X.arc(DOOR.x, DOOR.y, 92, 0, Math.PI * 2); X.fill(); for (let i = 0; i < 9; i++) spr('coin', DOOR.x - 50 + (i % 3) * 50, DOOR.y - 40 + Math.floor(i / 3) * 40, 0, { n: 1.5 }) }
    spr('vault_door', DOOR.x - o * 70, DOOR.y, 0, { n: 1.6, sx: 1 - o * 0.85 })
    if (this.opening && Math.random() < 0.3) burst(DOOR.x, DOOR.y, [SUN, WHITE], 4, 220)
    // locks
    for (let i = 0; i < this.need; i++) {
      const x = DOOR.x - (this.need - 1) * 17 + i * 34, y = 66, on = i < this.locks
      X.fillStyle = NAVY; X.fillRect(x - 13, y - 13, 26, 26); X.fillStyle = on ? TEAL : '#3b4560'; X.fillRect(x - 10, y - 10, 20, 20)
      X.fillStyle = on ? WHITE : '#55617f'; X.fillRect(x - 3, y - (on ? 6 : 4), 6, on ? 8 : 10)
    }
    TO(`Vault ${this.vault} of ${this.vaults}`, DOOR.x, 34, 18, SUN)
    // guard track
    X.fillStyle = NAVY; X.fillRect(TRACK.x0 - 4, TRACK.y - 4, TRACK.x1 - TRACK.x0 + 8, 16); X.fillStyle = '#3b4560'; X.fillRect(TRACK.x0, TRACK.y, TRACK.x1 - TRACK.x0, 8)
    X.fillStyle = this.alert > 0.7 ? CORAL : SUN; X.fillRect(TRACK.x0, TRACK.y, (TRACK.x1 - TRACK.x0) * this.alert, 8)
    const gx = TRACK.x0 + (TRACK.x1 - TRACK.x0) * this.alert
    spr('guard', gx, TRACK.y - 34 + Math.sin(clock.t * 6) * 2, 0, { n: 1, sx: 1 })
    TP(this.c.relaxed ? 'Guard only moves when you miss' : 'Crack the codes before the guard arrives', TRACK.x0, TRACK.y + 26, 14, CREAM2, 'left')
    for (let i = 0; i < 3; i++) heart(22 + i * 26, 22, 18, i < this.lives)
    // terminal
    X.fillStyle = INK; X.fillRect(328, 16, 300, 186); X.fillStyle = PANEL; X.fillRect(332, 20, 292, 178)
    TP('SECURITY CODE', 346, 36, 15, TEAL, 'left'); TP(`Score ${this.score}`, 610, 36, 15, CREAM2, 'right')
    const prompt = ask(this.q.prompt)
    let sz = fit(prompt, 30, 270), ls = [prompt]
    if (sz < 20) { sz = 20; ls = wrap(prompt, 270, sz) }
    ls.slice(0, 3).forEach((l, i) => TP(l, 478, 86 + (i - (Math.min(3, ls.length) - 1) / 2) * (sz + 8), sz, WHITE))
    X.fillStyle = NAVY; X.fillRect(352, 140, 252, 46); X.fillStyle = '#0d1424'; X.fillRect(355, 143, 246, 40)
    const cursor = Math.floor(clock.t * 2) % 2 ? '_' : ' '
    TP(this.typed + cursor, 478, 164, 28, SUN)
    // keypad
    this.rects = []
    KEYS.forEach((row, j) => {
      let x = KX
      row.forEach((k) => {
        const w = row.length === 2 ? (KW * 4 + KG * 3 - KG) / 2 : KW
        const c = k === '✓' ? SUN : k === '⌫' || k === '−' || k === '.' ? '#3a6b72' : '#2f4f63'
        const r = button(k === '✓' ? 'CRACK ✓' : k, x, KY + j * (KH + KG), w, KH, c, k === '✓' ? NAVY : WHITE, 28, this.press === k && this.pt > 0)
        this.rects.push({ k, ...r }); x += w + KG
      })
    })
    if (this.combo > 1) TO(`Combo ×${this.combo}`, DOOR.x, 340, 20, SUN)
    if (this.msg) { X.globalAlpha = Math.min(1, this.msg.life * 3); pill(this.msg.t, DOOR.x, 384, 16, this.msg.c, WHITE, 12, 310); X.globalAlpha = 1 }
    if (this.opening) TO('VAULT OPEN!', DOOR.x, DOOR.y, 34, SUN)
    void ring
  }
  tap(x: number, y: number) { const r = this.rects.find((r) => inRect(x, y, r)); if (r) this.press_(r.k) }
  key(k: string) {
    if (/^[0-9]$/.test(k)) this.press_(k)
    else if (k === '-' || k === '−') this.press_('−')
    else if (k === '.') this.press_('.')
    else if (k === 'Backspace') this.press_('⌫')
    else if (k === 'Enter') this.press_('✓')
  }
}

export const VAULT: GameInfo = {
  id: 'vault', name: 'Vault Breaker', hero: 'vault_door', bg: 'bg_vault',
  harder: 'The guard comes sooner.',
  how: ['Type each answer on the keypad to crack', 'a lock. Open 3 vaults before you are caught!'],
  blurb: 'Type the answers yourself: no choices to guess from. Crack the locks before the guard arrives.',
  make: () => new Vault(),
}
