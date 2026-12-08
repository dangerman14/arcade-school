import { useEffect, useRef, useState } from 'react'
import {
  W, H, NAVY, SUN, WHITE, CREAM2, PANEL, INK, setCtx, X, clock, spr, TO, TP, star, fxUpdate, fxDraw, clearFx, loadArt, audio, SFX, hush,
  type Game, type GameCtx, type GameInfo, type GameResult,
} from '../games/engine'

interface Props {
  info: GameInfo
  makeCtx: (end: (r: GameResult) => void) => GameCtx
  onResult: (r: GameResult) => void
  onExit: () => void
  muted: boolean
  setMuted: (m: boolean) => void
  serpent: string[]
}

type St = 'menu' | 'play' | 'over'

export function GameHost({ info, makeCtx, onResult, onExit, muted, setMuted, serpent }: Props) {
  const cv = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const S = useRef<{ st: St; g: Game | null; res: (GameResult & { t: number }) | null; raf: number; t0: number }>({ st: 'menu', g: null, res: null, raf: 0, t0: 0 })
  const [full, setFull] = useState(false)
  const props = useRef({ makeCtx, onResult, info, serpent })
  props.current = { makeCtx, onResult, info, serpent }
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
      s.g = g; s.res = null; s.st = 'play'
      g.init(props.current.makeCtx((r) => {
        if (s.st !== 'play' || s.g !== g) return
        s.st = 'over'; s.res = { ...r, t: clock.t }
        props.current.onResult(r)
      }))
      SFX.whoosh()
      c.focus({ preventScroll: true })
    }
    const overlay = () => {
      X.fillStyle = 'rgba(10,14,26,.6)'; X.fillRect(0, 0, W, H)
      X.fillStyle = WHITE; X.fillRect(86, 56, 468, 368); X.fillStyle = NAVY; X.fillRect(90, 60, 460, 360); X.fillStyle = PANEL; X.fillRect(90, 60, 460, 6)
      const info = props.current.info
      if (s.st === 'menu') {
        if (info.hero === 'serpent') {
          const cols = props.current.serpent
          for (let i = 0; i < 7; i++) { const x = 240 + i * 24, y = 150 + Math.sin(clock.t * 4 - i * 0.7) * 14; X.fillStyle = NAVY; X.fillRect(x - 12, y - 12, 26, 26); X.fillStyle = cols[i % cols.length]; X.fillRect(x - 10, y - 10, 22, 22) }
        } else spr(info.hero, 320, 150 + Math.sin(clock.t * 3) * 6, info.hero === 'vault_door' ? 110 : 120)
        TO(info.name, 320, 240, 42, SUN)
        info.how.forEach((l, i) => TP(l, 320, 284 + i * 26, 19, CREAM2))
      } else if (s.res) {
        const r = s.res
        TO(r.title, 320, 112, 38, SUN)
        for (let i = 0; i < 3; i++) { const p = Math.min(1, Math.max(0, (clock.t - r.t) * 3 - i * 0.6)); star(250 + i * 70, 180 - (i === 1 ? 12 : 0), 34 * (0.5 + 0.5 * p), i < r.stars && p >= 1) }
        r.lines.forEach((l, i) => TP(l, 320, 252 + i * 28, 19, CREAM2))
      }
      const k = 1 + Math.sin(clock.t * 5) * 0.04
      X.save(); X.translate(320, 370); X.scale(k, k)
      X.fillStyle = INK; X.fillRect(-104, -34, 208, 64); X.fillStyle = '#9a5a1c'; X.fillRect(-100, -26, 200, 52); X.fillStyle = SUN; X.fillRect(-100, -30, 200, 50)
      TP(s.st === 'menu' ? 'Tap to play' : 'Play again', 0, -4, 24, NAVY)
      X.restore()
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
      s.t0 = t; clock.t += dt; clock.shake = Math.max(0, clock.shake - dt * 40)
      setCtx(ctx)
      if (s.st === 'play' && s.g) s.g.update(dt)
      fxUpdate(dt)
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
      if (s.st !== 'play') { if (s.st === 'over' && s.res && clock.t - s.res.t < 0.8) return; start(); return }
      // Keep receiving moves and the release even if a drag leaves the canvas.
      if (c.setPointerCapture) try { c.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
      s.g?.tap(x, y)
    }
    const up = (e: PointerEvent) => { if (s.st === 'play' && s.g?.up) { const [x, y] = pos(e); s.g.up(x, y) } }
    const move = (e: PointerEvent) => { if (s.st === 'play' && s.g?.move && (e.pointerType === 'mouse' || e.buttons > 0)) { const [x, y] = pos(e); s.g.move(x, y, e.buttons > 0) } }
    const key = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Enter', 'Backspace'].includes(e.key)) e.preventDefault()
      if (s.st !== 'play') { if (e.key === ' ' || e.key === 'Enter') start(); return }
      s.g?.key(e.key, e.shiftKey)
    }
    c.addEventListener('pointerdown', down)
    c.addEventListener('pointerup', up)
    c.addEventListener('pointercancel', up)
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
      c.removeEventListener('pointerdown', down); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up); c.removeEventListener('pointermove', move); c.removeEventListener('keydown', key)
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
        <button className="chip" onClick={() => setMuted(!muted)} aria-pressed={!muted}>{muted ? '🔇 Off' : '🔊 On'}</button>
        <button className="chip" onClick={toggleFull}>{full ? 'Exit full' : 'Full screen'}</button>
      </div>
      <div className="stage"><canvas ref={cv} className="arcade" tabIndex={0} aria-label={`${info.name} game`} /></div>
    </div>
  )
}
