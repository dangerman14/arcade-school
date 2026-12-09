import { useCallback, useEffect, useRef, useState } from 'react'
import { loadLetters, lettersReady, readLetter, type Stroke } from '../english/handwriting'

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
    const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1
    if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr) }
    const x = c.getContext('2d')!, w = r.width, h = r.height
    x.setTransform(dpr, 0, 0, dpr, 0, 0)
    x.fillStyle = '#f3ead6'; x.fillRect(0, 0, w, h)
    // school lines: the top of tall letters, a dashed middle line, the baseline, and room for tails below
    const ln = (y: number, dash: number[], col: string, lw: number) => { x.setLineDash(dash); x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(10, y); x.lineTo(w - 10, y); x.stroke() }
    ln(h * 0.14, [], '#9fb3d1', 1.5); ln(h * 0.42, [8, 7], '#9fb3d1', 1.5); ln(h * 0.7, [], '#5c7bad', 2.5); ln(h * 0.92, [3, 6], '#c4cfe0', 1.5)
    x.setLineDash([])
    x.strokeStyle = '#141b2d'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'
    for (const s of st.current.strokes) {
      x.beginPath(); s.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)))
      if (s.length === 1) x.lineTo(s[0][0] + 0.1, s[0][1])
      x.stroke()
    }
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
    const evs = (e.nativeEvent as PointerEvent).getCoalescedEvents?.() ?? []
    if (evs.length) { const r = cv.current!.getBoundingClientRect(); for (const v of evs) s.push([v.clientX - r.left, v.clientY - r.top]) } else s.push(at(e))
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
