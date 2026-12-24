import { PicView } from '../ui/PicView'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { SKILL, SKILLS, wordProblem, type Question, type Skill, type Tier, type WordProblem } from '../curriculum'
import { focusSkills } from '../engine/adaptive'
import { GridPaper, gridNumbers, gridSum, type Kind, type Mode } from '../learn/gridpaper'
import { HandsOn, BarHelp } from '../learn/HandsOn'
import { speak, ask } from '../games/engine'
import { TopBar } from './Hub'
import { GRAMMAR_SKILL } from '../english/grammar'
import { Speed } from './Speed'

export type LearnMode = 'lesson' | 'words' | 'grid' | 'english' | 'speed'

export function Learn({ p, mode, skillId, go }: { p: Progress; mode: LearnMode; skillId?: string; go: (s: Screen) => void }) {
  const [m, setM] = useState<LearnMode>(skillId && GRAMMAR_SKILL[skillId] && mode === 'lesson' ? 'english' : mode)
  const hasGrid = SKILLS.some((s) => s.written && s.year <= Math.max(p.wy, 2))
  return (
    <div className="page learn">
      <TopBar p={p} go={go} back />
      <div className="seg tabs">
        <button className={m === 'lesson' ? 'on' : ''} onClick={() => setM('lesson')}>Maths lesson</button>
        <button className={m === 'english' ? 'on' : ''} onClick={() => setM('english')}>English lesson</button>
        <button className={m === 'words' ? 'on' : ''} onClick={() => setM('words')}>Word problems</button>
        {hasGrid && <button className={m === 'grid' ? 'on' : ''} onClick={() => setM('grid')}>Grid paper</button>}
        <button className={m === 'speed' ? 'on' : ''} onClick={() => setM('speed')}>⚡ Speed round</button>
      </div>
      {m === 'lesson' && <Lesson key="maths" p={p} skillId={skillId} onGrid={() => setM('grid')} />}
      {m === 'english' && <Lesson key="english" p={p} skillId={skillId} onGrid={() => setM('grid')} english />}
      {m === 'words' && <Coach p={p} />}
      {m === 'grid' && <Grid p={p} />}
      {m === 'speed' && <Speed p={p} skillId={mode === 'speed' ? skillId : undefined} />}
    </div>
  )
}

/* ---------------- Lesson ---------------- */
const LESSON_LEN = 6

/** A short lesson on one skill: maths, or English grammar, punctuation or reading. */
function Lesson({ p, skillId, onGrid, english }: { p: Progress; skillId?: string; onGrid: () => void; english?: boolean }) {
  const LOOK = english ? GRAMMAR_SKILL : SKILL, ALL = english ? p.enSkills() : p.mathsSkills(), pin = english ? p.enPins() : p.mathsPins(), wy = english ? p.en().wy : p.wy
  const [sid, setSid] = useState(() => (skillId && LOOK[skillId] ? skillId : focusSkills(p.states, wy, 'choice', ALL, pin)[0]?.id ?? ALL.find((s) => s.year === wy)!.id))
  const skill = LOOK[sid]
  const [phase, setPhase] = useState<'teach' | 'practice' | 'done'>(() => (p.states[sid]?.seen ? 'practice' : 'teach'))
  const [n, setN] = useState(0)
  const [right, setRight] = useState(0)
  const tier = (): Tier => p.states[sid]?.tier ?? 1
  const [q, setQ] = useState<Question>(() => skill.q(tier()))
  const [picked, setPicked] = useState<string[]>([])
  const [solved, setSolved] = useState(false)
  const [bars, setBars] = useState(false) // the fraction bars for this question are open
  const others = focusSkills(p.states, wy, 'choice', ALL, pin).filter((s) => s.id !== sid)

  const restart = (id: string) => { setSid(id); setPhase(p.states[id]?.seen ? 'practice' : 'teach'); setN(0); setRight(0); setQ(LOOK[id].q(p.states[id]?.tier ?? 1)); setPicked([]); setSolved(false); setBars(false) }
  const choose = (c: string) => {
    if (solved || picked.includes(c)) return
    const first = picked.length === 0
    if (c === q.answer) {
      setSolved(true)
      if (first) setRight((r) => r + 1)
      p.answer(sid, first, tier(), 'learn')
    } else {
      if (first) p.answer(sid, false, tier(), 'learn')
      if (!first && q.bars) setBars(true) // a second miss: see it instead of reading about it
      setPicked((x) => [...x, c])
    }
  }
  const next = () => {
    if (n + 1 >= LESSON_LEN) { setPhase('done'); p.lessonDone(); return }
    setN(n + 1); setQ(skill.q(tier())); setPicked([]); setSolved(false); setBars(false)
  }

  return (
    <div className="card lesson">
      <div className="lhead">
        <div><span className="chiplabel">Year {skill.year} · {skill.strand}</span><h2>{skill.title}</h2><p className="muted">{skill.blurb}</p></div>
        {others.length > 0 && <select aria-label="Choose skill" value={sid} onChange={(e) => restart(e.target.value)}>
          <option value={sid}>{skill.title}</option>
          {others.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>}
      </div>
      {phase === 'teach' && skill.hands && <HandsOn key={sid} id={skill.hands} onDone={() => setPhase('practice')} />}
      {phase === 'teach' && !skill.hands && (
        <div className="teach">
          {skill.teach.map((t, i) => <p key={i} className="tline"><span aria-hidden="true">▸</span>{t}</p>)}
          <div className="row"><button className="btn big" onClick={() => setPhase('practice')}>Let's practise</button>
            {skill.written && <button className="btn ghost" onClick={onGrid}>Try it on grid paper</button>}</div>
        </div>
      )}
      {phase === 'practice' && (
        <div className="practice">
          <div className="dots">{Array.from({ length: LESSON_LEN }, (_, i) => <i key={i} className={i < n ? 'f' : i === n ? 'c' : ''} />)}</div>
          {q.pic ? <><PicView pic={q.pic} /><p className="askq">{q.prompt}</p></> : q.prompt.includes('\n')
            ? <><p className="bigq sent">{q.prompt.split('\n').slice(0, -1).join(' ')}</p><p className="askq">{q.prompt.split('\n').at(-1)}</p></>
            : <p className="bigq">{ask(q.prompt)}</p>}
          <div className="choices">
            {q.choices.map((c) => (
              <button key={c} className={`choice ${solved && c === q.answer ? 'ok' : ''} ${picked.includes(c) ? 'bad' : ''}`} onClick={() => choose(c)} disabled={picked.includes(c)}>{c}</button>
            ))}
          </div>
          {picked.length > 0 && !solved && <p className="hint">{q.why?.[picked.at(-1)!] ?? `Hint: ${q.hint}`}</p>}
          {picked.length > 0 && !solved && q.bars && !bars && <button className="btn ghost" onClick={() => setBars(true)}>Show me with bars</button>}
          {bars && q.bars && <BarHelp key={n} {...q.bars} />}
          {solved && q.fixed && <p className="fixed">{q.fixed}</p>}
          {solved && <div className="row"><p className="okmsg">{picked.length ? `Yes, it's ${q.answer}. ${q.hint}` : 'Correct!'}</p><button className="btn" onClick={next} autoFocus>{n + 1 >= LESSON_LEN ? 'Finish' : 'Next'}</button></div>}
          <button className="link small" onClick={() => setPhase('teach')}>Show the lesson again</button>
        </div>
      )}
      {phase === 'done' && (
        <div className="teach">
          <h3>Lesson complete!</h3>
          <p>{right} of {LESSON_LEN} right first time. {right >= 5 ? 'Brilliant. This skill will come up in your games now.' : 'Good effort. A bit more practice in the arcade will help this stick.'}</p>
          <div className="row"><button className="btn" onClick={() => restart(sid)}>Practise again</button>{others[0] && <button className="btn ghost" onClick={() => restart(others[0].id)}>Next skill: {others[0].title}</button>}</div>
        </div>
      )}
    </div>
  )
}

/* ---------------- Word-problem coach ---------------- */
const LEVELS = [
  { n: 'Guided', d: 'Every step is shown, with tips and the important numbers highlighted.' },
  { n: 'Steps', d: 'Pick the sum for each step, then work it out. Hints if you ask.' },
  { n: 'Planner', d: 'Plan the sums, then type only the final answer.' },
  { n: 'Solo', d: 'Just the final answer. "Break it down" is there if you get stuck.' },
]
const toNum = (s: string) => { const t = s.replace(/[−–]/g, '-').replace(/[^0-9.\-]/g, ''); return t ? parseFloat(t) : NaN }
const same = (a: string, b: string) => { const x = toNum(a), y = toNum(b); return !Number.isNaN(x) && Math.abs(x - y) < 1e-6 }

function highlight(text: string) {
  const parts = text.split(/(\$?\d[\d,.]*%?(?:\/\d+)?)/g)
  return parts.map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : <span key={i}>{s}</span>))
}

function Coach({ p }: { p: Progress }) {
  const support = p.word().support
  const level = 5 - support
  const [P, setP] = useState<WordProblem>(() => wordProblem(p.band))
  const [bd, setBd] = useState(false)
  const [i, setI] = useState(0) // index into flattened steps
  const [bad, setBad] = useState<string[]>([])
  const [hint, setHint] = useState(false)
  const [used, setUsed] = useState(false)
  const [val, setVal] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(false)
  const [grid, setGrid] = useState(false)
  const gp = useRef<GridPaper | null>(null)
  const inp = useRef<HTMLInputElement>(null)

  const view = bd ? 2 : level // 1 guided, 2 steps, 3 planner, 4 solo
  const flow = useMemo(() => {
    type F = { k: 'plan' | 'calc' | 'final'; s: number }
    const out: F[] = []
    P.steps.forEach((_, s) => { if (view <= 3) out.push({ k: 'plan', s }); if (view <= 2) out.push({ k: 'calc', s }) })
    if (view >= 3) out.push({ k: 'final', s: P.steps.length - 1 })
    return out
  }, [P, view])
  const finalAns = P.steps[P.steps.length - 1].answer

  const reset = () => { setP(wordProblem(p.band)); setBd(false); setI(0); setBad([]); setHint(false); setUsed(false); setVal(''); setErr(''); setDone(false); setGrid(false) }
  const advance = () => {
    setBad([]); setHint(false); setVal(''); setErr(''); setGrid(false)
    if (i + 1 >= flow.length) { setDone(true); p.wordSolved(!used); return }
    setI(i + 1)
  }
  useEffect(() => { inp.current?.focus() }, [i, bd])

  const cur = flow[i]
  const step = cur ? P.steps[cur.s] : null
  const showHint = view === 1 || hint
  // the sum to work out, set out on grid paper if it's one worth writing down
  const gs = cur?.k === 'calc' && step ? gridSum(step.expr) : null

  return (
    <div className="card coach">
      <div className="lvls">{LEVELS.map((l, k) => <span key={k} className={`lv ${level === k + 1 ? 'on' : ''}`}>{k + 1}. {l.n}</span>)}</div>
      <p className="muted small">{LEVELS[level - 1].d} Solve three in a row with no hints to move up a level.</p>
      <div className="prob">
        <p>{view === 1 ? highlight(P.text) : P.text}</p>
        <button className="chip" onClick={() => speak(P.text)}>🔊 Read it to me</button>
      </div>
      {flow.slice(0, i + (done ? 1 : 0)).map((f, k) => {
        const s = P.steps[f.s]
        // each step done says what it found out: "First: how many did Sam score? 58 + 32", then "58 + 32 = 90"
        return <div key={k} className="step done"><em>{f.k === 'plan' ? 'Plan' : f.k === 'calc' ? 'Solve' : 'Answer'}</em> {f.k === 'plan' ? <><span className="sq">{s.planPrompt}</span> {s.plan}</> : f.k === 'calc' ? `${s.expr} = ${s.answer}` : finalAns}</div>
      })}
      {!done && cur && step && (
        <div className="step">
          {cur.k === 'plan' && (
            <>
              <h4><em>Plan</em>{step.planPrompt}</h4>
              <p className="pick">Which sum works this out?</p>
              <div className="choices small">
                {[step.plan, ...step.planWrong].sort().map((o) => (
                  <button key={o} className={`choice ${bad.includes(o) ? 'bad' : ''}`} disabled={bad.includes(o)} onClick={() => { if (o === step.plan) advance(); else { setBad([...bad, o]); setUsed(true); setErr('Not that one. Read the question again.') } }}>{o}</button>
                ))}
              </div>
            </>
          )}
          {(cur.k === 'calc' || cur.k === 'final') && (
            <form className="num" onSubmit={(e) => {
              e.preventDefault()
              const target = cur.k === 'calc' ? step.answer : finalAns
              if (same(val, target)) advance()
              else { setUsed(true); setErr(val.trim() ? `${val.trim()} isn't right yet.${cur.k === 'final' && !bd ? ' Try "Break it down".' : ''}` : 'Type an answer first.') }
            }}>
              <h4><em>{cur.k === 'calc' ? 'Solve' : 'Answer'}</em>{cur.k === 'calc' ? `${step.expr} = ?` : 'What is the answer?'}</h4>
              <div className="row">
                <input ref={inp} inputMode="decimal" autoComplete="off" value={val} onChange={(e) => setVal(e.target.value)} aria-label="Your answer" /><button className="btn">Check</button>
                {gs && !grid && <button type="button" className="btn ghost" onClick={() => setGrid(true)}>✎ Grid paper</button>}
              </div>
            </form>
          )}
          {gs && grid && (
            <div className="coach-grid">
              <GridBoard key={step.expr} p={p} mode={view === 1 ? 'guided' : 'live'} gp={gp} start={() => gp.current?.set(gs.kind, gs.a, gs.b, gs.dp)} solved={() => inp.current?.focus()} />
              <button className="btn ghost small" onClick={() => setGrid(false)}>Hide grid paper</button>
            </div>
          )}
          {err && <p className="err">{err}</p>}
          {showHint && <p className="hint">{cur.k === 'plan' ? step.planHint : cur.k === 'calc' ? `Work out ${step.expr} carefully.${gs ? ' Tap "Grid paper" to set it out in columns, then type the answer here.' : ''}` : P.steps.map((s) => s.planHint).join(' ')}</p>}
          <div className="row">
            {!showHint && view <= 2 && <button className="btn ghost small" onClick={() => { setHint(true); setUsed(true) }}>Hint</button>}
            {view >= 3 && !bd && <button className="btn ghost small" onClick={() => { setBd(true); setUsed(true); setI(0); setErr('') }}>Break it down</button>}
          </div>
        </div>
      )}
      {done && (
        <div className="win">
          <b>Solved! The answer is {P.final}.</b>
          <p>{!used ? (level < 4 ? 'No hints used. Nice work!' : 'Solo with no help. You are a problem solver!') : 'You used some help, which is fine. Try the next one with fewer hints.'}</p>
          <button className="btn" onClick={reset}>Next problem</button>
        </div>
      )}
    </div>
  )
}

/* ---------------- Grid paper ---------------- */
type GK = Kind | 'dec'
const KINDS: { k: GK; label: string; skill: string; minYear?: number }[] = [
  { k: 'add', label: 'Column addition', skill: 'y2-add' },
  { k: 'sub', label: 'Column subtraction', skill: 'y2-sub' },
  { k: 'mul', label: 'Multiplication', skill: 'y5-mult' },
  { k: 'div', label: 'Short division', skill: 'y5-div', minYear: 5 },
  { k: 'dec', label: 'Decimals', skill: 'y5-dec', minYear: 5 },
]

function Grid({ p }: { p: Progress }) {
  const gp = useRef<GridPaper | null>(null)
  const [kind, setKind] = useState<GK>(p.wy >= 4 ? 'mul' : 'add')
  const [mode, setMode] = useState<Mode>('guided')
  const skillFor = (k: GK): Skill => SKILL[k === 'mul' ? (p.wy >= 5 ? 'y5-mult' : 'y4-mult') : KINDS.find((x) => x.k === k)!.skill]
  const fresh = (k = kind) => {
    const sk = skillFor(k)
    if (k === 'dec') { const add = Math.random() < 0.5; gp.current?.set(add ? 'add' : 'sub', ...gridNumbers(add ? 'add' : 'sub', add ? 4 : 5)); return }
    const t = p.states[sk.id]?.tier ?? (k === 'mul' && p.wy >= 6 ? 3 : 1)
    let gt = k === 'mul' && sk.id === 'y5-mult' ? Math.max(2, t) : t
    // once the top tier is mastered, older children also get the harder written methods
    if (t >= 3 && Math.random() < 0.5 && ((k === 'sub' && p.wy >= 5) || (k === 'mul' && p.wy >= 6))) gt = 4
    gp.current?.set(k, ...gridNumbers(k, gt))
  }
  return (
    <div className="card gridcard">
      <div className="gtools">
        <div className="seg">{KINDS.filter((x) => !x.minYear || p.wy >= x.minYear).map((x) => <button key={x.k} className={kind === x.k ? 'on' : ''} onClick={() => { setKind(x.k); fresh(x.k) }}>{x.label}</button>)}</div>
        <div className="seg">{([['guided', 'Guided'], ['live', 'Check as I go'], ['end', 'Check at the end']] as const).map(([v, l]) => <button key={v} className={mode === v ? 'on' : ''} onClick={() => { setMode(v); gp.current?.setMode(v); fresh() }}>{l}</button>)}</div>
      </div>
      <GridBoard p={p} mode={mode} gp={gp} start={() => fresh()} newSum={() => fresh()} />
    </div>
  )
}

/** The skill a sum on grid paper practises */
function gridSkill(p: Progress, g: GridPaper): Skill {
  const k: GK = g.dp ? 'dec' : g.title.includes('÷') ? 'div' : g.title.includes('×') ? 'mul' : g.title.includes('−') ? 'sub' : 'add'
  return SKILL[k === 'mul' ? (p.wy >= 5 ? 'y5-mult' : 'y4-mult') : KINDS.find((x) => x.k === k)!.skill]
}

/**
 * A sheet of grid paper with its number pad and messages: in the Grid paper tab, and under a word problem's sum.
 * `start` sets the first sum once the sheet is made; `newSum` (if given) adds a "New sum" button.
 */
function GridBoard({ p, mode, gp, start, newSum, solved }: { p: Progress; mode: Mode; gp: React.MutableRefObject<GridPaper | null>; start: () => void; newSum?: () => void; solved?: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  // on a computer (or once a box is clicked with a mouse), a number pad: drawing digits with a mouse is too hard
  const [pad, setPad] = useState(() => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches)
  const [msg, setMsg] = useState({ msg: '', read: '', done: false, ask: null as number[] | null, excuse: null as string | null })
  useEffect(() => {
    const g = new GridPaper(root.current!, {
      onMsg: (m, r, d) => setMsg({ msg: m, read: r, done: d, ask: g.ask?.opts ?? null, excuse: g.excusable()?.val ?? null }),
      onMouse: () => setPad(true),
      onDone: (fixes) => { const sk = gridSkill(p, g); p.answer(sk.id, fixes === 0, (p.states[sk.id]?.tier ?? 1) as Tier, 'grid'); solved?.() },
    }, mode)
    gp.current = g
    start()
    return () => g.destroy()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <>
      <p className="muted small">{pad ? 'Click a box, then click a number (or type it on the keyboard). On a touch screen, write the digits with your finger.' : 'Write one digit in each box with your finger or a stylus, like in your maths book. On a computer, click a box and type.'}</p>
      <div className="gwrap">
        <div className="paper"><div className="gp" ref={root} /></div>
        {pad && (
          <div className="gpad" aria-label="Number pad">
            {['7', '8', '9', '4', '5', '6', '1', '2', '3', '0', '⌫'].map((k) => (
              // pressing a key mustn't take the focus away from the picked box
              <button key={k} className={`btn${k === '0' ? ' zero' : ''}${k === '⌫' ? ' ghost' : ''}`} aria-label={k === '⌫' ? 'Delete' : k} onMouseDown={(e) => e.preventDefault()} onClick={() => gp.current?.type(k === '⌫' ? 'Backspace' : k)}>{k}</button>
            ))}
          </div>
        )}
      </div>
      <p className={`gmsg ${msg.done ? 'win' : ''}`} aria-live="polite">{msg.msg}</p>
      <p className="gread">{msg.read}</p>
      {msg.ask && (
        <div className="row gask">
          {msg.ask.map((d) => <button key={d} className="btn big" onClick={() => gp.current?.choose(d)}>{d}</button>)}
          <button className="btn ghost" onClick={() => gp.current?.choose(null)}>Write it again</button>
        </div>
      )}
      {msg.excuse !== null && !msg.ask && (
        <div className="row"><button className="btn ghost" onClick={() => { const g = gp.current, c = g?.excusable(); if (g && c) g.misread(c) }}>I didn't write {msg.excuse}</button></div>
      )}
      <div className="row">
        {mode === 'end' && !msg.done && <button className="btn" onClick={() => gp.current?.checkAll()}>Check my working</button>}
        {newSum && <button className={msg.done ? 'btn' : 'btn ghost'} onClick={newSum}>New sum</button>}
      </div>
    </>
  )
}
