import { useEffect, useRef, useState } from 'react'
import {
  W, H, NAVY, SUN, WHITE, CREAM2, PANEL, INK, TEAL, levelName, setCtx, button, inRect, fit as fitText, X, clock, spr, TO, TP, star, fxUpdate, fxDraw, clearFx, loadArt, audio, SFX, hush,
  type Game, type GameCtx, type GameInfo, type GameResult,
} from '../games/engine'
import type { LevelInfo } from '../lib/progress'
import { Avatar } from '../ui/Px'
import type { SpellWord } from '../english/words'
import type { Pen } from '../english/spelling'
import { BonusWord } from './BonusWord'

interface Props {
  info: GameInfo
  makeCtx: (end: (r: GameResult) => void) => GameCtx
  /** Records the result and fills the game's level bar. */
  onResult: (r: GameResult) => LevelInfo
  /** The level the child will play, and the highest they have unlocked. */
  level: () => number
  top: () => number
  /** Choose which unlocked level to play. */
  pick: (level: number) => void
  /** Another game to suggest on the results screen. */
  other: GameInfo
  /** This game now waits until today's plan is done (its part of the plan is finished): no replay. */
  locked?: () => boolean
  onSwitch: (id: string) => void
  onExit: () => void
  muted: boolean
  setMuted: (m: boolean) => void
  serpent: string[]
  /** Who is playing, shown in the bar so a child can see they are in their own profile. */
  who: { name: string; avatar: string }
  /** Bonus words to write mid-game: one when due (checked just after an answer), and how it went (null: skipped). */
  bonus?: { word: () => SpellWord | null; done: (word: string, right: boolean | null) => void; pen: () => Pen; setPen: (p: Pen) => void }
}

type St = 'menu' | 'play' | 'spell' | 'over'

type Res = GameResult & { t: number; lv: LevelInfo }
type Btn = { id: 'again' | 'other' | 'all' | 'down' | 'up'; x: number; y: number; w: number; h: number }

export function GameHost({ info, makeCtx, onResult, level, top, pick, other, locked, onSwitch, onExit, muted, setMuted, serpent, who, bonus }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const S = useRef<{ st: St; g: Game | null; res: Res | null; raf: number; t0: number; btns: Btn[]; pending: Btn['id'] | null; ask: number }>({ st: 'menu', g: null, res: null, raf: 0, t0: 0, btns: [], pending: null, ask: 0 })
  const [full, setFull] = useState(false)
  const [word, setWord] = useState<SpellWord | null>(null)
  const resume = useRef(() => {})
  const props = useRef({ makeCtx, onResult, info, serpent, level, top, pick, other, locked, onSwitch, onExit, bonus, setWord })
  props.current = { makeCtx, onResult, info, serpent, level, top, pick, other, locked, onSwitch, onExit, bonus, setWord }
  audio.muted = muted

  useEffect(() => {
    const c = cv.current!, ctx = c.getContext('2d')!
    const s = S.current
    ;(window as unknown as { __mq?: unknown }).__mq = s // inspected by end-to-end tests
    let alive = true, vis = true
    void loadArt().then(() => { if (alive) draw() })
    void document.fonts?.ready.then(() => alive && draw())

    const start = () => {
      clearFx()
      const g = props.current.info.make()
      s.g = g; s.res = null; s.st = 'play'; s.ask = 0
      const gc = props.current.makeCtx((r) => {
        if (s.st !== 'play' || s.g !== g) return
        s.st = 'over'; s.res = { ...r, t: clock.t, lv: props.current.onResult(r) }
      })
      // just after an answer, a moment later so the hit can play out, see whether a bonus word is due
      const report = gc.report
      gc.report = (...a) => { report(...a); if (a[1]) s.ask = clock.t + 0.7 }
      g.init(gc)
      SFX.whoosh()
      c.focus({ preventScroll: true })
    }
    const pulse = (label: string, y: number, w: number) => {
      const k = 1 + Math.sin(clock.t * 5) * 0.04
      X.save(); X.translate(320, y); X.scale(k, k)
      X.fillStyle = INK; X.fillRect(-w / 2 - 4, -34, w + 8, 64); X.fillStyle = '#9a5a1c'; X.fillRect(-w / 2, -26, w, 52); X.fillStyle = SUN; X.fillRect(-w / 2, -30, w, 50)
      TP(label, 0, -4, fitText(label, 24, w - 20), NAVY)
      X.restore()
    }
    const overlay = () => {
      X.fillStyle = 'rgba(10,14,26,.6)'; X.fillRect(0, 0, W, H)
      const info = props.current.info
      if (s.st === 'menu') {
        X.fillStyle = WHITE; X.fillRect(86, 56, 468, 368); X.fillStyle = NAVY; X.fillRect(90, 60, 460, 360); X.fillStyle = PANEL; X.fillRect(90, 60, 460, 6)
        if (info.hero === 'serpent') {
          const cols = props.current.serpent
          for (let i = 0; i < 7; i++) { const x = 240 + i * 24, y = 150 + Math.sin(clock.t * 4 - i * 0.7) * 14; X.fillStyle = NAVY; X.fillRect(x - 12, y - 12, 26, 26); X.fillStyle = cols[i % cols.length]; X.fillRect(x - 10, y - 10, 22, 22) }
        } else spr(info.hero, 320, 132 + Math.sin(clock.t * 3) * 6, info.hero === 'vault_door' ? 92 : 100)
        TO(info.name, 320, 210, 42, SUN)
        const L = props.current.level(), T = props.current.top()
        s.btns = []
        if (T > 1) {
          // Level picker: any unlocked level can be played; only the highest fills the level bar.
          TP(levelName(info, L), 320, 258, 20, L === T ? TEAL : SUN)
          if (L > 1) s.btns.push({ id: 'down', ...button('◀', 170, 240, 48, 36, '#cfc3a5', NAVY, 20) })
          if (L < T) s.btns.push({ id: 'up', ...button('▶', 422, 240, 48, 36, '#cfc3a5', NAVY, 20) })
        } else TP(levelName(info, L), 320, 252, 18, TEAL)
        info.how.forEach((l, i) => TP(l, 320, 302 + i * 24, 18, CREAM2))
        pulse('Tap to play', 380, 200)
        return
      }
      const r = s.res
      if (!r) return
      X.fillStyle = WHITE; X.fillRect(66, 20, 508, 440); X.fillStyle = NAVY; X.fillRect(70, 24, 500, 432); X.fillStyle = PANEL; X.fillRect(70, 24, 500, 6)
      TO(r.title, 320, 66, fitText(r.title, 36, 460), SUN)
      for (let i = 0; i < 3; i++) { const p = Math.min(1, Math.max(0, (clock.t - r.t) * 3 - i * 0.6)); star(250 + i * 70, 124 - (i === 1 ? 12 : 0), 32 * (0.5 + 0.5 * p), i < r.stars && p >= 1) }
      r.lines.forEach((l, i) => TP(l, 320, 178 + i * 26, 18, CREAM2))
      const ly = 178 + r.lines.length * 26 + 18
      const lv = r.lv
      if (lv.up) { TO(`${levelName(info, lv.up)} unlocked!`, 320, ly + 4, 28, SUN); TP(typeof info.harder === 'function' ? info.harder(lv.up) : info.harder, 320, ly + 34, 16, CREAM2) }
      else if (lv.level < lv.top) { TP(`Practice at level ${lv.level}`, 320, ly + 8, 18, TEAL); TP(`Play level ${lv.top} to fill your level bar`, 320, ly + 34, 15, CREAM2) }
      else if (lv.max) TP(`Top level ${lv.level}. You've mastered ${info.name}!`, 320, ly + 10, 17, TEAL)
      else {
        // level bar: one slot per star needed
        const n = lv.need, sw = 26, x0 = 320 - (n * sw) / 2 + sw / 2 + 40
        TP(`Level ${lv.level}`, x0 - 64, ly + 8, 18, TEAL)
        for (let i = 0; i < n; i++) star(x0 + i * sw, ly + 8, 11, i < lv.have)
        TP(r.stars >= 2 ? `${n - lv.have} more star${n - lv.have === 1 ? '' : 's'} to level ${lv.level + 1}` : lv.level > 1 ? 'Too tricky? Pick an easier level with ◀ before you play.' : 'Runs with 2 or 3 stars fill the level bar', 320, ly + 36, 15, CREAM2)
      }
      // Buttons: play again (or the next level), try another game, back to all games
      pulse(props.current.locked?.() ? "Next: today's plan ▶" : r.lv.up ? `Play level ${r.lv.up} ▶` : 'Play again', 352, 280)
      const o = props.current.other
      s.btns = [
        { id: 'again', x: 180, y: 318, w: 280, h: 60 },
        { id: 'other', ...button(`Try ${o.name}`, 92, 398, 220, 44, TEAL, WHITE, 18) },
        { id: 'all', ...button('All games', 328, 398, 220, 44, '#cfc3a5', NAVY, 18) },
      ]
    }
    const draw = () => {
      setCtx(ctx)
      ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0)
      ctx.imageSmoothingEnabled = false
      ctx.clearRect(0, 0, W, H)
      if (clock.shake > 0) ctx.translate(Math.round((Math.random() - 0.5) * clock.shake), Math.round((Math.random() - 0.5) * clock.shake))
      if (s.g) s.g.draw()
      else { ctx.fillStyle = '#1c2540'; ctx.fillRect(0, 0, W, H) }
      fxDraw()
      if (s.st !== 'play') overlay()
    }
    const loop = (t: number) => {
      const dt = s.t0 ? Math.min(0.05, (t - s.t0) / 1000) : 0
      s.t0 = t
      setCtx(ctx)
      // the game stands still while a bonus word is written
      if (s.st !== 'spell') { clock.t += dt; clock.shake = Math.max(0, clock.shake - dt * 40); fxUpdate(dt) }
      if (s.st === 'play' && s.g) s.g.update(dt)
      if (s.st === 'play' && s.ask && clock.t >= s.ask) {
        s.ask = 0
        const w = props.current.bonus?.word()
        if (w) { s.st = 'spell'; props.current.setWord(w) }
      }
      draw()
      s.raf = requestAnimationFrame(loop)
    }
    const run = () => { if (!s.raf && !document.hidden && vis) { s.t0 = 0; s.raf = requestAnimationFrame(loop) } }
    const stop = () => { cancelAnimationFrame(s.raf); s.raf = 0 }
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); draw() }
    const pos = (e: PointerEvent): [number, number] => { const r = c.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H] }
    const down = (e: PointerEvent) => {
      e.preventDefault()
      const [x, y] = pos(e)
      if (s.st === 'menu') {
        const b = s.btns.find((r) => inRect(x, y, r))
        if (b?.id === 'down') { props.current.pick(props.current.level() - 1); SFX.click(); return }
        if (b?.id === 'up') { props.current.pick(props.current.level() + 1); SFX.click(); return }
        start(); return
      }
      if (s.st === 'over') {
        if (!s.res || clock.t - s.res.t < 0.8) return
        const b = s.btns.find((r) => inRect(x, y, r))
        if (b?.id === 'again') { if (props.current.locked?.()) props.current.onExit(); else start() }
        // Leaving the game waits for the click, so the same tap can't land on the next screen.
        else if (b) s.pending = b.id
        return
      }
      // Keep receiving moves and the release even if a drag leaves the canvas.
      if (c.setPointerCapture) try { c.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
      s.g?.tap(x, y, e.pointerType)
    }
    const click = () => {
      const p = s.pending
      s.pending = null
      if (p === 'other') props.current.onSwitch(props.current.other.id)
      else if (p === 'all') props.current.onExit()
    }
    const up = (e: PointerEvent) => { if (s.st === 'play' && s.g?.up) { const [x, y] = pos(e); s.g.up(x, y) } }
    const move = (e: PointerEvent) => { if (s.st === 'play' && s.g?.move && (e.pointerType === 'mouse' || e.buttons > 0)) { const [x, y] = pos(e); s.g.move(x, y, e.buttons > 0) } }
    const key = (e: KeyboardEvent) => {
      if (s.st === 'spell') return
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Backspace'].includes(e.key)) e.preventDefault()
      if (s.st !== 'play') {
        if (s.st === 'over' && s.res && clock.t - s.res.t < 0.8) return
        if (s.st === 'menu' && e.key === 'ArrowLeft') props.current.pick(props.current.level() - 1)
        else if (s.st === 'menu' && e.key === 'ArrowRight') props.current.pick(props.current.level() + 1)
        else if (e.key === ' ' || e.key === 'Enter') { if (s.st === 'over' && props.current.locked?.()) props.current.onExit(); else start() }
        else if (e.key === 'Escape' && s.st === 'over') props.current.onExit()
        return
      }
      s.g?.key(e.key, e.shiftKey)
    }
    // a bonus word written (or skipped): back to the game
    resume.current = () => { if (s.st === 'spell') { s.st = 'play'; s.t0 = 0 } c.focus({ preventScroll: true }) }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
    c.addEventListener('click', click)
    c.addEventListener('pointermove', move)
    c.addEventListener('keydown', key)
    const io = new IntersectionObserver((es) => { vis = es[0].isIntersecting; if (vis) run(); else stop() })
    io.observe(c)
    const vc = () => (document.hidden ? stop() : run())
    document.addEventListener('visibilitychange', vc)
    const ro = new ResizeObserver(fit)
    ro.observe(c)
    fit(); run()
    c.focus({ preventScroll: true })
    return () => {
      alive = false; stop(); io.disconnect(); ro.disconnect(); hush()
      document.removeEventListener('visibilitychange', vc)
      c.removeEventListener('pointerdown', down); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); c.removeEventListener('click', click); c.removeEventListener('pointermove', move); c.removeEventListener('keydown', key)
      s.g = null; s.st = 'menu'; clearFx()
    }
  }, [])

  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const toggleFull = () => {
    try {
      if (document.fullscreenElement) void document.exitFullscreen()
      else void box.current?.requestFullscreen?.().catch(() => {})
    } catch { /* not allowed */ }
  }

  return (
    <div className="gamewrap" ref={box}>
      <div className="gamebar">
        <button className="chip" onClick={onExit}>← Back</button>
        <b className="gtitle">{info.name}</b>
        <span className="grow" />
        <span className="gwho" title={`Playing as ${who.name}`}><Avatar id={who.avatar} size={36} /><b>{who.name}</b></span>
        <button className="chip" onClick={() => setMuted(!muted)} aria-pressed={!muted}>{muted ? '🔇 Off' : '🔊 On'}</button>
        <button className="chip" onClick={toggleFull}>{full ? 'Exit full' : 'Full screen'}</button>
      </div>
      <div className="stage"><canvas ref={cv} className="arcade" tabIndex={0} aria-label={`${info.name} game`} /></div>
      {word && bonus && <BonusWord x={word} pen={bonus.pen()} setPen={bonus.setPen} done={(right) => { bonus.done(word.w, right); setWord(null); resume.current() }} />}
    </div>
  )
}
