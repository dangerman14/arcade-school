import { useCallback, type CSSProperties } from 'react'
import type { Pen } from '../english/spelling'
import { focusRange, type SpellWord } from '../english/words'
import { WritePad, WordPad } from './WritePad'

/** A touch screen: write words by hand unless the child chose to type */
export const touch = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
/** The pen to start with: the child's choice, otherwise a whole word by hand on a touch screen and typed elsewhere. */
export const startPen = (s: { pen?: Pen; hand?: boolean }): Pen => s.pen ?? (s.hand === false || !touch() ? 'keys' : 'word')

const ROWS = ['qwertyuiop', 'asdfghjkl\'', 'zxcvbnm']
const PENS = [['word', '✍️ Word'], ['letter', '🔤 Letter'], ['keys', '⌨️ Type']] as const

/** Add a letter to a spelling, or rub one out with 'back'; never longer than the word. */
export const typed = (v: string, k: string, len: number) => (k === 'back' ? v.slice(0, -1) : v.length < len ? v + k : v)

/** The ways to spell a word (whole word by hand, a letter at a time, or letter keys), the letter boxes and the Check button. */
export function SpellInput({ word, pen, setPen, input, setInput, check, padKey }: {
  word: string; pen: Pen; setPen: (p: Pen) => void; input: string; setInput: (f: (v: string) => string) => void; check: () => void; padKey: string
}) {
  const press = useCallback((k: string) => setInput((v) => typed(v, k, word.length)), [setInput, word])
  const checkBtn = <button className="btn big" disabled={!input} onClick={check}>Check ✓</button>
  return (
    <>
      <div className="seg sp-mode">
        {PENS.map(([v, t]) => <button key={v} className={pen === v ? 'on' : ''} onClick={() => setPen(v)}>{t}</button>)}
      </div>
      <div className="sp-boxes" aria-label="Your spelling" style={{ '--n': Math.max(word.length, input.length) } as CSSProperties}>
        {Array.from({ length: Math.max(word.length, input.length) }, (_, k) => <span key={k} className={`sp-box ${k === input.length && pen !== 'word' ? 'cur' : ''} ${k >= word.length ? 'extra' : ''}`}>{input[k] ?? ''}</span>)}
      </div>
      {pen === 'word' ? (
        <div className="sp-write col">
          <WordPad key={padKey} word={word} onRead={(t) => setInput(() => t)} />
          {checkBtn}
        </div>
      ) : pen === 'letter' ? (
        <div className="sp-write">
          <WritePad expect={word[input.length]} full={input.length >= word.length} onLetter={press} />
          <div className="sp-write-side">
            <button className="sp-key wide" onClick={() => press('back')} aria-label="rub out the last letter">⌫</button>
            <button className="sp-key" onClick={() => press('\'')} aria-label="apostrophe">'</button>
            {checkBtn}
          </div>
        </div>
      ) : <div className="sp-keys">
        {ROWS.map((r) => <div key={r}>{[...r].map((k) => <button key={k} className="sp-key" onClick={() => press(k)} aria-label={k === '\'' ? 'apostrophe' : k}>{k}</button>)}</div>)}
        <div>
          <button className="sp-key wide" onClick={() => press('back')} aria-label="delete">⌫</button>
          {checkBtn}
        </div>
      </div>}
    </>
  )
}

/** The correct spelling, with the tricky part highlighted. */
export function Spelt({ x }: { x: SpellWord }) {
  const r = focusRange(x)
  if (!r) return <div className="sp-word">{x.w}</div>
  return <div className="sp-word">{x.w.slice(0, r[0])}<mark>{x.w.slice(r[0], r[1])}</mark>{x.w.slice(r[1])}</div>
}
