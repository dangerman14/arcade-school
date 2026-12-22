/*
 * Maths skills asked with a picture (Australian Curriculum: Space, Measurement, Statistics and Probability).
 * Years 1 to 4: shapes and 3D objects, graphs, rulers and scales, grid maps and compass directions, chance,
 * symmetry and angles. Years 5 to 8: coordinates, protractors, area and perimeter on squares, nets, line graphs,
 * slides, flips and turns, angles on parallel lines, pie charts, volume of prisms and Venn diagrams.
 * The pictures are drawn by src/curriculum/pic.ts.
 */
import type { Skill, Tier, Question } from './types'
import { RULER, type Pic, type Solid, type NetOf, type Corner } from './pic'
import { R, pick, mk, shuffle, frac } from './util'

const T = <V,>(t: Tier, a: V, b: V, c: V): V => (t === 1 ? a : t === 2 ? b : c)
/** A question with a picture. */
const pq = (q: Question, pic: Pic): Question => ({ ...q, pic })
/** Two wrong words from a pool, never the answer. */
const two = (answer: string, pool: string[]) => shuffle(pool.filter((x) => x !== answer)).slice(0, 2)

/* ---------------- 2D shapes ---------------- */
const SHAPES: { name: string; sides: number; stretch?: number }[] = [
  { name: 'circle', sides: 0 }, { name: 'triangle', sides: 3 }, { name: 'square', sides: 4 }, { name: 'rectangle', sides: 4, stretch: 1.6 },
  { name: 'pentagon', sides: 5 }, { name: 'hexagon', sides: 6 }, { name: 'octagon', sides: 8 },
]
const shapePic = (s: (typeof SHAPES)[number], turn = 0): Pic => ({ k: 'shape', sides: s.sides, stretch: s.stretch, turn })

/* ---------------- 3D objects ---------------- */
const SOLIDS: { s: Solid; name: string; faces: number; edges?: number; corners?: number; flat: number }[] = [
  { s: 'cube', name: 'cube', faces: 6, edges: 12, corners: 8, flat: 6 },
  { s: 'cuboid', name: 'prism', faces: 6, edges: 12, corners: 8, flat: 6 },
  { s: 'prism', name: 'prism', faces: 5, edges: 9, corners: 6, flat: 5 },
  { s: 'pyramid', name: 'pyramid', faces: 5, edges: 8, corners: 5, flat: 5 },
  { s: 'cylinder', name: 'cylinder', faces: 3, flat: 2 },
  { s: 'cone', name: 'cone', faces: 2, flat: 1 },
  { s: 'sphere', name: 'sphere', faces: 1, flat: 0 },
]
const SOLID_NAMES = ['cube', 'prism', 'pyramid', 'cylinder', 'cone', 'sphere']

/* ---------------- graphs ---------------- */
const GRAPHS = [
  { title: 'Our favourite pets', icon: '🙂', rows: ['Dogs', 'Cats', 'Fish', 'Birds'], ask: (x: string) => `How many chose ${x.toLowerCase()}?`, most: 'Which pet got the most votes?', unit: 'votes' },
  { title: 'Cars that went past', icon: '🚗', rows: ['Red', 'Blue', 'White', 'Black'], ask: (x: string) => `How many ${x.toLowerCase()} cars?`, most: 'Which colour went past most?', unit: 'cars' },
  { title: 'Fruit in the lunch boxes', icon: '⭐', rows: ['Apple', 'Banana', 'Grapes', 'Orange'], ask: (x: string) => `How many had ${{ Apple: 'an apple', Banana: 'a banana', Grapes: 'grapes', Orange: 'an orange' }[x]}?`, most: 'Which fruit was there most of?', unit: 'lunch boxes' },
]
const BARS = [
  { title: 'Books read this week', rows: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], ask: (x: string) => `How many books on ${x}?`, more: (x: string, y: string) => `How many more books on ${x} than on ${y}?`, most: 'Which day had the most books?', least: 'Which day had the fewest books?' },
  { title: 'Our class sports', rows: ['Footy', 'Swim', 'Soccer', 'Netball'], ask: (x: string) => `How many children chose ${x.toLowerCase()}?`, more: (x: string, y: string) => `How many more chose ${x.toLowerCase()} than ${y.toLowerCase()}?`, most: 'Which sport was chosen most?', least: 'Which sport was chosen least?' },
]
/** Different values, so "the most" and "the fewest" have one answer. */
function values(n: number, lo: number, hi: number, step: number): number[] {
  const all: number[] = []
  for (let v = lo; v <= hi; v += step) all.push(v)
  return shuffle(all).slice(0, n)
}

/* ---------------- grid maps ---------------- */
const THINGS: [string, string][] = [['🌳', 'tree'], ['🏠', 'house'], ['⛺', 'tent'], ['🐄', 'cow'], ['🦆', 'duck'], ['🚗', 'car'], ['⛵', 'boat'], ['🌻', 'flower']]
type Item = { c: number; r: number; icon: string; name: string }
function scatter(cols: number, rows: number, n: number): Item[] {
  const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n)
  return shuffle([...THINGS]).slice(0, n).map(([icon, name], i) => ({ c: cells[i] % cols, r: Math.floor(cells[i] / cols), icon, name }))
}
const ref = (it: { c: number; r: number }) => `${String.fromCharCode(65 + it.c)}${it.r + 1}`
const DIRS: [string, number, number][] = [['north', 0, 1], ['south', 0, -1], ['east', 1, 0], ['west', -1, 0]]

/* ---------------- chance ---------------- */
const CHANCE = ['certain', 'likely', 'unlikely', 'impossible']
const EVENTS: [string, string][] = [
  ['The sun will rise tomorrow.', 'certain'], ['A dog will drive the school bus.', 'impossible'], ['You will grow wings tonight.', 'impossible'],
  ['Next week will have a Monday.', 'certain'], ['It will be hot in Darwin in summer.', 'likely'], ['You will find a $50 note on the way to school.', 'unlikely'],
  ['You will see a bird today.', 'likely'], ['You will win the lottery.', 'unlikely'], ['A cat will lay an egg.', 'impossible'],
]

/* ---------------- symmetry ---------------- */
const SYM_LETTERS = ['A', 'H', 'M', 'O', 'T', 'U', 'V', 'W', 'X', 'Y'], NOT_SYM = ['F', 'G', 'J', 'L', 'N', 'P', 'R', 'S', 'Z']
const SYM_SHAPES: { name: string; lines: number; pic: Pic }[] = [
  { name: 'square', lines: 4, pic: { k: 'shape', sides: 4 } },
  { name: 'rectangle', lines: 2, pic: { k: 'shape', sides: 4, stretch: 1.6 } },
  { name: 'equilateral triangle', lines: 3, pic: { k: 'shape', sides: 3 } },
  { name: 'isosceles triangle', lines: 1, pic: { k: 'shape', sides: 3, pts: [[150, 22], [205, 178], [95, 178]] } },
  { name: 'kite', lines: 1, pic: { k: 'shape', sides: 4, pts: [[150, 18], [205, 70], [150, 182], [95, 70]] } },
  { name: 'parallelogram', lines: 0, pic: { k: 'shape', sides: 4, pts: [[60, 160], [190, 160], [240, 40], [110, 40]] } },
  { name: 'regular hexagon', lines: 6, pic: { k: 'shape', sides: 6 } },
  { name: 'regular pentagon', lines: 5, pic: { k: 'shape', sides: 5 } },
]

/* ---------------- clocks, for the time skills ---------------- */
export const TIMES = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`
/** "What time does the clock show?", with the usual misreadings as the wrong answers. */
export function clockQ(skill: string, h: number, m: number, hint: string): Question {
  const next = h === 12 ? 1 : h + 1, prev = h === 1 ? 12 : h - 1
  // reading the hour hand as the next hour once it has passed half way, or swapping the hands
  const wrong = m >= 30 ? [TIMES(next, m), TIMES(h, (60 - m) % 60)] : [TIMES(prev, m), TIMES(h, (m + 30) % 60)]
  if (m % 5 === 0 && m) wrong.push(TIMES(h, m / 5))
  return pq(mk(skill, 'What time does the clock show?', TIMES(h, m), wrong, hint), { k: 'clock', h, m })
}

/* ---------------- Years 5 to 8 ---------------- */
const at = (x: number, y: number) => `(${x}, ${y})`
/** Labelled points at different places on a coordinate plane. */
function points(mx: number, my: number, n: number, must: [number, number][] = []): { x: number; y: number; label: string }[] {
  const used = new Set(must.map(([x, y]) => `${x},${y}`)), ps = [...must]
  while (ps.length < n) { const x = R(0, mx - 1), y = R(0, my); if (!used.has(`${x},${y}`)) { used.add(`${x},${y}`); ps.push([x, y]) } }
  return ps.map(([x, y], i) => ({ x, y, label: 'ABCDEF'[i] }))
}
/** Area and perimeter of a shape made of squares. */
function areaPerim(cells: [number, number][]) {
  const has = new Set(cells.map(([c, r]) => `${c},${r}`))
  let p = 0
  for (const [c, r] of cells) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has.has(`${c + dc},${r + dr}`)) p++
  return { a: cells.length, p }
}
const block = (c0: number, r0: number, w: number, h: number): [number, number][] => Array.from({ length: w * h }, (_, i) => [c0 + (i % w), r0 + Math.floor(i / w)])

const NETS: { s: NetOf; name: string; faces: number; edges: number; corners: number }[] = [
  { s: 'cube', name: 'cube', faces: 6, edges: 12, corners: 8 },
  { s: 'cuboid', name: 'prism', faces: 6, edges: 12, corners: 8 },
  { s: 'prism', name: 'prism', faces: 5, edges: 9, corners: 6 },
  { s: 'pyramid', name: 'pyramid', faces: 5, edges: 8, corners: 5 },
  { s: 'tetra', name: 'pyramid', faces: 4, edges: 6, corners: 4 },
  { s: 'cylinder', name: 'cylinder', faces: 3, edges: 2, corners: 0 },
]
const NET_HINT: Record<NetOf, string> = {
  cube: 'Six squares fold up into a cube.', cuboid: 'Six rectangles, in pairs: a rectangular prism.', prism: 'Two triangles for the ends and three rectangles: a triangular prism.',
  pyramid: 'A square base and four triangles that meet at a point: a square pyramid.', tetra: 'Four triangles that meet at a point: a triangular pyramid.', cylinder: 'Two circles and a rectangle that rolls round them: a cylinder.',
}
/** A cube net: a row of four squares, with one square above and one below. */
const cubeNet = (): [number, number][] => [[R(0, 3), 0], [0, 1], [1, 1], [2, 1], [3, 1], [R(0, 3), 2]]

const LINES = [
  { title: 'Temperature on Saturday', names: ['9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm'], unit: '°C', at: (x: string) => `What was the temperature at ${x}?`, most: 'When was it warmest?', least: 'When was it coolest?', diff: (x: string, y: string) => `How much warmer was it at ${x} than at ${y}?` },
  { title: 'Height of a sunflower', names: ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6'], unit: 'cm', at: (x: string) => `How tall was it in ${x.replace('Wk', 'week')}?`, most: '', least: '', diff: (x: string, y: string) => `How much did it grow from ${y.replace('Wk', 'week')} to ${x.replace('Wk', 'week')}?` },
]
/** Values that rise to a peak and fall, all different, in steps of `unit`. */
function hill(n: number, start: number, unit: number): number[] {
  const peak = R(2, n - 2), vs = [start]
  for (let i = 1; i < n; i++) vs.push(vs[i - 1] + (i <= peak ? 1 : -1) * R(1, 2) * unit)
  return new Set(vs).size === n ? vs : hill(n, start, unit)
}

/** An L of four squares: no turn or flip of it looks the same, so a move has only one name. */
const ELL: [number, number][] = [[0, 0], [0, 1], [0, 2], [1, 2]]
const turn90 = (cs: [number, number][]): [number, number][] => cs.map(([c, r]) => [-r, c])
const flip = (cs: [number, number][]): [number, number][] => cs.map(([c, r]) => [-c, r])
/** Move cells so the smallest column is c0 and the smallest row is r0. */
const place = (cs: [number, number][], c0: number, r0: number): [number, number][] => {
  const mc = Math.min(...cs.map((x) => x[0])), mr = Math.min(...cs.map((x) => x[1]))
  return cs.map(([c, r]) => [c - mc + c0, r - mr + r0])
}
const MOVES = ['translation', 'reflection', 'rotation']

type Q = Corner['q']
const OPP: Record<Q, Q> = { TL: 'BR', BR: 'TL', TR: 'BL', BL: 'TR' }
/** the angle between the parallel lines on the same side, at the other crossing */
const ALT: Record<string, Corner> = { '0BL': { at: 1, q: 'TR' }, '0BR': { at: 1, q: 'TL' }, '1TL': { at: 0, q: 'BR' }, '1TR': { at: 0, q: 'BL' } }
const COINT: Record<string, Corner> = { '0BL': { at: 1, q: 'TL' }, '0BR': { at: 1, q: 'TR' }, '1TL': { at: 0, q: 'BL' }, '1TR': { at: 0, q: 'BR' } }
const sizeAt = (c: Corner, deg: number) => (c.q === 'TR' || c.q === 'BL' ? deg : 180 - deg)

const PIES = [
  { names: ['Soccer', 'Netball', 'Swim', 'Cricket'], who: 'people', what: (x: string) => `chose ${x.toLowerCase()}`, most: 'Which sport was most popular?' },
  { names: ['Pizza', 'Tacos', 'Pasta', 'Sushi'], who: 'students', what: (x: string) => `chose ${x.toLowerCase()}`, most: 'Which food was most popular?' },
  { names: ['Walk', 'Car', 'Bus', 'Bike'], who: 'students', what: (x: string) => ({ Walk: 'walk', Car: 'come by car', Bus: 'catch the bus', Bike: 'ride a bike' }[x]!), most: 'What was the most common way to get to school?' },
]
/** Four slices of a pie in `of` equal parts, with one biggest slice so there is one most popular. */
function pieParts(of: number): number[] {
  for (;;) {
    const a = R(1, of - 3), b = R(1, of - a - 2), c = R(1, of - a - b - 1), ps = shuffle([a, b, c, of - a - b - c]), top = Math.max(...ps)
    if (ps.filter((x) => x === top).length === 1) return ps
  }
}

const VENNS = [
  { a: 'Dogs', b: 'Cats', who: 'kids', anyA: 'have a dog', both: 'have a dog and a cat', onlyA: 'have a dog but no cat', neither: 'have neither pet' },
  { a: 'Soccer', b: 'Tennis', who: 'kids', anyA: 'play soccer', both: 'play both sports', onlyA: 'play only soccer', neither: 'play neither sport' },
  { a: 'Piano', b: 'Guitar', who: 'students', anyA: 'play piano', both: 'play piano and guitar', onlyA: 'play only piano', neither: 'play neither' },
]

const PICTURES_5TO8: Skill[] = [
  /* ---------------- YEAR 5 ---------------- */
  {
    id: 'y5-coords', year: 5, strand: 'space', title: 'Coordinates', pic: true, prereq: ['y3-grid'],
    blurb: 'Find points on a grid with (x, y).',
    teach: ['A point is written (x, y): go across x first, then up y.', 'Start at (0, 0), where the axes meet. (3, 2) is 3 across and 2 up, not the same as (2, 3).'],
    q: (t) => {
      const mx = 8, my = 5
      if (t === 1) {
        let x = R(1, mx - 1), y = R(1, my); if (x === y) x = y + 1
        const ps = points(mx, my, 3, [[x, y]]), p = ps[0]
        return pq(mk('y5-coords', `What are the coordinates of ${p.label}?`, at(p.x, p.y), [at(p.y, p.x), at(p.x + 1, p.y), at(p.x, p.y - 1)], `Go across first: ${p.x}. Then up: ${p.y}. So (${p.x}, ${p.y}).`), { k: 'plane', mx, my, pts: ps })
      }
      if (t === 2) {
        // a point at the swapped place, to catch reading y first
        let x = R(1, my), y = R(1, my - 1); if (x === y) x = y + 1
        const ps = points(mx, my, 4, [[x, y], [y, x]]), p = ps[0], swap = ps[1]
        const shown = shuffle([...ps]).map((q, i) => ({ ...q, label: 'ABCD'[i] }))
        const lp = shown.find((q) => q.x === p.x && q.y === p.y)!, ls = shown.find((q) => q.x === swap.x && q.y === swap.y)!
        return pq(mk('y5-coords', `Which point is at ${at(x, y)}?`, lp.label, [ls.label, ...shown.filter((q) => q !== lp && q !== ls).map((q) => q.label)], `Go ${x} across first, then ${y} up.`), { k: 'plane', mx, my, pts: shown })
      }
      const dx = R(1, 3), dy = pick([-1, 1]) * R(1, 2), x = R(0, mx - dx), y = dy > 0 ? R(0, my - dy) : R(-dy, my)
      const ps = points(mx, my, 3, [[x, y]]), p = ps[0], nx = x + dx, ny = y + dy
      const ud = dy > 0 ? 'up' : 'down'
      return pq(mk('y5-coords', `Move ${p.label} ${dx} right and ${Math.abs(dy)} ${ud}. Where is it now?`, at(nx, ny), [at(p.x + dy, p.y + dx), at(nx, p.y - dy), at(p.x - dx, ny)].filter((s) => !s.includes('-')), `${p.label} is at (${p.x}, ${p.y}). Right adds to x: ${p.x} + ${dx} = ${nx}. ${ud === 'up' ? 'Up adds to' : 'Down takes away from'} y: ${ny}.`), { k: 'plane', mx, my, pts: ps })
    },
  },
  {
    id: 'y5-protractor', year: 5, strand: 'space', title: 'Measuring angles', pic: true, prereq: ['y4-angles'],
    blurb: 'Read an angle on a protractor.',
    teach: ['Put the centre of the protractor on the corner, and one arm along the base line.', 'Use the scale that starts at 0 on that arm, then read where the other arm crosses it.', 'Check: is it acute (less than 90°) or obtuse (more than 90°)?'],
    q: (t) => {
      const step = T(t, 20, 10, 5), left = t === 3 && Math.random() < 0.6
      let deg = R(1, 180 / step - 1) * step
      if (deg === 90) deg += step
      return pq(mk('y5-protractor', 'How big is the angle?', `${deg}°`, [`${180 - deg}°`, `${deg + step}°`, ...(deg > step ? [`${deg - step}°`] : []), `${deg + 2 * step}°`], `The arm along the base points to the ${left ? 'left' : 'right'}, so use the scale with 0 on the ${left ? 'left (black numbers)' : 'right (blue numbers)'}. It is ${deg < 90 ? 'acute, so less than 90°' : 'obtuse, so more than 90°'}.`), { k: 'protractor', deg, left })
    },
  },
  {
    id: 'y5-perim', year: 5, strand: 'measurement', title: 'Area and perimeter on squares', pic: true, prereq: ['y4-area'],
    blurb: 'Count the area and the distance around.',
    teach: ['Area is the space inside: count the squares. Each square is 1 cm², so 12 squares is 12 cm².', 'Perimeter is the distance around the outside: count the edges. Each edge is 1 cm.', 'For a rectangle: area = length × width, perimeter = 2 × (length + width).'],
    q: (t) => {
      let cells: [number, number][]
      if (t < 3) { const w = R(2, 6), h = R(2, 4); cells = block(1, 1, w, h) } else {
        const w = R(4, 6), h = R(3, 4), cw = R(1, w - 2), ch = R(1, h - 1), right = Math.random() < 0.5
        cells = block(1, 1, w, h).filter(([c, r]) => !(r < 1 + ch && (right ? c >= 1 + w - cw : c < 1 + cw)))
      }
      const { a, p } = areaPerim(cells), pic: Pic = { k: 'squares', cols: 8, rows: 6, cells }
      const area = t === 1 || (t === 3 && Math.random() < 0.5)
      if (area) return pq(mk('y5-perim', 'Each square is 1 cm². What is the area of the shape?', `${a} cm²`, [`${p} cm²`, `${a + 2} cm²`, `${a - 1} cm²`, `${a + 1} cm²`], `Count the shaded squares: ${a}. Area is the space inside.`), pic)
      return pq(mk('y5-perim', 'Each square has 1 cm sides. What is the perimeter?', `${p} cm`, [`${a} cm`, `${p - 2} cm`, `${p + 2} cm`, `${p / 2} cm`], `Count every edge around the outside: ${p} cm. ${t === 3 ? 'Don\'t forget the edges in the corner cut out.' : 'Or: 2 × (length + width).'}`), pic)
    },
  },
  /* ---------------- YEAR 6 ---------------- */
  {
    id: 'y6-nets', year: 6, strand: 'space', title: 'Nets of 3D objects', pic: true, prereq: ['y2-solids'],
    blurb: 'What a net folds up into.',
    teach: ['A net is a 3D object unfolded flat. Fold it up in your head.', 'Prisms have two matching ends joined by rectangles. Pyramids have a base and triangles that meet at a point.', 'Each shape in the net becomes one face.'],
    q: (t) => {
      const n = pick(t === 1 ? NETS.filter((x) => ['cube', 'pyramid', 'prism', 'cylinder'].includes(x.s)) : t === 2 ? NETS : NETS.filter((x) => x.s !== 'cylinder'))
      const pic: Pic = { k: 'net', s: n.s, cells: n.s === 'cube' ? cubeNet() : undefined }
      if (t === 1 || (t === 2 && Math.random() < 0.4) || n.s === 'cylinder') {
        const names = ['cube', 'prism', 'pyramid', 'cylinder', 'cone'].filter((x) => !(n.s === 'cube' && x === 'prism'))
        return pq(mk('y6-nets', 'What 3D object does this net fold into?', n.name, two(n.name, names), NET_HINT[n.s]), pic)
      }
      if (t === 2) return pq(mk('y6-nets', 'How many faces will the 3D object have?', n.faces, [n.faces + 1, n.faces - 1, n.faces + 2], 'Each shape in the net becomes one face: count them.'), pic)
      const what = pick(['edges', 'vertices'] as const), v = what === 'edges' ? n.edges : n.corners
      return pq(mk('y6-nets', `How many ${what} will the 3D object have?`, v, [n.faces, v + 2, v - 2, v + 1].filter((x) => x !== v), `${NET_HINT[n.s]} ${what === 'edges' ? 'Edges are where two faces meet' : 'Vertices are the corners, where edges meet'}: count them on the folded object.`), pic)
    },
  },
  {
    id: 'y6-line', year: 6, strand: 'statistics', title: 'Line graphs', pic: true, prereq: ['y3-graphs'],
    blurb: 'Read a line graph and how it changes.',
    teach: ['A line graph shows how something changes over time.', 'Find the time along the bottom, go up to the point, then across to the scale.', 'A steep line means a big change.'],
    q: (t) => {
      const g = pick(LINES), step = T(t, 2, 5, 2), unit = t === 3 ? 1 : step
      let vs: number[]
      do {
        vs = g.unit === 'cm'
          ? (() => { const a = [R(1, 3) * step]; for (let i = 1; i < 6; i++) a.push(a[i - 1] + R(1, 2) * unit); return a })()
          : hill(6, R(3, 6) * step, unit)
      } while ((Math.max(...vs) - Math.min(...vs)) / step > 8)
      const rows = g.names.map((n, i): [string, number] => [n, vs[i]]), pic: Pic = { k: 'line', rows, step, unit: g.unit }
      const u = (v: number) => `${v}${g.unit === '°C' ? '°C' : ' cm'}`
      const [i, j] = shuffle([0, 1, 2, 3, 4, 5]), r = Math.random()
      if (t === 1 || r < 0.35) return pq(mk('y6-line', `${g.title}. ${g.at(g.names[i])}`, u(vs[i]), [u(vs[i] + step), u(vs[i] - step), u(vs[(i + 1) % 6])], `Find ${g.names[i]} along the bottom, go up to the point, then across to the scale.${vs[i] % step ? ' It is halfway between two lines.' : ''}`), pic)
      if (g.most && r < 0.6) {
        const top = r < 0.5, x = g.names[vs.indexOf(top ? Math.max(...vs) : Math.min(...vs))]
        return pq(mk('y6-line', `${g.title}. ${top ? g.most : g.least}`, x, two(x, g.names), top ? 'Find the highest point on the line.' : 'Find the lowest point on the line.'), pic)
      }
      const [a, b] = g.unit === 'cm' ? [Math.max(i, j), Math.min(i, j)] : vs[i] > vs[j] ? [i, j] : [j, i]
      return pq(mk('y6-line', `${g.title}. ${g.diff(g.names[a], g.names[b])}`, u(vs[a] - vs[b]), [u(vs[a]), u(vs[a] + vs[b]), u(vs[a] - vs[b] + step)], `Read both points: ${u(vs[a])} and ${u(vs[b])}. Then subtract: ${vs[a]} − ${vs[b]} = ${vs[a] - vs[b]}.`), pic)
    },
  },
  {
    id: 'y6-moves', year: 6, strand: 'space', title: 'Slide, flip and turn', pic: true, prereq: ['y4-sym'],
    blurb: 'Translations, reflections and rotations.',
    teach: ['A translation slides a shape: it faces the same way.', 'A reflection flips it over a mirror line, like a mirror image.', 'A rotation turns it around a point.'],
    q: (t) => {
      const cols = 11, rows = 6
      const kind = pick(t === 1 ? ['translation', 'reflection'] : t === 2 ? MOVES : ['translation', 'translation', 'reflection', 'rotation'])
      let a: [number, number][], b: [number, number][], mirror: number | undefined, dx = 0, dy = 0
      do {
        a = place(pick([ELL, flip(ELL), turn90(ELL), turn90(turn90(ELL))]), R(0, 2), R(0, 2)); mirror = undefined
        if (kind === 'translation') { dx = R(5, 7); dy = R(-1, 1); b = a.map(([c, r]) => [c + dx, r + dy]) } else if (kind === 'reflection') {
          const m = Math.max(...a.map((x) => x[0])) + 1 + R(1, 2); mirror = m; b = a.map(([c, r]) => [2 * m - 1 - c, r])
        } else b = place(Math.random() < 0.5 ? turn90(a) : turn90(turn90(a)), R(6, 8), R(0, 3))
      } while (b.some(([c, r]) => c < 0 || c >= cols || r < 0 || r >= rows))
      const pic: Pic = { k: 'moves', cols, rows, a, b, mirror }
      const why = { translation: 'B faces the same way as A, just moved along: a translation (slide).', reflection: 'B is a mirror image of A across the dashed line: a reflection (flip).', rotation: 'B is A turned around, not flipped: a rotation (turn).' }[kind]!
      if (t === 3 && kind === 'translation') {
        return pq(mk('y6-moves', 'A was slid to B. How many squares right did it move?', dx, [dx + 1, dx - 1, dx + 2], `Pick one corner of A and count the squares across to the same corner of B: ${dx}.`), pic)
      }
      return pq(mk('y6-moves', 'How did shape A move to B?', kind, MOVES.filter((m) => m !== kind), why), pic)
    },
  },
  /* ---------------- YEAR 7 ---------------- */
  {
    id: 'y7-parallel', year: 7, strand: 'space', title: 'Angles and parallel lines', pic: true, prereq: ['y6-angles'],
    blurb: 'Corresponding, alternate and co-interior angles.',
    teach: ['The arrows show the lines are parallel.', 'Corresponding angles (same position at each crossing, an F shape) are equal. Alternate angles (a Z shape) are equal.', 'Co-interior angles (between the lines, on the same side, a C shape) add to 180°. So do angles on a straight line.'],
    q: (t) => {
      const deg = R(7, 15) * 5, qs: Q[] = ['TL', 'TR', 'BL', 'BR']
      let given: Corner, ask: Corner, why: string
      if (t === 1) {
        given = { at: pick([0, 1] as const), q: pick(qs) }
        if (Math.random() < 0.6) { ask = { at: given.at ? 0 : 1, q: given.q }; why = 'They are corresponding angles (an F shape), so they are equal.' } else { ask = { at: given.at, q: OPP[given.q] }; why = 'They are vertically opposite (across the crossing), so they are equal.' }
      } else {
        const key = pick(Object.keys(ALT)); given = { at: Number(key[0]) as 0 | 1, q: key.slice(1) as Q }
        if (t === 2) { ask = ALT[key]; why = 'They are alternate angles (a Z shape), so they are equal.' } else if (Math.random() < 0.6) { ask = COINT[key]; why = 'They are co-interior angles (a C shape between the lines), so they add to 180°.' } else { ask = { at: given.at, q: (given.q[0] + (given.q[1] === 'L' ? 'R' : 'L')) as Q }; why = 'They sit together on a straight line, so they add to 180°.' }
      }
      const g = sizeAt(given, deg), x = sizeAt(ask, deg)
      return pq(mk('y7-parallel', 'The lines with arrows are parallel. What is x?', `${x}°`, [`${180 - x}°`, `${g}°`, `${x + 10}°`, `${x - 10}°`], `${why} The given angle is ${g}°, so x = ${x}°.`), { k: 'parallel', deg, given, ask })
    },
  },
  {
    id: 'y7-pie', year: 7, strand: 'statistics', title: 'Pie charts', pic: true, prereq: ['y6-percent'],
    blurb: 'Read fractions and amounts from a pie chart.',
    teach: ['The whole circle is everyone asked. A slice shows a fraction of them.', 'Count the marks round the edge: a slice of 2 of 8 parts is 2/8 = 1/4.', 'To find how many: fraction × total. 1/4 of 40 people is 10.'],
    q: (t) => {
      const g = pick(PIES), of = T(t, 4, 8, pick([8, 10])), ps = of === 4 ? shuffle([2, 1, 1, 0]) : pieParts(of)
      const rows = g.names.map((n, i): [string, number] => [n, ps[i]]).filter((r) => r[1]), pic: Pic = { k: 'pie', rows, of }
      const i = R(0, rows.length - 1), [name, n] = rows[i]
      if (t === 1 && Math.random() < 0.5) {
        const top = rows.reduce((a, r) => (r[1] > a[1] ? r : a))[0]
        return pq(mk('y7-pie', g.most, top, two(top, rows.map((r) => r[0])), 'Find the biggest slice.'), pic)
      }
      if (t < 3) return pq(mk('y7-pie', `What fraction of the ${g.who} ${g.what(name)}?`, frac(n, of), [...rows.filter((r) => r[1] !== n).map((r) => frac(r[1], of)), frac(n + 1, of), frac(1, n + 1)], `The circle is cut into ${of} equal parts and the ${name} slice is ${n} of them: ${n}/${of}${frac(n, of) !== `${n}/${of}` ? ` = ${frac(n, of)}` : ''}.`), pic)
      const total = of === 10 ? pick([30, 50, 200]) : pick([40, 80, 24]), k = (n * total) / of
      if (of === 10 && Math.random() < 0.5) return pq(mk('y7-pie', `What percentage of the ${g.who} ${g.what(name)}?`, `${n * 10}%`, [`${n}%`, `${n * 10 + 10}%`, `${(n + 1) * 10}%`, `${100 - n * 10}%`], `The circle is in 10 equal parts, so each part is 10%. ${n} part${n === 1 ? '' : 's'} is ${n * 10}%.`), pic)
      return pq(mk('y7-pie', `${total} ${g.who} were asked. How many ${g.what(name)}?`, k, [n, k + total / of, total - k], `The slice is ${n} of ${of} equal parts. ${total} ÷ ${of} = ${total / of} for each part, × ${n} = ${k}.`), pic)
    },
  },
  /* ---------------- YEAR 8 ---------------- */
  {
    id: 'y8-volume', year: 8, strand: 'measurement', title: 'Volume of prisms', pic: true, prereq: ['y7-area'],
    blurb: 'Volume = area of the end × length.',
    teach: ['Volume is the space inside, in cubes: cm³.', 'Rectangular prism: length × width × height.', 'Any prism: area of the end face × the length. For a triangle end, the area is ½ × base × height.'],
    q: (t) => {
      if (t === 2) {
        const b = R(2, 6) * 2, h = R(3, 10), l = R(4, 15), v = (b * h * l) / 2
        return pq(mk('y8-volume', 'What is the volume of the triangular prism?', `${v} cm³`, [`${b * h * l} cm³`, `${(b * h) / 2} cm³`, `${b + h + l} cm³`], `The end is a triangle: ½ × ${b} × ${h} = ${(b * h) / 2} cm². Times the length ${l}: ${v} cm³.`), { k: 'box', s: 'prism', l: `${b} cm`, w: `${l} cm`, h: `${h} cm` })
      }
      const l = R(3, 12), w = R(2, 8), h = R(2, 9), v = l * w * h
      if (t === 1) return pq(mk('y8-volume', 'What is the volume of the box?', `${v} cm³`, [`${l + w + h} cm³`, `${l * w} cm³`, `${2 * (l * w + l * h + w * h)} cm³`, `${v + l * w} cm³`], `Length × width × height: ${l} × ${w} × ${h} = ${v} cm³.`), { k: 'box', s: 'cuboid', l: `${l} cm`, w: `${w} cm`, h: `${h} cm` })
      return pq(mk('y8-volume', `The box holds ${v} cm³. What is its height, h?`, `${h} cm`, [`${v / l} cm`, `${h + 1} cm`, `${h + 2} cm`, `${Math.max(1, h - 1)} cm`].filter((s) => s !== `${h} cm`), `Volume = ${l} × ${w} × h, so h = ${v} ÷ ${l * w} = ${h} cm.`), { k: 'box', s: 'cuboid', l: `${l} cm`, w: `${w} cm`, h: 'h' })
    },
  },
  {
    id: 'y8-venn', year: 8, strand: 'probability', title: 'Venn diagrams', pic: true, prereq: ['y8-prob'],
    blurb: 'Read a Venn diagram and find probabilities.',
    teach: ['The middle, where the circles overlap, is in both groups.', 'Everything in a circle is in that group, including the overlap. The number outside both circles is in neither.', 'Probability = how many fit ÷ how many there are in all.'],
    q: (t) => {
      const v = pick(VENNS), onlyA = R(3, 12), both = R(1, 8), onlyB = R(2, 12), neither = R(1, 8), all = onlyA + both + onlyB + neither
      const pic: Pic = { k: 'venn', a: v.a, b: v.b, onlyA, both, onlyB, neither }
      if (t === 1) {
        const [ask, ans, why] = pick([[v.both, both, 'Both is the middle, where the circles overlap.'], [v.onlyA, onlyA, `Only ${v.a.toLowerCase()} is the part of that circle outside the overlap.`], [v.neither, neither, 'Neither is the number outside both circles.']] as [string, number, string][])
        return pq(mk('y8-venn', `How many ${v.who} ${ask}?`, ans, [both, onlyA, onlyB, neither, ans + 1].filter((x) => x !== ans), why), pic)
      }
      if (t === 2) {
        if (Math.random() < 0.5) return pq(mk('y8-venn', `How many ${v.who} ${v.anyA}?`, onlyA + both, [onlyA, both, onlyA + both + onlyB], `Count the whole ${v.a} circle, including the overlap: ${onlyA} + ${both} = ${onlyA + both}.`), pic)
        return pq(mk('y8-venn', `How many ${v.who} were asked in all?`, all, [onlyA + both + onlyB, all + both, all - neither + 1], `Add every number, including the one outside the circles: ${onlyA} + ${both} + ${onlyB} + ${neither} = ${all}.`), pic)
      }
      const [ask, n] = pick([[v.both, both], [v.neither, neither], [v.anyA, onlyA + both]] as [string, number][])
      return pq(mk('y8-venn', `A child is picked at random. What is the chance they ${ask}?`, frac(n, all), [frac(n, all - neither), frac(n + 1, all), frac(both, onlyA + both), frac(onlyB, all)].filter((x) => x !== frac(n, all)), `${n} of the ${all} ${v.who} ${ask}, so the chance is ${n}/${all}${frac(n, all) !== `${n}/${all}` ? ` = ${frac(n, all)}` : ''}.`), pic)
    },
  },
]

export const PICTURES: Skill[] = [
  /* ---------------- YEAR 1 ---------------- */
  {
    id: 'y1-shapes', year: 1, strand: 'space', title: 'Shapes', pic: true,
    blurb: 'Name shapes and count their sides and corners.',
    teach: ['A triangle has 3 sides, a square and a rectangle have 4, a pentagon 5 and a hexagon 6.', 'A square turned on its corner is still a square.'],
    q: (t) => {
      const pool = T(t, SHAPES.slice(0, 4), SHAPES.slice(0, 6), SHAPES.slice(1))
      // a rectangle stays level: turning it as drawn here would skew it
      const s = pick(pool), turn = t === 1 || s.stretch ? 0 : pick([0, 0, 15, 45])
      if (t === 1 || (t === 2 && Math.random() < 0.5) || !s.sides) {
        return pq(mk('y1-shapes', 'What shape is this?', s.name, two(s.name, pool.map((x) => x.name)), s.sides ? `Count the sides: ${s.sides}. A ${s.name} has ${s.sides} sides.` : 'It is round with no corners: a circle.'), shapePic(s, turn))
      }
      const what = t === 2 || Math.random() < 0.5 ? 'sides' : 'corners'
      return pq(mk('y1-shapes', `How many ${what} does this shape have?`, s.sides, [s.sides + 1, s.sides - 1, s.sides + 2], `Count each ${what === 'sides' ? 'straight side' : 'corner'} once. Start at the top and go around.`), shapePic(s, turn))
    },
  },
  /* ---------------- YEAR 2 ---------------- */
  {
    id: 'y2-solids', year: 2, strand: 'space', title: '3D objects', pic: true,
    blurb: 'Cubes, prisms, pyramids, cylinders, cones and spheres.',
    teach: ['A prism has the same shape at both ends. A pyramid comes to a point.', 'Faces are the flat surfaces, edges are where two faces meet, and corners are where edges meet.'],
    q: (t) => {
      if (t === 1) {
        const s = pick(SOLIDS)
        // a cube is a prism too, so "prism" is never a wrong answer for it
        return pq(mk('y2-solids', 'What is this 3D object?', s.name, two(s.name, SOLID_NAMES.filter((x) => !(s.s === 'cube' && x === 'prism'))), s.s === 'cuboid' ? 'It has the same rectangle at both ends: a rectangular prism.' : `It is a ${s.name}.`), { k: 'solid', s: s.s })
      }
      const s = pick(t === 2 ? SOLIDS : SOLIDS.filter((x) => x.edges))
      if (t === 2) return pq(mk('y2-solids', 'How many flat faces does it have?', s.flat, [s.flat + 1, s.flat + 2, s.flat ? s.flat - 1 : s.flat + 3], 'Count the flat surfaces, including the ones you can\'t see. The dashed lines show the hidden edges.'), { k: 'solid', s: s.s })
      const what = pick(['edges', 'corners'] as const), n = s[what]!
      return pq(mk('y2-solids', `How many ${what} does it have?`, n, [n + 2, n - 2, n + 1], `${what === 'edges' ? 'Edges are where two faces meet' : 'Corners are where edges meet'}. Count the hidden ones too (dashed).`), { k: 'solid', s: s.s })
    },
  },
  {
    id: 'y2-graphs', year: 2, strand: 'statistics', title: 'Picture graphs', pic: true,
    blurb: 'Read a picture graph.',
    teach: ['Count the pictures in a row to find how many.', 'Check the key: sometimes one picture stands for 2.'],
    q: (t) => {
      const g = pick(GRAPHS), each = t === 3 ? 2 : 1
      const vs = values(4, each, T(t, 6, 8, 14), each === 2 ? 1 : 1)
      const rows = g.rows.map((r, i): [string, number] => [r, vs[i]])
      const pic: Pic = { k: 'picto', icon: g.icon, rows, each }
      const [a, b] = shuffle([0, 1, 2, 3])
      if (t === 2 && Math.random() < 0.6) {
        const [x, y] = vs[a] > vs[b] ? [a, b] : [b, a]
        return pq(mk('y2-graphs', `${g.title}. How many more ${g.rows[x]} than ${g.rows[y]}?`, vs[x] - vs[y], [vs[x] + vs[y], vs[x], vs[x] - vs[y] + 1], `${g.rows[x]} has ${vs[x]} and ${g.rows[y]} has ${vs[y]}: ${vs[x]} − ${vs[y]} = ${vs[x] - vs[y]}.`), pic)
      }
      if (Math.random() < 0.3) {
        const top = g.rows[vs.indexOf(Math.max(...vs))]
        return pq(mk('y2-graphs', `${g.title}. ${g.most}`, top, two(top, g.rows), 'Find the longest row.'), pic)
      }
      return pq(mk('y2-graphs', `${g.title}. ${g.ask(g.rows[a])}`, vs[a], [vs[a] + 1, vs[a] - 1, each === 2 ? Math.ceil(vs[a] / 2) : vs[a] + 2], each === 2 ? `Each picture is 2. Count in 2s along the row${vs[a] % 2 ? ', and half a picture is 1' : ''}.` : 'Count the pictures in that row.'), pic)
    },
  },
  {
    id: 'y2-measure', year: 2, strand: 'measurement', title: 'Measuring length', pic: true,
    blurb: 'Read a ruler in centimetres.',
    teach: ['Line one end up with the 0, then read the number at the other end.', 'If it doesn\'t start at 0, take away the start: from 2 to 9 is 9 − 2 = 7 cm.'],
    q: (t) => {
      const from = T(t, 0, pick([0, 1, 2]), R(1, 4)), len = R(T(t, 3, 4, 4), RULER - from)
      return pq(mk('y2-measure', 'How long is the pencil?', `${len} cm`, [`${from + len} cm`, `${len + 1} cm`, `${len - 1} cm`], from ? `It starts at ${from} and ends at ${from + len}: ${from + len} − ${from} = ${len} cm.` : `It starts at 0, so read the number at the tip: ${len} cm.`), { k: 'ruler', from, to: from + len })
    },
  },
  /* ---------------- YEAR 3 ---------------- */
  {
    id: 'y3-graphs', year: 3, strand: 'statistics', title: 'Column graphs', pic: true,
    blurb: 'Read a column graph with a scale.',
    teach: ['Look across from the top of a column to the scale.', 'The scale might go up in 2s or 5s. Halfway between 10 and 20 is 15.'],
    prereq: ['y2-graphs'],
    q: (t) => {
      const g = pick(BARS), step = T(t, 2, 5, 2), n = g.rows.length
      const vs = values(n, step, step * 8, t === 3 ? 1 : step)
      const rows = g.rows.map((r, i): [string, number] => [r, vs[i]])
      const pic: Pic = { k: 'bars', rows, step }
      const [a, b] = shuffle(Array.from({ length: n }, (_, i) => i))
      const r = Math.random()
      if (r < 0.25) { const x = g.rows[vs.indexOf(Math.max(...vs))]; return pq(mk('y3-graphs', `${g.title}. ${g.most}`, x, two(x, g.rows), 'Find the tallest column.'), pic) }
      if (r < 0.4) { const x = g.rows[vs.indexOf(Math.min(...vs))]; return pq(mk('y3-graphs', `${g.title}. ${g.least}`, x, two(x, g.rows), 'Find the shortest column.'), pic) }
      if (r < 0.7) {
        const [x, y] = vs[a] > vs[b] ? [a, b] : [b, a]
        return pq(mk('y3-graphs', `${g.title}. ${g.more(g.rows[x], g.rows[y])}`, vs[x] - vs[y], [vs[x] + vs[y], vs[x] - vs[y] + step, vs[x]], `Read both columns: ${vs[x]} and ${vs[y]}. ${vs[x]} − ${vs[y]} = ${vs[x] - vs[y]}.`), pic)
      }
      return pq(mk('y3-graphs', `${g.title}. ${g.ask(g.rows[a])}`, vs[a], [vs[a] + step, vs[a] - step, vs[a] + 1], `Go across from the top of the ${g.rows[a]} column to the scale. It goes up in ${step}s${vs[a] % step ? ', and the top is halfway between two lines' : ''}.`), pic)
    },
  },
  {
    id: 'y3-scales', year: 3, strand: 'measurement', title: 'Reading scales', pic: true,
    blurb: 'Read a measuring jug and a thermometer.',
    teach: ['Work out what each small mark is worth first: count the gaps between two numbers.', 'From 0 to 100 in 5 gaps: each gap is 20.'],
    q: (t) => {
      if (Math.random() < 0.5) {
        const [max, step] = T(t, [1000, 100], [500, 50], [2000, 200]), v = R(1, max / step - 1) * step
        return pq(mk('y3-scales', 'How much water is in the jug?', `${v} mL`, [`${v + step} mL`, `${v - step} mL`, `${v + step / 2} mL`], `Each mark is ${step} mL. Find the top of the water and read across.`), { k: 'jug', max, step, value: v })
      }
      const step = T(t, 5, 2, 2), hi = T(t, 40, 40, 50), v = R(1, hi / step - 1) * step
      return pq(mk('y3-scales', 'What temperature does it show?', `${v}°C`, [`${v + step}°C`, `${v - step}°C`, `${v + 1}°C`], `Each mark is ${step}°C. Count up from the number below the red line.`), { k: 'thermo', lo: 0, hi, step, label: 10, value: v })
    },
  },
  {
    id: 'y3-grid', year: 3, strand: 'space', title: 'Grid maps', pic: true,
    blurb: 'Find places on a map with a grid: B3, D1.',
    teach: ['A grid reference gives the letter across, then the number up: B3 is column B, row 3.', 'Go along the bottom first, then up.'],
    q: (t) => {
      const cols = T(t, 4, 5, 5), rows = T(t, 4, 4, 5), items = scatter(cols, rows, 5), pic: Pic = { k: 'grid', cols, rows, items }
      const it = pick(items), names = items.map((x) => x.name)
      if (t === 1 || (t === 2 && Math.random() < 0.5)) return pq(mk('y3-grid', `What is at ${ref(it)}?`, it.name, two(it.name, names), `Go along to column ${ref(it)[0]}, then up to row ${it.r + 1}.`), pic)
      if (t === 2) return pq(mk('y3-grid', `Where is the ${it.name}?`, ref(it), two(ref(it), items.map(ref)), 'Read the letter below it, then the number beside it.'), pic)
      // the next square up, down, left or right of it, if something is there
      const near = DIRS.map(([d, dc, dr]) => ({ d, there: items.find((x) => x.c === it.c + dc && x.r === it.r + dr) })).filter((x) => x.there)
      const { d, there } = near.length ? pick(near) : { d: 'north', there: undefined }
      const where = { north: 'just above', south: 'just below', east: 'just to the right of', west: 'just to the left of' }[d], word = { north: 'up', south: 'down', east: 'right', west: 'left' }[d]
      if (there) return pq(mk('y3-grid', `What is ${where} the ${it.name}?`, there.name, two(there.name, names.filter((n) => n !== it.name)), `Find the ${it.name} at ${ref(it)}, then move 1 square ${word}.`), pic)
      return pq(mk('y3-grid', `Where is the ${it.name}?`, ref(it), two(ref(it), items.map(ref)), 'Read the letter below it, then the number beside it.'), pic)
    },
  },
  {
    id: 'y3-chance', year: 3, strand: 'probability', title: 'How likely?',
    blurb: 'Certain, likely, unlikely or impossible.',
    teach: ['Certain: it will happen. Impossible: it can\'t happen.', 'Likely means it will probably happen; unlikely means it probably won\'t.'],
    q: (t) => {
      if (t === 1) { const [e, a] = pick(EVENTS); return mk('y3-chance', `${e} How likely?`, a, two(a, CHANCE), 'Could it happen? Will it always happen? Or most of the time?') }
      const n = pick([4, 6, 8]), main = pick(['red', 'blue', 'green']), other = pick(['yellow', 'purple', 'orange'])
      if (t === 3 && Math.random() < 0.5) {
        const cs = shuffle(['red', 'blue', 'yellow']), counts = [3, 2, 1], parts = shuffle(cs.flatMap((c, i) => Array(counts[i]).fill(c)))
        return pq(mk('y3-chance', 'Which colour is the spinner most likely to land on?', cs[0], [cs[1], cs[2]], `Count the parts of each colour: ${cs[0]} has the most (${counts[0]} of 6).`), { k: 'spinner', parts })
      }
      const k = pick([0, 1, n - 1, n, R(1, n / 2 - 1), n - R(1, n / 2 - 1)].filter((x) => x * 2 !== n))
      const parts = shuffle([...Array(k).fill(main), ...Array(n - k).fill(other)])
      const a = k === 0 ? 'impossible' : k === n ? 'certain' : k * 2 > n ? 'likely' : 'unlikely'
      return pq(mk('y3-chance', `How likely is the spinner to land on ${main}?`, a, two(a, CHANCE), `${k} of the ${n} parts are ${main}.${k && k < n ? ` That is ${k * 2 > n ? 'more' : 'less'} than half.` : ''}`), { k: 'spinner', parts })
    },
  },
  /* ---------------- YEAR 4 ---------------- */
  {
    id: 'y4-sym', year: 4, strand: 'space', title: 'Symmetry',
    blurb: 'Lines of symmetry in letters and shapes.',
    teach: ['A line of symmetry splits a shape into two halves that match, like a mirror.', 'Fold it along the line in your head: do the halves sit on top of each other?'],
    q: (t) => {
      if (t === 1) { const a = pick(SYM_LETTERS); return mk('y4-sym', 'Which letter has a line of symmetry?', a, shuffle([...NOT_SYM]).slice(0, 2), `${a} folds onto itself along a line. The others don't match when folded.`) }
      const pool = t === 2 ? SYM_SHAPES.slice(0, 5) : SYM_SHAPES, s = pick(pool)
      return pq(mk('y4-sym', `How many lines of symmetry does this ${s.name} have?`, s.lines, [s.lines + 1, s.lines ? s.lines - 1 : 2, s.lines + 2], s.lines === 0 ? 'Try folding it every way: no fold makes the halves match.' : `Try each fold: across, up and down, and corner to corner. ${s.lines} of them make matching halves.`), s.pic)
    },
  },
  {
    id: 'y4-angles', year: 4, strand: 'space', title: 'Angles and right angles', pic: true,
    blurb: 'Compare angles with a right angle.',
    teach: ['A right angle is a square corner, like the corner of a book.', 'Smaller than a right angle is acute; bigger is obtuse; a straight line is a straight angle.'],
    q: (t) => {
      const kind = pick(T(t, ['acute', 'right', 'obtuse'], ['acute', 'right', 'obtuse'], ['acute', 'right', 'obtuse', 'straight']))
      const deg = { acute: R(25, 70), right: 90, obtuse: R(110, 160), straight: 180 }[kind]!, pic: Pic = { k: 'angle', deg, rot: kind === 'straight' ? 0 : R(0, 50) }
      if (t === 1) {
        const a = { acute: 'smaller', right: 'the same', obtuse: 'bigger', straight: 'bigger' }[kind]!
        return pq(mk('y4-angles', 'Compared with a right angle, this angle is…', a, two(a, ['smaller', 'the same', 'bigger']), 'A right angle is a square corner. Is this one narrower, the same, or wider?'), pic)
      }
      return pq(mk('y4-angles', 'What kind of angle is this?', kind, two(kind, ['acute', 'right', 'obtuse', 'straight']), 'Acute is smaller than a square corner, obtuse is bigger, and straight is a flat line.'), pic)
    },
  },
  {
    id: 'y4-compass', year: 4, strand: 'space', title: 'Compass directions', pic: true,
    blurb: 'North, south, east and west on a map.',
    teach: ['North is up the map, south is down, east is right and west is left.', 'Remember the order around: Never Eat Soggy Weetbix (N, E, S, W).'],
    prereq: ['y3-grid'],
    q: (t) => {
      for (;;) {
        const items = scatter(5, 4, 6), pic: Pic = { k: 'grid', cols: 5, rows: 4, items, compass: true }
        const pairs = items.flatMap((a) => DIRS.map(([d, dc, dr]) => ({ a, d, dc, dr, b: items.find((x) => x.c === a.c + dc * (t === 3 ? 2 : 1) && x.r === a.r + dr * (t === 3 ? 2 : 1)) })).filter((p) => p.b))
        if (!pairs.length) continue
        const p = pick(pairs), names = items.map((x) => x.name)
        if (t === 2) return pq(mk('y4-compass', `The ${p.b!.name} is ___ of the ${p.a.name}.`, p.d, two(p.d, DIRS.map((x) => x[0])), `Start at the ${p.a.name}. North is up, south down, east right, west left.`), pic)
        return pq(mk('y4-compass', t === 1 ? `What is just ${p.d} of the ${p.a.name}?` : `Go 2 squares ${p.d} from the ${p.a.name}. What is there?`, p.b!.name, two(p.b!.name, names.filter((n) => n !== p.a.name)), `Find the ${p.a.name}, then move ${t === 3 ? '2 squares' : '1 square'} ${{ north: 'up', south: 'down', east: 'right', west: 'left' }[p.d]}.`), pic)
      }
    },
  },
  ...PICTURES_5TO8,
]
