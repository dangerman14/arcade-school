import { describe, expect, it } from 'vitest'
import { markReading, tokens, saysNumber, cardinal, yearSaid, passageWords, bare, type Heard } from './readAloud'
import { PASSAGE, PASSAGES } from './passages'
import pipHeard from './readAloud.pip.json'

/** Words "heard" at a steady 400 ms a word */
const say = (text: string, gapAt: Record<number, number> = {}): Heard[] => {
  let t = 0
  return text.split(/\s+/).filter(Boolean).map((w, i) => { t += gapAt[i] ?? 0; const h = { w, s: t, e: t + 300 }; t += 400; return h })
}
const text = (id: string, title = false) => passageWords(PASSAGE[id]).filter((x) => title || !x.optional).map((x) => x.w).join(' ')

describe('reading aloud', () => {
  it('marks a perfect reading, with or without the title', () => {
    for (const withTitle of [false, true]) {
      const a = markReading(PASSAGE.pip, say(text('pip', withTitle)))
      expect(a.right).toBe(a.of)
      expect(a.reached).toBe(a.total)
      expect(a.marks.filter((m) => m === 'none').length).toBe(withTitle ? 0 : 3)
      expect(a.tricky).toEqual([])
      expect(a.unheard).toBe(false)
    }
  })

  it('marks every passage read perfectly as all right', () => {
    for (const p of PASSAGES) {
      const a = markReading(p, say(passageWords(p).map((x) => x.w).join(' ')))
      expect(a.right, p.id).toBe(a.of)
      expect(a.of, p.id).toBe(passageWords(p).length)
    }
  })

  it('finds misread, skipped and extra words in a real transcript (Inworld STT of a reading with planted mistakes)', () => {
    const a = markReading(PASSAGE.pip, pipHeard as Heard[])
    const pw = passageWords(PASSAGE.pip)
    const miss = a.marks.flatMap((m, g) => (m === 'miss' ? [`${bare(pw[g].w)}>${a.heard[g]}`] : []))
    expect(miss).toEqual(expect.arrayContaining(['brown>brow', 'ball>bell', 'tired>tried']))
    expect(a.extra.map((w) => w.toLowerCase())).toEqual(expect.arrayContaining(['and', 'her']))
    expect(a.tricky).toEqual(expect.arrayContaining(['brown', 'ball', 'tired']))
    expect(a.right / a.of).toBeGreaterThan(0.85)
    expect(a.wcpm).toBeGreaterThan(100)
  })

  it('treats the words after where the child stopped as not read, not skipped', () => {
    const half = text('pip').split(' ').slice(0, 20).join(' ')
    const a = markReading(PASSAGE.pip, say(half))
    expect(a.right).toBe(20)
    expect(a.of).toBe(20)
    expect(a.marks.filter((m) => m === 'unread').length).toBe(a.total - 20)
    expect(a.marks.includes('skip')).toBe(false)
  })

  it('marks a skipped word in the middle', () => {
    const ws = text('pip').split(' ')
    ws.splice(5, 1) // "puppy."
    const a = markReading(PASSAGE.pip, say(ws.join(' ')))
    expect(a.tricky).toEqual(['puppy'])
    expect(a.of - a.right).toBe(1)
  })

  it('notices a long pause before a word', () => {
    const a = markReading(PASSAGE.pip, say(text('pip'), { 4: 3000 }))
    const pw = passageWords(PASSAGE.pip).map((x) => x.w)
    expect(pw.filter((_, g) => a.paused[g])).toEqual(['brown'])
  })

  it('says it heard nothing when almost nothing matches', () => {
    expect(markReading(PASSAGE.pip, []).unheard).toBe(true)
    expect(markReading(PASSAGE.pip, say('hello what are we doing today')).unheard).toBe(true)
  })

  it('reads numbers said in words as digits', () => {
    expect(cardinal(['four', 'hundred'])).toBe(400)
    expect(cardinal(['forty', 'two'])).toBe(42)
    expect(cardinal(['four', 'hundred', 'and', 'two'])).toBe(402)
    expect(yearSaid(['nineteen', 'oh', 'eight'])).toBe(1908)
    expect(yearSaid(['twenty', 'twenty'])).toBe(2020)
    expect(saysNumber('42', ['forty', 'two'])).toBe(true)
    expect(saysNumber('400', ['four', 'hundred'])).toBe(true)
    expect(saysNumber('400', ['four', 'hundred', 'and'])).toBe(false)
    expect(tokens(say('a T-rex')).map((t) => t.p)).toEqual(['a', 't', 'rex'])
    for (const p of PASSAGES) {
      const pw = passageWords(p).map((x) => x.w)
      const spoken = pw.join(' ').replace(/\b1908\b/, 'nineteen oh eight').replace(/\b400\b/, 'four hundred').replace(/\b42\b/, 'forty-two').replace(/\b40\b/, 'forty').replace('rolled-up', 'rolled up')
      const a = markReading(p, say(spoken))
      expect(a.right, p.id).toBe(a.of)
    }
  })
})
