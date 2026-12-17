/*
 * Live speech-to-text in the browser: the microphone as 16-bit PCM (an AudioWorklet), streamed over a WebSocket
 * straight to Inworld with a single-use token from the read-aloud-token server function. Results arrive while
 * the child is still reading (interim results, replaced as more is heard, and finals).
 *
 * Protocol (docs.inworld.ai, STT WebSocket): first message `transcribeConfig` with `audioProtocol: 'BINARY'`,
 * then binary PCM frames, then `{"closeStream":{}}`; results come as `{"result":{"transcription":{...}}}`.
 */
import type { SttResult } from './readAloud'

export const STT_URL = 'wss://api.inworld.ai/stt/v1/transcribe:streamBidirectional'
/** Audio goes in 50 ms pieces, so words come back sooner. How long to wait for the connection, and for the last results after closeStream */
const OPEN_MS = 8000, DRAIN_MS = 5000

export interface Live {
  /** stop listening, and wait for the last results */
  stop(): Promise<void>
  /** stop at once, dropping what's still to come */
  cancel(): void
  /** send silence instead of the microphone (while the app itself is speaking a word) */
  mute(on: boolean): void
  /** finish the current turn now (for single words) */
  endTurn(): void
}

export interface LiveOpts {
  token: string
  /** names and other words that speech-to-text should expect (a soft hint) */
  prompts?: string[]
  onResult(r: SttResult, atMs: number): void
  /** the connection failed or closed early */
  onError(message: string): void
}

const WORKLET = `
class Pcm16 extends AudioWorkletProcessor {
  constructor(o) {
    super(); this.size = o.processorOptions.size; this.buf = new Int16Array(this.size); this.n = 0
    this.port.onmessage = (e) => { if (e.data === 'flush') { if (this.n) this.port.postMessage(this.buf.slice(0, this.n).buffer); this.n = 0; this.port.postMessage('flushed') } }
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) for (let i = 0; i < ch.length; i++) {
      const v = Math.max(-1, Math.min(1, ch[i]))
      this.buf[this.n++] = v < 0 ? v * 0x8000 : v * 0x7fff
      if (this.n === this.size) { this.port.postMessage(this.buf.buffer, [this.buf.buffer]); this.buf = new Int16Array(this.size); this.n = 0 }
    }
    return true
  }
}
registerProcessor('pcm16', Pcm16)
`

/** Live speech-to-text works in this browser (microphone, AudioWorklet and WebSocket) */
export const liveWorks = () =>
  typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof AudioWorkletNode !== 'undefined' && typeof WebSocket !== 'undefined'

/** Prompts as the service takes them: letters, digits, spaces and a little punctuation, at most 100. */
export const cleanPrompts = (ps: string[]) => [...new Set(ps.map((p) => p.replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N} .,'()!?;:-]/gu, '').trim()).filter(Boolean))].slice(0, 100)

/** Open the microphone and the live connection. Rejects if either fails, so the caller can fall back. */
export async function startLive(o: LiveOpts): Promise<Live> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } })
    .catch(() => { throw Object.assign(new Error('The microphone is off for this app. Allow the microphone in the browser settings, then try again.'), { code: 'mic' }) })
  let ctx: AudioContext
  try { ctx = new AudioContext({ sampleRate: 16000 }) } catch { ctx = new AudioContext() }
  const cleanup: (() => void)[] = [() => stream.getTracks().forEach((t) => t.stop()), () => void ctx.close().catch(() => {})]
  const closeAll = () => { while (cleanup.length) try { cleanup.pop()!() } catch { /* already closed */ } }
  try {
    await ctx.resume()
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }))
    await ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const rate = ctx.sampleRate
    const node = new AudioWorkletNode(ctx, 'pcm16', { processorOptions: { size: Math.round(rate / 20) } })
    const src = ctx.createMediaStreamSource(stream), quiet = ctx.createGain()
    quiet.gain.value = 0
    src.connect(node); node.connect(quiet); quiet.connect(ctx.destination)
    cleanup.push(() => { src.disconnect(); node.disconnect() })

    const ws = new WebSocket(STT_URL, ['bearer_' + o.token])
    ws.binaryType = 'arraybuffer'
    cleanup.push(() => { if (ws.readyState <= 1) ws.close() })
    await new Promise<void>((ok, bad) => {
      const t = setTimeout(() => bad(new Error('timeout')), OPEN_MS)
      ws.onopen = () => { clearTimeout(t); ok() }
      ws.onerror = () => { clearTimeout(t); bad(new Error('connect')) }
      ws.onclose = () => { clearTimeout(t); bad(new Error('closed')) }
    })
    const t0 = performance.now()
    ws.send(JSON.stringify({
      transcribeConfig: {
        modelId: 'inworld/inworld-stt-1', audioEncoding: 'LINEAR16', sampleRateHertz: rate, numberOfChannels: 1, language: 'en',
        includeWordTimestamps: true, ...(o.prompts?.length ? { prompts: cleanPrompts(o.prompts) } : {}),
      },
      audioProtocol: 'BINARY',
    }))

    let muted = false, stopping = false, closed = false
    let drained: () => void = () => {}
    const done = new Promise<void>((ok) => { drained = ok })
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return
      let d: Record<string, unknown>
      try { d = JSON.parse(e.data) } catch { return }
      const r = (d.result ?? d) as Record<string, unknown>
      if (r.transcription) o.onResult(r.transcription as SttResult, performance.now() - t0)
      const err = (d.error ?? r.error) as { message?: string } | string | undefined
      if (err) o.onError(typeof err === 'string' ? err : err.message ?? 'The listening service stopped.')
    }
    ws.onerror = () => { if (!stopping) o.onError('Lost the connection to the listening service.') }
    ws.onclose = () => { closed = true; drained(); if (!stopping) o.onError('Lost the connection to the listening service.') }
    node.port.onmessage = (e) => {
      if (e.data === 'flushed') { if (ws.readyState === 1) ws.send(JSON.stringify({ closeStream: {} })); return }
      if (ws.readyState !== 1 || !(e.data instanceof ArrayBuffer)) return
      ws.send(muted ? new ArrayBuffer(e.data.byteLength) : e.data)
    }

    return {
      async stop() {
        if (stopping) return
        stopping = true
        stream.getTracks().forEach((t) => t.stop())
        if (ws.readyState === 1) node.port.postMessage('flush')
        if (!closed) await Promise.race([done, new Promise((ok) => setTimeout(ok, DRAIN_MS))])
        closeAll()
      },
      cancel() { stopping = true; closeAll() },
      mute(on) { muted = on },
      endTurn() { if (ws.readyState === 1) ws.send(JSON.stringify({ endTurn: {} })) },
    }
  } catch (e) {
    closeAll()
    throw e
  }
}
