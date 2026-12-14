import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Progress } from '../lib/progress'
import type { Screen } from '../App'
import { TopBar } from './Hub'
import { WORDS, PATTERN, PATTERNS, SPELL_TOP, OWN, OWN_ID, type SpellWord, type Pattern } from '../english/words'
import { pickSession, currentList, compare, summary, spellYear, testPassed, testMisses, MASTERED, TEST_SIZE, SESSION, type Mode, type Pen } from '../english/spelling'
import { sayTest, sayWord, saySentence, stop, setVoice, hasSentence, VOICES } from '../english/audio'
import { SpellInput, Spelt, startPen, typed } from './SpellInput'

type View = { v: 'home' } | { v: 'practice'; words: SpellWord[]; label: string; test?: string } | { v: 'bank' }

export function Spelling({ p, go }: { p: Progress; go: (s: Screen) => void }) {
  const [view, setView] = useState<View>({ v: 'home' })
  useEffect(() => () => stop(), [])
  // the school year: a spelling year a parent set is applied inside the spelling functions
  const year = p.child.year_level
  setVoice(p.spell().voice)
  const start = (mode: Mode, label: string) => {
    const words = pickSession(p.spell(), year, mode)
    if (words.length) setView({ v: 'practice', words, label, test: mode.kind === 'test' ? mode.id : undefined })
  }
  return (
    <div className="page spell">
      <TopBar p={p} go={go} back />
      {view.v === 'home' && <Home p={p} year={year} start={start} bank={() => setView({ v: 'bank' })} />}
      {view.v === 'practice' && <Practice key={view.words.map((w) => w.w).join()} p={p} year={year} words={view.words} label={view.label} test={view.test} done={() => setView({ v: 'home' })} again={() => start({ kind: 'auto' }, 'Practice')} />}
      {view.v === 'bank' && <Bank p={p} year={year} back={() => setView({ v: 'home' })} start={start} />}
    </div>
  )
}

/* ---------------- Home ---------------- */
function Home({ p, year, start, bank }: { p: Progress; year: number; start: (m: Mode, label: string) => void; bank: () => void }) {
  const s = p.spell(), sum = summary(s), list = PATTERN[currentList(s, year)]
  const testable = pickSession(s, year, { kind: 'test', id: list.id }).length
  const voice = s.voice ?? VOICES[0].id
  const ownLeft = OWN.filter((w) => (s.w[w.w]?.b ?? 0) < MASTERED).length
  return (
    <>
      {OWN.length > 0 && (
        <section className="card sp-own">
          <span className="chiplabel">Our words</span>
          <h2>{ownLeft ? `${ownLeft} of ${OWN.length} words to learn` : `All ${OWN.length} words learnt!`}</h2>
          <p className="muted">Words added just for you. They come first when you practise.</p>
          <div className="row">
            <button className="btn big" onClick={() => start({ kind: 'list', id: OWN_ID }, 'Our words')}>▶ Practise our words</button>
            {ownLeft > 0 && <button className="btn big ghost" onClick={() => start({ kind: 'test', id: OWN_ID }, 'Our words test')}>Test: spell all {ownLeft}</button>}
          </div>
        </section>
      )}
      <section className="card sp-home">
        <span className="chiplabel">Spelling · Year {list.year} words</span>
        <h2>Now learning: {list.title}</h2>
        <p className="muted">{list.tip}</p>
        <div className="row">
          <button className="btn big" onClick={() => start({ kind: 'auto' }, 'Practice')}>▶ Practise {SESSION} words</button>
          <button className="btn big ghost" disabled={!sum.starred} onClick={() => start({ kind: 'starred' }, 'My words')}>★ My words ({sum.starred})</button>
          <button className="btn big ghost" onClick={bank}>Word bank</button>
        </div>
        <p className="muted small">You hear the word, then a sentence with it, then the word again. Tap ★ on any word to add it to My words, and it will come up more often.</p>
        {testable > 0 && (
          <div className="sp-test">
            <div>
              <b>Too easy?</b> Take the test for this list: spell {testable} words. Get {testable - testMisses(testable) === testable ? 'them all' : `${testable - testMisses(testable)} of ${testable}`} right first time and you move on to the next list.
            </div>
            <button className="btn" onClick={() => start({ kind: 'test', id: list.id }, 'List test')}>Take the list test</button>
          </div>
        )}
        <div className="sp-voice">
          <span className="muted small">Voice</span>
          <div className="seg">
            {VOICES.map((v) => (
              <button key={v.id} className={v.id === voice ? 'on' : ''} onClick={() => { p.setSpellVoice(v.id); setVoice(v.id); void sayWord(WORDS.find((w) => w.pattern === list.id)!.w) }}>
                {v.name} <span className="small">· {v.accent}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="cols">
        <section className="card">
          <h3>Your spelling</h3>
          <div className="statrow">
            <div><b>{sum.tried}</b><span>words tried</span></div>
            <div><b>{sum.mastered}</b><span>words learnt</span></div>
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

function Practice({ p, year, words, label, test, done, again }: { p: Progress; year: number; words: SpellWord[]; label: string; test?: string; done: () => void; again: () => void }) {
  const [i, setI] = useState(0)
  const [input, setInput] = useState('')
  const [first, setFirst] = useState('')
  const [phase, setPhase] = useState<Phase>('write')
  const [results, setResults] = useState<{ w: string; right: boolean }[]>([])
  const [pen, setPenS] = useState<Pen>(() => startPen(p.spell()))
  const setPen = (v: Pen) => { setPenS(v); p.setSpellPen(v); setInput('') }
  const x = words[i], finished = i >= words.length
  const passed = !!test && finished && testPassed(results)
  // a list test passed: count the list as learnt, once
  const counted = useRef(false)
  useEffect(() => {
    if (passed && !counted.current) { counted.current = true; p.passSpellList(test!, results.filter((r) => !r.right).map((r) => r.w)) }
  }, [passed, test, results, p])

  // say each new word as it comes up
  useEffect(() => { if (x) void sayTest(x.w) }, [x])

  const typing = phase === 'write' || phase === 'again'
  const press = useCallback((k: string) => {
    if (!x || !typing) return
    setInput((v) => typed(v, k, x.w.length))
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
    const ok = results.filter((r) => r.right).length, need = results.length - testMisses(results.length)
    const title = test ? PATTERN[test].title : ''
    return (
      <section className="card sp-end">
        {test ? (
          passed ? <>
            <h2>You passed {title}!</h2>
            <p className="muted">{ok} of {results.length} right first time. {test === OWN_ID ? 'Every word on the list counts as learnt' : 'This list counts as learnt'} (+50 XP, +20 coins).{test !== OWN_ID && <> Next up: <b>{PATTERN[currentList(p.spell(), year)].title}</b>.</>}{ok < results.length && ' The word you missed will come back tomorrow.'}</p>
          </> : <>
            <h2>{ok} of {results.length} right first time</h2>
            <p className="muted">To pass {title} you need {need} right. Keep practising this list, and take the test again whenever you like. The words you missed will come back tomorrow.</p>
          </>
        ) : <>
          <h2>{ok === results.length ? 'Every word right first time!' : `${ok} of ${results.length} right first time`}</h2>
          <p className="muted">{ok < results.length ? 'The words you missed will come back tomorrow. Tap ★ to add any word to My words.' : 'Great spelling. Tap ★ on any word you want to keep practising.'}</p>
        </>}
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
        {hasSentence(x.w) && <button className="btn big ghost" onClick={() => void saySentence(x.w)}>🔊 Sentence</button>}
      </div>

      {typing && (
        <>
          <p className="sp-ask">{phase === 'again' ? 'Now cover it up and write it again.' : 'Spell the word you hear.'}</p>
          <SpellInput word={x.w} pen={pen} setPen={setPen} input={input} setInput={setInput} check={check} padKey={`${i}-${phase}`} />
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

function Star({ p, w, big }: { p: Progress; w: string; big?: boolean }) {
  const on = !!p.spell().w[w]?.star
  return (
    <button className={`sp-star ${on ? 'on' : ''} ${big ? 'big' : ''}`} onClick={() => p.starWord(w, !on)} aria-pressed={on} aria-label={on ? `Remove ${w} from My words` : `Add ${w} to My words`} title={on ? 'In My words' : 'Add to My words'}>
      {on ? '★' : '☆'}{big && <span>{on ? ' In My words' : ' Add to My words'}</span>}
    </button>
  )
}

/* ---------------- Word bank ---------------- */
const listOf = (id: string) => (id === OWN_ID ? OWN : WORDS.filter((w) => w.pattern === id))

function Bank({ p, year, back, start }: { p: Progress; year: number; back: () => void; start: (m: Mode, label: string) => void }) {
  const s = p.spell(), cur = currentList(s, year)
  const [y, setY] = useState(spellYear(s, year))
  const lists = useMemo((): Pattern[] => [...(OWN.length ? [PATTERN[OWN_ID]] : []), ...PATTERNS.filter((x) => x.year === y)], [y])
  return (
    <section className="card sp-bank">
      <div className="sp-head">
        <h2>Word bank</h2>
        <button className="btn ghost" onClick={back}>← Back</button>
      </div>
      <p className="muted">Tap a word to hear it. Tap ★ to add it to My words. Dots show how well each word is learnt.</p>
      <div className="seg">{Array.from({ length: SPELL_TOP }, (_, k) => k + 1).map((n) => <button key={n} className={n === y ? 'on' : ''} onClick={() => setY(n)}>Year {n}</button>)}</div>
      {lists.map((l) => (
        <div key={l.id} className={`sp-list ${l.id === cur ? 'cur' : ''}`}>
          <div className="sp-lhead">
            <div><h3>{l.title}{l.id === cur && <span className="badge">Now learning</span>}</h3><p className="muted small">{l.tip}</p></div>
            <div className="row">
              <button className="btn small" onClick={() => start({ kind: 'list', id: l.id }, l.title)}>Practise</button>
              {listOf(l.id).some((w) => (s.w[w.w]?.b ?? 0) < MASTERED) && <button className="btn small ghost" onClick={() => start({ kind: 'test', id: l.id }, 'List test')} title={`Spell up to ${TEST_SIZE} words; pass to count the list as learnt`}>Test</button>}
              {l.id !== cur && l.id !== OWN_ID && <button className="btn small ghost" onClick={() => p.setSpellList(l.id)}>Learn this list next</button>}
            </div>
          </div>
          <div className="sp-words">
            {listOf(l.id).map((w) => {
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
