import { PicView } from '../ui/PicView'
import { useEffect, useRef, useState } from 'react'
import type { Progress } from '../lib/progress'
import { SPEED_COINS } from '../lib/progress'
import { SKILL, type Question, type Skill, type Tier } from '../curriculum'
import { focusSkills, slowSkills } from '../engine/adaptive'
import { GRAMMAR_SKILL } from '../english/grammar'
import { ask } from '../games/engine'

/** Questions in one speed round */
export const SPEED_LEN = 10

const look = (id: string): Skill | undefined => SKILL[id] ?? GRAMMAR_SKILL[id]
export const clockText = (ms: number) => `${(ms / 1000).toFixed(1)} s`

/**
 * The skills worth a speed round: those the child often runs out of time on in the games (maths and English),
 * then, so there is always something, this year's maths skills.
 */
export function speedSkills(p: Progress): { skill: Skill; slow: boolean }[] {
  const slow = [...slowSkills(p.states, p.mathsSkills()), ...slowSkills(p.states, p.enSkills())]
  const warm = focusSkills(p.states, p.wy, 'choice', p.mathsSkills(), p.mathsPins()).filter((s) => !slow.includes(s))
  return [...slow.map((skill) => ({ skill, slow: true })), ...warm.slice(0, Math.max(1, 4 - slow.length)).map((skill) => ({ skill, slow: false }))]
}

/**
 * A speed round: 10 quick questions on one skill against a stopwatch, to beat your own best time. No time limit and
 * nothing lost: a wrong pick just shows and you pick again. The first pick counts for the skill as in a lesson.
 */
export function Speed({ p, skillId }: { p: Progress; skillId?: string }) {
  const list = speedSkills(p)
  const [sid, setSid] = useState<string | null>(skillId && look(skillId) ? skillId : null)
  if (!sid) {
    return (
      <div className="card lesson speed">
        <h2>Speed round</h2>
        <p className="muted">Ten quick questions against the clock. There's no time limit and nothing to lose: just try to beat your best time. Getting faster at a skill makes the timed games easier.</p>
        <div className="speed-list">
          {list.map(({ skill, slow }) => {
            const best = p.speed().best[skill.id]
            return (
              <button key={skill.id} className="speed-pick" onClick={() => setSid(skill.id)}>
                <span className="chiplabel">{slow ? '⚡ Often runs out of time' : `Year ${skill.year}`}</span>
                <b>{skill.title}</b>
                <span className="muted small">{best ? `Best: ${clockText(best)}` : 'No best time yet'}</span>
              </button>
            )
          })}
        </div>
      </div>
    )
  }
  return <Round key={sid} p={p} skill={look(sid)!} onBack={() => setSid(null)} />
}

function Round({ p, skill, onBack }: { p: Progress; skill: Skill; onBack: () => void }) {
  const tier = (): Tier => p.states[skill.id]?.tier ?? 1
  const [phase, setPhase] = useState<'ready' | 'go' | 'done'>('ready')
  const [n, setN] = useState(0)
  const [q, setQ] = useState<Question>(() => skill.q(tier()))
  const [bad, setBad] = useState<string[]>([])
  const [ok, setOk] = useState(false)
  const [first, setFirst] = useState(0)
  const [ms, setMs] = useState(0)
  const [was, setWas] = useState<number | undefined>(undefined)
  const t0 = useRef(0), seen = useRef(new Set<string>())

  // the stopwatch
  useEffect(() => {
    if (phase !== 'go') return
    let raf = 0
    const tick = () => { setMs(performance.now() - t0.current); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [phase])

  /** A new question, not one already asked this round where the skill has enough */
  const fresh = () => {
    let x = skill.q(tier())
    // a picture question's words repeat, so the answer counts too
    const key = (y: typeof x) => `${y.prompt}=${y.answer}`
    for (let i = 0; i < 8 && seen.current.has(key(x)); i++) x = skill.q(tier())
    seen.current.add(key(x))
    return x
  }
  const start = () => { seen.current = new Set(); setQ(fresh()); setN(0); setFirst(0); setBad([]); setOk(false); setMs(0); t0.current = performance.now(); setPhase('go') }
  const pick = (c: string) => {
    if (phase !== 'go' || ok || bad.includes(c)) return
    const firstTry = bad.length === 0
    if (c !== q.answer) { if (firstTry) p.answer(skill.id, false, tier(), 'speed'); setBad((b) => [...b, c]); return }
    p.answer(skill.id, firstTry, tier(), 'speed')
    if (firstTry) setFirst((f) => f + 1)
    setOk(true)
    if (n + 1 >= SPEED_LEN) {
      const total = performance.now() - t0.current
      setMs(total); setWas(p.speedDone(skill.id, total)); setPhase('done')
      return
    }
    setTimeout(() => { setQ(fresh()); setN((k) => k + 1); setBad([]); setOk(false) }, 250)
  }
  // number keys pick an answer
  const pickRef = useRef(pick); pickRef.current = pick
  useEffect(() => {
    const f = (e: KeyboardEvent) => { const k = +e.key; if (k >= 1 && k <= q.choices.length) pickRef.current(q.choices[k - 1]) }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [q])

  const best = p.speed().best[skill.id]
  return (
    <div className="card lesson speed">
      <div className="lhead">
        <div><span className="chiplabel">Speed round · Year {skill.year}</span><h2>{skill.title}</h2></div>
        <button className="btn small ghost" onClick={onBack}>Choose another skill</button>
      </div>
      {phase === 'ready' && (
        <div className="teach">
          <p>{SPEED_LEN} questions. The clock starts when you press Go and stops after the last one. Wrong answers don't stop you: just pick again.</p>
          <p className="speed-best">{best ? <>Your best: <b>{clockText(best)}</b></> : 'No best time yet. Set one!'}</p>
          <div className="row"><button className="btn big" onClick={start} autoFocus>Go!</button></div>
        </div>
      )}
      {phase === 'go' && (
        <div className="practice">
          <div className="speed-top">
            <div className="dots">{Array.from({ length: SPEED_LEN }, (_, i) => <i key={i} className={i < n || (i === n && ok) ? 'f' : i === n ? 'c' : ''} />)}</div>
            <span className={`speed-clock ${best && ms > best ? 'over' : ''}`}>{clockText(ms)}</span>
          </div>
          {q.pic ? <><PicView pic={q.pic} /><p className="askq">{q.prompt}</p></> : q.prompt.includes('\n')
            ? <><p className="bigq sent">{q.prompt.split('\n').slice(0, -1).join(' ')}</p><p className="askq">{q.prompt.split('\n').at(-1)}</p></>
            : <p className="bigq">{ask(q.prompt)}</p>}
          <div className="choices">
            {q.choices.map((c, i) => (
              <button key={c} className={`choice ${ok && c === q.answer ? 'ok' : ''} ${bad.includes(c) ? 'bad' : ''}`} onClick={() => pick(c)} disabled={bad.includes(c)}><small className="key">{i + 1}</small>{c}</button>
            ))}
          </div>
          {bad.length > 0 && !ok && <p className="hint">Hint: {q.hint}</p>}
        </div>
      )}
      {phase === 'done' && (
        <div className="teach">
          <h3>{was === undefined ? 'First time set!' : ms < was ? 'New best time! 🎉' : 'Done!'}</h3>
          <p className="speed-best"><b>{clockText(ms)}</b> for {SPEED_LEN} questions ({clockText(ms / SPEED_LEN)} each){was !== undefined && <> · best before: {clockText(was)}</>}</p>
          <p>{first} of {SPEED_LEN} right first time. +{SPEED_COINS + (was !== undefined && ms < was ? SPEED_COINS : 0)} coins.</p>
          {was !== undefined && ms >= was && <p className="muted">So close. Speed comes with practice: try again and see if you can beat it.</p>}
          <div className="row"><button className="btn" onClick={start} autoFocus>Go again</button><button className="btn ghost" onClick={onBack}>Choose another skill</button></div>
        </div>
      )}
    </div>
  )
}
