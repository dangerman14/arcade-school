import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { TopBar } from './Hub'
import { WORDS, PATTERN, PATTERNS, focusRange, type SpellWord } from '../english/words'
import { pickSession, currentList, compare, summary, MASTERED, type Mode } from '../english/spelling'
import { sayTest, sayWord, saySentence, stop } from '../english/audio'

type View = { v: 'home' } | { v: 'practice'; words: SpellWord[]; label: string } | { v: 'bank' }

export function Spelling({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const [view, setView] = useState<View>({ v: 'home' })
  useEffect(() => () => stop(), [])
  const year = Math.max(1, Math.min(4, p.child.year_level))
  const start = (mode: Mode, label: string) => {
    const words = pickSession(p.spell(), year, mode)
    if (words.length) setView({ v: 'practice', words, label })
  }
  return (
    <div className="page spell">
      <TopBar p={p} go={go} back />
      {view.v === 'home' && <Home p={p} year={year} start={start} bank={() => setView({ v: 'bank' })} />}
      {view.v === 'practice' && <Practice key={view.words.map((w) => w.w).join()} p={p} words={view.words} label={view.label} done={() => setView({ v: 'home' })} again={() => start({ kind: 'auto' }, 'Practice')} />}
      {view.v === 'bank' && <Bank p={p} year={year} back={() => setView({ v: 'home' })} start={start} />}
    </div>
  )
}

/* ---------------- Home ---------------- */
function Home({ p, year, start, bank }: { p: Progress; year: number; start: (m: Mode, label: string) => void; bank: () => void }) {
  const s = p.spell(), sum = summary(s), list = PATTERN[currentList(s, year)]
  return (
    <>
      <section className="card sp-home">
        <span className="chiplabel">Spelling · Year {list.year} words</span>
        <h2>Now learning: {list.title}</h2>
        <p className="muted">{list.tip}</p>
        <div className="row">
          <button className="btn big" onClick={() => start({ kind: 'auto' }, 'Practice')}>▶ Practise 10 words</button>
          <button className="btn big ghost" disabled={!sum.starred} onClick={() => start({ kind: 'starred' }, 'My words')}>★ My words ({sum.starred})</button>
          <button className="btn big ghost" onClick={bank}>Word bank</button>
        </div>
        <p className="muted small">You hear the word, then a sentence with it, then the word again. Tap ★ on any word to add it to My words, and it will come up more often.</p>
      </section>
      <div className="cols">
        <section className="card">
          <h3>Your spelling</h3>
          <div className="statrow">
            <div><b>{sum.tried}</b><span>words tried</span></div>
            <div><b>{sum.mastered}</b><span>mastered</span></div>
            <div><b>{p.child.stats.spelled ?? 0}</b><span>right first time</span></div>
          </div>
        </section>
        <section className="card">
          <h3>Tricky words</h3>
          {sum.tricky.length ? <p>{sum.tricky.map((w) => <button key={w} className="chip sp-chip" onClick={() => void sayWord(w)}>{w}</button>)}</p> : <p className="muted">Words you miss more than once show up here.</p>}
        </section>
      </div>
    </>
  )
}

/* ---------------- Practice ---------------- */
type Phase = 'write' | 'right' | 'wrong' | 'again' | 'got' | 'missed'
const ROWS = ['qwertyuiop', 'asdfghjkl\'', 'zxcvbnm']

function Practice({ p, words, label, done, again }: { p: Progress; words: SpellWord[]; label: string; done: () => void; again: () => void }) {
  const [i, setI] = useState(0)
  const [input, setInput] = useState('')
  const [first, setFirst] = useState('')
  const [phase, setPhase] = useState<Phase>('write')
  const [results, setResults] = useState<{ w: string; right: boolean }[]>([])
  const x = words[i], finished = i >= words.length

  // say each new word as it comes up
  useEffect(() => { if (x) void sayTest(x.w) }, [x])

  const typing = phase === 'write' || phase === 'again'
  const press = useCallback((k: string) => {
    if (!x || !typing) return
    if (k === 'back') setInput((v) => v.slice(0, -1))
    else setInput((v) => (v.length < x.w.length ? v + k : v))
  }, [x, typing])

  const check = useCallback(() => {
    if (!x || !input) return
    const right = input === x.w
    if (phase === 'write') {
      p.spellWord(x.w, right)
      setResults((r) => [...r, { w: x.w, right }])
      setFirst(input)
      setPhase(right ? 'right' : 'wrong')
      if (!right) void sayWord(x.w)
    } else if (phase === 'again') setPhase(right ? 'got' : 'missed')
  }, [x, input, phase, p])

  const next = useCallback(() => { stop(); setI((n) => n + 1); setInput(''); setFirst(''); setPhase('write') }, [])
  const cover = useCallback(() => { setInput(''); setPhase('again'); void sayWord(x.w) }, [x])

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (/^[a-z']$/.test(k)) { press(k); e.preventDefault() }
      else if (k === 'backspace') { press('back'); e.preventDefault() }
      else if (k === 'enter') {
        e.preventDefault()
        if (typing) check(); else if (phase === 'wrong') cover(); else next()
      }
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [press, check, next, cover, typing, phase])

  if (finished) {
    const ok = results.filter((r) => r.right).length
    return (
      <section className="card sp-end">
        <h2>{ok === results.length ? 'Every word right first time!' : `${ok} of ${results.length} right first time`}</h2>
        <p className="muted">{ok < results.length ? 'The words you missed will come back tomorrow. Tap ★ to add any word to My words.' : 'Great spelling. Tap ★ on any word you want to keep practising.'}</p>
        <div className="sp-results">
          {results.map((r) => (
            <div key={r.w} className={`sp-res ${r.right ? 'ok' : 'bad'}`}>
              <span>{r.right ? '✓' : '✗'}</span>
              <button className="sp-say" onClick={() => void sayWord(r.w)}>{r.w}</button>
              <Star p={p} w={r.w} />
            </div>
          ))}
        </div>
        <div className="row"><button className="btn big" onClick={again}>Practise more</button><button className="btn big ghost" onClick={done}>Done</button></div>
      </section>
    )
  }

  const pat = PATTERN[x.pattern]
  const show = phase === 'right' || phase === 'wrong' || phase === 'missed'
  return (
    <section className="card sp-practice">
      <div className="sp-head">
        <span className="chiplabel">{label} · word {i + 1} of {words.length}</span>
        <span className="sp-dots">{words.map((w, k) => <i key={w.w} className={k < results.length ? (results[k].right ? 'ok' : 'bad') : k === i ? 'now' : ''} />)}</span>
        <Star p={p} w={x.w} big />
      </div>
      <div className="sp-listen">
        <button className="btn big" onClick={() => void sayWord(x.w)}>🔊 Word</button>
        <button className="btn big ghost" onClick={() => void saySentence(x.w)}>🔊 Sentence</button>
      </div>

      {typing && (
        <>
          <p className="sp-ask">{phase === 'again' ? 'Now cover it up and write it again.' : 'Spell the word you hear.'}</p>
          <div className="sp-boxes" aria-label="Your spelling">
            {[...x.w].map((_, k) => <span key={k} className={`sp-box ${k === input.length ? 'cur' : ''}`}>{input[k] ?? ''}</span>)}
          </div>
          <div className="sp-keys">
            {ROWS.map((r) => <div key={r}>{[...r].map((k) => <button key={k} className="sp-key" onClick={() => press(k)} aria-label={k === '\'' ? 'apostrophe' : k}>{k}</button>)}</div>)}
            <div>
              <button className="sp-key wide" onClick={() => press('back')} aria-label="delete">⌫</button>
              <button className="btn big" disabled={!input} onClick={check}>Check ✓</button>
            </div>
          </div>
        </>
      )}

      {show && (
        <div className={`sp-feedback ${phase === 'right' ? 'ok' : 'bad'}`}>
          {phase === 'right' && <h3>Correct! +3 coins</h3>}
          {phase === 'wrong' && <><p className="muted">You wrote</p><div className="sp-word">{compare(first, x.w).map((c, k) => <span key={k} className={c.m === 'ok' ? '' : c.m}>{c.ch}</span>)}</div></>}
          {phase === 'missed' && <p className="muted">Not quite. Here it is again: we'll practise it tomorrow.</p>}
          {phase !== 'right' && <p className="muted">The spelling is</p>}
          <Spelt x={x} />
          <p className="sp-tip"><b>{pat.title}:</b> {pat.tip}</p>
          <div className="row">
            {phase === 'wrong'
              ? <button className="btn big" onClick={cover}>Look, say, then cover it and write it again</button>
              : <button className="btn big" onClick={next}>{i + 1 < words.length ? 'Next word →' : 'Finish'}</button>}
          </div>
        </div>
      )}
      {phase === 'got' && (
        <div className="sp-feedback ok">
          <h3>Got it!</h3>
          <Spelt x={x} />
          <div className="row"><button className="btn big" onClick={next}>{i + 1 < words.length ? 'Next word →' : 'Finish'}</button></div>
        </div>
      )}
    </section>
  )
}

/** The correct spelling, with the tricky part highlighted. */
function Spelt({ x }: { x: SpellWord }) {
  const r = focusRange(x)
  if (!r) return <div className="sp-word">{x.w}</div>
  return <div className="sp-word">{x.w.slice(0, r[0])}<mark>{x.w.slice(r[0], r[1])}</mark>{x.w.slice(r[1])}</div>
}

function Star({ p, w, big }: { p: Progress; w: string; big?: boolean }) {
  const on = !!p.spell().w[w]?.star
  return (
    <button className={`sp-star ${on ? 'on' : ''} ${big ? 'big' : ''}`} onClick={() => p.starWord(w, !on)} aria-pressed={on} aria-label={on ? `Remove ${w} from My words` : `Add ${w} to My words`} title={on ? 'In My words' : 'Add to My words'}>
      {on ? '★' : '☆'}{big && <span>{on ? ' In My words' : ' Add to My words'}</span>}
    </button>
  )
}

/* ---------------- Word bank ---------------- */
function Bank({ p, year, back, start }: { p: Progress; year: number; back: () => void; start: (m: Mode, label: string) => void }) {
  const [y, setY] = useState(year)
  const s = p.spell(), cur = currentList(s, year)
  const lists = useMemo(() => PATTERNS.filter((x) => x.year === y), [y])
  return (
    <section className="card sp-bank">
      <div className="sp-head">
        <h2>Word bank</h2>
        <button className="btn ghost" onClick={back}>← Back</button>
      </div>
      <p className="muted">Tap a word to hear it. Tap ★ to add it to My words. Dots show how well each word is learnt.</p>
      <div className="seg">{[1, 2, 3, 4].map((n) => <button key={n} className={n === y ? 'on' : ''} onClick={() => setY(n)}>Year {n}</button>)}</div>
      {lists.map((l) => (
        <div key={l.id} className={`sp-list ${l.id === cur ? 'cur' : ''}`}>
          <div className="sp-lhead">
            <div><h3>{l.title}{l.id === cur && <span className="badge">Now learning</span>}</h3><p className="muted small">{l.tip}</p></div>
            <div className="row">
              <button className="btn small" onClick={() => start({ kind: 'list', id: l.id }, l.title)}>Practise</button>
              {l.id !== cur && <button className="btn small ghost" onClick={() => p.setSpellList(l.id)}>Learn this list next</button>}
            </div>
          </div>
          <div className="sp-words">
            {WORDS.filter((w) => w.pattern === l.id).map((w) => {
              const pr = s.w[w.w]
              return (
                <span key={w.w} className="sp-wchip">
                  <button className="sp-say" onClick={() => void sayWord(w.w)}>{w.w}</button>
                  <span className="sp-pips" title={pr?.b ? `${pr.b} of ${MASTERED}` : 'not tried yet'}>{Array.from({ length: MASTERED }, (_, k) => <i key={k} className={k < (pr?.b ?? 0) ? 'on' : ''} />)}</span>
                  <Star p={p} w={w.w} />
                </span>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}
