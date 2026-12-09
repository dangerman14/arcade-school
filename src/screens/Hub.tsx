import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { GAMES, levelName } from '../games'
import { levelOf, rankOf, GOAL_METRICS, QUEST_BONUS } from '../engine/rewards'
import { focusSkills, yearProgress, slowSkills } from '../engine/adaptive'
import { Avatar, Px } from '../ui/Px'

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

  return (
    <div className="page hub">
      <TopBar p={p} go={go} />
      <section className="mission card">
        <div className="mhead">
          <div>
            <h2>Today's mission</h2>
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
            <span className="mi">Aa</span><b>Spelling</b><span>{p.spell().w && Object.values(p.spell().w).some((w) => w.star) ? '★ Your words are waiting' : 'Hear it, spell it'}</span>
          </button>
          <button className="mbtn play" onClick={() => go({ s: 'play', game: GAMES[Math.floor(Date.now() / 86_400_000) % GAMES.length].id })}>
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
            {en.subject !== 'maths' && <span className="muted small">Grammar and punctuation, Year {en.wy}</span>}
          </div>
        </div>
        <div className="games">
          {GAMES.map((g) => (
            <button key={g.id} className={`game ${en.subject === 'english' && !g.english ? 'mathsonly' : ''}`} onClick={() => go({ s: 'play', game: g.id })}>
              <span className="thumb" style={{ backgroundImage: `url(./art/${g.bg}.png)` }}>
                {g.hero !== 'serpent' ? <Px k={g.id === 'blaster' ? 'ship' : g.id === 'hopper' ? 'hero_robot' : g.hero} h={g.id === 'vault' ? 64 : 72} /> : <span className="mini-snake"><i /><i /><i /><i /></span>}
              </span>
              <b>{g.name}</b>
              {en.subject !== 'maths' && <span className={`badge ${g.english ? 'en' : ''}`}>{g.english ? (en.subject === 'mix' ? 'Maths + English' : 'English') : 'Maths only'}</span>}
              <span className="muted small">{g.blurb}</span>
              {played[g.id] ? <span className="badge">{levelName(g, p.gameLevel(g.id))} · played {played[g.id]}×</span> : p.gameLevel(g.id) > 1 ? <span className="badge">{levelName(g, p.gameLevel(g.id))}</span> : <span className="badge new">New</span>}
            </button>
          ))}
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
