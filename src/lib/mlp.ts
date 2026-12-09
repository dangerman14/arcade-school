/* A small on-device neural network: the digit reader (grid paper) and the letter reader (spelling) both use it.
   Weights are stored as 8-bit integers in base64 with one scale per layer, made by the training scripts. */

export interface Layer { w: Float32Array; b: Float32Array; ni: number; no: number }
export type Mlp = Layer[]
export interface MlpJson { sizes: number[]; layers: { scale: number; w: string; b: number[] }[] }

export function parseMlp(j: MlpJson): Mlp {
  return j.layers.map((l, i) => {
    const bin = atob(l.w), w = new Float32Array(bin.length)
    for (let k = 0; k < bin.length; k++) { let v = bin.charCodeAt(k); if (v > 127) v -= 256; w[k] = v * l.scale }
    return { w, b: Float32Array.from(l.b), ni: j.sizes[i], no: j.sizes[i + 1] }
  })
}

/** Fetch and parse a model once; null if it can't be loaded (offline before it was cached, say). */
export function loadMlp<T extends MlpJson>(url: string, then: (m: Mlp, j: T) => void): Promise<Mlp | null> {
  return fetch(url).then((r) => { if (!r.ok) throw new Error('no model'); return r.json() as Promise<T> }).then((j) => { const m = parseMlp(j); then(m, j); return m }).catch(() => null)
}

/** Each class's probability for one input. */
export function probabilities(m: Mlp, v: Float32Array): number[] {
  let h: Float32Array = v
  m.forEach((L, li) => {
    const o = Float32Array.from(L.b)
    for (let i = 0; i < L.ni; i++) { const a = h[i]; if (!a) continue; const off = i * L.no; for (let j = 0; j < L.no; j++) o[j] += a * L.w[off + j] }
    if (li < m.length - 1) for (let j = 0; j < L.no; j++) if (o[j] < 0) o[j] = 0
    h = o
  })
  const top = Math.max(...h), e = [...h].map((z) => Math.exp(z - top)), t = e.reduce((p, q) => p + q, 0)
  return e.map((q) => q / t)
}
