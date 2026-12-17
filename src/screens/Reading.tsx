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
import { markReading, aloudCheer, type Aloud } from '../english/readAloud'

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
  const mic = useMic()
  const [aloud, setAloud] = useState<{ a: Aloud; coins: number } | null>(null)
  const [showMarks, setShowMarks] = useState(true)
  const canMic = p.store.mode === 'cloud' && !!p.child.settings.micReading && !!p.store.transcribe && micWorks()
  const readAloud = async () => {
    say.stop(); stopSpelling(); setAloud(null)
    const blob = await mic.record()
    if (!blob) return
    try {
      const heard = await p.store.transcribe!(blob)
      const a = markReading(ps, heard.words)
      if (a.unheard) { mic.fail("I couldn't hear much of the reading. Hold the tablet close and read in a clear, loud voice."); return }
      const coins = p.aloudDone({ id: ps.id, right: a.right, of: a.of, reached: a.reached, total: a.total, wcpm: a.wcpm, tricky: a.tricky })
      setAloud({ a, coins }); setShowMarks(true); mic.reset()
    } catch (e) { mic.fail((e as Error).message) }
  }
  const marks = showMarks ? aloud?.a : undefined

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
            {canMic && mic.s === 'idle' && <button className="btn small ghost" onClick={readAloud}>🎤 {aloud ? 'Read it again' : 'Read it aloud'}</button>}
            <button className="btn small ghost" onClick={say.playing ? say.stop : say.play} disabled={mic.s === 'rec' || mic.s === 'ask'}>{say.playing ? '■ Stop' : '🔊 Read to me'}</button>
          </span>
        </div>
        {mic.s !== 'idle' && (
          <div className={`ra-bar ${mic.s}`} role="status">
            {mic.s === 'ask' && <span>🎤 Getting the microphone ready…</span>}
            {mic.s === 'rec' && <><span className="ra-dot" /> <span><b>Listening {clock(mic.secs)}</b> Read it out loud, from the title to the end.</span><button className="btn small" onClick={mic.stop}>I'm done</button><button className="btn small ghost" onClick={mic.cancel}>Cancel</button></>}
            {mic.s === 'send' && <span>👂 Checking your reading…</span>}
            {mic.s === 'err' && <><span>{mic.err}</span><button className="btn small ghost" onClick={mic.reset}>OK</button></>}
          </div>
        )}
        {aloud && mic.s === 'idle' && <AloudResult r={aloud} shown={showMarks} toggle={() => setShowMarks(!showMarks)} />}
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
 * A piece of text as words, the words being read aloud lit up ([from, to) in the timing list), and after reading
 * it aloud, each word marked: right, misread (with what was heard), skipped or not reached.
 */
function Words({ c, active, marks }: { c: Chunk; active: [number, number]; marks?: Aloud }) {
  return <>{words(c.text).map((w, i) => {
    const g = c.at + i, m = marks?.marks[g]
    const cls = ['rd-w']
    if (g >= active[0] && g < active[1]) cls.push('on')
    if (m && m !== 'none') cls.push('ra-' + m)
    if (m && marks?.paused[g]) cls.push('ra-pause')
    const title = m === 'miss' ? `Heard "${marks?.heard[g] ?? '?'}"` : m === 'skip' ? 'Left out' : undefined
    return <span key={i}>{i ? ' ' : ''}<span className={cls.join(' ')} title={title}>{w}</span></span>
  })}</>
}

/** How the reading aloud went: a cheer, words right, speed, and the tricky words to tap and hear. */
function AloudResult({ r: { a, coins }, shown, toggle }: { r: { a: Aloud; coins: number }; shown: boolean; toggle: () => void }) {
  return (
    <div className="ra-result">
      <div className="ra-head">
        <b>{aloudCheer(a)}</b>
        <span>{a.right} of {a.of} words right{a.wcpm ? ` · ${a.wcpm} words a minute` : ''}{coins ? ` · +${coins} coins` : ''}</span>
        <button className="link small" onClick={toggle}>{shown ? 'Hide colours' : 'Show colours'}</button>
      </div>
      {a.tricky.length > 0 && (
        <p className="ra-tricky">Tricky words, tap to hear: {a.tricky.slice(0, 10).map((w) => <button key={w} className="ra-chip" onClick={() => void speak(w)}>{w}</button>)}</p>
      )}
      {shown && <p className="muted small ra-key"><span className="ra-ok">green</span>: read right · <span className="ra-miss">orange</span>: sounded different · <span className="ra-skip">red line</span>: left out{a.paused.some(Boolean) ? <> · <span className="ra-pause">dot</span>: a long stop before it</> : null}</p>}
    </div>
  )
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
/** Recording works in this browser (a secure page with a microphone API) */
const micWorks = () => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
/** Longest recording: long passages take a slow reader about 2 minutes */
export const MAX_SECS = 180
/** A format the speech service takes: WebM/Opus (Chrome, Firefox, Android) or MP4/AAC (Safari, iPad) */
const MIME = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']

/**
 * The microphone: `record()` asks for it, records until `stop()` (or MAX_SECS) and gives the recording, or null
 * if cancelled or refused. While the recording is being checked the state is 'send'.
 */
function useMic() {
  const [s, setS] = useState<'idle' | 'ask' | 'rec' | 'send' | 'err'>('idle')
  const [secs, setSecs] = useState(0)
  const [err, setErr] = useState('')
  const rec = useRef<MediaRecorder | null>(null)
  const cancelled = useRef(false)
  const end = () => { const r = rec.current; if (r && r.state !== 'inactive') r.stop() }
  useEffect(() => () => { cancelled.current = true; end() }, [])
  const fail = (m: string) => { setErr(m); setS('err') }
  const record = async (): Promise<Blob | null> => {
    cancelled.current = false; setSecs(0); setS('ask')
    let stream: MediaStream
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }) } catch {
      fail('The microphone is off for this app. Allow the microphone in the browser settings, then try again.'); return null
    }
    const type = MIME.find((m) => MediaRecorder.isTypeSupported?.(m))
    const r = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 })
    rec.current = r
    const parts: Blob[] = []
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
    const t0 = Date.now()
    const tick = setInterval(() => { const n = Math.floor((Date.now() - t0) / 1000); setSecs(n); if (n >= MAX_SECS) end() }, 250)
    const done = new Promise<void>((ok) => { r.onstop = () => ok() })
    r.start(1000)
    setS('rec')
    await done
    clearInterval(tick)
    stream.getTracks().forEach((t) => t.stop())
    if (cancelled.current) { setS('idle'); return null }
    const blob = new Blob(parts, { type: r.mimeType || type || 'audio/webm' })
    if (Date.now() - t0 < 3000 || blob.size < 2000) { fail('That was very short. Tap Read it aloud and read the whole thing.'); return null }
    setS('send')
    return blob
  }
  return { s, secs, err, record, stop: end, cancel: () => { cancelled.current = true; end() }, fail, reset: () => setS('idle') }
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
