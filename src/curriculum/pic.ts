/*
 * Pictures for maths questions: clocks, shapes, 3D objects, graphs, rulers, jugs, thermometers, grid maps,
 * spinners and angles. A question carries a plain description (`Pic`); one canvas drawing serves the lessons
 * and the arcade games alike. Every picture is drawn on a 300 × 200 card, dark ink on paper, scaled to fit.
 */

export type Solid = 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere' | 'pyramid' | 'prism'
export type Pic =
  | { k: 'clock'; h: number; m: number }
  /** a polygon with this many sides (0 for a circle), turned and stretched, or given by its corners */
  | { k: 'shape'; sides: number; turn?: number; stretch?: number; pts?: [number, number][] }
  | { k: 'solid'; s: Solid }
  /** a picture graph: each icon stands for `each` */
  | { k: 'picto'; icon: string; rows: [string, number][]; each: number }
  /** a column graph with a scale going up in `step` */
  | { k: 'bars'; rows: [string, number][]; step: number }
  /** a pencil along a centimetre ruler, from `from` to `to` cm */
  | { k: 'ruler'; from: number; to: number }
  /** a measuring jug, marked every `step` mL up to `max`, filled to `value` */
  | { k: 'jug'; max: number; step: number; value: number }
  /** a thermometer in °C, marked every `step`, labelled every `label` */
  | { k: 'thermo'; lo: number; hi: number; step: number; label: number; value: number }
  /** a map on a grid: columns A, B, C… and rows 1, 2, 3… from the bottom */
  | { k: 'grid'; cols: number; rows: number; items: { c: number; r: number; icon: string }[]; compass?: boolean }
  /** a spinner: one colour name per equal part */
  | { k: 'spinner'; parts: string[] }
  /** an angle in degrees, its first arm turned by `rot` */
  | { k: 'angle'; deg: number; rot: number }

export const PW = 300, PH = 200
/** centimetres on the ruler */
export const RULER = 12
const PAPER = '#efe3c8', INK = '#0b1020', SOFT = '#8a8270', FILL = '#9fd3cb', SHADE = '#6fb3a9'
export const COLOUR: Record<string, string> = { red: '#d9573f', blue: '#3f7fd9', green: '#4caf6a', yellow: '#f0c53f', purple: '#8f5fd0', orange: '#f08a3f' }

type G = CanvasRenderingContext2D

/** Draw a picture card into the box (x, y, w, h), as big as fits, centred. Returns the card's rectangle. */
export function drawPic(g: G, pic: Pic, x: number, y: number, w: number, h: number) {
  const s = Math.min(w / PW, h / PH), cw = PW * s, ch = PH * s, cx = x + (w - cw) / 2, cy = y + (h - ch) / 2
  g.save()
  g.translate(cx, cy); g.scale(s, s)
  g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 3
  rr(g, 1.5, 1.5, PW - 3, PH - 3, 10); g.fill(); g.stroke()
  g.lineJoin = 'round'; g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'
  DRAW[pic.k](g, pic as never)
  g.restore()
  return { x: cx, y: cy, w: cw, h: ch }
}

function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}
const font = (px: number, bold = true) => `${bold ? '700 ' : ''}${px}px Nunito, system-ui, sans-serif`
const line = (g: G, x1: number, y1: number, x2: number, y2: number) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() }

/** The corners of a polygon with `n` sides, around (cx, cy). */
export function polygon(n: number, cx: number, cy: number, r: number, turn = 0, stretch = 1): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + (turn * Math.PI) / 180 + (n === 4 ? Math.PI / 4 : 0)
    return [cx + Math.cos(a) * r * stretch, cy + Math.sin(a) * r]
  })
}

const DRAW: { [K in Pic['k']]: (g: G, p: Extract<Pic, { k: K }>) => void } = {
  clock(g, { h, m }) {
    const cx = 150, cy = 100, r = 86
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.lineWidth = 5; g.stroke()
    g.fillStyle = INK; g.font = font(19)
    for (let i = 1; i <= 12; i++) { const a = (i * Math.PI) / 6 - Math.PI / 2; g.fillText(String(i), cx + Math.cos(a) * (r - 19), cy + Math.sin(a) * (r - 17)) }
    g.lineWidth = 2
    for (let i = 0; i < 60; i++) { if (i % 5 === 0) continue; const a = (i * Math.PI) / 30; line(g, cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5), cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9)) }
    const ha = (((h % 12) + m / 60) * Math.PI) / 6 - Math.PI / 2, ma = (m * Math.PI) / 30 - Math.PI / 2
    g.lineWidth = 8; line(g, cx, cy, cx + Math.cos(ha) * r * 0.45, cy + Math.sin(ha) * r * 0.45)
    g.strokeStyle = '#d9573f'; g.lineWidth = 5; line(g, cx, cy, cx + Math.cos(ma) * r * 0.72, cy + Math.sin(ma) * r * 0.72)
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 6, 0, Math.PI * 2); g.fill()
  },
  shape(g, { sides, turn = 0, stretch = 1, pts }) {
    g.fillStyle = FILL; g.lineWidth = 5
    if (!sides && !pts) { g.beginPath(); g.ellipse(150, 100, 72 * stretch, 72, 0, 0, Math.PI * 2); g.fill(); g.stroke(); return }
    const ps = pts ?? polygon(sides, 150, sides === 3 ? 110 : 100, sides === 4 ? 92 : 80, turn, stretch)
    g.beginPath(); ps.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.closePath(); g.fill(); g.stroke()
  },
  solid(g, { s }) {
    g.lineWidth = 4; g.fillStyle = FILL
    const poly = (ps: number[][], fill = FILL) => { g.fillStyle = fill; g.beginPath(); ps.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath(); g.fill(); g.stroke() }
    // hidden edges, dashed, go on top of the faces once they are drawn
    const back: number[][][] = [], hidden = (ps: number[][]) => { back.push(ps) }
    const dashed = () => { g.save(); g.setLineDash([7, 6]); g.lineWidth = 2.5; g.strokeStyle = '#4a5a6a'; for (const ps of back) { g.beginPath(); ps.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke() } g.restore() }
    if (s === 'cube' || s === 'cuboid') {
      const w = s === 'cube' ? 100 : 160, hh = s === 'cube' ? 100 : 90, d = 40, x0 = 150 - (w + d) / 2, y0 = 100 + (hh + d) / 2
      hidden([[x0, y0], [x0 + d, y0 - d], [x0 + d + w, y0 - d]]); hidden([[x0 + d, y0 - d], [x0 + d, y0 - d - hh]])
      poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 - hh], [x0, y0 - hh]])
      poly([[x0, y0 - hh], [x0 + w, y0 - hh], [x0 + w + d, y0 - hh - d], [x0 + d, y0 - hh - d]], '#c4e6e1')
      poly([[x0 + w, y0], [x0 + w + d, y0 - d], [x0 + w + d, y0 - hh - d], [x0 + w, y0 - hh]], SHADE)
      dashed()
    } else if (s === 'cylinder') {
      g.beginPath(); g.moveTo(95, 50); g.lineTo(95, 155); g.ellipse(150, 155, 55, 18, 0, Math.PI, 0, true); g.lineTo(205, 50); g.closePath(); g.fill(); g.stroke()
      g.save(); g.setLineDash([7, 7]); g.lineWidth = 2.5; g.strokeStyle = SOFT; g.beginPath(); g.ellipse(150, 155, 55, 18, 0, Math.PI, 0); g.stroke(); g.restore()
      g.fillStyle = '#c4e6e1'; g.beginPath(); g.ellipse(150, 50, 55, 18, 0, 0, Math.PI * 2); g.fill(); g.stroke()
    } else if (s === 'cone') {
      g.beginPath(); g.moveTo(150, 30); g.lineTo(95, 160); g.ellipse(150, 160, 55, 18, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.stroke()
      g.save(); g.setLineDash([7, 7]); g.lineWidth = 2.5; g.strokeStyle = SOFT; g.beginPath(); g.ellipse(150, 160, 55, 18, 0, Math.PI, 0); g.stroke(); g.restore()
    } else if (s === 'sphere') {
      const gr = g.createRadialGradient(125, 75, 10, 150, 100, 80); gr.addColorStop(0, '#d6f0ec'); gr.addColorStop(1, SHADE)
      g.fillStyle = gr; g.beginPath(); g.arc(150, 100, 78, 0, Math.PI * 2); g.fill(); g.stroke()
      g.save(); g.setLineDash([7, 7]); g.lineWidth = 2.5; g.strokeStyle = SOFT; g.beginPath(); g.ellipse(150, 100, 78, 22, 0, Math.PI, 0); g.stroke(); g.restore()
      g.lineWidth = 2.5; g.beginPath(); g.ellipse(150, 100, 78, 22, 0, 0, Math.PI); g.stroke()
    } else if (s === 'pyramid') {
      const A = [80, 160], B = [190, 160], C = [225, 125], D = [115, 125], T = [152, 28]
      hidden([A, D, C]); hidden([D, T])
      poly([A, B, T]); poly([B, C, T], SHADE)
      dashed()
    } else {
      // triangular prism, lying down
      const A = [55, 172], B = [135, 172], C = [95, 92], dx = 120, dy = -42
      const A2 = [A[0] + dx, A[1] + dy], B2 = [B[0] + dx, B[1] + dy], C2 = [C[0] + dx, C[1] + dy]
      hidden([A2, B2])
      poly([B, B2, C2, C], SHADE); poly([C, C2, A2, A], '#c4e6e1'); poly([A, B, C])
      dashed()
    }
  },
  picto(g, { icon, rows, each }) {
    const top = 22, rowH = Math.min(40, (PH - top - 30) / rows.length), x0 = 92
    g.font = font(15); g.textAlign = 'right'; g.fillStyle = INK
    rows.forEach(([name, n], i) => {
      const y = top + i * rowH + rowH / 2
      g.textAlign = 'right'; g.fillText(name, x0 - 10, y)
      g.textAlign = 'center'; g.font = `${Math.min(26, rowH - 6)}px system-ui, sans-serif`
      const full = Math.floor(n / each), half = n % each
      for (let k = 0; k < full + (half ? 1 : 0); k++) {
        const ix = x0 + 14 + k * 28
        if (k === full) { g.save(); g.beginPath(); g.rect(ix - 14, y - 16, 14, 32); g.clip(); g.fillText(icon, ix, y + 1); g.restore() } else g.fillText(icon, ix, y + 1)
      }
      g.font = font(15)
      g.strokeStyle = SOFT; g.lineWidth = 1; line(g, 14, y + rowH / 2, PW - 14, y + rowH / 2); g.strokeStyle = INK
    })
    g.textAlign = 'left'; g.font = font(14); g.fillText(`${icon} = ${each}`, 14, PH - 16)
  },
  bars(g, { rows, step }) {
    const max = Math.max(...rows.map((r) => r[1])), top = Math.ceil(max / step) * step + step
    const x0 = 44, y0 = PH - 34, gh = PH - 58, gw = PW - x0 - 14, bw = gw / rows.length
    g.font = font(13); g.textAlign = 'right'; g.lineWidth = 1
    for (let v = 0; v <= top; v += step) {
      const y = y0 - (v / top) * gh
      g.strokeStyle = v ? '#cdbf9f' : INK; line(g, x0, y, x0 + gw, y); g.fillStyle = INK; g.fillText(String(v), x0 - 6, y)
    }
    g.strokeStyle = INK; g.lineWidth = 2.5; line(g, x0, y0 - gh - 4, x0, y0)
    rows.forEach(([name, v], i) => {
      const bx = x0 + i * bw + bw * 0.2, h = (v / top) * gh
      g.fillStyle = Object.values(COLOUR)[i % 6]; g.fillRect(bx, y0 - h, bw * 0.6, h); g.strokeRect(bx, y0 - h, bw * 0.6, h)
      g.fillStyle = INK; g.textAlign = 'center'; g.fillText(name, bx + bw * 0.3, y0 + 14)
    })
  },
  ruler(g, { from, to }) {
    const x0 = 20, cm = 21.5, y = 120
    g.fillStyle = '#f5d98b'; g.fillRect(x0 - 10, y, RULER * cm + 20, 58); g.strokeRect(x0 - 10, y, RULER * cm + 20, 58)
    g.font = font(13); g.fillStyle = INK; g.lineWidth = 2
    for (let i = 0; i <= RULER; i++) { const x = x0 + i * cm; line(g, x, y, x, y + 20); g.fillText(String(i), x, y + 32) }
    g.lineWidth = 1; for (let i = 0; i < RULER; i++) line(g, x0 + i * cm + cm / 2, y, x0 + i * cm + cm / 2, y + 10)
    g.font = font(11); g.fillText('cm', x0 + RULER * cm - 8, y + 48)
    // the pencil
    const a = x0 + from * cm, b = x0 + to * cm, py = 92
    g.lineWidth = 3; g.fillStyle = '#f0a545'; g.fillRect(a, py - 11, b - a - 20, 22); g.strokeRect(a, py - 11, b - a - 20, 22)
    g.fillStyle = '#f1d7b0'; g.beginPath(); g.moveTo(b - 20, py - 11); g.lineTo(b, py); g.lineTo(b - 20, py + 11); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = INK; g.beginPath(); g.moveTo(b - 6, py - 3.3); g.lineTo(b, py); g.lineTo(b - 6, py + 3.3); g.fill()
    g.fillStyle = '#e08a9a'; g.fillRect(a, py - 11, 10, 22); g.strokeRect(a, py - 11, 10, 22)
    g.setLineDash([4, 4]); g.lineWidth = 1.5; line(g, a, py + 11, a, y); line(g, b, py, b, y); g.setLineDash([])
  },
  jug(g, { max, step, value }) {
    const x = 100, w = 100, top = 24, bot = 178, h = bot - top - 10
    const y = (v: number) => bot - (v / max) * h
    g.fillStyle = '#9fc8e8'; g.fillRect(x, y(value), w, bot - y(value))
    g.lineWidth = 4; g.beginPath(); g.moveTo(x - 8, top); g.lineTo(x, top + 8); g.lineTo(x, bot); g.lineTo(x + w, bot); g.lineTo(x + w, top); g.stroke()
    g.beginPath(); g.moveTo(x + w, top + 20); g.bezierCurveTo(x + w + 45, top + 20, x + w + 45, bot - 50, x + w, bot - 40); g.stroke()
    g.font = font(13); g.textAlign = 'right'; g.fillStyle = INK; g.lineWidth = 2
    const big = step * (max / step > 8 ? 2 : 1)
    for (let v = step; v <= max; v += step) { const yy = y(v), lab = v % big === 0; line(g, x, yy, x + (lab ? 26 : 14), yy); if (lab) g.fillText(`${v} mL`, x - 8, yy) }
  },
  thermo(g, { lo, hi, step, label, value }) {
    const x = 150, top = 22, bot = 160, y = (v: number) => bot - ((v - lo) / (hi - lo)) * (bot - top)
    g.lineWidth = 4; g.fillStyle = '#fffaf0'; rr(g, x - 11, top - 10, 22, bot - top + 18, 11); g.fill(); g.stroke()
    g.fillStyle = '#d9573f'; g.beginPath(); g.arc(x, bot + 18, 17, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillRect(x - 6, y(value), 12, bot + 8 - y(value))
    g.font = font(13); g.textAlign = 'left'; g.fillStyle = INK; g.lineWidth = 2
    for (let v = lo; v <= hi; v += step) { const yy = y(v), lab = (v - lo) % label === 0; line(g, x + 11, yy, x + (lab ? 26 : 19), yy); if (lab) g.fillText(`${v}°C`, x + 32, yy) }
  },
  grid(g, { cols, rows, items, compass }) {
    const left = compass ? 30 : 46, size = Math.min((PW - left - (compass ? 92 : 20)) / cols, (PH - 44) / rows), x0 = left, y0 = 14
    g.lineWidth = 1.5; g.strokeStyle = SOFT
    for (let c = 0; c <= cols; c++) line(g, x0 + c * size, y0, x0 + c * size, y0 + rows * size)
    for (let r = 0; r <= rows; r++) line(g, x0, y0 + r * size, x0 + cols * size, y0 + r * size)
    g.fillStyle = INK; g.font = font(14)
    for (let c = 0; c < cols; c++) g.fillText(String.fromCharCode(65 + c), x0 + (c + 0.5) * size, y0 + rows * size + 13)
    for (let r = 0; r < rows; r++) g.fillText(String(r + 1), x0 - 13, y0 + (rows - r - 0.5) * size)
    g.font = `${size * 0.66}px system-ui, sans-serif`
    for (const it of items) g.fillText(it.icon, x0 + (it.c + 0.5) * size, y0 + (rows - it.r - 0.5) * size + 2)
    if (compass) {
      const cx = PW - 46, cy = 70
      g.strokeStyle = INK; g.lineWidth = 2.5; line(g, cx, cy - 22, cx, cy + 22); line(g, cx - 22, cy, cx + 22, cy)
      g.fillStyle = INK; g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx - 6, cy - 14); g.lineTo(cx + 6, cy - 14); g.fill()
      g.font = font(15); g.fillText('N', cx, cy - 36); g.fillText('S', cx, cy + 35); g.fillText('E', cx + 33, cy); g.fillText('W', cx - 33, cy)
    }
  },
  spinner(g, { parts }) {
    const cx = 150, cy = 100, r = 82, n = parts.length
    g.lineWidth = 3
    parts.forEach((c, i) => {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n, a1 = a0 + (2 * Math.PI) / n
      g.fillStyle = COLOUR[c] ?? c; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a0, a1); g.closePath(); g.fill(); g.stroke()
    })
    g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke()
    g.fillStyle = INK; g.save(); g.translate(cx, cy); g.rotate(0.6)
    g.beginPath(); g.moveTo(0, -r * 0.7); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); g.fill(); g.restore()
    g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill()
  },
  angle(g, { deg, rot }) {
    const cx = 150 - 40 * Math.cos(((rot + deg / 2) * Math.PI) / 180), cy = 118 + 40 * Math.sin(((rot + deg / 2) * Math.PI) / 180), L = 110
    const a1 = (-rot * Math.PI) / 180, a2 = (-(rot + deg) * Math.PI) / 180
    g.fillStyle = 'rgba(63,163,155,.35)'; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 34, a1, a2, true); g.closePath(); g.fill()
    g.lineWidth = 6; line(g, cx, cy, cx + Math.cos(a1) * L, cy + Math.sin(a1) * L); line(g, cx, cy, cx + Math.cos(a2) * L, cy + Math.sin(a2) * L)
    g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2); g.fill()
  },
}
