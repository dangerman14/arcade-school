import { useEffect, useState } from 'react'
import { sha256, today, type Family, type Store, type Child, type Goal, type Attempt, type AnyState } from '../lib/store'
import { SKILL, SKILLS } from '../curriculum'
import type { Skill } from '../curriculum/types'
import { yearProgress, rightRate, MATHS_KEY, newMathsPrefs, markedKnown, unmarkKnown, type SkillState, type WordState, type MathsPrefs, type SkillSetting } from '../engine/adaptive'
import { GOAL_METRICS, levelOf, type GoalMetric } from '../engine/rewards'
import { ChildForm } from './ChildForm'
import { PLAN_KEY, stepDone, TARGET, FOCUS_SPELL, type PlanState } from '../engine/plan'
import { Avatar } from '../ui/Px'
import { SPELL_KEY, newSpell, setStar, summary, currentList, passList, setOwn, MASTERED, type SpellState } from '../english/spelling'
import { WORD, WORDS, PATTERN, SPELL_TOP, OWN_MAX, parseOwn, usesWord, setOwnWords } from '../english/words'
import { GRAMMAR, EN_KEY, EN_TOP, newEn, type EnState } from '../english/grammar'
import { READ_KEY, newRead, readingList, TOPICS, KIND_NAME, PASSAGES, PASSAGE, type ReadState } from '../english/passages'
import { TYPICAL_WCPM } from '../english/readAloud'
import { readReport, type SkillRow } from '../english/readReport'
import { TOPICS as NAPLAN, TOPIC, TEST_NAME, topicSkill, topicWhy, type Test } from '../engine/naplan'

interface Props { fam: Family; store: Store; onBack: () => void; onChanged: () => Promise<void>; onSignOut: () => void; initialTab?: string }

export function Parent({ fam, store, onBack, onChanged, onSignOut, initialTab }: Props) {
  const [ok, setOk] = useState(!fam.parent.pin_hash)
  const [pin, setPin] = useState('')
  const [bad, setBad] = useState(false)
  const [tab, setTab] = useState(initialTab ?? 'progress')
  const [pick, setCid] = useState(fam.children[0]?.id)
  // the child whose progress shows; the first one if that child was removed
  const cid = fam.children.find((c) => c.id === pick)?.id ?? fam.children[0]?.id

  if (!ok) {
    return (
      <div className="page narrow">
        <button className="chip" onClick={onBack}>← Back</button>
        <form className="card center-text" onSubmit={async (e) => { e.preventDefault(); if ((await sha256(pin)) === fam.parent.pin_hash) setOk(true); else { setBad(true); setPin('') } }}>
          <h2>Parent area</h2>
          <p className="muted">Enter your 4-digit PIN.</p>
          <input className="pin" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setBad(false) }} autoFocus aria-label="PIN" />
          {bad && <p className="err">That PIN isn't right.</p>}
          <button className="btn" disabled={pin.length !== 4}>Open</button>
        </form>
      </div>
    )
  }

  return (
    <div className="page parent">
      <header className="row between">
        <button className="chip" onClick={onBack}>← Back to the kids</button>
        <h1 className="title">Parent area</h1>
        <span />
      </header>
      <ParentBar fam={fam} store={store} tab={tab} setTab={setTab} cid={cid} setCid={setCid} onBack={onBack} />
      {tab === 'progress' && <Reports fam={fam} store={store} cid={cid} />}
      {tab === 'children' && <Children fam={fam} store={store} onChanged={onChanged} />}
      {tab === 'goals' && <Goals fam={fam} store={store} onChanged={onChanged} />}
      {tab === 'account' && <Account fam={fam} store={store} onChanged={onChanged} onSignOut={onSignOut} />}
    </div>
  )
}

const TABS = [['progress', 'Progress'], ['children', 'Children'], ['goals', 'Goals'], ['account', 'Account']]

/** Stays at the top while scrolling: the family account, the tabs, and on Progress, whose report it is. */
function ParentBar({ fam, store, tab, setTab, cid, setCid, onBack }: {
  fam: Family; store: Store; tab: string; setTab: (t: string) => void; cid?: string; setCid: (id: string) => void; onBack: () => void
}) {
  const [email, setEmail] = useState('')
  const [stuck, setStuck] = useState(false)
  useEffect(() => { if (store.mode === 'cloud') void store.user().then((u) => setEmail(u?.email ?? '')).catch(() => {}) }, [store])
  useEffect(() => {
    const on = () => setStuck(window.scrollY > 90)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <nav className={`pbar ${stuck ? 'stuck' : ''}`} aria-label="Parent area">
      <div className="pbar-top">
        {stuck && <button className="chip small" onClick={onBack} title="Back to the kids">←</button>}
        <span className="pbar-acct" title={store.mode === 'cloud' ? 'The family account this device is signed in to' : 'Progress is saved in this browser only'}>
          {store.mode === 'cloud' ? <>👪 Family account: <b>{email || '…'}</b></> : <>👪 <b>Device-only family</b> <span className="muted">(not synced)</span></>}
        </span>
      </div>
      <div className="pbar-row">
        <div className="seg tabs">
          {TABS.map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{l}</button>)}
        </div>
        {tab === 'progress' && fam.children.length > 0 && (
          <div className="seg pbar-kids" role="group" aria-label="Child">
            {fam.children.map((x) => (
              <button key={x.id} className={x.id === cid ? 'on' : ''} aria-pressed={x.id === cid} onClick={() => setCid(x.id)}>
                <Avatar id={x.avatar} size={26} /> {x.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </nav>
  )
}

/* ---------------- Progress reports ---------------- */
function Reports({ fam, store, cid }: { fam: Family; store: Store; cid?: string }) {
  const [att, setAtt] = useState<(Attempt & { created_at: string })[] | null>(null)
  const c = fam.children.find((x) => x.id === cid)
  useEffect(() => { setAtt(null); if (cid) void store.recentAttempts(cid, 14).then(setAtt).catch(() => setAtt([])) }, [cid, store])
  if (!c) return <p className="card muted">Add a child in the Children tab to see progress here.</p>
  const st = (fam.states[c.id] ?? {}) as Record<string, SkillState | WordState>
  const skills = Object.fromEntries(Object.entries(st).filter(([k]) => !k.startsWith('words-'))) as Record<string, SkillState>
  const struggling = SKILLS.filter((s) => skills[s.id] && skills[s.id].seen >= 4 && skills[s.id].m < 0.4)
  const learning = SKILLS.filter((s) => skills[s.id] && !skills[s.id].mastered && skills[s.id].seen > 0 && !struggling.includes(s))
  const mastered = SKILLS.filter((s) => skills[s.id]?.mastered)
  const days: { day: string; n: number; ok: number; slow: number; mins: Set<string> }[] = []
  for (let i = 6; i >= 0; i--) { const d = new Date(Date.now() - i * 86_400_000); days.push({ day: d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }), n: 0, ok: 0, slow: 0, mins: new Set() }) }
  const keyOf = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / 86_400_000)
  for (const a of att ?? []) { const k = 6 - keyOf(a.created_at); if (k >= 0 && k < 7) { days[k].n++; if (a.correct) days[k].ok++; if (a.slow) days[k].slow++; days[k].mins.add(a.created_at.slice(0, 16)) } }
  const words = Object.entries(st).filter(([k]) => k.startsWith('words-')).map(([k, v]) => ({ band: k.slice(7), ...(v as WordState) }))
  const lvl = levelOf(c.xp)
  const hidden = ((fam.states[c.id]?.[MATHS_KEY] as MathsPrefs | undefined) ?? newMathsPrefs()).set, yp = yearProgress(skills, c.working_year, SKILLS.filter((s) => hidden[s.id] !== 'hide'))

  return (
    <div className="reports">
      <div className="card prow">
        <Avatar id={c.avatar} size={64} />
        <div className="statrow">
          <div><b>Year {c.working_year}</b><span>working level (school Year {c.year_level})</span></div>
          <div><b>{yp.mastered}/{yp.total}</b><span>Year {c.working_year} skills mastered</span></div>
          <div><b>{c.stats.questions ? Math.round(((c.stats.correct ?? 0) / c.stats.questions) * 100) : 0}%</b><span>answers right, all time{c.stats.slow ? ` (${Math.round((c.stats.slow / c.stats.questions!) * 100)}% ran out of time)` : ''}</span></div>
          <div><b>{c.streak}</b><span>day streak (best {c.best_streak})</span></div>
          <div><b>Lv {lvl.level}</b><span>{c.coins} coins</span></div>
        </div>
      </div>
      <NaplanFocus key={'f' + c.id} child={c} fam={fam} store={store} />
      <div className="cols">
        <div className="card">
          <h3>Last 7 days</h3>
          {att === null ? <p className="muted">Loading…</p> : (
            <table className="tbl">
              <thead><tr><th>Day</th><th>Answers</th><th>Right</th><th>Out of time</th><th>Active minutes</th></tr></thead>
              <tbody>{days.map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.n}</td><td>{d.n ? `${Math.round((d.ok / d.n) * 100)}%` : '–'}</td><td>{d.slow ? `${Math.round((d.slow / d.n) * 100)}%` : '–'}</td><td>{d.mins.size || '–'}</td></tr>)}</tbody>
            </table>
          )}
          <p className="muted small">Out of time: questions in a timed game (Banner Brawl, Sky Hopper, Star Blaster) that weren't answered before the time ran out. The rest of the answers that weren't right were wrong. Active minutes counts the minutes in which at least one question was answered.</p>
        </div>
        <div className="card">
          <h3>Word problems</h3>
          {words.length === 0 ? <p className="muted">None yet. They come up in Learn, at the end of Star Blaster and at the Sky Hopper summit.</p>
            : words.map((w) => <p key={w.band}><b>Reading band {w.band}:</b> {w.solved} solved, coach at level {5 - w.support} of 4 ({['Guided', 'Steps', 'Planner', 'Solo'][4 - w.support]}).</p>)}
          <h3>Needs a hand</h3>
          {struggling.length === 0 ? <p className="muted">Nothing stuck right now.</p> : <ul>{struggling.map((s) => <li key={s.id}><b>{s.title}</b> (Year {s.year}): {rightRate(skills[s.id].correct, skills[s.id].seen, skills[s.id].slow)} over {skills[s.id].seen} questions. {s.teach[0]}</li>)}</ul>}
        </div>
      </div>
      <div className="cols">
        <div className="card"><h3>Learning now</h3>{learning.length ? <ul>{learning.map((s) => <li key={s.id}>{s.title} <span className="muted small">Y{s.year} · stage {skills[s.id].tier} of 3 · {Math.round(skills[s.id].m * 100)}%</span></li>)}</ul> : <p className="muted">Nothing started yet.</p>}</div>
        <div className="card"><h3>Mastered</h3>{mastered.length ? <ul>{mastered.map((s) => <li key={s.id}>{s.title} <span className="muted small">Y{s.year}</span></li>)}</ul> : <p className="muted">None yet. A skill is mastered after reaching the hardest stage with high accuracy. It then comes back for spaced review.</p>}</div>
      </div>
      <MathsReport key={'m' + c.id} child={c} fam={fam} store={store} />
      <GrammarReport key={'g' + c.id} child={c} fam={fam} store={store} />
      <ReadingReport key={'r' + c.id} child={c} fam={fam} />
      <SpellReport key={c.id} child={c} fam={fam} store={store} />
    </div>
  )
}

/** A NAPLAN topic a parent picks for a child, in Today's plan every day. */
function NaplanFocus({ child, fam, store }: { child: Child; fam: Family; store: Store }) {
  const [msg, setMsg] = useState('')
  const [, bump] = useState(0)
  const all = (fam.states[child.id] ??= {}), st = all as Record<string, SkillState>
  const mset = ((all[MATHS_KEY] as MathsPrefs | undefined) ?? newMathsPrefs()).set
  const en = (all[EN_KEY] as EnState | undefined) ?? newEn(child.year_level), eset = en.set ?? {}
  const maths = SKILLS.filter((s) => mset[s.id] !== 'hide'), eng = GRAMMAR.filter((s) => eset[s.id] !== 'hide')
  const pins = (set: Record<string, SkillSetting>) => Object.keys(set).filter((k) => set[k] === 'focus')
  const next = (id: string) => {
    const t = TOPIC[id]
    if (t.step === 'read' || t.step === 'word' || t.step === 'spell') return t.step
    return t.step === 'maths' ? topicSkill(st, child.working_year, maths, t, pins(mset)) : topicSkill(st, en.wy, eng, t, pins(eset))
  }
  const focus = child.settings.focus && TOPIC[child.settings.focus] ? child.settings.focus : ''
  const now = focus ? next(focus) : undefined
  const set = (id: string) => {
    child.settings = { ...child.settings, focus: id || undefined }
    void store.updateChild(child.id, { settings: child.settings })
    // a plan not started yet is made again with the new focus; one already started keeps going until tomorrow
    const plan = all[PLAN_KEY] as PlanState | undefined
    if (plan?.day === today() && plan.steps.every((s) => s.n === 0)) {
      const fresh: PlanState = { kind: 'plan', day: '', steps: [] }
      all[PLAN_KEY] = fresh; void store.saveStates(child.id, { [PLAN_KEY]: fresh })
      setMsg("Today's plan is updated.")
    } else setMsg(plan?.day === today() ? `${child.name} has started today's plan, so this starts tomorrow.` : '')
    bump((n) => n + 1)
  }
  const tests: Test[] = ['numeracy', 'reading', 'conventions']
  return (
    <div className="card">
      <h3>NAPLAN focus</h3>
      <div className="nf-row">
        <label>Put in Today's plan every day{' '}
          <select value={focus} onChange={(e) => set(e.target.value)}>
            <option value="">Nothing set: the app picks</option>
            {tests.map((t) => (
              <optgroup key={t} label={TEST_NAME[t]}>
                {NAPLAN.filter((x) => x.test === t).map((x) => { const open = !!next(x.id); return <option key={x.id} value={x.id} disabled={!open}>{x.name}{open ? '' : ` (${topicWhy(st, x.step === 'maths' ? maths : eng, x)})`}</option> })}
              </optgroup>
            ))}
          </select>
        </label>
        {focus && (
          <span className="nf-today">
            {now === 'read' ? <>Every day: <b>read a passage</b> and answer the questions</>
              : now === 'word' ? <>Every day: <b>{TARGET.word} word problems</b>, planned step by step</>
              : now === 'spell' ? <>Every day: <b>spell {FOCUS_SPELL} words</b> (instead of {TARGET.spell})</>
              : now ? <>Today: <b>{now.title}</b> <span className="muted small">Year {now.year}</span></>
              : <>Every skill in this topic is mastered, so the app picks.</>}
          </span>
        )}
      </div>
      {msg && <p className="okmsg">{msg}</p>}
      <p className="muted small">
        {child.settings.plan === false ? <b>The daily plan is off for {child.name} (Children, Edit), so this has no effect until it is on. </b> : null}
        Maths topics take the plan's maths step; reading, grammar, punctuation and word problems take its third step; spelling makes the spelling step bigger. The plan stays three steps long.
        For a maths or English topic it works through the skills at {child.name}'s level: a skill that isn't going well first, then the next one, and on to the next year's once this year's are mastered.
        A skill set to Practise ★ below comes first, and one set to Not yet is skipped.
      </p>
    </div>
  )
}

const STRAND: Record<string, string> = { number: 'Number', algebra: 'Algebra', measurement: 'Measurement', space: 'Shape', statistics: 'Data', probability: 'Chance', grammar: 'Grammar', punctuation: 'Punctuation', reading: 'Reading' }
const SETTINGS: [SkillSetting | 'auto', string, string][] = [
  ['auto', 'Auto', 'The app decides when it comes up.'],
  ['known', 'Knows it', 'Counted as mastered and skipped, with the odd quick check. A wrong answer brings it back.'],
  ['focus', 'Practise ★', 'Comes up often, from any year.'],
  ['hide', 'Not yet', 'Never asked for now, and it does not hold back moving up a year.'],
]

/**
 * A parent's say over each skill of one subject, a year at a time: knows it, practise more, not yet, or auto.
 * `save` stores the new settings, with the skill states that marking or unmarking "knows it" changes.
 */
function SkillSettings({ name, skills, years, level, set, st, save }: {
  name: string; skills: Skill[]; years: number[]; level: number; set: Record<string, SkillSetting>; st: Record<string, SkillState>
  save: (set: Record<string, SkillSetting>, states: Record<string, SkillState>) => void
}) {
  const [yr, setYr] = useState(level)
  const setTo = (ids: string[], v: SkillSetting | 'auto') => {
    const next = { ...set }, patch: Record<string, SkillState> = {}
    for (const id of ids) {
      const was = next[id]
      if (v === 'auto') delete next[id]; else next[id] = v
      if (v === 'known' && was !== 'known') patch[id] = markedKnown(st[id])
      else if (was === 'known' && v !== 'known') patch[id] = unmarkKnown(st[id])
    }
    save(next, patch)
  }
  const shown = skills.filter((s) => s.year === yr)
  const count = (y: number) => skills.filter((s) => s.year === y && set[s.id]).length
  const progress = (k?: SkillState) => (!k?.seen && !k?.mastered ? <span className="muted">not started</span> : k.mastered ? 'Mastered' : `Stage ${k.tier} of 3 · ${Math.round(k.m * 100)}%${k.seen ? ` · ${rightRate(k.correct, k.seen, k.slow)}` : ''}`)
  return (
    <>
      <div className="seg wrap mset-years">
        {years.map((y) => <button key={y} className={y === yr ? 'on' : ''} onClick={() => setYr(y)}>Year {y}{y === level ? ' ◀' : ''}{count(y) ? ` (${count(y)} set)` : ''}</button>)}
      </div>
      <table className="tbl mset">
        <thead><tr><th>Year {yr} {name} skill</th><th>Progress</th><th>Setting</th></tr></thead>
        <tbody>{shown.map((s) => {
          const v = set[s.id] ?? 'auto'
          return (
            <tr key={s.id}>
              <td>{s.title} <span className="muted small">{STRAND[s.strand] ?? s.strand} · {s.blurb}</span></td>
              <td>{progress(st[s.id])}</td>
              <td><div className="seg mini">{SETTINGS.map(([k, label, tip]) => <button key={k} className={v === k ? 'on' : ''} title={tip} onClick={() => setTo([s.id], k)}>{label}</button>)}</div></td>
            </tr>
          )
        })}</tbody>
      </table>
      <div className="row">
        <button className="btn small ghost" onClick={() => setTo(shown.filter((s) => !st[s.id]?.mastered || set[s.id]).map((s) => s.id), 'known')}>Mark all Year {yr} as known</button>
        <button className="btn small ghost" disabled={!count(yr)} onClick={() => setTo(shown.map((s) => s.id), 'auto')}>Set all Year {yr} back to Auto</button>
      </div>
      <p className="muted small">{SETTINGS.slice(1).map(([, label, tip]) => <span key={label}><b>{label}:</b> {tip} </span>)}</p>
    </>
  )
}

/** Maths: the working level, and a parent's say over each skill (knows it, practise more, not yet). */
function MathsReport({ child, fam, store }: { child: Child; fam: Family; store: Store }) {
  const [, bump] = useState(0)
  const all = (fam.states[child.id] ??= {})
  const st = all as Record<string, SkillState>
  const prefs = (all[MATHS_KEY] as MathsPrefs | undefined) ?? newMathsPrefs()
  const save = (set: Record<string, SkillSetting>, states: Record<string, SkillState>) => {
    const patch: Record<string, AnyState> = { ...states, [MATHS_KEY]: { set } }
    Object.assign(all, patch); void store.saveStates(child.id, patch); bump((n) => n + 1)
  }
  const setLevel = (wy: number) => { child.working_year = wy; void store.updateChild(child.id, { working_year: wy }); bump((n) => n + 1) }
  const yp = yearProgress(st, child.working_year, SKILLS.filter((s) => prefs.set[s.id] !== 'hide'))
  return (
    <div className="card">
      <h3>Maths</h3>
      <div className="row sp-level">
        <label>Maths level{' '}
          <select value={child.working_year} onChange={(e) => setLevel(+e.target.value)} style={{ width: 'auto' }}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>
        </label>
        <span>{yp.mastered} of {yp.total} Year {child.working_year} skills mastered</span>
      </div>
      <p className="muted small">Games and lessons ask mostly about this year's skills, with some review of earlier ones. It moves up by itself once about 70% of the year is mastered. Ahead in some areas and not others? Set skills one by one below: mark what {child.name} already knows, pick skills from any year to practise, and hold back anything not taught at school yet. (School year is under Children, Edit.)</p>
      <SkillSettings key={child.working_year} name="maths" skills={SKILLS} years={[1, 2, 3, 4, 5, 6, 7, 8]} level={child.working_year} set={prefs.set} st={st} save={save} />
    </div>
  )
}

/** Grammar, punctuation and reading: the English level, and a parent's say over each skill, as for maths. */
function GrammarReport({ child, fam, store }: { child: Child; fam: Family; store: Store }) {
  const [, bump] = useState(0)
  // read the states fresh each time: marking a skill as known changes them
  const all = (fam.states[child.id] ??= {}), skills = all as Record<string, SkillState>
  const en = (all[EN_KEY] as EnState | undefined) ?? newEn(child.year_level), set = en.set ?? {}
  const put = (ne: EnState, states: Record<string, SkillState> = {}) => {
    const patch: Record<string, AnyState> = { ...states, [EN_KEY]: ne }
    Object.assign(all, patch); void store.saveStates(child.id, patch); bump((n) => n + 1)
  }
  const yp = yearProgress(skills, en.wy, GRAMMAR.filter((s) => set[s.id] !== 'hide'))
  const mode = { maths: 'maths only', english: 'English only', mix: 'a mix of maths and English' }[en.subject]
  return (
    <div className="card">
      <h3>Grammar, punctuation and reading</h3>
      <div className="row sp-level">
        <label>English level{' '}
          <select value={en.wy} onChange={(e) => put({ ...en, wy: +e.target.value })} style={{ width: 'auto' }}>
            {Array.from({ length: EN_TOP }, (_, i) => i + 1).map((y) => <option key={y} value={y}>Year {y}</option>)}
          </select>
        </label>
        <span>{yp.mastered} of {yp.total} Year {en.wy} skills mastered</span>
      </div>
      <p className="muted small">The arcade games are set to {mode}. {child.name} can switch between Maths, English and Mix above the games. English plays in Star Blaster, Banner Brawl, Catapult Keep, Sky Hopper and Number Serpent; the others stay maths. About 3 in 10 English questions are "which spelling is right?" about {child.name}'s own spelling words. The level moves up by itself once most of a year is mastered; set skills one by one below, as for maths.</p>
      <SkillSettings key={en.wy} name="English" skills={GRAMMAR} years={Array.from({ length: EN_TOP }, (_, i) => i + 1)} level={en.wy} set={set} st={skills} save={(s, states) => put({ ...en, set: s }, states)} />
    </div>
  )
}

/** Reading: passages read, how the child does on each kind of reading question, and a tip for reading at home. */
function ReadingReport({ child, fam }: { child: Child; fam: Family }) {
  const [all, setAll] = useState(false)
  const st = fam.states[child.id] ?? {}
  const rs = (st[READ_KEY] as ReadState | undefined) ?? newRead()
  const en = (st[EN_KEY] as EnState | undefined) ?? newEn(child.year_level)
  const r = readReport(st, rs)
  const pc = (a: number, b: number) => `${Math.round((a / b) * 100)}%`
  const left = readingList(rs, en.wy).filter((p) => !rs.done[p.id]).length
  const likes = rs.likes?.length ? TOPICS.filter((t) => rs.likes!.includes(t.id)) : []
  const day = (at: number) => new Date(at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
  const shown = all ? r.read : r.read.slice(0, 6)
  const status = (k: SkillRow) => (k.mastered ? 'Mastered' : !k.seen ? <span className="muted">not started</span> : `Stage ${k.tier} of 3`)
  const right = (correct: number, seen: number, slow = 0) => seen
    ? <span className="rr-right"><b>{pc(correct, seen)}</b> <span className="muted small">{correct} of {seen}{slow ? ` · ${slow} out of time` : ''}</span></span>
    : <span className="muted">–</span>
  return (
    <div className="card rr">
      <h3>Reading</h3>
      <div className="statrow">
        <div><b>{r.read.length}</b><span>of {PASSAGES.length} passages read{r.times > r.read.length ? ` (${r.times} reads)` : ''}</span></div>
        <div><b>{r.of ? pc(r.right, r.of) : '–'}</b><span>right first time{r.of ? ` (${r.right} of ${r.of})` : ''}</span></div>
        <div><b>{r.finds ? pc(r.found, r.finds) : '–'}</b><span>proof found{r.finds ? ` (${r.found} of ${r.finds})` : ''}</span></div>
        <div><b>{left}</b><span>new ones at their level</span></div>
      </div>
      <p className="muted small">
        {child.name} reads from the 📖 Reading button. {likes.length ? <>Likes reading about {likes.map((t) => `${t.icon} ${t.name.toLowerCase()}`).join(', ')}, so those come first.</> : 'They choose what they like to read about the first time they open it.'}{' '}
        Right first time counts the best read of each passage. Proof found: after each right answer they tap the sentence that proves it ("show me where"); after two wrong taps it is shown, which counts as not found.
      </p>

      {r.weak ? (
        <div className="rr-tip">
          <b>Try at home: {r.weak.group.name.toLowerCase()}</b> <span className="muted small">({pc(r.weak.correct, r.weak.seen)} right over {r.weak.seen} questions)</span>
          <p>{r.weak.group.home}</p>
        </div>
      ) : r.groups.some((g) => g.seen) ? <p className="muted small">No kind of question stands out as hard right now. A tip for reading at home shows here if one does.</p> : null}

      <h4>By kind of question</h4>
      <table className="tbl rr-tbl">
        <thead><tr><th>Kind of question</th><th>Year</th><th>Right</th><th>Progress</th></tr></thead>
        <tbody>{r.groups.map((g) => [
          <tr key={g.group.id} className="rr-group">
            <td><b>{g.group.name}</b> <span className="muted small">{g.group.what}</span></td>
            <td />
            <td>{right(g.correct, g.seen, g.slow)}</td>
            <td>{g.seen ? <span className="bar"><i style={{ width: pc(g.correct, g.seen) }} /></span> : null}</td>
          </tr>,
          ...g.skills.map((k) => (
            <tr key={k.skill.id} className="rr-skill">
              <td>{k.skill.title} <span className="muted small">{k.skill.blurb}</span></td>
              <td>{k.skill.year}</td>
              <td>{right(k.correct, k.seen, k.slow)}</td>
              <td>{status(k)}</td>
            </tr>
          )),
        ])}</tbody>
      </table>
      <p className="muted small">Counts every reading question: in passages, in Learn lessons and in the arcade games when they play English. In a passage, only the first try at each question counts.</p>

      <AloudReport child={child} rs={rs} day={day} />

      <h4>Passages read</h4>
      {r.read.length === 0 ? <p className="muted">None yet.</p> : (
        <>
          <table className="tbl">
            <thead><tr><th>Passage</th><th>Year</th><th>Best score</th><th>Show me where</th><th>Last read</th></tr></thead>
            <tbody>{shown.map((d) => (
              <tr key={d.passage.id}>
                <td>{TOPICS.find((t) => t.id === d.passage.topic)?.icon} {d.passage.title} <span className="muted small">{KIND_NAME[d.passage.kind]}{d.n > 1 ? ` · read ${d.n} times` : ''}</span></td>
                <td>{d.passage.year}</td>
                <td>{d.right} of {d.of}</td>
                <td>{d.finds ? `${d.found} of ${d.finds}` : <span className="muted">–</span>}</td>
                <td className="rr-right">{day(d.at)}</td>
              </tr>
            ))}</tbody>
          </table>
          {r.read.length > 6 && <button className="link small" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${r.read.length}`}</button>}
        </>
      )}
    </div>
  )
}

/** Spelling progress, and the words starred to work on: a parent can star any word from the word lists. */
function SpellReport({ child, fam, store }: { child: Child; fam: Family; store: Store }) {
  const [, bump] = useState(0)
  const [add, setAdd] = useState('')
  const sp = (fam.states[child.id]?.[SPELL_KEY] as SpellState | undefined) ?? newSpell()
  setOwnWords(sp.own)
  const sum = summary(sp)
  const save = (ns: SpellState) => {
    ;(fam.states[child.id] ??= {})[SPELL_KEY] = ns
    void store.saveStates(child.id, { [SPELL_KEY]: ns })
    bump((n) => n + 1)
  }
  const star = (w: string, on: boolean) => save(setStar(sp, w, on))
  const school = Math.max(1, Math.min(SPELL_TOP, child.year_level)), cur = PATTERN[currentList(sp, child.year_level)]
  const starred = Object.entries(sp.w).filter(([w, p]) => p.star && WORD[w]).map(([w]) => w)
  const want = add.trim().toLowerCase().replace(/’/g, "'"), found = WORD[want]
  return (
    <div className="card">
      <h3>Spelling</h3>
      <div className="statrow">
        <div><b>{sum.tried}</b><span>words tried</span></div>
        <div><b>{sum.mastered}</b><span>words learnt</span></div>
        <div><b>{child.stats.spelled ?? 0}</b><span>right first time</span></div>
      </div>
      <div className="row sp-level">
        <label>Spelling level{' '}
          <select value={sp.year ?? ''} onChange={(e) => save({ ...sp, year: e.target.value ? +e.target.value : undefined, list: undefined })} style={{ width: 'auto' }}>
            <option value="">School year (Year {school})</option>
            {Array.from({ length: SPELL_TOP }, (_, k) => k + 1).map((y) => <option key={y} value={y}>Year {y} words</option>)}
          </select>
        </label>
        <span>Now learning: <b>{cur.title}</b> <span className="muted small">(Year {cur.year})</span></span>
        <button className="btn small ghost" onClick={() => save(passList({ ...sp, list: cur.id }, cur.id))} title="Count every word in this list as learnt and move to the next list. The words still come back for a check in about two weeks.">Skip this list</button>
      </div>
      <p className="muted small">Too easy? Raise the level, or skip a list. {child.name} can also take a list test from the Spelling screen to move on. Words spelt right on the very first try only need one more check.</p>
      <div className="cols">
        <div>
          <h4>My words (starred)</h4>
          {starred.length ? <p>{starred.map((w) => <button key={w} className="chip sp-chip" onClick={() => star(w, false)} title="Remove from My words">★ {w} ✕</button>)}</p> : <p className="muted">None yet. Starred words come up in every practice until you remove them.</p>}
          <div className="row">
            <input list="spell-words" value={add} onChange={(e) => setAdd(e.target.value)} placeholder={`Add a word, e.g. ${WORDS[50].w}`} style={{ maxWidth: 260 }} />
            <datalist id="spell-words">{WORDS.map((w) => <option key={w.w} value={w.w}>Year {w.year}</option>)}</datalist>
            <button className="btn small" disabled={!found} onClick={() => { star(want, true); setAdd('') }}>★ Add</button>
          </div>
          {want && !found && <p className="muted small">That word isn't in the lists (Years 1 to {SPELL_TOP}). Add it to Our words below instead.</p>}
        </div>
        <div>
          <h4>Tricky words</h4>
          {sum.tricky.length ? <p>{sum.tricky.map((w) => <span key={w} className="chip sp-chip">{w} <span className="muted small">missed {sp.w[w].miss}×</span>{!sp.w[w].star && <button className="sp-star" onClick={() => star(w, true)} title="Add to My words">☆</button>}</span>)}</p> : <p className="muted">Words missed more than once show here.</p>}
        </div>
      </div>
      <OwnWords child={child} sp={sp} save={save} />
    </div>
  )
}

/** A child's own spelling words, such as the school's list for the week. */
function OwnWords({ child, sp, save }: { child: Child; sp: SpellState; save: (s: SpellState) => void }) {
  const [text, setText] = useState('')
  const [note, setNote] = useState<string[]>([])
  const own = sp.own ?? []
  const add = () => {
    const { add, bad } = parseOwn(text)
    const keep = own.filter((o) => !add.some((a) => a.w === o.w))
    const all = [...keep, ...add], over = Math.max(0, all.length - OWN_MAX)
    save(setOwn(sp, all.slice(over)))
    const notes = [...bad]
    if (over) notes.push(`The list holds ${OWN_MAX} words, so the ${over} oldest came off.`)
    const noS = add.filter((o) => o.s && !usesWord(o.w, o.s)).map((o) => o.w)
    if (noS.length) notes.push(`The sentence for ${noS.join(', ')} doesn't use the word, so the games ask about it without the sentence.`)
    const listed = add.filter((o) => WORD[o.w]?.pattern !== 'own' && WORD[o.w]).map((o) => o.w)
    if (listed.length) notes.push(`${listed.join(', ')} ${listed.length > 1 ? 'are' : 'is'} also in the app's lists, so ${listed.length > 1 ? 'they use' : 'it uses'} the recorded voice and sentence.`)
    setNote(notes); setText('')
  }
  const remove = (w: string) => save(setOwn(sp, own.filter((o) => o.w !== w)))
  return (
    <div className="own">
      <h4>Our words <span className="muted small">({own.length} of {OWN_MAX})</span></h4>
      <p className="muted small">
        Add your own words, such as this week's school list. They come first in {child.name}'s practice, have their own
        list and test on the Spelling screen, and come up in the games. The device's own voice reads them aloud. Give a
        sentence after a colon to say which word you mean (there, their), one word per line:
        <i> beach: We swam at the beach.</i> Or type just the words, separated by commas.
      </p>
      {own.length > 0 && (
        <p>{own.map((o) => {
          const pr = sp.w[o.w], learnt = (pr?.b ?? 0) >= MASTERED
          return <span key={o.w} className="chip sp-chip" title={o.s ?? 'No sentence'}>{learnt ? '✓ ' : ''}{o.w}{o.s ? <span className="muted small"> “…”</span> : ''} <button className="sp-star" onClick={() => remove(o.w)} title={`Remove ${o.w}`} aria-label={`Remove ${o.w}`}>✕</button></span>
        })}</p>
      )}
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={'beach: We swam at the beach.\nwhere: Where is my hat?\nsand, waves, shell'} />
      <div className="row">
        <button className="btn small" disabled={!parseOwn(text).add.length} onClick={add}>Add words</button>
        {own.length > 0 && <button className="btn small ghost" onClick={() => { if (confirm(`Take all ${own.length} words off ${child.name}'s list? What they've learnt is kept.`)) { save(setOwn(sp, [])); setNote([]) } }}>Clear the list</button>}
      </div>
      {note.map((n) => <p key={n} className="muted small">{n}</p>)}
    </div>
  )
}

/** Reading out loud: how many words they read right, how fast, and the words that tripped them up. */
function AloudReport({ child, rs, day }: { child: Child; rs: ReadState; day: (at: number) => string }) {
  const [all, setAll] = useState(false)
  const list = [...(rs.aloud ?? [])].reverse()
  if (!child.settings.micReading && !list.length) return null
  const shown = all ? list : list.slice(0, 6)
  const recent = list.slice(0, 5), whole = recent.filter((a) => a.reached >= a.total * 0.8)
  const acc = recent.length ? Math.round((recent.reduce((s, a) => s + a.right, 0) / Math.max(1, recent.reduce((s, a) => s + a.of, 0))) * 100) : 0
  const speed = whole.length ? Math.round(whole.reduce((s, a) => s + a.wcpm, 0) / whole.length) : 0
  const tricky = [...new Set(recent.flatMap((a) => a.tricky.filter((w) => !a.practised?.includes(w))))].slice(0, 12)
  const fixedSelf = recent.reduce((s, a) => s + (a.selfFixed ?? 0), 0), helped = recent.reduce((s, a) => s + (a.helped ?? 0), 0)
  const typical = TYPICAL_WCPM[Math.min(6, Math.max(1, child.year_level))]
  return (
    <>
      <h4>Reading aloud</h4>
      {!list.length ? (
        <p className="muted">None yet. {child.name} can tap 🎤 Read it aloud on any passage and read it to the tablet.</p>
      ) : (
        <>
          <div className="statrow">
            <div><b>{acc}%</b><span>words read right (last {recent.length})</span></div>
            <div><b>{speed || '–'}</b><span>words right a minute{speed ? '' : ' (read a whole passage)'}</span></div>
            <div><b>{list.length}</b><span>readings aloud</span></div>
            <div><b>{fixedSelf}</b><span>words they fixed themselves{helped ? ` · ${helped} tapped to hear` : ''}</span></div>
          </div>
          <p className="muted small">
            A typical Year {child.year_level} reader, by the end of the year, reads about {typical} words right a minute out loud (a rough guide: the middle of a large study; children vary a lot). Accuracy matters more than speed: 95% or more means the passage is at a good level for reading alone.
            {' '}Fixing a word themselves ("bell… ball") is what good readers do, so it counts as right. A word they tapped to hear while reading counts as not right, like a word you tell them.
            {' '}Speech-to-text sometimes mishears, or tidies up a small slip, so treat a single misread word as a hint, not a mark. Tricky words they then said right in practice are ticked.
          </p>
          {tricky.length > 0 && <p><b>Words to practise:</b> {tricky.map((w) => <span key={w} className="ra-chip">{w}</span>)}</p>}
          <table className="tbl">
            <thead><tr><th>Passage</th><th>Words right</th><th>A minute</th><th>Tricky words</th><th>When</th></tr></thead>
            <tbody>{shown.map((a) => (
              <tr key={a.at}>
                <td>{PASSAGE[a.id]?.title ?? a.id}{a.reached < a.total ? <span className="muted small"> · read {a.reached} of {a.total} words</span> : null}</td>
                <td>{a.of ? Math.round((a.right / a.of) * 100) : 0}% <span className="muted small">{a.right} of {a.of}</span></td>
                <td>{a.wcpm || '–'}</td>
                <td className="small">{a.tricky.length ? a.tricky.map((w, k) => <span key={w}>{k ? ', ' : ''}{w}{a.practised?.includes(w) ? ' ✓' : ''}</span>) : <span className="muted">none</span>}</td>
                <td className="rr-right">{day(a.at)}</td>
              </tr>
            ))}</tbody>
          </table>
          {list.length > 6 && <button className="link small" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${list.length}`}</button>}
        </>
      )}
      {!child.settings.micReading && <p className="muted small">Reading aloud is off for {child.name}. Turn it on in Children, Edit.</p>}
    </>
  )
}

/* ---------------- Children ---------------- */
function Children({ fam, store, onChanged }: { fam: Family; store: Store; onChanged: () => Promise<void> }) {
  const [edit, setEdit] = useState<Child | 'new' | null>(null)
  const [confirm, setConfirm] = useState<string | null>(null)
  if (edit) {
    return (
      <div className="card">
        <h2>{edit === 'new' ? 'Add a child' : `Edit ${edit.name}`}</h2>
        <ChildForm cloud={store.mode === 'cloud'} initial={edit === 'new' ? undefined : edit} onCancel={() => setEdit(null)} onSave={async (c) => {
          if (edit === 'new') await store.addChild(c); else await store.updateChild(edit.id, c)
          await onChanged(); setEdit(null)
        }} />
      </div>
    )
  }
  return (
    <div className="card">
      {fam.children.map((c) => (
        <div key={c.id} className="kidrow">
          <Avatar id={c.avatar} size={48} />
          <div className="grow"><b>{c.name}</b><span className="muted small"> School Year {c.year_level} · working at Year {c.working_year}{c.settings.relaxed ? ' · relaxed mode' : ''}{c.settings.micReading ? ' · reading aloud on' : ''}{c.settings.plan === false ? ' · daily plan off' : ` · daily plan finished ${c.stats.plans ?? 0} time${c.stats.plans === 1 ? '' : 's'}`}</span><PlanLine plan={fam.states[c.id]?.[PLAN_KEY] as PlanState | undefined} /></div>
          <button className="btn small ghost" onClick={() => setEdit(c)}>Edit</button>
          {confirm === c.id
            ? <><button className="btn small danger" onClick={async () => { await store.deleteChild(c.id); await onChanged(); setConfirm(null) }}>Delete all progress</button><button className="link" onClick={() => setConfirm(null)}>Keep</button></>
            : <button className="link" onClick={() => setConfirm(c.id)}>Remove</button>}
        </div>
      ))}
      <button className="btn" onClick={() => setEdit('new')}>Add a child</button>
    </div>
  )
}

/** Today's plan for a child, as the parent sees it */
function PlanLine({ plan }: { plan?: PlanState }) {
  if (!plan || plan.day !== today()) return null
  const name = { maths: 'Maths', grammar: 'English', spell: 'Spelling', bridge: 'Bridge Builders', word: 'Word problems', speed: 'Speed round' , read: 'Reading' }
  return (
    <span className="muted small planline">
      Today: {plan.steps.map((s) => `${name[s.kind]}${s.skill ? ` (${s.title})` : ''} ${stepDone(s) ? '✓' : `${s.n}/${s.target}`}`).join(' · ')}
    </span>
  )
}

/* ---------------- Goals ---------------- */
function Goals({ fam, store, onChanged }: { fam: Family; store: Store; onChanged: () => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [metric, setMetric] = useState<GoalMetric>('questions')
  const [target, setTarget] = useState(500)
  const [reward, setReward] = useState('')
  const [who, setWho] = useState<string>('family')
  const [ends, setEnds] = useState('')
  const [busy, setBusy] = useState(false)
  const name = (g: Goal) => (g.child_id ? fam.children.find((c) => c.id === g.child_id)?.name ?? '?' : 'Whole family')
  return (
    <div className="cols">
      <div className="card">
        <h3>Current goals</h3>
        {fam.goals.length === 0 && <p className="muted">No goals yet. Goals show on the kids' home screen with a progress bar.</p>}
        {fam.goals.map((g) => {
          const m = GOAL_METRICS.find((x) => x.id === g.metric)!
          return (
            <div key={g.id} className="goal">
              <b>{g.title}</b> <span className="muted small">{name(g)}{g.ends_on ? ` · ends ${g.ends_on}` : ''}</span>
              <span className="bar big"><i style={{ width: `${(g.progress / g.target) * 100}%` }} /></span>
              <span className="small">{g.progress}/{g.target} {m.unit} · reward: {g.reward || '–'} {g.achieved_at ? '· ACHIEVED' : ''}</span>
              <button className="link small" onClick={async () => { await store.deleteGoal(g.id); await onChanged() }}>Delete</button>
            </div>
          )
        })}
      </div>
      <form className="card form" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true)
        await store.saveGoal({ title: title.trim() || `${target} ${GOAL_METRICS.find((m) => m.id === metric)!.unit}`, metric, target, reward: reward.trim(), child_id: who === 'family' ? null : who, starts_on: today(), ends_on: ends || null, achieved_at: null, progress: 0 })
        await onChanged(); setTitle(''); setReward(''); setBusy(false)
      }}>
        <h3>New goal</h3>
        <label>For<select value={who} onChange={(e) => setWho(e.target.value)}><option value="family">The whole family (everyone adds to it)</option>{fam.children.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>Measure<select value={metric} onChange={(e) => { const m = e.target.value as GoalMetric; setMetric(m); setTarget(GOAL_METRICS.find((x) => x.id === m)!.suggest) }}>{GOAL_METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
        <label>Target<input type="number" min={1} value={target} onChange={(e) => setTarget(Math.max(1, +e.target.value))} /></label>
        <label>Name<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Family rocket to the moon" /></label>
        <label>Reward<input value={reward} onChange={(e) => setReward(e.target.value)} placeholder="Pizza and movie night" /></label>
        <label>Ends (optional)<input type="date" value={ends} onChange={(e) => setEnds(e.target.value)} /></label>
        <button className="btn" disabled={busy}>Add goal</button>
        <p className="muted small">Progress counts from now. Ideas: 500 correct answers as a family for a day out, or 14 practice days for a new book.</p>
      </form>
    </div>
  )
}

/* ---------------- Account ---------------- */
function Account({ fam, store, onChanged, onSignOut }: { fam: Family; store: Store; onChanged: () => Promise<void>; onSignOut: () => void }) {
  const [pin, setPin] = useState('')
  const [msg, setMsg] = useState('')
  const [user, setUser] = useState('')
  useEffect(() => { void store.user().then((u) => setUser(u?.email ?? '')) }, [store])
  return (
    <div className="cols">
      <div className="card">
        <h3>Account</h3>
        {store.mode === 'cloud' ? <p>Signed in as <b>{user}</b>. Progress syncs across every device you sign in on.</p> : <p>This is a device-only family. Progress is saved in this browser. Create a family account to sync between the tablet, laptop and phone.</p>}
        <button className="btn ghost" onClick={onSignOut}>{store.mode === 'cloud' ? 'Sign out of this device' : 'Switch to a family account'}</button>
      </div>
      <form className="card form" onSubmit={async (e) => { e.preventDefault(); if (!/^\d{4}$/.test(pin)) return; await store.saveParent({ pin_hash: await sha256(pin) }); await onChanged(); setPin(''); setMsg('PIN saved.') }}>
        <h3>{fam.parent.pin_hash ? 'Change' : 'Set'} parent PIN</h3>
        <input className="pin" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} aria-label="New PIN" />
        <button className="btn" disabled={pin.length !== 4}>Save PIN</button>
        {msg && <p className="okmsg">{msg}</p>}
        <p className="muted small">Skill names: {Object.keys(SKILL).length} skills across Years 1 to 8.</p>
      </form>
    </div>
  )
}
