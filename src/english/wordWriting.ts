/*
 * Reading a whole handwritten word: the strokes are split into letters by the gaps between them and by which
 * strokes cross or start on another, then each letter is read on its own (handwriting.ts). Works for printed
 * letters, not joined-up writing.
 */
import { readLetter, type Stroke } from './handwriting'

/** The pad's lines, in the strokes' units: the x-height (dashed middle line to baseline) and where the lines are */
export interface Lines { xh: number; mid: number; base: number }
export interface Part { strokes: Stroke[]; x0: number; x1: number; y0: number; y1: number; ch: string; dotted?: boolean }

const box = (ss: Stroke[]) => {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
  for (const s of ss) for (const [x, y] of s) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  return { x0, x1, y0, y1 }
}
const part = (strokes: Stroke[]): Part => ({ strokes, ...box(strokes), ch: '' })
/** How wide a letter is between the middle line and the baseline: narrow for i and j, whatever j's tail does */
const body = (p: Part, L: Lines) => {
  let x0 = Infinity, x1 = -Infinity
  const lo = L.mid - 0.1 * L.xh, hi = L.base - 0.15 * L.xh
  const take = (x: number) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
  // along each line of the stroke, not just its points: a straight stroke may have none in the band
  for (const s of p.strokes) for (let k = 0; k < s.length; k++) {
    const [ax, ay] = s[k], [bx, by] = s[Math.min(k + 1, s.length - 1)]
    const t0 = ay === by ? 0 : Math.max(0, Math.min(1, ((ay < by ? lo : hi) - ay) / (by - ay)))
    const t1 = ay === by ? 1 : Math.max(0, Math.min(1, ((ay < by ? hi : lo) - ay) / (by - ay)))
    for (const t of [t0, t1]) { const y = ay + (by - ay) * t; if (y >= lo - 1e-6 && y <= hi + 1e-6) take(ax + (bx - ax) * t) }
  }
  return x1 >= x0 ? x1 - x0 : Infinity
}
/** How far a point is from a stroke (from the nearest point on its lines) */
const away = ([px, py]: [number, number], s: Stroke) => {
  let d = Infinity
  for (let k = 0; k < s.length; k++) {
    const [ax, ay] = s[k], [bx, by] = s[Math.min(k + 1, s.length - 1)], dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy
    const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0
    d = Math.min(d, Math.hypot(ax + dx * t - px, ay + dy * t - py))
  }
  return d
}
/** One stroke starts or ends on the other: the pen went back to the letter it was writing (the arm of a k, an n's hump, a T's stem) */
const meets = (a: Stroke, b: Stroke, d: number) => [a[0], a[a.length - 1]].some((p) => away(p, b) <= d) || [b[0], b[b.length - 1]].some((p) => away(p, a) <= d)

/** A small mark wholly above the middle line: an i or j's dot, or an apostrophe */
const mark = (b: ReturnType<typeof box>, L: Lines) => b.y1 - b.y0 < 0.6 * L.xh && b.x1 - b.x0 < 0.4 * L.xh && b.y1 < L.mid + 0.1 * L.xh

/**
 * Split strokes into letters, left to right. Strokes that overlap side to side belong together (an i and its dot,
 * a t and its cross). Knowing how many letters the word has, two letters written touching are split apart and
 * the pieces of one letter joined, but only where the gaps make that likely, so a missing or extra letter still shows.
 */
export function segment(strokes: Stroke[], n: number, L: Lines): Part[] {
  const all = strokes.filter((s) => s.length)
  // dots and apostrophes (small marks above the middle line) are placed after the letters are found
  const marks = all.filter((s) => mark(box([s]), L)), ss = all.filter((s) => !marks.includes(s))
  const bs = ss.map((s) => box([s]))
  // join strokes that overlap side to side (a t and its cross, the two strokes of a k), or where one starts or ends
  // on the other (the humps of an m, a k's arm, written a little off the stem)
  const e = 0.045 * L.xh, up = ss.map((_, i) => i), tied = new Set<string>()
  const root = (i: number): number => (up[i] === i ? i : (up[i] = root(up[i])))
  for (let i = 0; i < ss.length; i++) for (let j = i + 1; j < ss.length; j++) {
    const a = bs[i], b = bs[j]
    const over = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) + 2 * e
    const narrow = Math.min(a.x1 - a.x0, b.x1 - b.x0) + 2 * e
    if (over >= 0.4 * narrow || meets(ss[i], ss[j], 0.06 * Math.max(L.xh, (Math.max(a.y1 - a.y0, b.y1 - b.y0)) / 2))) {
      up[root(i)] = root(j)
      tied.add(`${i} ${j}`)
    }
  }
  const tie = (a: Stroke, b: Stroke) => { const i = ss.indexOf(a), j = ss.indexOf(b); return tied.has(`${Math.min(i, j)} ${Math.max(i, j)}`) }
  const groups = new Map<number, Stroke[]>()
  ss.forEach((s, i) => { const r = root(i); groups.set(r, [...(groups.get(r) ?? []), s]) })
  let parts = [...groups.values()].map(part)
  // a dot goes with the short narrow stem it sits over (i, or j with its tail), even if a slanted hand put it off to one side;
  // a big i's stem reaches up past the middle line, so a stem that tall takes the dot only when the dot is clear above it.
  // Any other mark stands alone, as an apostrophe
  for (const m of marks) {
    const b = box([m]), cx = (b.x0 + b.x1) / 2
    const stem = parts
      .filter((p) => body(p, L) < 0.4 * L.xh && (p.y0 > L.mid - 0.35 * L.xh || b.y1 < p.y0 - 0.1 * L.xh) && cx > p.x0 - 0.45 * L.xh && cx < p.x1 + 0.45 * L.xh && !p.dotted)
      .sort((p, q) => Math.abs((p.x0 + p.x1) / 2 - cx) - Math.abs((q.x0 + q.x1) / 2 - cx))[0]
    if (stem) { const k = parts.indexOf(stem); parts[k] = { ...part([...stem.strokes, m]), dotted: true } } else parts.push(part([m]))
  }
  // specks well below the middle line are slips of the pen; a mark above it is kept (it may be an apostrophe)
  parts = parts.filter((p) => Math.max(p.x1 - p.x0, p.y1 - p.y0) >= 0.12 * L.xh || p.y1 < L.mid)
  parts.sort((a, b) => a.x0 + a.x1 - b.x0 - b.x1)
  // too many pieces: join neighbours that touch
  while (parts.length > n) {
    let best = -1, gap = 0.08 * L.xh
    for (let k = 0; k + 1 < parts.length; k++) { const g = parts[k + 1].x0 - parts[k].x1; if (g < gap) { gap = g; best = k } }
    if (best < 0) break
    parts.splice(best, 2, part([...parts[best].strokes, ...parts[best + 1].strokes]))
  }
  // too few: split a piece far wider than a letter, at the widest gap between its strokes, where the two sides don't
  // overlap much (a big T's bar over its stem is one letter). Strokes found to belong together above (the stem and
  // humps of a big m) are only split where both sides are as wide as a letter: two letters written touching. This runs every time the pen rests, so it also sees a word half written, with fewer letters than it will have.
  const tried = new Set<Part>()
  while (parts.length < n) {
    const k = parts.findIndex((p) => !tried.has(p) && p.x1 - p.x0 > 1.7 * L.xh && p.strokes.length > 1)
    if (k < 0) break
    const st = [...parts[k].strokes].sort((a, b) => box([a]).x0 - box([b]).x0)
    let at = -1, wide = -0.15 * L.xh, reach = box([st[0]]).x1
    for (let i = 1; i < st.length; i++) {
      const b = box([st[i]]), lw = box(st.slice(0, i)), rw = box(st.slice(i))
      const free = st.slice(0, i).every((l) => st.slice(i).every((r) => !tie(l, r))) || Math.min(lw.x1 - lw.x0, rw.x1 - rw.x0) >= 0.5 * L.xh
      if (free && b.x0 - reach >= wide) { wide = b.x0 - reach; at = i }
      reach = Math.max(reach, b.x1)
    }
    if (at < 0) { tried.add(parts[k]); continue }
    parts.splice(k, 1, part(st.slice(0, at)), part(st.slice(at)))
  }
  return parts
}

/**
 * Read a handwritten word. `word` is the word asked for: its length helps split the letters, and where the letters
 * line up with it, each letter the reader thinks likely enough is taken as the one wanted (see readLetter).
 * Letters it can't read come back as "?".
 */
export function readWord(strokes: Stroke[], word: string, L: Lines): { text: string; parts: Part[] } {
  const parts = segment(strokes, word.length, L)
  const lined = parts.length === word.length
  for (const [k, p] of parts.entries()) {
    if (p.strokes.length === 1 && mark(p, L)) { p.ch = "'"; continue }
    p.ch = readLetter(p.strokes, lined && word[k] !== "'" ? word[k] : undefined, 0.1 * L.xh)?.ch ?? '?'
  }
  return { text: parts.map((p) => p.ch).join(''), parts }
}
