import { describe, expect, it } from 'vitest'
import { markReading, liveView, LiveHeard, saysWord, passageNames, tokens, saysNumber, cardinal, yearSaid, passageWords, bare, type Heard } from './readAloud'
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

describe('self-corrections and help', () => {
  it('counts "bell… ball" as right, put right by the child, not as an extra word', () => {
    const ws = text('pip').split(' ')
    const at = ws.indexOf('ball!')
    ws.splice(at, 0, 'bell')
    const a = markReading(PASSAGE.pip, say(ws.join(' ')))
    expect(a.right).toBe(a.of)
    expect(a.selfFixed).toBe(1)
    expect(a.extra).toEqual([])
    const pw = passageWords(PASSAGE.pip).map((x) => x.w)
    expect(pw.filter((_, g) => a.fixed[g])).toEqual(['ball!'])
  })
  it('does not call a repeated word a self-correction', () => {
    const ws = text('pip').split(' ')
    ws.splice(3, 0, 'little')
    const a = markReading(PASSAGE.pip, say(ws.join(' ')))
    expect(a.selfFixed).toBe(0)
    expect(a.extra).toEqual(['little'])
  })
  it('marks a word tapped to hear as helped: not right, and a tricky word', () => {
    const pw = passageWords(PASSAGE.pip).map((x) => x.w)
    const g = pw.indexOf('tired,')
    const a = markReading(PASSAGE.pip, say(text('pip')), new Set([g]))
    expect(a.marks[g]).toBe('help')
    expect(a.of - a.right).toBe(1)
    expect(a.tricky).toEqual(['tired'])
    expect(a.helped).toBe(1)
  })
})

describe('reading live', () => {
  const pw = passageWords(PASSAGE.pip).map((x) => x.w)
  it('marks right words at once and wrong ones once settled, points at the next word, and shows a skip only after two more words', () => {
    // read "Pip is a little brown puppy. He lives" with "a" left out
    const heard = say('Pip is little brown puppy. He lives')
    let v = liveView(PASSAGE.pip, heard, heard.length - 2)
    const at = (w: string, k = 0) => pw.indexOf(w, k)
    const body = 3 // after the title
    expect(v.marks[at('Pip', body)]).toBe('ok')
    expect(v.marks[at('little')]).toBe('ok')
    expect(v.marks[at('a')]).toBe('skip')
    expect(v.marks[at('He')]).toBe('ok') // right: shown at once, before it settles
    // a misread word waits until it settles
    const mis = say('Pip is a little brow puppy.')
    expect(liveView(PASSAGE.pip, mis, mis.length - 2).marks[at('brown')]).toBeUndefined()
    expect(liveView(PASSAGE.pip, mis, mis.length).marks[at('brown')]).toBe('miss')
    expect(pw[v.next]).toBe('with')
    // only two words heard after the skip, one settled: no skip shown yet
    const early = say('Pip is little brown')
    v = liveView(PASSAGE.pip, early, 3)
    expect(v.marks[at('a')]).toBeUndefined()
    expect(pw[v.next]).toBe('puppy.')
  })
  it('points at the first word before anything is heard, past the title once reading has started', () => {
    expect(liveView(PASSAGE.pip, [], 0).next).toBe(0)
    const v = liveView(PASSAGE.pip, say('Pip is'), 2)
    expect(pw[v.next]).toBe('a')
  })
  it('puts live results together: finals kept, the latest interim replacing the last', () => {
    const h = new LiveHeard()
    h.add({ transcript: 'Pip is a', isFinal: false }, 1000)
    h.add({ transcript: 'Pip is a little', isFinal: false }, 1500)
    expect(h.all().map((w) => w.w)).toEqual(['Pip', 'is', 'a', 'little'])
    expect(h.settled()).toBe(2)
    h.add({ transcript: 'Pip is a little brown puppy.', isFinal: true, wordTimestamps: say('Pip is a little brown puppy.').map((w) => ({ word: w.w, startTimeMs: w.s, endTimeMs: w.e })) }, 2600)
    h.add({ transcript: 'He lives', isFinal: false }, 3200)
    expect(h.all().map((w) => w.w)).toEqual(['Pip', 'is', 'a', 'little', 'brown', 'puppy.', 'He', 'lives'])
    expect(h.settled()).toBe(6)
    // a later final with times counted from its own turn moves after the words before
    h.add({ transcript: 'He lives', isFinal: true, wordTimestamps: [{ word: 'He', startTimeMs: 0, endTimeMs: 200 }, { word: 'lives', startTimeMs: 200, endTimeMs: 500 }] }, 3600)
    const f = h.finals
    expect(f[6].s).toBeGreaterThan(f[5].e)
  })
})

describe('practising tricky words', () => {
  it('hears a word among others', () => {
    expect(saysWord('ball!', ['the', 'ball'])).toBe(true)
    expect(saysWord('tired,', ['tried'])).toBe(false)
    expect(saysWord('rolled-up', ['rolled', 'up'])).toBe(true)
  })
  it('finds the names in a passage for speech-to-text to expect', () => {
    expect(passageNames(PASSAGE.pip)).toEqual(['Ella', 'Pip'])
  })
})

describe('a reading that stops partway', () => {
  it('lines the last words heard up where they are read, not with the end of the passage', () => {
    // the Pip transcript up to "dig and garden"
    const upTo = (pipHeard as Heard[]).slice(0, (pipHeard as Heard[]).findIndex((w) => w.w === 'One'))
    const a = markReading(PASSAGE.pip, upTo)
    const pw = passageWords(PASSAGE.pip).map((x) => x.w)
    expect(a.marks[pw.indexOf('garden.')]).toBe('ok')
    expect(a.marks[pw.lastIndexOf('sun.')]).toBe('unread')
    expect(liveView(PASSAGE.pip, upTo, upTo.length).next).toBe(pw.indexOf('One'))
  })
})
