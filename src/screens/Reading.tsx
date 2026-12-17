import { useEffect, useMemo, useRef, useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { TopBar } from './Hub'
import { shuffle } from '../curriculum/util'
import { stop as stopSpelling } from '../english/audio'
import {
  TOPICS, KIND_NAME, PASSAGE, readingList, evidence, words, wordCount,
  type Passage, type Topic,
} from '../english/passages'
import { useAloud, AloudBar, AloudResult, type WordMarks } from './ReadAloud'

/**
 * Reading: a passage on a topic the child likes, at their English year, then questions about it. After a right
 * answer the child taps the sentence that shows it ("show me where"). Answers count for the reading skills.
 */
export function Reading({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const [view, setView] = useState<{ v: 'home' } | { v: 'likes' } | { v: 'read'; id: string }>(() => (p.reading().likes ? { v: 'home' } : { v: 'likes' }))
  return (
    <div className="page reading">
      <TopBar p={p} go={go} back />
      {view.v === 'likes' && <Likes p={p} done={() => setView({ v: 'home' })} />}
      {view.v === 'home' && <Home p={p} open={(id) => setView({ v: 'read', id })} likes={() => setView({ v: 'likes' })} />}
      {view.v === 'read' && <Read key={view.id} p={p} passage={PASSAGE[view.id]} back={() => setView({ v: 'home' })} next={(id) => setView({ v: 'read', id })} />}
    </div>
  )
}

/* ---------------- what do you like? ---------------- */
function Likes({ p, done }: { p: Progress; done: () => void }) {
  const [on, setOn] = useState<Topic[]>(p.reading().likes ?? [])
  const flip = (t: Topic) => setOn((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]))
  const save = (likes: Topic[]) => { p.setLikes(likes); done() }
  return (
    <section className="card rd-likes">
      <span className="chiplabel">Reading</span>
      <h2>What do you like reading about?</h2>
      <p className="muted">Pick as many as you like. Stories and facts about these come first.</p>
      <div className="rd-topics">
        {TOPICS.map((t) => (
          <button key={t.id} className={`rd-topic ${on.includes(t.id) ? 'on' : ''}`} aria-pressed={on.includes(t.id)} onClick={() => flip(t.id)}>
            <span className="rd-ti">{t.icon}</span><b>{t.name}</b>{on.includes(t.id) && <span className="rd-tick">✓</span>}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="btn big" disabled={!on.length} onClick={() => save(on)}>Done</button>
        <button className="btn big ghost" onClick={() => save(TOPICS.map((t) => t.id))}>I like them all!</button>
      </div>
    </section>
  )
}

/* ---------------- home: what to read next ---------------- */
const topicOf = (ps: Passage) => TOPICS.find((t) => t.id === ps.topic)!
function Home({ p, open, likes }: { p: Progress; open: (id: string) => void; likes: () => void }) {
  const r = p.reading(), wy = p.en().wy, list = readingList(r, wy), next = list[0]
  const liked = TOPICS.filter((t) => r.likes?.includes(t.id))
  return (
    <>
      {next && (
        <section className="card rd-next">
          <span className="chiplabel">{r.done[next.id] ? 'Read it again' : 'Next for you'}</span>
          <div className="rd-nexthead">
            <span className="rd-bigicon">{topicOf(next).icon}</span>
            <div>
              <h2>{next.title}</h2>
              <p className="muted">{KIND_NAME[next.kind]} · {topicOf(next).name} · Year {next.year} · about {wordCount(next)} words · {next.qs.length} questions</p>
            </div>
          </div>
          <button className="btn big" onClick={() => open(next.id)}>📖 Read it</button>
        </section>
      )}
      <section className="card">
        <div className="rd-morehead">
          <h3>More to read</h3>
          <button className="link" onClick={likes}>You like: {liked.map((t) => t.icon).join(' ') || 'everything'} · change</button>
        </div>
        <div className="rd-list">
          {list.slice(1).map((ps) => {
            const d = r.done[ps.id]
            return (
              <button key={ps.id} className={`rd-item ${d ? 'read' : ''}`} onClick={() => open(ps.id)}>
                <span className="rd-ti">{topicOf(ps).icon}</span>
                <span><b>{ps.title}</b><span className="muted small">{KIND_NAME[ps.kind]} · Year {ps.year}</span></span>
                {d && <span className="done small">✓ {d.right}/{d.of}</span>}
              </button>
            )
          })}
        </div>
      </section>
    </>
  )
}

/* ---------------- reading a passage ---------------- */
/** Each piece of text read aloud: the title, headings and sentences, with where its words start in the timing list. */
interface Chunk { kind: 'title' | 'h' | 's'; text: string; at: number; sentence: number }
function chunks(ps: Passage): Chunk[] {
  const out: Chunk[] = []
  let at = 0, s = 0
  const add = (kind: Chunk['kind'], text: string) => { out.push({ kind, text, at, sentence: kind === 's' ? s++ : -1 }); at += words(text).length }
  add('title', ps.title)
  for (const para of ps.paras) { if (para.h) add('h', para.h); for (const x of para.s) add('s', x) }
  return out
}

type Phase = 'ask' | 'find' | 'found' | 'end'

function Read({ p, passage: ps, back, next }: { p: Progress; passage: Passage; back: () => void; next: (id: string) => void }) {
  const ch = useMemo(() => chunks(ps), [ps])
  const [qi, setQi] = useState(0)
  const [picked, setPicked] = useState<string[]>([])
  const [phase, setPhase] = useState<Phase>('ask')
  const [right, setRight] = useState(0)
  const [tries, setTries] = useState(0)
  const [wrongS, setWrongS] = useState(-1)
  const [coins, setCoins] = useState(0)
  // "show me where": sentences found by the child, out of those asked
  const [found, setFound] = useState({ n: 0, of: 0 })
  const q = ps.qs[qi], ev = q ? evidence(ps, q) : -1
  const choices = useMemo(() => (q ? shuffle([q.a, ...q.w]) : []), [q])
  const say = useReader(p, ps, ch)
  const aloud = useAloud(p, ps, say.stop)
  const marks = aloud.marks

  const choose = (c: string) => {
    if (phase !== 'ask' || picked.includes(c)) return
    const ok = c === q.a
    if (!picked.length) { p.passageAnswer(q.skill, ok); if (ok) setRight((n) => n + 1) }
    if (!ok) { setPicked((x) => [...x, c]); return }
    if (ev >= 0) setFound((f) => ({ ...f, of: f.of + 1 }))
    setPhase(ev >= 0 ? 'find' : 'found')
  }
  const tap = (s: number) => {
    if (phase !== 'find') return
    if (s === ev) { setPhase('found'); setTries(0); setFound((f) => ({ ...f, n: f.n + 1 })); return }
    setWrongS(s); setTimeout(() => setWrongS(-1), 700)
    if (tries + 1 >= 2) { setPhase('found'); setTries(2) } else setTries(1)
  }
  const nextQ = () => {
    say.stop()
    if (qi + 1 < ps.qs.length) { setQi(qi + 1); setPicked([]); setPhase('ask'); setTries(0); return }
    setCoins(p.passageDone(ps.id, right, ps.qs.length, found.n, found.of)); setPhase('end')
  }
  const after = readingList(p.reading(), p.en().wy).find((x) => x.id !== ps.id)
  const topic = topicOf(ps)

  return (
    <div className={`rd-wrap ${phase === 'find' ? 'finding' : ''}`}>
      <section className={`card rd-text ${ps.kind === 'poem' ? 'poem' : ''}`}>
        <div className="rd-texthead">
          <span className="chiplabel">{topic.icon} {topic.name} · {KIND_NAME[ps.kind]} · Year {ps.year}</span>
          <span className="rd-btns">
            {aloud.can && !aloud.busy && <button className="btn small ghost" onClick={() => void aloud.start()}>🎤 {aloud.result ? 'Read it again' : 'Read it aloud'}</button>}
            <button className="btn small ghost" onClick={say.playing ? say.stop : say.play} disabled={aloud.busy}>{say.playing ? '■ Stop' : '🔊 Read to me'}</button>
          </span>
        </div>
        <AloudBar s={aloud} />
        <AloudResult s={aloud} p={p} ps={ps} />
        <h2><Words c={ch[0]} active={say.word} marks={marks} /></h2>
        {groupParas(ps, ch).map((para, i) => (
          <div key={i} className="rd-para">
            {para.h && <h3><Words c={para.h} active={say.word} marks={marks} /></h3>}
            <p>
              {para.s.map((c) => {
                const cls = ['rd-s']
                if (phase === 'find') cls.push('pick')
                if (c.sentence === wrongS) cls.push('wrong')
                if (phase === 'found' && c.sentence === ev) cls.push(tries >= 2 ? 'shown' : 'ev')
                return <span key={c.sentence} className={cls.join(' ')} onClick={() => tap(c.sentence)} role={phase === 'find' ? 'button' : undefined}><Words c={c} active={say.word} marks={marks} />{' '}</span>
              })}
            </p>
          </div>
        ))}
      </section>

      <section className="card rd-q">
        {phase === 'end' ? (
          <div className="rd-end">
            <h2>{right === ps.qs.length ? 'Perfect reading!' : right >= ps.qs.length - 1 ? 'Great reading!' : 'Well done!'}</h2>
            <p>{right} of {ps.qs.length} right first time. +{coins} coins</p>
            <div className="row">
              {after && <button className="btn big" onClick={() => next(after.id)}>Next: {after.title}</button>}
              <button className="btn big ghost" onClick={back}>Back to Reading</button>
            </div>
          </div>
        ) : (
          <>
            <div className="dots">{ps.qs.map((_, i) => <i key={i} className={i < qi ? 'f' : i === qi ? 'c' : ''} />)}</div>
            <p className="rd-ask">{q.q}</p>
            <div className="rd-choices">
              {choices.map((c) => (
                <button key={c} className={`choice ${phase !== 'ask' && c === q.a ? 'ok' : ''} ${picked.includes(c) ? 'bad' : ''}`} onClick={() => choose(c)} disabled={picked.includes(c) || phase !== 'ask'}>{c}</button>
              ))}
            </div>
            {phase === 'ask' && picked.length > 0 && <p className="hint">Hint: {q.hint}</p>}
            {phase === 'find' && <p className="rd-find">✓ Right! Now show me where: <b>tap the sentence that tells you.</b>{tries > 0 && <span className="muted"> Not that one. Look again.</span>}</p>}
            {phase === 'found' && (
              <div className="row">
                <p className="okmsg">{ev < 0 ? (picked.length ? `It's "${q.a}". ${q.hint}` : 'Right!') : tries >= 2 ? `Here it is, in yellow. ${q.hint}` : 'Yes! That sentence is the clue.'}</p>
                <button className="btn" onClick={nextQ} autoFocus>{qi + 1 < ps.qs.length ? 'Next' : 'Finish'}</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

/** The chunks of each paragraph: its heading and sentences. */
function groupParas(ps: Passage, ch: Chunk[]): { h?: Chunk; s: Chunk[] }[] {
  let i = 1
  return ps.paras.map((para) => {
    const h = para.h ? ch[i++] : undefined
    const s = para.s.map(() => ch[i++])
    return { h, s }
  })
}

/**
 * A piece of text as words, the words being read aloud lit up ([from, to) in the timing list), and when reading it
 * aloud, each word marked: right, misread (with what was heard), skipped, tapped to hear, or not reached; live,
 * the next word to read too.
 */
function Words({ c, active, marks: wm }: { c: Chunk; active: [number, number]; marks?: WordMarks }) {
  return <>{words(c.text).map((w, i) => {
    const g = c.at + i, m = wm?.marks[g]
    const cls = ['rd-w']
    if (g >= active[0] && g < active[1]) cls.push('on')
    if (m && m !== 'none') cls.push('ra-' + m)
    if (m && wm?.paused?.[g]) cls.push('ra-pause')
    if (wm?.fixed?.[g]) cls.push('ra-fixed')
    if (wm?.next === g) cls.push(wm.stuck === g ? 'ra-stuck' : 'ra-next')
    const title = m === 'miss' ? (wm?.heard?.[g] ? `Heard "${wm.heard[g]}"` : 'Sounded different') : m === 'skip' ? 'Left out' : m === 'help' ? 'Tapped to hear' : undefined
    const tap = wm?.tap
    return <span key={i}>{i ? ' ' : ''}<span className={cls.join(' ')} title={title} onClick={tap ? (e) => { e.stopPropagation(); tap(g) } : undefined}>{w}</span></span>
  })}</>
}


/**
 * Read to me: the recorded passage (Inworld TTS, scripts/passage_audio.py) with a start time for each word, so the
 * word being read lights up. With no recording, the device's own voice reads each piece, lit up a piece at a time.
 */
function useReader(p: Progress, ps: Passage, ch: Chunk[]) {
  const [playing, setPlaying] = useState(false)
  const [word, setWord] = useState<[number, number]>([-1, -1])
  const run = useRef(0)
  const el = useRef<HTMLAudioElement | null>(null)
  const stop = () => {
    run.current++
    el.current?.pause()
    try { speechSynthesis.cancel() } catch { /* no speech */ }
    setPlaying(false); setWord([-1, -1])
  }
  useEffect(() => stop, [])
  const play = async () => {
    stop(); stopSpelling()
    const id = ++run.current, voice = p.spell().voice ?? 'maisie', base = `./audio/${voice}/p/${ps.id}`
    setPlaying(true)
    let times: number[] | null = null
    try { const r = await fetch(`${base}.json`); if (r.ok) times = (await r.json()).t } catch { /* none */ }
    if (id !== run.current) return
    if (times) {
      const a = (el.current ??= new Audio())
      a.src = `${base}.mp3`
      const tick = () => {
        if (id !== run.current) return
        const t = a.currentTime * 1000
        let i = 0
        while (i + 1 < times!.length && times![i + 1] <= t) i++
        setWord([i, i + 1])
        if (!a.paused && !a.ended) requestAnimationFrame(tick)
      }
      a.onended = () => { if (id === run.current) { setPlaying(false); setWord([-1, -1]) } }
      try { await a.play(); requestAnimationFrame(tick); return } catch { /* fall back to the device's voice */ }
    }
    for (const c of ch) {
      if (id !== run.current) return
      setWord([c.at, c.at + words(c.text).length])
      await speak(c.text)
    }
    if (id === run.current) { setPlaying(false); setWord([-1, -1]) }
  }
  return { playing, word, play, stop }
}
/** The device's voice for one piece of text: Australian if it has one, else British, else any English one. */
function speak(text: string): Promise<void> {
  return new Promise((done) => {
    try {
      const vs = speechSynthesis.getVoices(), v = vs.find((x) => x.lang.replace('_', '-') === 'en-AU') ?? vs.find((x) => x.lang.replace('_', '-') === 'en-GB') ?? vs.find((x) => x.lang.startsWith('en'))
      const u = new SpeechSynthesisUtterance(text)
      if (v) u.voice = v
      u.lang = v?.lang ?? 'en-AU'; u.rate = 0.9
      const t = setTimeout(done, 2000 + text.length * 120)
      u.onend = u.onerror = () => { clearTimeout(t); done() }
      speechSynthesis.speak(u)
    } catch { done() }
  })
}
