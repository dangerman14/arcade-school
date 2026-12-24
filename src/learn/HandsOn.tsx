import { useEffect, useRef, useState } from 'react'
import type { Frac } from '../curriculum'
import { speak } from '../games/engine'
import { LESSONS, cutReply, joinReply, joined, shadeReply, spoken, type Step } from './handson'

/** One bar cut into equal pieces, shaded from the left. With `onSet` the child shades it: tap, drag or arrow keys. */
function Bar({ of: [n, d], onSet, onEnd, group, label }: { of: Frac; onSet?: (n: number) => void; onEnd?: (n: number) => void; /** draw every `group`th cut thicker */ group?: number; label?: string }) {
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * d
    // off the left edge rubs it all out
    return x < 0 ? 0 : Math.min(d, Math.floor(x) + 1)
  }
  const live = onSet && {
    role: 'slider', tabIndex: 0, 'aria-valuemin': 0, 'aria-valuemax': d, 'aria-valuenow': n, 'aria-valuetext': `${n} of ${d} pieces shaded`,
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); onSet(at(e)) },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onSet(at(e)) },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => onEnd?.(at(e)),
    onKeyDown: (e: React.KeyboardEvent) => {
      const v = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? Math.min(d, n + 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? Math.max(0, n - 1) : null
      if (v === null) return
      e.preventDefault(); onSet(v); onEnd?.(v)
    },
  }
  return (
    <div className="fbar">
      <div className={`fpieces ${onSet ? 'live' : ''}`} {...(live || { role: 'img' })} aria-label={label ?? (onSet ? 'Bar to shade' : `Bar with ${n} of ${d} pieces shaded`)}>
        {Array.from({ length: d }, (_, i) => <i key={i} className={`${i < n ? 'f' : ''} ${group && (i + 1) % group === 0 ? 'g' : ''}`} />)}
      </div>
      {/* before anything is shaded, a bar with its own label is just for looking at: "0/2" would only confuse */}
      <b>{label ? '' : `${n}/${d}`}</b>
    </div>
  )
}

/** Shade a bar to match (or to a number of pieces), under a bar that is already shaded. */
function Shade({ top, cut, goal, done, onDone }: { top: Frac; cut: number; goal: number; done: string; onDone?: () => void }) {
  const [n, setN] = useState(0)
  const [msg, setMsg] = useState('')
  const [ok, setOk] = useState(false)
  const end = (v: number) => {
    const r = shadeReply(v, cut, goal, top)
    setMsg(r ?? done)
    if (!r) { setOk(true); onDone?.() }
  }
  return (
    <>
      <Bar of={top} />
      <Bar of={[n, cut]} onSet={ok ? undefined : setN} onEnd={end} />
      <Say msg={msg} ok={ok} idle="Tap a piece, or slide along the bar." />
    </>
  )
}

const Say = ({ msg, ok, idle = '' }: { msg: string; ok: boolean; idle?: string }) =>
  <p className={`fsay ${ok ? 'ok' : msg ? 'no' : ''}`} aria-live="polite">{msg || idle}</p>

/** Cut every piece into 2, 3 or 4, or join the pieces in 2s, 3s or 4s. */
function Recut({ step, onDone }: { step: Extract<Step, { k: 'cut' | 'join' }>; onDone: () => void }) {
  const [by, setBy] = useState(1)
  const [n, d] = step.of, cutting = step.k === 'cut'
  const reply = by === 1 ? '' : cutting ? cutReply(step.of, by, step.pieces) : joinReply(step.of, by)
  const ok = reply === null
  const after: Frac = cutting ? [n * by, d * by] : joined(step.of, by) ?? step.of
  const choose = (v: number) => {
    setBy(v)
    if (!(cutting ? cutReply(step.of, v, step.pieces) : joinReply(step.of, v))) onDone()
  }
  return (
    <>
      <Bar of={step.of} />
      {/* joining that doesn't fit: the same pieces, with a thick line where each big piece would end */}
      <Bar of={after} group={cutting ? by : ok ? undefined : by} />
      <div className="row">
        {[2, 3, 4].map((v) => <button key={v} className={`btn ${by === v ? '' : 'ghost'}`} aria-pressed={by === v} disabled={ok} onClick={() => choose(v)}>{cutting ? `Cut into ${v}` : `Join in ${v}s`}</button>)}
      </div>
      <Say msg={reply ?? step.done} ok={ok} idle={cutting ? 'How many should each piece be cut into?' : 'How many should be joined at a time?'} />
    </>
  )
}

function Ask({ step, onDone }: { step: Extract<Step, { k: 'ask' }>; onDone: () => void }) {
  const [bad, setBad] = useState<string[]>([])
  const [ok, setOk] = useState(false)
  const last = step.opts.find((o) => o.t === bad.at(-1))
  return (
    <>
      {step.bars.map((b, i) => <Bar key={i} of={b} />)}
      <div className="choices small">
        {step.opts.map((o) => (
          <button key={o.t} className={`choice ${ok && o.t === step.answer ? 'ok' : ''} ${bad.includes(o.t) ? 'bad' : ''}`} disabled={bad.includes(o.t)}
            onClick={() => { if (ok) return; if (o.t === step.answer) { setOk(true); onDone() } else setBad([...bad, o.t]) }}>{o.t}</button>
        ))}
      </div>
      <Say msg={ok ? step.done : last?.why ?? ''} ok={ok} />
    </>
  )
}

/** A hands-on lesson, one step at a time. Nothing here is marked: the practice after it is. */
export function HandsOn({ id, onDone }: { id: keyof typeof LESSONS; onDone: () => void }) {
  const steps = LESSONS[id]
  const [i, setI] = useState(0)
  const [ready, setReady] = useState(false)
  const s = steps[i], last = i === steps.length - 1
  const next = () => { if (last) onDone(); else { setI(i + 1); setReady(false) } }
  const done = () => setReady(true)
  return (
    <div className="practice hands">
      <div className="dots" role="img" aria-label={`Step ${i + 1} of ${steps.length}`}>{steps.map((_, k) => <i key={k} className={k < i ? 'f' : k === i ? 'c' : ''} />)}</div>
      <p className="fq">{s.say}</p>
      <button className="chip" onClick={() => speak(spoken(s.say))}>🔊 Read it to me</button>
      {s.k === 'guess' && (
        <>
          {s.bars.map((b, k) => <Bar key={k} of={b} label={`Bar cut into ${b[1]} pieces`} />)}
          <div className="choices small">{s.opts.map((o) => <button key={o} className="choice" onClick={next}>{o}</button>)}</div>
          <Say msg="" ok={false} idle="Just say what you think. You'll find out next." />
        </>
      )}
      {s.k === 'shade' && <Shade key={i} {...s} onDone={done} />}
      {(s.k === 'cut' || s.k === 'join') && <Recut key={i} step={s} onDone={done} />}
      {s.k === 'ask' && <Ask key={i} step={s} onDone={done} />}
      {ready && <button className="btn big" onClick={next} autoFocus>{last ? "Let's practise" : 'Next'}</button>}
      {!last && <button className="link small" onClick={onDone}>Skip to practice</button>}
    </div>
  )
}

/** Bars for one practice question, to work it out by shading. */
export function BarHelp({ of, cut }: { of: Frac; cut: number }) {
  const goal = (of[0] * cut) / of[1], box = useRef<HTMLDivElement>(null)
  // on a phone the bars open below the bottom of the screen
  useEffect(() => { box.current?.scrollIntoView({ block: 'nearest' }) }, [])
  return (
    <div className="practice hands help" ref={box}>
      <p>Shade the bottom bar until it is as long as {of[0]}/{of[1]}.</p>
      <Shade top={of} cut={cut} goal={goal} done={`${goal}/${cut} is exactly as long as ${of[0]}/${of[1]}.`} />
    </div>
  )
}
