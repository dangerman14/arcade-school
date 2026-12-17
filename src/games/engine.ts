/* Shared pixel-art canvas toolkit for all arcade games. Logical canvas is 640×480. */
import type { Question, NumberLineQ, ClassifyRound, WordProblem, Tier } from '../curriculum'
import { drawPic, type Pic } from '../curriculum/pic'

export const W = 640, H = 480
export const NAVY = '#141b2d', BLUE = '#2f6f7a', SUN = '#f0a545', CORAL = '#d9573f', TEAL = '#3fa39b', WHITE = '#efe3c8', CREAM2 = '#c9bfa8', INK = '#0b1020', PANEL = '#1e2a42'

export const R = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1))
export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]
export function shuffle<T>(a: T[]): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }

/** The active 2D context. Only one game draws at a time. */
export let X: CanvasRenderingContext2D
export const setCtx = (c: CanvasRenderingContext2D) => { X = c }
export const clock = { t: 0, shake: 0 }
export const shake = (s: number) => { clock.shake = Math.max(clock.shake, s) }

/* ---------------- art ---------------- */
type Img = HTMLImageElement | HTMLCanvasElement
const IMG: Record<string, Img> = {}
const LOADING: Record<string, Promise<void>> = {}
export const ART_BASE = { url: './art/' }
export const ALL_ART = ['bg_space', 'ship', 'ship2', 'ship3', 'alien1', 'alien2', 'alien3', 'boss', 'bg_meadow', 'castle', 'slime1', 'slime2', 'slime_mini', 'bg_field', 'archer', 'balloon',
  'bg_serpent', 'bg_vault', 'bg_hopper', 'hero_robot', 'hero_fox', 'hero_knight', 'guard', 'vault_door', 'platform', 'coin',
  'bg_keep', 'catapult', 'bg_crossing', 'bg_canyon', 'bg_river', 'critter', 'burrow', 'bg_garrison', 'beetle', 'watchtower',
  'bg_arena', 'u_knight', 'u_shield', 'u_archer', 'u_mage', 'u_cleric', 'u_wolf', 'e_goblin', 'e_brute', 'e_skel', 'e_imp', 'e_troll', 'crane']

export function loadArt(keys: string[] = ALL_ART) {
  return Promise.all(keys.map((k) => (LOADING[k] ??= new Promise<void>((res) => {
    const i = new Image()
    i.onload = () => { IMG[k] = i; res() }
    i.onerror = () => res()
    i.src = ART_BASE.url + k + '.png'
  }))))
}
const ok = (k: string) => { const i = IMG[k]; return !!i && (i instanceof HTMLCanvasElement || (i.complete && i.naturalWidth > 0)) }
const iw = (i: Img) => (i instanceof HTMLCanvasElement ? i.width : i.naturalWidth)
const ih = (i: Img) => (i instanceof HTMLCanvasElement ? i.height : i.naturalHeight)
export const artH = (k: string, fallback = 40) => (ok(k) ? ih(IMG[k]) : fallback)
export const artW = (k: string, fallback = 40) => (ok(k) ? iw(IMG[k]) : fallback)

/** Palette skin: rotate hue and scale saturation of a sprite once, cache it under a new key. */
export function skin(k: string, hue = 0, sat = 1): string {
  if (!hue && sat === 1) return k
  const key = `${k}@${hue},${sat}`
  if (IMG[key] || !ok(k)) return IMG[key] ? key : k
  const src = IMG[k], c = document.createElement('canvas')
  c.width = iw(src); c.height = ih(src)
  const g = c.getContext('2d')!
  g.drawImage(src, 0, 0)
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue
    const [h, s, l] = rgb2hsl(p[i], p[i + 1], p[i + 2])
    const [r, gg, b] = hsl2rgb((h + hue / 360 + 1) % 1, Math.min(1, s * sat), l)
    p[i] = r; p[i + 1] = gg; p[i + 2] = b
  }
  g.putImageData(d, 0, 0)
  IMG[key] = c
  return key
}
function rgb2hsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2
  if (mx === mn) return [0, 0, l]
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn)
  const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
  return [h / 6, s, l]
}
function hsl2rgb(h: number, s: number, l: number): [number, number, number] {
  if (!s) return [l * 255, l * 255, l * 255]
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q
  const f = (t: number) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
}

export interface SprOpts { n?: number; sx?: number; sy?: number; r?: number; a?: number; flash?: number }
/** Draw sprite k centred at x,y with height h (or native height × o.n). Returns drawn width. */
let FL: HTMLCanvasElement | null = null
export function spr(k: string, x: number, y: number, h: number, o: SprOpts = {}) {
  const i = IMG[k]
  if (o.n && ok(k)) h = ih(i) * o.n
  const w = ok(k) ? (h * iw(i)) / ih(i) : h
  X.save()
  X.globalAlpha = o.a ?? 1
  X.translate(Math.round(x), Math.round(y))
  if (o.r) X.rotate(o.r)
  X.scale(o.sx ?? 1, o.sy ?? 1)
  const dw = Math.max(1, Math.round(w)), dh = Math.max(1, Math.round(h))
  if (ok(k) && o.flash) {
    // whiten only the sprite's own pixels: tint it on a scratch canvas, not over the scene behind it
    FL ??= document.createElement('canvas')
    FL.width = dw; FL.height = dh
    const f = FL.getContext('2d')!
    f.imageSmoothingEnabled = false
    f.drawImage(i, 0, 0, dw, dh)
    f.globalCompositeOperation = 'source-atop'; f.globalAlpha = Math.min(1, o.flash); f.fillStyle = WHITE; f.fillRect(0, 0, dw, dh)
    X.drawImage(FL, Math.round(-w / 2), Math.round(-h / 2))
  } else if (ok(k)) X.drawImage(i, Math.round(-w / 2), Math.round(-h / 2), dw, dh)
  else { X.fillStyle = BLUE; X.fillRect(-w / 2, -h / 2, w, h) }
  X.restore()
  return w
}
export function bg(k: string, oy = 0, scaleH = H) {
  if (ok(k)) X.drawImage(IMG[k], 0, Math.round(oy), W, scaleH)
  else { X.fillStyle = '#1c2540'; X.fillRect(0, 0, W, H) }
}

/* ---------------- text and shapes ---------------- */
export const FONT_FAMILY = '"Jersey 10", "Pixelify Sans", monospace'
export function font(sz: number) { (X as unknown as { letterSpacing: string }).letterSpacing = '1px'; return `400 ${Math.round(sz * 1.3)}px ${FONT_FAMILY}` }
export function tw(s: string | number, sz: number) { X.font = font(sz); return X.measureText(String(s)).width }
/** Largest size ≤ sz at which s fits in maxW */
export function fit(s: string, sz: number, maxW: number, min = 12) { while (sz > min && tw(s, sz) > maxW) sz -= 1; return sz }
/** Outlined text */
export function TO(s: string | number, x: number, y: number, sz: number, c = WHITE, al: CanvasTextAlign = 'center', st = NAVY) {
  X.font = font(sz); X.textAlign = al; X.textBaseline = 'middle'; X.lineJoin = 'round'; X.lineWidth = Math.max(3, sz / 4.5); X.strokeStyle = st
  X.strokeText(String(s), x, y + 1); X.fillStyle = c; X.fillText(String(s), x, y + 1)
}
/** Plain text */
export function TP(s: string | number, x: number, y: number, sz: number, c = NAVY, al: CanvasTextAlign = 'center') {
  X.font = font(sz); X.textAlign = al; X.textBaseline = 'middle'; X.fillStyle = c; X.fillText(String(s), x, y + 1)
}
/** Words onto lines no wider than maxW; a "\n" always starts a new line. */
export function wrap(s: string, maxW: number, sz: number): string[] {
  if (s.includes('\n')) return s.split('\n').flatMap((p) => wrap(p, maxW, sz))
  const lines: string[] = []
  let cur = ''
  for (const w of s.split(' ')) { const t = cur ? cur + ' ' + w : w; if (tw(t, sz) > maxW && cur) { lines.push(cur); cur = w } else cur = t }
  if (cur) lines.push(cur)
  return lines
}
export function box(x: number, y: number, w: number, h: number, fill: string, edge = NAVY, b = 2) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  X.fillStyle = edge; X.fillRect(x - b, y - b, w + 2 * b, h + 2 * b); X.fillStyle = fill; X.fillRect(x, y, w, h)
}
/** Chunky label. If maxW is given, long text wraps onto up to 2 lines. Returns {w,h}. */
/** A text pill centred on (x, y), or hanging from y when `top` is set. Returns its size. */
export function pill(s: string | number, x: number, y: number, sz: number, bgc = WHITE, fg = NAVY, pad = 14, maxW = 0, top = false) {
  s = String(s)
  const L = pillLines(s, sz, pad, maxW), lines = L.lines
  sz = L.sz
  const w = Math.round(Math.max(...lines.map((l) => tw(l, sz))) + pad * 2), lh = sz + 4, h = lines.length * lh + 10
  const x0 = Math.round(x - w / 2), y0 = Math.round(top ? y : y - h / 2)
  X.fillStyle = 'rgba(0,0,0,.35)'; X.fillRect(x0 + 3, y0 + 4, w, h)
  box(x0, y0, w, h, bgc)
  X.fillStyle = 'rgba(255,255,255,.18)'; X.fillRect(x0, y0, w, 3)
  lines.forEach((l, i) => TP(l, x, y0 + 5 + lh * i + lh / 2, sz, fg))
  return { w, h }
}
/** A pill's lines and text size: with maxW, long text wraps, shrinking until it takes at most two lines (or one more than the forced line breaks). */
function pillLines(s: string, sz: number, pad: number, maxW: number): { lines: string[]; sz: number } {
  let lines = s.split('\n')
  if (maxW && Math.max(...lines.map((l) => tw(l, sz))) + pad * 2 > maxW) {
    const most = Math.max(2, lines.length)
    lines = wrap(s, maxW - pad * 2, sz)
    while (lines.length > most && sz > 11) { sz--; lines = wrap(s, maxW - pad * 2, sz) }
  }
  return { lines, sz }
}
/**
 * A question pill: one line when it fits at a readable size, otherwise wrapped onto two lines, so a long
 * English sentence stays big enough to read. With maxH, the text shrinks until the pill is no taller than that
 * (a short reading text and its question take three lines).
 */
export function askPill(s: string, x: number, y: number, sz: number, maxW: number, bgc = WHITE, fg = NAVY, pad = 16, top = false, maxH = 0) {
  let size: number, mw = maxW
  if (s.includes('\n')) {
    // a sentence (or two) and its question: each on its own line
    size = Math.max(15, Math.min(...s.split('\n').map((l) => fit(l, Math.round(sz * 0.8), maxW - pad * 2))))
  } else {
    const one = fit(s, sz, maxW - pad * 2)
    if (one >= Math.min(18, sz)) { size = one; mw = 0 } else size = Math.max(15, Math.round(sz * 0.75))
  }
  if (maxH) while (size > 11) { const L = pillLines(s, size, pad, mw); if (L.lines.length * (L.sz + 4) + 10 <= maxH) break; size-- }
  return pill(s, x, y, size, bgc, fg, pad, mw, top)
}
const HP = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']
export function heart(x: number, y: number, s: number, full: boolean) {
  const p = Math.max(2, Math.round(s / 8)), x0 = Math.round(x - 3.5 * p), y0 = Math.round(y - 3 * p)
  X.fillStyle = NAVY; HP.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') X.fillRect(x0 + i * p - 1, y0 + j * p - 1, p + 2, p + 2) }))
  HP.forEach((r, j) => [...r].forEach((c, i) => { if (c === '1') { X.fillStyle = full ? (j === 1 && i === 1 ? '#f19a86' : CORAL) : '#3b4560'; X.fillRect(x0 + i * p, y0 + j * p, p, p) } }))
}
export function star(x: number, y: number, r: number, full: boolean) {
  X.beginPath()
  for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, q = i % 2 ? r * 0.47 : r; X.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)) }
  X.closePath(); X.fillStyle = full ? SUN : '#2a3550'; X.fill(); X.lineWidth = 4; X.lineJoin = 'miter'; X.strokeStyle = full ? '#7a3e12' : '#55617f'; X.stroke()
}
const STAR = ['0001000', '0011100', '1111111', '0111110', '0011100', '0110110', '0100010']
/** A small crisp pixel star. */
export function pstar(x: number, y: number, c = SUN) {
  const p = 2, x0 = Math.round(x - 7), y0 = Math.round(y - 7)
  X.fillStyle = NAVY; STAR.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') X.fillRect(x0 + i * p - 1, y0 + j * p - 1, p + 2, p + 2) }))
  X.fillStyle = c; STAR.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') X.fillRect(x0 + i * p, y0 + j * p, p, p) }))
}
/** Big chunky button; returns hit rect */
export function button(label: string, x: number, y: number, w: number, h: number, c = SUN, fg = NAVY, sz = 22, pressed = false) {
  const p = pressed ? 4 : 0
  X.fillStyle = INK; X.fillRect(x - 3, y - 3, w + 6, h + 9)
  X.fillStyle = 'rgba(0,0,0,.35)'; X.fillRect(x, y + 5, w, h)
  X.fillStyle = c; X.fillRect(x, y + p, w, h)
  X.fillStyle = 'rgba(255,255,255,.18)'; X.fillRect(x, y + p, w, 4)
  TP(label, x + w / 2, y + h / 2 + p, fit(label, sz, w - 12), fg)
  return { x, y, w, h }
}
export const inRect = (px: number, py: number, r: { x: number; y: number; w: number; h: number }) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h

/* ---------------- particles ---------------- */
interface P { x: number; y: number; vx: number; vy: number; life: number; max: number; r?: number; c: string; g?: number; ring?: boolean; s?: number; text?: string; sz?: number }
const FX: P[] = []
export const clearFx = () => { FX.length = 0 }
export function burst(x: number, y: number, cols: string[], n = 22, sp = 260) {
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.25 + Math.random() * 0.75); FX.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5 + Math.random() * 0.5, max: 1, r: 3 + Math.random() * 5, c: pick(cols), g: 260 }) }
}
export function ring(x: number, y: number, c: string, s = 70) { FX.push({ ring: true, x, y, vx: 0, vy: 0, life: 0.4, max: 0.4, c, s }) }
export function floatT(text: string, x: number, y: number, c = SUN, sz = 28) { FX.push({ text, x, y, vx: 0, vy: -70, life: 1, max: 1, c, sz }) }
export function fxUpdate(dt: number) {
  for (const p of FX) { p.life -= dt; if (p.ring) continue; p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += p.g * dt }
  for (let i = FX.length - 1; i >= 0; i--) if (FX[i].life <= 0) FX.splice(i, 1)
}
export function fxDraw() {
  for (const p of FX) {
    X.globalAlpha = Math.max(0, Math.min(1, (p.life / p.max) * 1.4))
    if (p.ring) { X.beginPath(); X.arc(p.x, p.y, (1 - p.life / p.max) * p.s! + 10, 0, Math.PI * 2); X.strokeStyle = p.c; X.lineWidth = Math.round((8 * p.life) / p.max) + 2; X.setLineDash([6, 4]); X.stroke(); X.setLineDash([]) }
    else if (p.text) TO(p.text, p.x, p.y, p.sz!, p.c)
    else { const r = Math.round(p.r! * (0.5 + (0.5 * p.life) / p.max)); X.fillStyle = p.c; X.fillRect(Math.round(p.x - r / 2), Math.round(p.y - r / 2), r, r) }
  }
  X.globalAlpha = 1
}

/* ---------------- sound ---------------- */
export const audio = { muted: false }
let AC: AudioContext | null = null
function tone(type: OscillatorType, f1: number, f2: number, dur: number, vol: number, delay = 0) {
  if (audio.muted) return
  try {
    AC ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (AC.state === 'suspended') void AC.resume()
  } catch { return }
  const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + delay
  o.type = type; o.frequency.setValueAtTime(f1, n); o.frequency.exponentialRampToValueAtTime(f2, n + dur)
  g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(0.001, n + dur)
  o.connect(g); g.connect(AC.destination); o.start(n); o.stop(n + dur + 0.02)
}
export const SFX = {
  shoot: () => tone('square', 900, 260, 0.12, 0.05),
  good: () => { tone('triangle', 660, 660, 0.1, 0.14); tone('triangle', 990, 990, 0.16, 0.14, 0.09) },
  boom: () => tone('sawtooth', 220, 40, 0.35, 0.12),
  bad: () => tone('sawtooth', 180, 90, 0.3, 0.1),
  pop: () => tone('sine', 1000, 240, 0.14, 0.14),
  coin: () => { tone('square', 988, 988, 0.07, 0.05); tone('square', 1319, 1319, 0.14, 0.05, 0.07) },
  whoosh: () => tone('sine', 300, 900, 0.25, 0.06),
  jump: () => tone('square', 300, 700, 0.15, 0.06),
  click: () => tone('square', 600, 500, 0.04, 0.04),
  alarm: () => { tone('square', 880, 660, 0.18, 0.06); tone('square', 880, 660, 0.18, 0.06, 0.22) },
  crumble: () => tone('sawtooth', 140, 50, 0.4, 0.09),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.18, 0.12, i * 0.12)),
}
export function speak(text: string) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-AU'; u.rate = 0.9; speechSynthesis.speak(u) } catch { /* no speech */ }
}
export const hush = () => { try { speechSynthesis.cancel() } catch { /* no speech */ } }

/* ---------------- game contract ---------------- */
export type TQ = Question & { tier: Tier }
export interface GameSkins { ship: string; laser: string; archer: string; serpent: string[]; hero: string }
export interface GameCtx {
  q(): TQ
  qNumeric(): TQ
  line(): NumberLineQ & { tier: Tier }
  classify(): ClassifyRound & { tier: Tier }
  divisors(): { skill: string; divisors: number[]; tier: Tier }
  word(): WordProblem
  /** support level for word problems: 4 = most help */
  support: number
  /** `slow`: the question ran out of time (reported as not correct, and counted apart in the reports) */
  report(skill: string, correct: boolean, tier: Tier, slow?: boolean): void
  reportWord(clean: boolean): void
  /** How many times the child has finished a written method (Bridge Builders), so the first goes can be guided. */
  methodSeen?(key: string): number
  methodDone?(key: string): void
  skins: GameSkins
  /** gentle mode: no time pressure */
  relaxed: boolean
  /** This game's level for the child (1 = starting level). */
  level: number
  /** The year of maths the child is working at (1 to 8). */
  year: number
  end(r: GameResult): void
}
export interface GameResult { title: string; stars: number; lines: string[]; boss?: boolean; words?: number }
/** Game level, 1 and up: each game turns it into speed, timers or less help. */
export const levelName = (g: { levelName?: (l: number) => string }, l: number) => (g.levelName ? g.levelName(l) : `Level ${l}`)
export const lv = (c: { level: number }) => Math.max(0, c.level - 1)
export interface Game {
  init(ctx: GameCtx): void
  update(dt: number): void
  draw(): void
  /** kind: the pointer's type ('mouse', 'touch' or 'pen'), when known */
  tap(x: number, y: number, kind?: string): void
  up?(x: number, y: number): void
  move?(x: number, y: number, down: boolean): void
  key(k: string, shift: boolean): void
}
export interface GameInfo {
  id: string
  /** Built on plain multiple-choice questions, so it can ask English (grammar, punctuation and reading) too */
  english?: boolean
  name: string
  hero: string
  how: string[]
  blurb: string
  bg: string
  make: () => Game
  /** minimum working year that makes sense (Vault needs typing) */
  minYear?: number
  /** What gets harder as the game's level goes up, shown on level up (may depend on the new level). */
  harder: string | ((level: number) => string)
  /** How to name a level, if not just "Level N". */
  levelName?: (level: number) => string
}

/** Normalise typed answers: hyphen → minus sign, strip spaces and trailing .0 */
export const normAns = (s: string) => s.replace(/-/g, '−').replace(/\s+/g, '').replace(/^(−?\d+)\.0+$/, '$1').replace(/^(−?)\./, '$10.')

/** "7 × 8" → "7 × 8 = ?"; leaves real questions ("Which is prime?", "? + 3 = 9") alone */
export const ask = (p: string) => (p.includes('?') || p.includes('___') ? p : `${p} = ?`)
/** English questions register their prompt's corrected sentence here (see Question.fixed), for feedback. */
export const FIXED = new Map<string, string>()
export function fixedFor(p: string, fixed: string) { if (FIXED.size > 300) FIXED.clear(); FIXED.set(p, fixed) }
/** Prompt with its answer filled in, for feedback */
export const solved = (p: string, a: string) => FIXED.get(p) ?? (p.includes('___') ? p.replace('___', a) : /\?\s*$/.test(p) && !/=\s*\?\s*$/.test(p) ? `${p} ${a}` : p.includes('?') ? p.replace(/\?(?![^?]*\?)/, a) : `${p} = ${a}`)

/**
 * Extra seconds for a timed question, on top of a game's usual time. A written sum with bigger numbers takes
 * longer to work out than a fact or a pattern, carrying or borrowing takes longer again, and a long question
 * takes longer to read. "30, 35, ?, 45" gets none; 34 + 25 gets 3; 47 + 38 gets 6.
 */
/** A question's picture, as big as fits in the box. */
export function qPic(pic: Pic | undefined, x: number, y: number, w: number, h: number) { if (pic) drawPic(X, pic, x, y, w, h) }
/** Extra seconds to look at a picture in a timed game */
export const PIC_TIME = 6

export function thinkTime(prompt: string): number {
  let t = Math.max(0, prompt.split(/\s+/).filter(Boolean).length - 6) * 0.35
  const m = prompt.match(/(\d[\d,]*(?:\.\d+)?)\s*([+\-−×÷])\s*(\d[\d,]*(?:\.\d+)?)/)
  if (m) {
    const a = +m[1].replace(/,/g, ''), b = +m[3].replace(/,/g, ''), op = m[2]
    const len = (n: number) => String(Math.floor(n)).length, la = len(a), lb = len(b)
    if (/\./.test(m[1] + m[3])) t += 2
    if (op === '+' || op === '-' || op === '−') {
      if (Math.min(la, lb) >= 2) t += 3
      if (Math.max(la, lb) >= 3) t += 2
      const ia = Math.floor(a), ib = Math.floor(b)
      // carrying or borrowing, in a sum with a 2-digit number at least (7 + 5 is a fact)
      if (Math.max(la, lb) >= 2 && (op === '+' ? (ia % 10) + (ib % 10) >= 10 : ia % 10 < ib % 10)) t += 3
    } else if (op === '×') {
      if (a > 12 && b > 12) t += 6
      else if (a > 12 || b > 12) t += 3
    } else if (a > 144 || b > 12) t += 4
  }
  return Math.min(10, t)
}
