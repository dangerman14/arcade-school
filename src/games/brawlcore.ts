/* Banner Brawl rules, kept free of drawing so they can be tested and balanced headless. */

export type Kind = 'knight' | 'shield' | 'archer' | 'mage' | 'cleric' | 'wolf' | 'goblin' | 'brute' | 'skel' | 'imp' | 'troll'
export type Role = 'melee' | 'ranged' | 'splash' | 'heal'
export type Tier = 1 | 2 | 3
export interface Def { name: string; art: string; atk: number; hp: number; role: Role; block?: number; twice?: boolean; smash?: boolean; text: string }

export const DEF: Record<Kind, Def> = {
  knight: { name: 'Knight', art: 'u_knight', atk: 3, hp: 7, role: 'melee', text: 'Strong fighter. Fights at the front.' },
  shield: { name: 'Shield', art: 'u_shield', atk: 1, hp: 11, role: 'melee', block: 1, text: 'Blocks 1 damage from every hit.' },
  archer: { name: 'Archer', art: 'u_archer', atk: 2, hp: 4, role: 'ranged', text: 'Shoots the enemy front from anywhere.' },
  mage: { name: 'Mage', art: 'u_mage', atk: 1, hp: 4, role: 'splash', text: 'Blasts the first 2 enemies.' },
  cleric: { name: 'Healer', art: 'u_cleric', atk: 2, hp: 5, role: 'heal', text: 'Heals your front unit each turn.' },
  wolf: { name: 'Wolf', art: 'u_wolf', atk: 2, hp: 6, role: 'melee', twice: true, text: 'Bites twice at the front.' },
  goblin: { name: 'Goblin', art: 'e_goblin', atk: 2, hp: 5, role: 'melee', text: 'Fights at the front.' },
  brute: { name: 'Brute', art: 'e_brute', atk: 3, hp: 10, role: 'melee', text: 'Big and tough. Fights at the front.' },
  skel: { name: 'Skeleton', art: 'e_skel', atk: 2, hp: 4, role: 'ranged', text: 'Shoots your front unit from anywhere.' },
  imp: { name: 'Imp', art: 'e_imp', atk: 1, hp: 4, role: 'splash', text: 'Throws fire at your first 2 units.' },
  troll: { name: 'Troll Warlord', art: 'e_troll', atk: 4, hp: 32, role: 'melee', smash: true, text: 'Boss! Smashes your first 2 units.' },
}
export const HEROES: Kind[] = ['knight', 'shield', 'archer', 'mage', 'cleric', 'wolf']
export const CAP = 5
export const ROUNDS = 5

export interface Unit { id: number; kind: Kind; atk: number; hp: number; max: number; block: number; stars: number }
let uid = 1
const MULT = [0, 1, 1.5, 2.1]
export function makeUnit(kind: Kind, tier: Tier = 1, scale = 1): Unit {
  const d = DEF[kind], m = MULT[tier] * scale, hp = Math.round(d.hp * m)
  return { id: uid++, kind, atk: Math.max(d.atk ? 1 : 0, Math.round(d.atk * m)), hp, max: hp, block: (d.block ?? 0) + (d.block && tier === 3 ? 1 : 0), stars: tier }
}

/* ---------- draft cards ---------- */
export interface Card { type: 'unit' | 'train' | 'gear'; tier: Tier; kind?: Kind; target?: number; atk: number; hp: number; all?: boolean; title: string; text: string }
const r = (n: number) => Math.floor(Math.random() * n)
function shuffled<T>(a: T[]): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = r(i + 1); [b[i], b[j]] = [b[j], b[i]] } return b }

export function unitCard(kind: Kind, tier: Tier): Card {
  const u = makeUnit(kind, tier)
  return { type: 'unit', tier, kind, atk: u.atk, hp: u.hp, title: DEF[kind].name, text: DEF[kind].text }
}
export function trainCard(u: Unit, tier: Tier): Card {
  return { type: 'train', tier, kind: u.kind, target: u.id, atk: tier, hp: 2 * tier, title: `Train ${DEF[u.kind].name}`, text: `Your ${DEF[u.kind].name} gets stronger.` }
}
export function gearCard(tier: Tier, which: 'sharp' | 'armour'): Card {
  return which === 'sharp'
    ? { type: 'gear', tier, all: true, atk: tier >= 2 ? 1 : 0, hp: tier === 1 ? 1 : tier === 2 ? 1 : 3, title: tier === 3 ? 'War banner' : 'Whetstones', text: 'Every unit in your army.' }
    : { type: 'gear', tier, all: true, atk: 0, hp: 2 * tier, title: 'Armour', text: 'Every unit in your army.' }
}

/** Three different cards of one tier. With room in the army they are mostly new units; once full, training and gear, plus a unit to swap in. */
export function dealCards(army: Unit[], tier: Tier): Card[] {
  const out: Card[] = []
  const kinds = shuffled(HEROES)
  const trains = shuffled(army).map((u) => trainCard(u, tier))
  if (army.length < CAP) {
    const units = army.length === 0 ? 3 : Math.random() < 0.6 ? 3 : 2
    for (let i = 0; i < units; i++) out.push(unitCard(kinds[i], tier))
    if (out.length < 3) out.push(trains[0] ?? unitCard(kinds[2], tier))
  } else {
    out.push(...trains.slice(0, 1))
    out.push(gearCard(tier, Math.random() < 0.5 ? 'sharp' : 'armour'))
    out.push(Math.random() < 0.5 && trains[1] ? trains[1] : unitCard(kinds[0], tier))
  }
  return out
}

/** Apply a card. Unit cards when full need a unit to replace. */
export function applyCard(army: Unit[], c: Card, replace?: number): Unit[] {
  if (c.type === 'unit') {
    const u = makeUnit(c.kind!, c.tier)
    if (army.length < CAP) return [...army, u]
    return army.map((a) => (a.id === replace ? u : a))
  }
  return army.map((a) => (c.all || a.id === c.target ? { ...a, atk: a.atk + c.atk, hp: a.hp + c.hp, max: a.max + c.hp } : a))
}

/* ---------- enemies ---------- */
const PLANS: Kind[][][] = [
  [['goblin', 'goblin', 'skel'], ['goblin', 'skel', 'imp'], ['goblin', 'goblin', 'imp']],
  [['brute', 'goblin', 'skel', 'imp'], ['goblin', 'goblin', 'skel', 'skel'], ['brute', 'skel', 'goblin', 'imp']],
  [['brute', 'goblin', 'skel', 'imp', 'skel'], ['brute', 'brute', 'skel', 'imp'], ['goblin', 'brute', 'imp', 'skel', 'goblin']],
  [['brute', 'brute', 'skel', 'imp', 'skel'], ['brute', 'goblin', 'imp', 'imp', 'skel'], ['brute', 'brute', 'goblin', 'skel', 'imp']],
  [['troll', 'goblin', 'skel', 'imp'], ['troll', 'brute', 'skel', 'skel'], ['troll', 'goblin', 'imp', 'skel']],
]
/** The army for round 1-5 at difficulty d (game level − 1). */
export function enemyArmy(round: number, d: number): Unit[] {
  const plans = PLANS[Math.min(ROUNDS, round) - 1], plan = plans[r(plans.length)]
  // the boss round grows a little less: the troll is tough enough already
  const s = 1 + 0.3 * (round === ROUNDS ? round - 1.6 : round - 1) + 0.07 * Math.min(8, d)
  return plan.map((k) => { const u = makeUnit(k, 1, s); u.stars = 0; return u })
}

/* ---------- battle ---------- */
export interface Hit { side: 0 | 1; idx: number; amt: number }
export interface Act { side: 0 | 1; from: number; role: Role | 'smash'; hits: Hit[] }

/** What every unit does this turn. Everything happens at once; nothing changes until apply(). */
export function plan(armies: [Unit[], Unit[]]): Act[] {
  const acts: Act[] = []
  for (const s of [0, 1] as const) {
    const A = armies[s], B = armies[1 - s], o = (1 - s) as 0 | 1
    if (!A.length || !B.length) continue
    A.forEach((u, i) => {
      const d = DEF[u.kind], dmg = (idx: number) => ({ side: o, idx, amt: Math.max(0, u.atk - (B[idx]?.block ?? 0)) })
      if (d.role === 'melee') {
        if (i !== 0) return
        if (d.smash) acts.push({ side: s, from: i, role: 'smash', hits: B.slice(0, 2).map((_, j) => dmg(j)) })
        else acts.push({ side: s, from: i, role: 'melee', hits: d.twice ? [dmg(0), dmg(0)] : [dmg(0)] })
      } else if (d.role === 'ranged') acts.push({ side: s, from: i, role: 'ranged', hits: [dmg(0)] })
      else if (d.role === 'splash') acts.push({ side: s, from: i, role: 'splash', hits: B.slice(0, 2).map((_, j) => dmg(j)) })
      else acts.push({ side: s, from: i, role: 'heal', hits: [{ side: s, idx: 0, amt: u.atk }] })
    })
  }
  return acts
}
/** Damage first, then heals for whoever is still standing, then the fallen leave the line. */
export function apply(armies: [Unit[], Unit[]], acts: Act[]): [Unit[], Unit[]] {
  for (const a of acts) if (a.role !== 'heal') for (const h of a.hits) { const u = armies[h.side][h.idx]; if (u) u.hp -= h.amt }
  for (const a of acts) if (a.role === 'heal') for (const h of a.hits) { const u = armies[h.side][h.idx]; if (u && u.hp > 0) u.hp = Math.min(u.max, u.hp + h.amt) }
  return [armies[0].filter((u) => u.hp > 0), armies[1].filter((u) => u.hp > 0)]
}
export const MAX_TURNS = 30
/** 1 if side 0 wins, -1 if side 1 wins. After MAX_TURNS, more health left wins (side 1 on a tie). */
export function outcome(armies: [Unit[], Unit[]], turn: number): 1 | -1 | 0 {
  if (!armies[1].length && armies[0].length) return 1
  if (!armies[0].length) return -1
  if (turn >= MAX_TURNS) { const hp = (a: Unit[]) => a.reduce((s, u) => s + u.hp, 0); return hp(armies[0]) > hp(armies[1]) ? 1 : -1 }
  return 0
}
export function fight(a: Unit[], b: Unit[]): 1 | -1 {
  let armies: [Unit[], Unit[]] = [a.map((u) => ({ ...u })), b.map((u) => ({ ...u }))]
  for (let t = 1; ; t++) { armies = apply(armies, plan(armies)); const o = outcome(armies, t); if (o) return o }
}

/** A rough strength score, used to pick sensible cards in simulations and to order an army. */
export function power(u: Unit) {
  const d = DEF[u.kind]
  return (d.role === 'heal' ? u.atk * 1.5 : u.atk * (d.twice ? 2 : d.role === 'splash' ? 1.8 : 1)) * 2 + u.hp * 0.6 + u.block * 3
}
/** A sensible line-up: sturdy melee at the front, shooters and healers behind. */
export function autoOrder(army: Unit[]): Unit[] {
  const rank = (u: Unit) => { const d = DEF[u.kind]; return d.role === 'melee' ? -u.hp - u.block * 6 : d.role === 'heal' ? 50 : 20 }
  return [...army].sort((a, b) => rank(a) - rank(b))
}
