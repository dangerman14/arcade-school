import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { GAMES, levelName } from '../games'
import { levelOf, rankOf, GOAL_METRICS, QUEST_BONUS } from '../engine/rewards'
import { focusSkills, yearProgress, slowSkills } from '../engine/adaptive'
import { Avatar, Px } from '../ui/Px'
import { FullButton } from '../lib/fullscreen'
import { useState } from 'react'
import { stepDone, type PlanStep } from '../engine/plan'
import { OWN } from '../english/words'
import { readingList } from '../english/passages'
import { MASTERED } from '../english/spelling'

export function TopBar({ p, go, back }: { p: Progress; go: (s: Screen) => void; back?: boolean }) {
  const c = p.child, L = levelOf(c.xp)
  return (
    <header className="topbar">
      {back && <button className="chip" onClick={() => go({ s: 'hub' })}>← Home</button>}
      <button className="me" onClick={() => go({ s: 'shop' })} aria-label="Open locker">
        <Avatar id={c.avatar} size={48} />
        <div>
          <b>{c.name}</b>
          <span className="lvl">Lv {L.level} {rankOf(L.level)}</span>
          <span className="xpbar"><i style={{ width: `${Math.round(L.pct * 100)}%` }} /></span>
        </div>
      </button>
      <span className="grow" />
      <FullButton short />
      <span className="stat" title="Day streak">🔥 {c.streak}</span>
      <span className="stat coins" title="Coins"><Px k="coin" h={22} /> {c.coins}</span>
    </header>
  )
}

export function Hub({ p, go, onSwitch }: { p: Progress; go: (s: Screen) => void; onSwitch: () => void }) {
  const focus = focusSkills(p.states, p.wy, 'choice', p.mathsSkills(), p.mathsPins())
  const yp = yearProgress(p.states, p.wy, p.mathsSkills())
  const quests = p.quests
  const allClaimed = quests.length > 0 && quests.every((q) => q.claimed)
  const played = p.child.stats.gamesPlayed ?? {}
  const word = p.word()
  const en = p.en()
  const enFocus = en.subject === 'english' ? focusSkills(p.states, en.wy, 'choice', p.enSkills(), p.enPins())[0] : undefined
  const slow = [...slowSkills(p.states, p.mathsSkills()), ...slowSkills(p.states, p.enSkills())][0]
  const plan = p.plan(), open = p.planOpen()
  const [why, setWhy] = useState<string | null>(null)
  const daily = GAMES[Math.floor(Date.now() / 86_400_000) % GAMES.length]
  const playable = p.planLocked(daily.id) ? GAMES.find((g) => !p.planLocked(g.id)) ?? daily : daily

  return (
    <div className="page hub">
      <TopBar p={p} go={go} />
      {plan && (open ? (
        <section className="plan card">
          <h2>Today's plan</h2>
          <p className="muted">Do these first, then every game opens. Games marked ★ help with it.</p>
          <div className="psteps">{plan.steps.map((s, i) => <Step key={i} s={s} go={go} />)}</div>
        </section>
      ) : (
        <section className="plan card done"><b>✓ Today's plan is done!</b> <span className="muted">Every game is open. Play whatever you like.</span></section>
      ))}
      <section className="mission card">
        <div className="mhead">
          <div>
            <h2>{plan ? 'Learn and practise' : "Today's mission"}</h2>
            <p className="muted">Year {p.wy} skills · {yp.mastered} of {yp.total} mastered</p>
          </div>
          <span className="yearbar"><i style={{ width: `${Math.round(yp.pct * 100)}%` }} /></span>
        </div>
        <div className="mgrid">
          <button className="mbtn learn" onClick={() => go({ s: 'learn', mode: en.subject === 'english' ? 'english' : 'lesson' })}>
            <span className="mi">✎</span><b>Learn</b><span>{(enFocus ?? focus[0])?.title ?? 'Pick a skill'}</span>
          </button>
          <button className="mbtn words" onClick={() => go({ s: 'learn', mode: 'words' })}>
            <span className="mi">?!</span><b>Word problem</b><span>Coach level {5 - word.support} of 4</span>
          </button>
          <button className="mbtn spell" onClick={() => go({ s: 'spell' })}>
            <span className="mi">Aa</span><b>Spelling</b><span>{ownWaiting(p) ? '★ New words to learn' : Object.values(p.spell().w).some((w) => w.star) ? '★ Your words are waiting' : 'Hear it, spell it'}</span>
          </button>
          <button className="mbtn read" onClick={() => go({ s: 'read' })}>
            <span className="mi">📖</span><b>Reading</b><span>{readTip(p)}</span>
          </button>
          <button className="mbtn play" onClick={() => go({ s: 'play', game: playable.id })}>
            <span className="mi">▶</span><b>Play</b><span>Game of the day</span>
          </button>
        </div>
        {slow && (
          <button className="speed-tip" onClick={() => go({ s: 'learn', mode: 'speed', skill: slow.id })}>
            <span>⚡</span><span><b>Speed round: {slow.title}</b> You often run out of time on these in the games. Beat your best time to get quicker.</span>
          </button>
        )}
      </section>

      <section>
        <div className="arcade-head">
          <h2 className="sh">Arcade</h2>
          <div className="subject">
            <span className="muted small">Questions</span>
            <div className="seg">
              {([['maths', 'Maths'], ['english', 'English'], ['mix', 'Mix']] as const).map(([k, label]) => (
                <button key={k} className={en.subject === k ? 'on' : ''} aria-pressed={en.subject === k} onClick={() => p.setSubject(k)}>{label}</button>
              ))}
            </div>
            {en.subject !== 'maths' && <span className="muted small">English, Year {en.wy}</span>}
          </div>
        </div>
        {why && <p className="plan-why" role="status">{why}</p>}
        <div className="games">
          {GAMES.map((g) => {
            const locked = p.planLocked(g.id), helps = open && !locked
            return (
            <button key={g.id} className={`game ${en.subject === 'english' && !g.english ? 'mathsonly' : ''}${locked ? ' locked' : ''}`} aria-disabled={locked}
              onClick={() => (locked ? setWhy(`${g.name} opens when today's plan is done. Try a game marked ★ — it helps with the plan.`) : go({ s: 'play', game: g.id }))}>
              <span className="thumb" style={{ backgroundImage: `url(./art/${g.bg}.png)` }}>
                {g.hero !== 'serpent' ? <Px k={g.id === 'blaster' ? 'ship' : g.id === 'hopper' ? 'hero_robot' : g.hero} h={g.id === 'vault' ? 64 : 72} /> : <span className="mini-snake"><i /><i /><i /><i /></span>}
              </span>
              <b>{g.name}</b>
              {en.subject !== 'maths' && <span className={`badge ${g.english ? 'en' : ''}`}>{g.english ? (en.subject === 'mix' ? 'Maths + English' : 'English') : 'Maths only'}</span>}
              {locked && <span className="lock" aria-label="Locked until today's plan is done">🔒</span>}
              {helps && <span className="badge plan">★ Helps with today's plan</span>}
              <span className="muted small">{g.blurb}</span>
              {played[g.id] ? <span className="badge">{levelName(g, p.gameLevel(g.id))} · played {played[g.id]}×</span> : p.gameLevel(g.id) > 1 ? <span className="badge">{levelName(g, p.gameLevel(g.id))}</span> : <span className="badge new">New</span>}
            </button>
            )
          })}
        </div>
      </section>

      <div className="cols">
        <section className="card">
          <h2>Daily quests</h2>
          {quests.map((q) => (
            <div className="quest" key={q.id}>
              <div className="qtext"><b>{q.label}</b><span className="bar"><i style={{ width: `${(q.progress / q.target) * 100}%` }} /></span></div>
              {q.claimed ? <span className="done">Claimed</span> : q.progress >= q.target ? <button className="btn small" onClick={() => p.claim(q)}>Claim {q.reward}</button> : <span className="muted small">{q.progress}/{q.target}</span>}
            </div>
          ))}
          <p className="muted small">{allClaimed ? 'All done today! Come back tomorrow for new quests.' : `Finish all three for a ${QUEST_BONUS} coin bonus.`}</p>
        </section>
        <section className="card">
          <h2>Goals</h2>
          {p.goals.length === 0 && <p className="muted">No goals yet. Ask a parent to set one in the parent area: for example 300 correct answers for a trip to the pool.</p>}
          {p.goals.map((g) => {
            const m = GOAL_METRICS.find((x) => x.id === g.metric)!
            return (
              <div className="goal" key={g.id}>
                <b>{g.title}</b>
                <span className="bar big"><i style={{ width: `${(g.progress / g.target) * 100}%` }} /></span>
                <span className="muted small">{g.progress} / {g.target} {m.unit}{g.child_id ? '' : ' · family goal'} · reward: {g.reward}</span>
              </div>
            )
          })}
        </section>
      </div>

      <nav className="dock">
        <button onClick={() => go({ s: 'map' })}><span>◆</span>Skill map</button>
        <button onClick={() => go({ s: 'shop' })}><span>✦</span>Locker</button>
        <button onClick={() => go({ s: 'trophies' })}><span>♛</span>Trophies</button>
        <button onClick={onSwitch}><span>⇄</span>Switch player</button>
      </nav>
    </div>
  )
}

/** One step of today's plan, with where to go to do it. */
function Step({ s, go }: { s: PlanStep; go: (s: Screen) => void }) {
  const done = stepDone(s)
  const what: Record<PlanStep['kind'], { icon: string; head: string; how: string; to: Screen; label: string }> = {
    maths: { icon: '±', head: `Maths: ${s.title}`, how: `Get ${s.target} right. Play any game marked ★ (it asks about this), or learn it first.`, to: { s: 'learn', mode: 'lesson', skill: s.skill }, label: 'Learn it' },
    grammar: { icon: 'Aa', head: `English: ${s.title}`, how: `Get ${s.target} right, in a lesson or a game marked ★.`, to: { s: 'learn', mode: 'lesson', skill: s.skill }, label: 'Learn it' },
    spell: { icon: '✎', head: 'Spelling', how: `Spell ${s.target} words.`, to: { s: 'spell' }, label: 'Spell' },
    bridge: { icon: '⊞', head: 'Written maths', how: `Build ${s.target} bridges in Bridge Builders.`, to: { s: 'play', game: 'bridge' }, label: 'Build' },
    word: { icon: '?!', head: 'Word problems', how: `Solve ${s.target} word problems.`, to: { s: 'learn', mode: 'words' }, label: 'Solve' },
    speed: { icon: '⚡', head: `Speed round: ${s.title}`, how: 'Finish a speed round.', to: { s: 'learn', mode: 'speed', skill: s.skill }, label: 'Go' },
    read: { icon: '📖', head: 'Reading', how: 'Read a story or some facts, and answer the questions.', to: { s: 'read' }, label: 'Read' },
  }
  const w = what[s.kind]
  return (
    <div className={`pstep ${done ? 'done' : ''}`}>
      <span className="pi">{done ? '✓' : w.icon}</span>
      <div className="ptext">
        <b>{w.head}{s.focus && <span className="badge focus" title="A parent picked this to practise">★ Focus</span>}</b>
        <span className="muted small">{w.how}</span>
        <span className="bar"><i style={{ width: `${Math.min(1, s.n / s.target) * 100}%` }} /></span>
      </div>
      {done ? <span className="done">Done</span> : <span className="pgo"><span className="muted small">{s.n}/{s.target}</span><button className="btn small" onClick={() => go(w.to)}>{w.label}</button></span>}
    </div>
  )
}

/** What the Reading button says: the next passage's title, once the child has picked what they like */
function readTip(p: Progress) {
  const r = p.reading()
  if (!r.likes) return 'Stories about what you like'
  const next = readingList(r, p.en().wy)[0]
  return next && !r.done[next.id] ? next.title : 'Read a story again'
}

/** Words a parent added that aren't learnt yet */
function ownWaiting(p: Progress) {
  const s = p.spell()
  return OWN.some((w) => (s.w[w.w]?.b ?? 0) < MASTERED)
}
