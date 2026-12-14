/*
 * Plays a spelling word and its sentence, made ahead of time with Inworld TTS (scripts/spelling_audio.py).
 * Words a parent added have no clips: the device's own voice reads those.
 */
import { audioName, isOwn, WORD } from './words'

/** Pause between the word and the sentence, and before the word is said once more. */
export const GAP_MS = 1200

let el: HTMLAudioElement | null = null
let run = 0

/** Voices with a full set of clips, in public/audio/<id>/. The first is the default. */
export const VOICES = [
  { id: 'maisie', name: 'Maisie', accent: 'British' },
  { id: 'matilda', name: 'Matilda', accent: 'Australian' },
] as const
let voice: string = VOICES[0].id
/** Choose the voice; an unknown id falls back to the default. */
export function setVoice(id: string | undefined) { voice = VOICES.some((v) => v.id === id) ? id! : VOICES[0].id }

const url = (kind: 'w' | 's', word: string) => `./audio/${voice}/${kind}/${audioName(word)}.mp3`

/** One element, reused: on iPad, a sound element unlocked by a tap can keep playing later without one. */
function player() {
  el ??= new Audio()
  return el
}

function playOne(src: string, id: number): Promise<void> {
  return new Promise((done) => {
    if (id !== run) return done()
    const a = player()
    const end = () => { a.onended = a.onerror = null; done() }
    a.onended = end; a.onerror = end
    a.src = src
    a.play().catch(end)
  })
}
/** The device's voice: Australian if it has one, else British, else any English one. */
function deviceVoice(): SpeechSynthesisVoice | undefined {
  const vs = speechSynthesis.getVoices()
  return vs.find((v) => v.lang.replace('_', '-') === 'en-AU') ?? vs.find((v) => v.lang.replace('_', '-') === 'en-GB') ?? vs.find((v) => v.lang.startsWith('en'))
}
function speakOne(text: string, id: number): Promise<void> {
  return new Promise((done) => {
    if (id !== run || !text) return done()
    try {
      const u = new SpeechSynthesisUtterance(text), v = deviceVoice()
      if (v) u.voice = v
      u.lang = v?.lang ?? 'en-AU'; u.rate = 0.85
      // some browsers never fire 'end': give up after a generous time
      const t = setTimeout(done, 1500 + text.length * 150)
      u.onend = u.onerror = () => { clearTimeout(t); done() }
      speechSynthesis.speak(u)
    } catch { done() }
  })
}
const say = (kind: 'w' | 's', word: string, id: number) =>
  isOwn(word) ? speakOne(kind === 'w' ? word : WORD[word].s, id) : playOne(url(kind, word), id)

const wait = (ms: number, id: number) => new Promise<void>((r) => setTimeout(r, id === run ? ms : 0))

/** Stop whatever is playing. */
export function stop() { run++; el?.pause(); try { speechSynthesis.cancel() } catch { /* no speech */ } }

/**
 * Say a word the way a spelling test does: the word, a pause, the sentence, a pause, the word again.
 * Calling any play function stops the one before. Resolves when finished or stopped.
 */
export async function sayTest(word: string) {
  stop(); const id = run
  await say('w', word, id)
  await wait(GAP_MS, id)
  if (hasSentence(word)) {
    await say('s', word, id)
    await wait(GAP_MS, id)
  }
  await say('w', word, id)
}
export async function sayWord(word: string) { stop(); await say('w', word, run) }
export async function saySentence(word: string) { stop(); await say('s', word, run) }
/** Words a parent added may have no sentence. */
export const hasSentence = (word: string) => !isOwn(word) || !!WORD[word]?.s
