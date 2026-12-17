import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { ReadState } from '../english/passages'
import type { SkillState, WordState, MathsPrefs, SpeedState, MethodsState } from '../engine/adaptive'
import type { PlanState } from '../engine/plan'
import type { ChildStats, Quest, GoalMetric } from '../engine/rewards'
import type { SpellState } from '../english/spelling'
import type { EnState } from '../english/grammar'
import type { Heard } from '../english/readAloud'

export interface Child {
  id: string
  name: string
  avatar: string
  year_level: number
  working_year: number
  coins: number
  xp: number
  streak: number
  best_streak: number
  last_active: string | null
  equipped: Record<string, string>
  settings: { sound?: boolean; music?: boolean; dyslexicFont?: boolean; readAloud?: boolean; relaxed?: boolean; /** daily plan before free play (on unless false) */ plan?: boolean; /** a NAPLAN topic in the daily plan every day (src/engine/naplan.ts) */ focus?: string; /** read-aloud marking: the parent agreed to the child's reading being sent to speech-to-text (family accounts only) */ micReading?: boolean }
  stats: ChildStats
}
export interface Goal {
  id: string
  child_id: string | null
  title: string
  metric: GoalMetric
  target: number
  progress: number
  reward: string
  starts_on: string
  ends_on: string | null
  achieved_at: string | null
}
/** One answer. `slow`: it ran out of time in a timed game (and so is not correct either). */
export interface Attempt { child_id: string; skill_id: string; game: string; correct: boolean; tier: number; ms?: number; slow?: boolean }
export type AnyState = SkillState | WordState | SpellState | EnState | MathsPrefs | SpeedState | MethodsState | PlanState | ReadState
export interface Family {
  parent: { name: string; pin_hash: string | null }
  children: Child[]
  states: Record<string, Record<string, AnyState>>
  inventory: Record<string, string[]>
  trophies: Record<string, string[]>
  quests: Record<string, { day: string; quests: Quest[] }>
  goals: Goal[]
}
export const emptyFamily = (): Family => ({ parent: { name: '', pin_hash: null }, children: [], states: {}, inventory: {}, trophies: {}, quests: {}, goals: [] })

export interface Store {
  mode: 'local' | 'cloud'
  user(): Promise<{ email: string } | null>
  signUp(email: string, password: string, name: string): Promise<{ needsConfirm: boolean }>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>
  resetPassword(email: string): Promise<void>
  load(): Promise<Family>
  saveParent(p: Partial<Family['parent']>): Promise<void>
  addChild(c: Omit<Child, 'id'>): Promise<Child>
  updateChild(id: string, patch: Partial<Child>): Promise<void>
  deleteChild(id: string): Promise<void>
  saveStates(childId: string, states: Record<string, AnyState>): Promise<void>
  logAttempts(rows: Attempt[]): Promise<void>
  addItem(childId: string, itemId: string): Promise<void>
  addTrophy(childId: string, trophyId: string): Promise<void>
  saveQuests(childId: string, day: string, quests: Quest[]): Promise<void>
  saveGoal(g: Omit<Goal, 'id'> & { id?: string }): Promise<Goal>
  deleteGoal(id: string): Promise<void>
  recentAttempts(childId: string, days: number): Promise<(Attempt & { created_at: string })[]>
  /** A recording of a child reading aloud, as words with timings (family accounts only: it goes through the read-aloud server function). */
  transcribe?(audio: Blob): Promise<{ transcript: string; words: Heard[] }>
  /** A single-use token for live speech-to-text while a child reads (the read-aloud-token server function). */
  liveToken?(): Promise<string>
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36))

export async function sha256(s: string) {
  const data = new TextEncoder().encode('mq:' + s)
  const b = globalThis.crypto?.subtle ? new Uint8Array(await crypto.subtle.digest('SHA-256', data)) : sha256js(data)
  return [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
}
/** Plain JS SHA-256 for non-HTTPS pages (crypto.subtle is missing there). */
function sha256js(msg: Uint8Array): Uint8Array {
  const K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2])
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19])
  const l = msg.length, n = Math.ceil((l + 9) / 64) * 64, m = new Uint8Array(n)
  m.set(msg); m[l] = 0x80
  const dv = new DataView(m.buffer)
  dv.setUint32(n - 4, l * 8)
  const w = new Uint32Array(64), r = (x: number, k: number) => (x >>> k) | (x << (32 - k))
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) w[i] = (r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3)) + w[i - 16] + (r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10)) + w[i - 7]
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  const out = new Uint8Array(32), ov = new DataView(out.buffer)
  H.forEach((x, i) => ov.setUint32(i * 4, x))
  return out
}
export const _sha256js = sha256js

/* ---------------- Local (demo / offline) ---------------- */

const KEY = 'mq.family.v1'
const AKEY = 'mq.attempts.v1'

export class LocalStore implements Store {
  mode = 'local' as const
  private f: Family
  constructor() {
    let f: Family | null = null
    try { f = JSON.parse(localStorage.getItem(KEY) || 'null') } catch { /* ignore */ }
    this.f = f ?? emptyFamily()
  }
  private save() { try { localStorage.setItem(KEY, JSON.stringify(this.f)) } catch { /* quota or private mode */ } }
  async user() { return { email: 'demo' } }
  async signUp() { return { needsConfirm: false } }
  async signIn() {}
  async signOut() {}
  async resetPassword() {}
  async load() { return structuredClone(this.f) }
  async saveParent(p: Partial<Family['parent']>) { Object.assign(this.f.parent, p); this.save() }
  async addChild(c: Omit<Child, 'id'>) { const ch = { ...c, id: uuid() }; this.f.children.push(ch); this.save(); return ch }
  async updateChild(id: string, patch: Partial<Child>) { const c = this.f.children.find((x) => x.id === id); if (c) Object.assign(c, patch); this.save() }
  async deleteChild(id: string) {
    this.f.children = this.f.children.filter((c) => c.id !== id)
    for (const k of ['states', 'inventory', 'trophies', 'quests'] as const) delete (this.f[k] as Record<string, unknown>)[id]
    this.f.goals = this.f.goals.filter((g) => g.child_id !== id)
    this.save()
  }
  async saveStates(childId: string, states: Record<string, AnyState>) { this.f.states[childId] = { ...(this.f.states[childId] ?? {}), ...states }; this.save() }
  async logAttempts(rows: Attempt[]) {
    try {
      const all = JSON.parse(localStorage.getItem(AKEY) || '[]') as (Attempt & { created_at: string })[]
      const now = new Date().toISOString()
      all.push(...rows.map((r) => ({ ...r, created_at: now })))
      localStorage.setItem(AKEY, JSON.stringify(all.slice(-5000)))
    } catch { /* ignore */ }
  }
  async addItem(childId: string, itemId: string) { const a = (this.f.inventory[childId] ??= []); if (!a.includes(itemId)) a.push(itemId); this.save() }
  async addTrophy(childId: string, id: string) { const a = (this.f.trophies[childId] ??= []); if (!a.includes(id)) a.push(id); this.save() }
  async saveQuests(childId: string, day: string, quests: Quest[]) { this.f.quests[childId] = { day, quests }; this.save() }
  async saveGoal(g: Omit<Goal, 'id'> & { id?: string }) {
    const goal = { ...g, id: g.id ?? uuid() } as Goal
    const i = this.f.goals.findIndex((x) => x.id === goal.id)
    if (i >= 0) this.f.goals[i] = goal; else this.f.goals.push(goal)
    this.save(); return goal
  }
  async deleteGoal(id: string) { this.f.goals = this.f.goals.filter((g) => g.id !== id); this.save() }
  async recentAttempts(childId: string, days: number) {
    const since = Date.now() - days * 86_400_000
    try { return (JSON.parse(localStorage.getItem(AKEY) || '[]') as (Attempt & { created_at: string })[]).filter((a) => a.child_id === childId && Date.parse(a.created_at) >= since) } catch { return [] }
  }
}

/* ---------------- Supabase (family accounts, sync across devices) ---------------- */

export class CloudStore implements Store {
  mode = 'cloud' as const
  sb: SupabaseClient
  constructor(url: string, key: string) { this.sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } }) }
  private async uid() { const { data } = await this.sb.auth.getSession(); const id = data.session?.user.id; if (!id) throw new Error('Not signed in'); return id }
  private ok<T>(r: { data: T; error: { message: string } | null }) { if (r.error) throw new Error(r.error.message); return r.data }

  async user() { const { data } = await this.sb.auth.getSession(); return data.session ? { email: data.session.user.email ?? '' } : null }
  async signUp(email: string, password: string, name: string) {
    const r = await this.sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: location.href.split('#')[0] } })
    if (r.error) throw new Error(r.error.message)
    return { needsConfirm: !r.data.session }
  }
  async signIn(email: string, password: string) { const r = await this.sb.auth.signInWithPassword({ email, password }); if (r.error) throw new Error(r.error.message) }
  async signOut() { await this.sb.auth.signOut() }
  async resetPassword(email: string) { const r = await this.sb.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] }); if (r.error) throw new Error(r.error.message) }

  async load(): Promise<Family> {
    const uid = await this.uid()
    const f = emptyFamily()
    const [prof, kids, goals] = await Promise.all([
      this.sb.from('profiles').select('display_name,pin_hash').eq('id', uid).maybeSingle(),
      this.sb.from('children').select('*').order('created_at'),
      this.sb.from('goals').select('*').order('created_at'),
    ])
    const p = this.ok(prof) as { display_name: string; pin_hash: string | null } | null
    f.parent = { name: p?.display_name ?? '', pin_hash: p?.pin_hash ?? null }
    f.children = (this.ok(kids) as (Child & { parent_id?: string; created_at?: string })[]).map(({ parent_id: _p, created_at: _c, ...c }) => c)
    f.goals = this.ok(goals) as Goal[]
    const ids = f.children.map((c) => c.id)
    if (ids.length) {
      const [st, inv, tr, qs] = await Promise.all([
        this.sb.from('skill_states').select('child_id,skill_id,state').in('child_id', ids),
        this.sb.from('inventory').select('child_id,item_id').in('child_id', ids),
        this.sb.from('trophies').select('child_id,trophy_id').in('child_id', ids),
        this.sb.from('daily_quests').select('child_id,day,quests').in('child_id', ids).eq('day', today()),
      ])
      for (const r of this.ok(st) as { child_id: string; skill_id: string; state: AnyState }[]) (f.states[r.child_id] ??= {})[r.skill_id] = r.state
      for (const r of this.ok(inv) as { child_id: string; item_id: string }[]) (f.inventory[r.child_id] ??= []).push(r.item_id)
      for (const r of this.ok(tr) as { child_id: string; trophy_id: string }[]) (f.trophies[r.child_id] ??= []).push(r.trophy_id)
      for (const r of this.ok(qs) as { child_id: string; day: string; quests: Quest[] }[]) f.quests[r.child_id] = { day: r.day, quests: r.quests }
    }
    return f
  }
  async saveParent(p: Partial<Family['parent']>) {
    const uid = await this.uid()
    const row: Record<string, unknown> = {}
    if (p.name !== undefined) row.display_name = p.name
    if (p.pin_hash !== undefined) row.pin_hash = p.pin_hash
    this.ok(await this.sb.from('profiles').update(row).eq('id', uid))
  }
  async addChild(c: Omit<Child, 'id'>) { return this.ok(await this.sb.from('children').insert(c).select('*').single()) as Child }
  async updateChild(id: string, patch: Partial<Child>) { const { id: _i, ...rest } = patch; this.ok(await this.sb.from('children').update(rest).eq('id', id)) }
  async deleteChild(id: string) { this.ok(await this.sb.from('children').delete().eq('id', id)) }
  async saveStates(childId: string, states: Record<string, AnyState>) {
    const rows = Object.entries(states).map(([skill_id, state]) => ({ child_id: childId, skill_id, state, updated_at: new Date().toISOString() }))
    if (rows.length) this.ok(await this.sb.from('skill_states').upsert(rows))
  }
  async logAttempts(rows: Attempt[]) { if (rows.length) this.ok(await this.sb.from('attempts').insert(rows.map((r) => ({ ...r, slow: !!r.slow })))) }
  async addItem(childId: string, itemId: string) { this.ok(await this.sb.from('inventory').upsert({ child_id: childId, item_id: itemId })) }
  async addTrophy(childId: string, id: string) { this.ok(await this.sb.from('trophies').upsert({ child_id: childId, trophy_id: id })) }
  async saveQuests(childId: string, day: string, quests: Quest[]) { this.ok(await this.sb.from('daily_quests').upsert({ child_id: childId, day, quests })) }
  async saveGoal(g: Omit<Goal, 'id'> & { id?: string }) {
    const r = g.id ? await this.sb.from('goals').update(g).eq('id', g.id).select('*').single() : await this.sb.from('goals').insert(g).select('*').single()
    const { parent_id: _p, created_at: _c, ...goal } = this.ok(r) as Goal & { parent_id: string; created_at: string }
    return goal as Goal
  }
  async deleteGoal(id: string) { this.ok(await this.sb.from('goals').delete().eq('id', id)) }
  async recentAttempts(childId: string, days: number) {
    const since = new Date(Date.now() - days * 86_400_000).toISOString()
    return this.ok(await this.sb.from('attempts').select('child_id,skill_id,game,correct,tier,ms,slow,created_at').eq('child_id', childId).gte('created_at', since).order('created_at', { ascending: false }).limit(2000)) as (Attempt & { created_at: string })[]
  }
  async transcribe(audio: Blob) {
    return await this.fn<{ transcript: string; words: Heard[] }>('read-aloud', { body: audio, headers: { 'Content-Type': audio.type || 'application/octet-stream' } })
  }
  async liveToken() {
    return (await this.fn<{ accessToken: string }>('read-aloud-token', { body: {} })).accessToken
  }
  /** Call a server function; a failure carries the function's own message and code (e.g. 'limit', 'no_key'). */
  private async fn<T>(name: string, opts: { body: Blob | object; headers?: Record<string, string> }): Promise<T> {
    const { data, error } = await this.sb.functions.invoke(name, opts)
    if (error) {
      let msg = '', code = 'net'
      try { const body = await (error as { context?: Response }).context?.json(); msg = body?.error ?? ''; code = body?.code ?? 'server' } catch { /* not JSON */ }
      throw Object.assign(new Error(msg || 'Could not reach the listening service. Check the internet and try again.'), { code })
    }
    return data as T
  }
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY_ = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
export const cloudAvailable = !!(URL_ && KEY_)
let cloud: CloudStore | null = null
export const getCloud = () => (cloud ??= new CloudStore(URL_!, KEY_!))
