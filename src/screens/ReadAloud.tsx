import { useEffect, useRef, useState } from 'react'
import type { Progress } from '../lib/progress'
import { readOrder, words, type Passage } from '../english/passages'
import { sayWord, stop as stopAudio } from '../english/audio'
import {
  markReading, liveView, aloudCheer, passageWords, passageNames, saysWord, bare, LiveHeard,
  type Aloud, type LiveView, type Mark,
} from '../english/readAloud'
import { startLive, liveWorks, type Live } from '../english/liveStt'

/*
 * 🎤 Read it aloud. Live when the browser can: the microphone streams to live speech-to-text and each word turns
 * green as it's read, with a marker on the next word. Stuck on a word for a while, it glows: tap it to hear it
 * (a "helped" word). A word left out shows once two more words are read. At the end: the marks, and "Let's try
 * the tricky ones", where the child says each tricky word and hears straight away if it was right.
 * If live listening can't start, it records instead and marks the whole reading at the end.
 */

/** No new word read for this long: the next word glows, to tap and hear */
export const STUCK_MS = 4000
/** Longest reading: long passages take a slow reader about 2 minutes */
export const MAX_SECS = 180
/** Read to the end: stop by itself after this long with nothing new heard */
const END_QUIET_MS = 2000
/** Tricky words to practise after a reading */
const PRACTISE_MAX = 6

/** Marks to show on the words: live while reading, or the result after. */
export interface WordMarks {
  marks: (Mark | undefined)[]
  heard?: (string | undefined)[]
  paused?: boolean[]
  fixed?: boolean[]
  /** live: the next word to read, and the word glowing because the child seems stuck */
  next?: number
  stuck?: number
  /** live: tap a word to hear it */
  tap?: (g: number) => void
}

type Phase = 'idle' | 'ask' | 'live' | 'rec' | 'send' | 'err'

const COULDNT_HEAR = "I couldn't hear much of the reading. Hold the tablet close and read in a clear, loud voice."
/** Failures that recording instead wouldn't fix */
const FINAL_CODES = ['mic', 'limit', 'no_key', 'auth', 'key']

/** Everything for reading aloud on one passage. `quiet` stops Read to me. */
export function useAloud(p: Progress, ps: Passage, quiet: () => void) {
  const mic = useMic()
  const [phase, setPhase] = useState<Phase>('idle')
  const [err, setErr] = useState('')
  const [secs, setSecs] = useState(0)
  const [view, setView] = useState<LiveView | null>(null)
  const [stuck, setStuck] = useState(-1)
  const [result, setResult] = useState<{ a: Aloud; coins: number; live: boolean } | null>(null)
  const [shown, setShown] = useState(true)
  const [practise, setPractise] = useState(false)
  const live = useRef<Live | null>(null)
  const heard = useRef(new LiveHeard())
  const helped = useRef(new Set<number>())
  const gen = useRef(0)
  const timer = useRef(0)
  const t = useRef({ start: 0, move: 0, result: 0, next: -2, finishing: false })
  const viewRef = useRef<LiveView | null>(null)

  const can = p.store.mode === 'cloud' && !!p.child.settings.micReading && (liveWorks() || micWorks())
  useEffect(() => () => { gen.current++; live.current?.cancel(); clearInterval(timer.current) }, [])

  const fail = (m: string) => { setErr(m); setPhase('err') }
  const refresh = () => {
    const v = liveView(ps, heard.current.all(), heard.current.settled(), helped.current)
    if (v.next !== t.current.next) { t.current.next = v.next; t.current.move = performance.now(); setStuck(-1) }
    viewRef.current = v; setView(v)
  }
  const save = (a: Aloud, isLive: boolean) => {
    const coins = p.aloudDone({ id: ps.id, right: a.right, of: a.of, reached: a.reached, total: a.total, wcpm: a.wcpm, tricky: a.tricky, ...(isLive ? { helped: a.helped, selfFixed: a.selfFixed } : {}) })
    setResult({ a, coins, live: isLive }); setShown(true)
  }

  /** Stop listening live and mark the whole reading. */
  const finish = async (id: number, problem?: string) => {
    if (id !== gen.current || t.current.finishing) return
    t.current.finishing = true
    clearInterval(timer.current)
    setPhase('send'); setStuck(-1)
    await live.current?.stop()
    live.current = null
    if (id !== gen.current) return
    const a = markReading(ps, heard.current.all(), helped.current)
    setView(null); viewRef.current = null
    if (a.unheard) { fail(problem ?? COULDNT_HEAR); return }
    save(a, true); setPhase('idle')
  }
  const tick = (id: number) => {
    if (id !== gen.current) return
    const now = performance.now(), v = viewRef.current
    const s = Math.floor((now - t.current.start) / 1000)
    setSecs(s)
    if (s >= MAX_SECS) { void finish(id); return }
    if (v && v.next >= 0 && now - t.current.move > STUCK_MS) setStuck(v.next)
    // read to the end: nothing new heard for a moment (a final for the last words may never come)
    if (v && v.next < 0 && now - t.current.result > END_QUIET_MS) void finish(id)
  }

  const start = async () => {
    quiet(); stopAudio()
    setResult(null); setPractise(false); setErr(''); setSecs(0); setStuck(-1)
    const id = ++gen.current
    if (p.store.liveToken && liveWorks()) {
      setPhase('ask')
      try {
        const token = await p.store.liveToken()
        if (id !== gen.current) return
        heard.current = new LiveHeard(); helped.current = new Set()
        t.current = { start: 0, move: 0, result: 0, next: -2, finishing: false }
        const l = await startLive({
          token, prompts: passageNames(ps),
          onResult: (r, at) => { if (id !== gen.current) return; heard.current.add(r, at); t.current.result = performance.now(); refresh() },
          onError: (m) => { void finish(id, m) },
        })
        if (id !== gen.current) { l.cancel(); return }
        live.current = l
        t.current.start = t.current.move = t.current.result = performance.now()
        refresh(); setPhase('live')
        timer.current = window.setInterval(() => tick(id), 250)
        return
      } catch (e) {
        if (id !== gen.current) return
        if (FINAL_CODES.includes((e as { code?: string }).code ?? '')) { fail((e as Error).message); return }
        // anything else (no connection to the live service): record, and mark it all at the end
      }
    }
    setPhase('idle')
    await recordInstead(id)
  }
  const recordInstead = async (id: number) => {
    if (!micWorks() || !p.store.transcribe) { fail('Reading aloud does not work in this browser.'); return }
    const blob = await mic.record()
    if (!blob || id !== gen.current) return
    try {
      const got = await p.store.transcribe(blob)
      if (id !== gen.current) return
      const a = markReading(ps, got.words)
      if (a.unheard) { mic.fail(COULDNT_HEAR); return }
      save(a, false); mic.reset()
    } catch (e) { mic.fail((e as Error).message) }
  }

  /** While reading live: hear a word (it counts as helped). The microphone is muted while it plays. */
  const help = (g: number) => {
    const v = viewRef.current
    if (phase !== 'live' || !live.current || v?.marks[g] === 'ok') return
    helped.current.add(g)
    t.current.move = performance.now(); setStuck(-1)
    const l = live.current
    l.mute(true)
    void playWord(ps, g, p.spell().voice).finally(() => setTimeout(() => l.mute(false), 400))
    refresh()
  }
  const stop = () => { if (phase === 'live') void finish(gen.current); else mic.stop() }
  const cancel = () => {
    gen.current++; clearInterval(timer.current)
    live.current?.cancel(); live.current = null; mic.cancel()
    setPhase('idle'); setView(null); viewRef.current = null; setStuck(-1)
  }
  const reset = () => { setPhase('idle'); mic.reset() }

  const shownPhase: Phase = mic.s !== 'idle' ? mic.s : phase
  const marks: WordMarks | undefined = view && phase === 'live'
    ? { marks: view.marks, fixed: view.fixed, next: view.next, stuck, tap: help }
    : result && shown && !practise ? { marks: result.a.marks, heard: result.a.heard, paused: result.a.paused, fixed: result.a.fixed } : undefined
  return {
    can, phase: shownPhase, busy: shownPhase !== 'idle' && shownPhase !== 'err', err: mic.s === 'err' ? mic.err : err,
    secs: mic.s !== 'idle' ? mic.secs : secs, stuck: stuck >= 0, marks, result, shown, practise,
    start, stop, cancel, reset,
    toggleShown: () => setShown(!shown),
    setPractise,
  }
}
export type AloudState = ReturnType<typeof useAloud>

/** The bar above the text while reading aloud: listening, checking, or what went wrong. */
export function AloudBar({ s }: { s: AloudState }) {
  if (s.phase === 'idle') return null
  return (
    <div className={`ra-bar ${s.phase}`} role="status">
      {s.phase === 'ask' && <span>🎤 Getting the microphone ready…</span>}
      {(s.phase === 'live' || s.phase === 'rec') && (
        <>
          <span className="ra-dot" />
          <span><b>Listening {clock(s.secs)}</b> {s.stuck ? 'Stuck? Tap the glowing word to hear it.' : s.phase === 'live' ? 'Read it out loud. Words turn green as you read them.' : 'Read it out loud, from the title to the end.'}</span>
          <button className="btn small" onClick={s.stop}>I'm done</button>
          <button className="btn small ghost" onClick={s.cancel}>Cancel</button>
        </>
      )}
      {s.phase === 'send' && <span>👂 Checking your reading…</span>}
      {s.phase === 'err' && <><span>{s.err}</span><button className="btn small ghost" onClick={s.reset}>OK</button></>}
    </div>
  )
}

/** How the reading went: a cheer, words right, speed, and the tricky words, to hear or practise. */
export function AloudResult({ s, p, ps }: { s: AloudState; p: Progress; ps: Passage }) {
  if (!s.result || s.phase !== 'idle') return null
  const { a, coins, live } = s.result
  if (s.practise) return <Practise p={p} ps={ps} a={a} done={() => s.setPractise(false)} />
  const tricky = trickyWords(a, ps)
  return (
    <div className="ra-result">
      <div className="ra-head">
        <b>{aloudCheer(a)}</b>
        <span>{a.right} of {a.of} words right{a.wcpm ? ` · ${a.wcpm} words a minute` : ''}{coins ? ` · +${coins} coins` : ''}</span>
        <button className="link small" onClick={s.toggleShown}>{s.shown ? 'Hide colours' : 'Show colours'}</button>
      </div>
      {a.selfFixed > 0 && <p className="ra-note">✓ You fixed {a.selfFixed === 1 ? 'a word' : `${a.selfFixed} words`} yourself. Good readers do that!</p>}
      {tricky.length > 0 && (
        <div className="ra-tricky">
          <span>Tricky words, tap to hear:</span>
          {tricky.map(({ w, g }) => <button key={w} className="ra-chip" onClick={() => void playWord(ps, g, p.spell().voice)}>{w}</button>)}
          {live && liveWorks() && p.store.liveToken && <button className="btn small" onClick={() => s.setPractise(true)}>⭐ Let's try the tricky ones</button>}
        </div>
      )}
      {s.shown && (
        <p className="muted small ra-key">
          <span className="ra-ok">green</span>: read right · <span className="ra-miss">orange</span>: sounded different · <span className="ra-skip">red line</span>: left out
          {a.marks.includes('help') ? <> · <span className="ra-help">blue</span>: you tapped to hear it</> : null}
          {a.paused.some(Boolean) ? <> · <span className="ra-pause">dot</span>: a long stop before it</> : null}
        </p>
      )}
    </div>
  )
}

/** The tricky words of a reading, each once, with where it first is in the passage. */
export function trickyWords(a: Aloud, ps: Passage): { w: string; g: number }[] {
  const pw = passageWords(ps), seen = new Set<string>(), out: { w: string; g: number }[] = []
  a.marks.forEach((m, g) => {
    const w = bare(pw[g].w)
    if ((m === 'miss' || m === 'skip' || m === 'help') && w && !seen.has(w.toLowerCase())) { seen.add(w.toLowerCase()); out.push({ w, g }) }
  })
  return out.slice(0, PRACTISE_MAX)
}

/** The sentence (or title or heading) a word is in, as words, and where the word is in it. */
function sentenceOf(ps: Passage, g: number): { ws: string[]; at: number } {
  let start = 0
  for (const text of readOrder(ps)) {
    const ws = words(text)
    if (g < start + ws.length) return { ws, at: g - start }
    start += ws.length
  }
  return { ws: [], at: -1 }
}

/**
 * "Let's try the tricky ones": each tricky word in its sentence. The child says it, and live speech-to-text
 * says straight away if it was right. They can hear it first, or skip it.
 */
function Practise({ p, ps, a, done }: { p: Progress; ps: Passage; a: Aloud; done: () => void }) {
  const list = useRef(trickyWords(a, ps)).current
  const [k, setK] = useState(0)
  const [state, setState] = useState<'ask' | 'listen' | 'yes' | 'no' | 'end' | 'err'>('ask')
  const [said, setSaid] = useState<string[]>([])
  const [coins, setCoins] = useState(0)
  const [err, setErr] = useState('')
  const live = useRef<Live | null>(null)
  const cur = useRef({ k: 0, waitFinal: false, interim: false, busy: false })
  const saidRef = useRef<string[]>([])

  useEffect(() => {
    let alive = true
    void (async () => {
      try {
        const token = await p.store.liveToken!()
        if (!alive) return
        const l = await startLive({ token, prompts: list.map((x) => x.w), onResult, onError: (m) => { if (alive && cur.current.k < list.length) { setErr(m); setState('err') } } })
        if (!alive) { l.cancel(); return }
        live.current = l; setState('listen')
      } catch (e) { if (alive) { setErr((e as Error).message === 'timeout' || (e as Error).message === 'connect' ? 'Could not start listening. Try again later.' : (e as Error).message); setState('err') } }
    })()
    return () => { alive = false; live.current?.cancel() }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onResult = (r: { transcript?: string; isFinal?: boolean }) => {
    const c = cur.current
    // is a turn still open (more of it to come)? Tracked even while showing "Yes!", so the next word starts clean
    c.interim = !r.isFinal
    if (c.busy || c.k >= list.length) return
    if (c.waitFinal) { if (r.isFinal) c.waitFinal = false; return }
    const ws = words(r.transcript ?? '')
    if (saysWord(list[c.k].w, ws)) {
      c.busy = true
      saidRef.current = [...saidRef.current, list[c.k].w]; setSaid(saidRef.current); setState('yes')
      setTimeout(() => advance(), 1100)
    } else if (r.isFinal && ws.length) setState('no')
  }
  const advance = () => {
    const c = cur.current
    // the words of this try are still coming: finish the turn and ignore them
    if (c.interim) { live.current?.endTurn(); c.waitFinal = true; setTimeout(() => { c.waitFinal = false }, 1500) }
    c.interim = false; c.busy = false; c.k++
    setK(c.k)
    if (c.k >= list.length) void end()
    else setState('listen')
  }
  const end = async () => {
    setState('end')
    await live.current?.stop(); live.current = null
    setCoins(p.aloudPractised(ps.id, saidRef.current))
  }
  const hear = () => {
    const l = live.current, g = list[cur.current.k]?.g
    if (g === undefined) return
    l?.mute(true)
    void playWord(ps, g, p.spell().voice).finally(() => setTimeout(() => l?.mute(false), 400))
  }

  if (state === 'end' || state === 'err') {
    return (
      <div className="ra-result ra-practise">
        {state === 'err' ? <p>{err}</p> : <p><b>{said.length === list.length ? 'You got them all!' : `You said ${said.length} of ${list.length} tricky words.`}</b>{coins ? ` +${coins} coins` : ''}</p>}
        {said.length > 0 && <p>{said.map((w) => <span key={w} className="ra-chip ok">✓ {w}</span>)}</p>}
        <button className="btn small" onClick={done}>Done</button>
      </div>
    )
  }
  const { w, g } = list[k], sent = sentenceOf(ps, g)
  return (
    <div className="ra-result ra-practise">
      <div className="ra-head"><b>Let's try the tricky ones</b><span className="muted">{k + 1} of {list.length}</span></div>
      <p className="ra-sent">{sent.ws.map((x, i) => <span key={i}>{i ? ' ' : ''}{i === sent.at ? <mark>{x}</mark> : x}</span>)}</p>
      <p className="ra-say">Say <b>{w}</b></p>
      <p className="ra-state" role="status">
        {state === 'ask' && '🎤 Getting ready…'}
        {state === 'listen' && <><span className="ra-dot" /> Listening…</>}
        {state === 'yes' && <span className="ra-ok">✓ Yes! That's it.</span>}
        {state === 'no' && "Not quite. Tap 🔊 to hear it, then say it again."}
      </p>
      <div className="row">
        <button className="btn small ghost" onClick={hear}>🔊 Hear it</button>
        <button className="btn small ghost" onClick={() => { if (!cur.current.busy) advance() }} disabled={state === 'ask'}>Skip</button>
        <button className="link small" onClick={() => void end()}>Finish</button>
      </div>
    </div>
  )
}

/* ---------------- hearing one word ---------------- */
const timesCache: Record<string, Promise<number[] | null>> = {}
let wordEl: HTMLAudioElement | null = null
/**
 * Say one word of a passage: cut from the passage's Read to me recording (the same voice, every word timed), or
 * if there is none, the spelling voice or the device's voice.
 */
export async function playWord(ps: Passage, g: number, voice = 'maisie'): Promise<void> {
  stopAudio()
  const base = `./audio/${voice}/p/${ps.id}`
  timesCache[base] ??= fetch(`${base}.json`).then((r) => (r.ok ? r.json() : null)).then((j) => j?.t ?? null).catch(() => null)
  const t = await timesCache[base]
  const word = bare(passageWords(ps)[g]?.w ?? '')
  if (t && t[g] !== undefined) {
    const a = (wordEl ??= new Audio())
    const from = t[g] / 1000, to = t[g + 1] !== undefined ? t[g + 1] / 1000 : from + 0.8
    try {
      if (!a.src.endsWith(`${base.slice(1)}.mp3`)) a.src = `${base}.mp3`
      a.currentTime = from
      await a.play()
      await new Promise<void>((ok) => {
        const end = () => { a.pause(); a.ontimeupdate = null; clearTimeout(cap); ok() }
        const cap = setTimeout(end, (to - from) * 1000 + 600)
        a.ontimeupdate = () => { if (a.currentTime >= to - 0.03) end() }
      })
      return
    } catch { /* fall back to the word on its own */ }
  }
  await sayWord(word.toLowerCase())
}

/* ---------------- recording, when live listening can't start ---------------- */
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
/** Recording works in this browser (a secure page with a microphone API) */
export const micWorks = () => typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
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
