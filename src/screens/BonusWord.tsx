import { useCallback, useEffect, useState } from 'react'
import type { Pen } from '../english/spelling'
import { compare } from '../english/spelling'
import { PATTERN, type SpellWord } from '../english/words'
import { sayTest, sayWord, saySentence, stop, hasSentence } from '../english/audio'
import { BONUS_COINS } from '../lib/progress'
import { SpellInput, Spelt, typed } from './SpellInput'

/** A word to write in the middle of a game: the game waits while the child hears it and spells it, or skips it. */
export function BonusWord({ x, pen: pen0, setPen: savePen, done }: { x: SpellWord; pen: Pen; setPen: (p: Pen) => void; done: (right: boolean | null) => void }) {
  const [pen, setPenS] = useState(pen0)
  const [input, setInput] = useState('')
  const [said, setSaid] = useState<string | null>(null)
  const right = said === x.w
  const setPen = (v: Pen) => { setPenS(v); savePen(v); setInput('') }
  const check = useCallback(() => { if (input) { setSaid(input); if (input !== x.w) void sayWord(x.w) } }, [input, x])
  const finish = useCallback(() => { stop(); done(said === null ? null : said === x.w) }, [done, said, x])

  useEffect(() => { void sayTest(x.w); return () => stop() }, [x])
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      e.stopPropagation()
      if (said === null && /^[a-z']$/.test(k)) { setInput((v) => typed(v, k, x.w.length)); e.preventDefault() }
      else if (said === null && k === 'backspace') { setInput((v) => typed(v, 'back', x.w.length)); e.preventDefault() }
      else if (k === 'enter') { e.preventDefault(); if (said === null) check(); else finish() }
    }
    window.addEventListener('keydown', f, true)
    return () => window.removeEventListener('keydown', f, true)
  }, [said, check, finish, x])

  return (
    <div className="bonus-wrap" role="dialog" aria-label="Bonus word">
      <section className="card sp-practice bonus">
        <div className="bonus-head">
          <h3>✨ Bonus word!</h3>
          <span className="muted">Spell it right for +{BONUS_COINS} coins</span>
          {said === null && <button className="chip bonus-skip" onClick={finish}>Skip ▶</button>}
        </div>
        <div className="sp-listen">
          <button className="btn big" onClick={() => void sayWord(x.w)}>🔊 Word</button>
          {hasSentence(x.w) && <button className="btn big ghost" onClick={() => void saySentence(x.w)}>🔊 Sentence</button>}
        </div>
        {said === null ? (
          <SpellInput word={x.w} pen={pen} setPen={setPen} input={input} setInput={setInput} check={check} padKey={x.w} />
        ) : (
          <div className={`sp-feedback ${right ? 'ok' : 'bad'}`}>
            {right ? <h3>Correct! +{BONUS_COINS} coins</h3> : <>
              <p className="muted">You wrote</p>
              <div className="sp-word">{compare(said, x.w).map((c, k) => <span key={k} className={c.m === 'ok' ? '' : c.m}>{c.ch}</span>)}</div>
              <p className="muted">The spelling is</p>
            </>}
            <Spelt x={x} />
            {!right && <p className="sp-tip"><b>{PATTERN[x.pattern].title}:</b> {PATTERN[x.pattern].tip} We'll practise it again soon.</p>}
            <div className="row"><button className="btn big" onClick={finish}>Back to the game ▶</button></div>
          </div>
        )}
      </section>
    </div>
  )
}
