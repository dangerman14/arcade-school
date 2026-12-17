/*
 * Maths skills asked with a picture, Years 1 to 4: shapes and 3D objects, graphs, rulers and scales, grid maps
 * and compass directions, chance, symmetry and angles (Australian Curriculum: Space, Measurement, Statistics
 * and Probability). The pictures are drawn by src/curriculum/pic.ts.
 */
import type { Skill, Tier, Question } from './types'
import { RULER, type Pic, type Solid } from './pic'
import { R, pick, mk, shuffle } from './util'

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
]

