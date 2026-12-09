import { useCallback, useEffect, useRef, useState } from 'react'
import { loadLetters, lettersReady, readLetter, type Stroke } from '../english/handwriting'
import { readWord, type Part } from '../english/wordWriting'

/** Where the school lines sit, as parts of the pad's height: top of tall letters, dashed middle line, baseline, tails */
const TOP = 0.14, MID = 0.42, BASE = 0.7, TAIL = 0.92
function paper(x: CanvasRenderingContext2D, w: number, h: number) {
  x.fillStyle = '#f3ead6'; x.fillRect(0, 0, w, h)
  const ln = (y: number, dash: number[], col: string, lw: number) => { x.setLineDash(dash); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(10, y); x.lineTo(w - 10, y); x.stroke() }
  ln(h * TOP, [], '#9fb3d1', 1.5); ln(h * MID, [8, 7], '#9fb3d1', 1.5); ln(h * BASE, [], '#5c7bad', 2.5); ln(h * TAIL, [3, 6], '#c4cfe0', 1.5)
  x.setLineDash([])
}
function ink(x: CanvasRenderingContext2D, strokes: Stroke[], lw: number) {
  x.strokeStyle = '#141b2d'; x.lineWidth = lw; x.lineCap = x.lineJoin = 'round'
  for (const s of strokes) {
    x.beginPath(); s.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)))
    if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1])
    x.stroke()
  }
}
/** Pointer position in the canvas, with any in-between points the browser collected */
function points(c: HTMLCanvasElement, e: React.PointerEvent): [number, number][] {
  const r = c.getBoundingClientRect(), evs = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? []
  return (evs.length ? evs : [e]).map((v) => [v.clientX - r.left, v.clientY - r.top])
}
/** Size the canvas for the screen's pixel density; returns its size in CSS pixels */
function fit(c: HTMLCanvasElement) {
  const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr) }
  const x = c.getContext('2d')!
  x.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { x, w: r.width, h: r.height }
}

/** How long the pen must rest before the letter is read: long enough to dot an i or cross a t */
export const PAUSE_MS = 750

/**
 * A pad on school handwriting lines for writing one letter at a time. Once the pen rests, the letter is read and
 * handed on, and the pad clears for the next one.
 */
export function WritePad({ expect, full, onLetter }: { expect?: string; full: boolean; onLetter: (ch: string) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef<{ strokes: Stroke[]; cur: Stroke | null; timer: ReturnType<typeof setTimeout> | undefined }>({ strokes: [], cur: null, timer: undefined })
  const want = useRef(expect)
  want.current = expect
  const [ready, setReady] = useState(lettersReady())
  const [note, setNote] = useState('')
  useEffect(() => { if (!ready) void loadLetters().then((m) => setReady(!!m)) }, [ready])

  const draw = useCallback(() => {
    const c = cv.current
    if (!c) return
    const { x, w, h } = fit(c)
    paper(x, w, h)
    ink(x, st.current.strokes, 7)
  }, [])
  useEffect(() => {
    draw()
    const f = () => draw()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [draw])

  const clear = useCallback(() => { clearTimeout(st.current.timer); st.current.strokes = []; st.current.cur = null; draw() }, [draw])
  const read = useCallback(() => {
    const s = st.current, h = cv.current?.getBoundingClientRect().height ?? 260
    const r = readLetter(s.strokes, want.current, h * 0.06)
    s.strokes = []; draw()
    if (!r) { setNote('Too small to read: write it bigger, between the lines.'); return }
    setNote('')
    onLetter(r.ch)
  }, [draw, onLetter])
  useEffect(() => () => clearTimeout(st.current.timer), [])

  const at = (e: React.PointerEvent): [number, number] => { const r = cv.current!.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  const down = (e: React.PointerEvent) => {
    if (!ready || full) return
    e.preventDefault(); cv.current!.setPointerCapture(e.pointerId)
    clearTimeout(st.current.timer)
    const s: Stroke = [at(e)]
    st.current.cur = s; st.current.strokes.push(s); draw()
  }
  const move = (e: React.PointerEvent) => {
    const s = st.current.cur
    if (!s) return
    s.push(...points(cv.current!, e))
    draw()
  }
  const up = () => {
    if (!st.current.cur) return
    st.current.cur = null
    st.current.timer = setTimeout(read, PAUSE_MS)
  }

  return (
    <div className="sp-pad">
      <canvas ref={cv} className="sp-pad-c" aria-label="Write one letter here" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {ready && <button className="sp-pad-x" onClick={clear} aria-label="clear the pad">✕</button>}
      <p className="sp-pad-note">{!ready ? 'Getting the letter reader ready…' : full ? 'All the letters are written. Check, or rub out to change one.' : note || 'Write one letter. It moves up when you stop.'}</p>
    </div>
  )
}

/** Colours for the line under each letter found, so a child can see how the writing was split */
const UNDER = ['#e2884a', '#3aa39a', '#7c6bd6', '#d0567a']

/**
 * A wide pad on school lines for writing a whole word. Each time the pen rests, the word is split into letters and
 * read, and the letters go up into the boxes; a coloured line under each letter shows how it was split.
 */
export function WordPad({ word, onRead }: { word: string; onRead: (text: string) => void }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const st = useRef<{ strokes: Stroke[]; cur: Stroke | null; parts: Part[]; timer: ReturnType<typeof setTimeout> | undefined }>({ strokes: [], cur: null, parts: [], timer: undefined })
  const [ready, setReady] = useState(lettersReady())
  const [any, setAny] = useState(false)
  useEffect(() => { if (!ready) void loadLetters().then((m) => setReady(!!m)) }, [ready])

  const draw = useCallback(() => {
    const c = cv.current
    if (!c) return
    const { x, w, h } = fit(c)
    paper(x, w, h)
    st.current.parts.forEach((p, k) => {
      x.fillStyle = UNDER[k % UNDER.length]
      x.fillRect(p.x0 - 3, h * TAIL + 4, p.x1 - p.x0 + 6, 4)
    })
    ink(x, st.current.strokes, Math.max(4, h * 0.035))
  }, [])
  useEffect(() => {
    draw()
    const f = () => draw()
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [draw])

  const read = useCallback(() => {
    const s = st.current, h = cv.current?.getBoundingClientRect().height ?? 200
    const r = readWord(s.strokes, word, { xh: (BASE - MID) * h, mid: MID * h, base: BASE * h })
    s.parts = r.parts; draw()
    onRead(r.text)
  }, [draw, onRead, word])
  const after = () => { clearTimeout(st.current.timer); st.current.timer = setTimeout(read, 500) }
  const undo = () => { st.current.strokes.pop(); setAny(st.current.strokes.length > 0); if (st.current.strokes.length) after(); else { st.current.parts = []; draw(); onRead('') } }
  const clear = () => { clearTimeout(st.current.timer); st.current.strokes = []; st.current.parts = []; setAny(false); draw(); onRead('') }
  useEffect(() => () => clearTimeout(st.current.timer), [])

  const down = (e: React.PointerEvent) => {
    if (!ready) return
    e.preventDefault(); cv.current!.setPointerCapture(e.pointerId)
    clearTimeout(st.current.timer)
    const s: Stroke = points(cv.current!, e).slice(-1)
    st.current.cur = s; st.current.strokes.push(s); setAny(true); draw()
  }
  const move = (e: React.PointerEvent) => { const s = st.current.cur; if (!s) return; s.push(...points(cv.current!, e)); draw() }
  const up = () => { if (!st.current.cur) return; st.current.cur = null; after() }

  return (
    <div className="sp-pad wide">
      <canvas ref={cv} className="sp-pad-c" aria-label="Write the word here" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      {ready && any && <div className="sp-pad-tools"><button onClick={undo} aria-label="undo the last stroke">↶</button><button onClick={clear} aria-label="clear the pad">✕</button></div>}
      <p className="sp-pad-note">{!ready ? 'Getting the letter reader ready…' : 'Write the whole word on the line. Leave a little gap between letters.'}</p>
    </div>
  )
}
