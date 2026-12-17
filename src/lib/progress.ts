import { SKILL, SKILLS, bandFor, wordProblem, type Tier, type YearLevel } from '../curriculum'
import {
  record, newWordState, recordWord, questionFor, lineFor, classifyFor, divisorsFor, nextWorkingYear, yearProgress, slowSkills, padDivisors, MATHS_KEY, newMathsPrefs, pinned, SPEED_KEY, METHODS_KEY, type MathsPrefs, type SpeedState, type MethodsState,
  type States, type SkillState, type WordState, type LearnEvent,
} from '../engine/adaptive'
import { xpFor, coinsFor, levelOf, dailyQuests, TROPHIES, QUEST_BONUS, equippedItem, MAX_GAME_LEVEL, LEVEL_STARS, type Quest, type QuestKind, type GoalMetric } from '../engine/rewards'
import type { GameCtx, GameResult } from '../games/engine'
import { skin, fixedFor, type TQ } from '../games/engine'
import { GAME } from '../games'
import { SPELL_KEY, newSpell, record as spellRecord, setStar, passList, seenInGame, dayNum, type SpellState, type Pen } from '../english/spelling'
import { SPELL_Q, GAME_WORD_MAX, pickWord, spellQuestion } from '../english/spellQ'
import { PATTERN, setOwnWords, type SpellWord } from '../english/words'
import { GRAMMAR, GRAMMAR_SKILL, grammarBoss, EN_KEY, EN_TOP, newEn, type EnState, type Subject } from '../english/grammar'
import { READ_KEY, newRead, ALOUD_KEEP, type ReadState, type Topic, type AloudRead } from '../english/passages'
import { PLAN_KEY, PLAN_COINS, PLAN_XP, PIC_GAMES, makePlan, count as planCount, planDone, gameCounts, stepFor, canAsk, type PlanState, type PlanEvent } from '../engine/plan'
import type { Need } from '../engine/adaptive'
import { TOPIC } from '../engine/naplan'
import type { Skill } from '../curriculum/types'
import { today, type Child, type Family, type Goal, type Store, type Attempt, type AnyState } from './store'

/** Share of a game's English questions that are "which spelling is right?", about the child's own spelling words */
const SPELL_SHARE = 0.3
/** A bonus word to write comes up in a game after this many English answers right, */
export const BONUS_EVERY = 4
/** Coins for finishing a reading passage, the first time and after that */
export const READ_COINS = 15, READ_AGAIN_COINS = 5
/** Coins for reading a passage out loud, most of it and mostly right, once a day for each passage */
export const ALOUD_COINS = 5
/** Coins for each tricky word said right in practice after reading aloud */
export const PRACTISE_COIN = 1
/** and at most once a minute. */
const BONUS_GAP_MS = 60_000
/** Coins for finishing a speed round, and as many again for beating your best time */
export const SPEED_COINS = 5
/** Coins for writing a bonus word right: 3 as in practice, and these on top. */
const BONUS_EXTRA = 5
export const BONUS_COINS = 3 + BONUS_EXTRA

export interface Toast { id: number; kind: 'level' | 'mastered' | 'tier' | 'trophy' | 'quest' | 'goal' | 'year' | 'coins'; text: string; sub?: string }

/** States that aren't skills: word-problem coaching, spelling and English settings. */
const isWord = (k: string) => k.startsWith('words-') || k === SPELL_KEY || k === EN_KEY || k === MATHS_KEY || k === SPEED_KEY || k === METHODS_KEY || k === PLAN_KEY || k === READ_KEY
const yesterday = () => { const d = new Date(Date.now() - 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

/** Everything that happens while one child is playing. Mutates the family in place and saves in the background. */
/** A game's level after a run: `up` is the new level when this run raised it. */
export interface LevelInfo { /** level played */ level: number; /** highest unlocked */ top: number; up: number | null; have: number; need: number; max: boolean }

export class Progress {
  dirtyStates: Record<string, AnyState> = {}
  attempts: Attempt[] = []
  childDirty = false
  toasts: Toast[] = []
  listeners = new Set<() => void>()
  combo = 0
  private tid = 0
  private saving: Promise<void> = Promise.resolve()
  private timer: ReturnType<typeof setTimeout> | null = null
  gamesToday = new Set<string>()

  constructor(public store: Store, public fam: Family, public childId: string) {
    this.startDay()
  }
  get child(): Child { return this.fam.children.find((c) => c.id === this.childId)! }
  get states(): States { const all = (this.fam.states[this.childId] ??= {}); return Object.fromEntries(Object.entries(all).filter(([k]) => !isWord(k))) as States }
  get wy() { return this.child.working_year as YearLevel }
  get quests(): Quest[] { return this.fam.quests[this.childId]?.quests ?? [] }
  get goals(): Goal[] { return this.fam.goals.filter((g) => !g.achieved_at && (g.child_id === null || g.child_id === this.childId)) }
  get band() { return bandFor(this.wy) }
  /** What a parent set for each maths skill */
  mathsPrefs(): MathsPrefs { return (this.fam.states[this.childId]?.[MATHS_KEY] as MathsPrefs | undefined) ?? newMathsPrefs() }
  /** The maths skills that can be asked: all but those a parent set to "not yet" */
  mathsSkills() { const set = this.mathsPrefs().set; return SKILLS.filter((s) => set[s.id] !== 'hide') }
  /** Maths skills a parent asked to practise more */
  mathsPins() { return pinned(this.mathsPrefs()) }
  word(): WordState { return (this.fam.states[this.childId]?.[`words-b${this.band}`] as WordState) ?? newWordState() }

  on(f: () => void) { this.listeners.add(f); return () => this.listeners.delete(f) }
  emit() { this.listeners.forEach((f) => f()) }
  toast(kind: Toast['kind'], text: string, sub?: string) { this.toasts.push({ id: ++this.tid, kind, text, sub }) }
  takeToasts() { const t = this.toasts; this.toasts = []; return t }

  /** New day: streak, daily quests, "days" goals. */
  startDay() {
    const c = this.child, d = today()
    if (this.fam.quests[this.childId]?.day !== d) {
      this.fam.quests[this.childId] = { day: d, quests: dailyQuests(this.childId + d) }
      void this.store.saveQuests(this.childId, d, this.quests).catch(() => {})
    }
    if (c.last_active !== d) {
      c.streak = c.last_active === yesterday() ? c.streak + 1 : 1
      c.best_streak = Math.max(c.best_streak, c.streak)
      c.last_active = d
      c.stats = { ...c.stats, days: (c.stats.days ?? 0) + 1 }
      this.childDirty = true
      this.goalAdd('days', 1)
      this.checkTrophies()
      this.save()
    }
  }

  /* -------- answers -------- */
  answer(skill: string, correct: boolean, tier: Tier, game: string, slow = false) {
    const all = (this.fam.states[this.childId] ??= {})
    const prev = all[skill] as SkillState | undefined
    const { state, events } = record(prev ? { ...prev, tier: prev.tier ?? tier } : { ...newBlank(tier) }, correct, Date.now(), slow)
    if (slow) state.slow = (state.slow ?? 0) + 1
    all[skill] = state
    this.dirtyStates[skill] = state
    this.attempts.push({ child_id: this.childId, skill_id: skill, game, correct, tier, slow })
    this.tally(correct, tier, slow)
    this.events(skill, events)
    this.planTick({ t: 'answer', skill, correct, game })
    if (this.attempts.length >= 12) this.save()
    this.emit()
  }
  /** Stats, rewards, quests and goals for one question answered in a game. */
  private tally(correct: boolean, tier: Tier, slow = false) {
    const c = this.child, st = { ...c.stats }
    st.questions = (st.questions ?? 0) + 1
    if (slow) st.slow = (st.slow ?? 0) + 1
    if (correct) {
      this.combo++
      st.correct = (st.correct ?? 0) + 1
      st.bestCombo = Math.max(st.bestCombo ?? 0, this.combo)
      const lvl = levelOf(c.xp).level
      c.xp += xpFor(tier); c.coins += coinsFor(tier); st.coinsEarned = (st.coinsEarned ?? 0) + coinsFor(tier)
      const nl = levelOf(c.xp).level
      if (nl > lvl) this.toast('level', `Level ${nl}!`, 'New items may be unlocked in the shop')
      this.questAdd('answer', 1)
      this.questMax('combo', this.combo)
      this.goalAdd('questions', 1)
    } else this.combo = 0
    c.stats = st
    this.childDirty = true
  }
  private events(skill: string, ev: LearnEvent[]) {
    const en = GRAMMAR_SKILL[skill], s = SKILL[skill] ?? en
    if (!s) return
    if (ev.includes('tierUp')) this.toast('tier', 'Level up: ' + s.title, 'Questions get a bit harder now')
    if (ev.includes('mastered')) {
      this.child.stats = { ...this.child.stats, mastered: (this.child.stats.mastered ?? 0) + 1 }
      this.toast('mastered', 'Skill mastered!', s.title)
      this.goalAdd('mastered', 1)
      if (en) {
        const e = this.en(), ny = nextWorkingYear(this.states, e.wy, this.enSkills(), EN_TOP)
        if (ny !== e.wy) { this.setEn({ ...e, wy: ny }); this.toast('year', `Welcome to Year ${ny} English!`, 'You have mastered most of the last level') }
      } else {
        const ny = nextWorkingYear(this.states, this.wy, this.mathsSkills())
        if (ny !== this.wy) { this.child.working_year = ny; this.toast('year', `Welcome to Year ${ny} skills!`, 'You have mastered most of the last level') }
      }
      this.checkTrophies()
    }
  }
  wordSolved(clean: boolean) {
    const k = `words-b${this.band}`, all = (this.fam.states[this.childId] ??= {})
    const ws = recordWord(all[k] as WordState | undefined, clean)
    all[k] = ws; this.dirtyStates[k] = ws
    const c = this.child
    c.stats = { ...c.stats, words: (c.stats.words ?? 0) + 1 }
    c.xp += 30; c.coins += 10
    this.questAdd('words', 1); this.goalAdd('words', 1)
    this.planTick({ t: 'word' })
    this.childDirty = true
    this.checkTrophies()
    this.emit()
  }
  /* -------- English: grammar, punctuation and reading -------- */
  en(): EnState { return (this.fam.states[this.childId]?.[EN_KEY] as EnState) ?? newEn(this.child.year_level) }
  private setEn(e: EnState) { (this.fam.states[this.childId] ??= {})[EN_KEY] = e; this.dirtyStates[EN_KEY] = e; this.save(); this.emit() }
  setSubject(subject: Subject) { this.setEn({ ...this.en(), subject }) }
  /** The grammar skills that can be asked: all but those a parent set to "not yet" */
  enSkills() { const set = this.en().set ?? {}; return GRAMMAR.filter((s) => set[s.id] !== 'hide') }
  /** Grammar skills a parent asked to practise more */
  enPins() { return pinned({ set: this.en().set ?? {} }) }
  setEnYear(wy: number) { this.setEn({ ...this.en(), wy: Math.max(1, Math.min(EN_TOP, wy)) }) }
  /** Does this game ask English this time? Only games built on plain questions can. */
  private english(game: string) {
    const sub = this.en().subject
    return !!GAME[game]?.english && (sub === 'english' || (sub === 'mix' && Math.random() < 0.5))
  }
  /** A grammar question, with its corrected sentence registered for feedback. */
  private enQ(): TQ {
    const q = questionFor(this.states, this.en().wy, 'choice', Math.random, this.enSkills(), this.enPins())
    if (q.fixed) fixedFor(q.prompt, q.fixed)
    return q
  }
  /** "Which spelling is right?" about one of the child's spelling words, with its sentence registered for feedback. */
  private spellQ(): TQ {
    const q = spellQuestion(pickWord(this.spell(), this.child.year_level, Math.random, dayNum(), GAME_WORD_MAX))
    fixedFor(q.prompt, q.fixed!)
    return { ...q, tier: 1 }
  }
  /** A spelling question answered in a game: rewards as for any question, and a wrong pick brings the word back to practise. */
  private spellSeen(word: string, right: boolean, game: string, slow = false) {
    this.attempts.push({ child_id: this.childId, skill_id: SPELL_Q + word, game, correct: right, tier: 1, slow })
    this.tally(right, 1, slow)
    if (!right) { this.setSpell(seenInGame(this.spell(), word, false)); return }
    if (this.attempts.length >= 12) this.save()
    this.emit()
  }
  /** A fix-the-sentence boss beaten. */
  private enBoss(clean: boolean) {
    const c = this.child
    c.xp += clean ? 30 : 20; c.coins += 10
    c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + 10 }
    this.childDirty = true
    this.emit()
  }

  /* -------- spelling -------- */
  spell(): SpellState {
    const s = (this.fam.states[this.childId]?.[SPELL_KEY] as SpellState) ?? newSpell()
    setOwnWords(s.own)
    return s
  }
  private setSpell(s: SpellState) { (this.fam.states[this.childId] ??= {})[SPELL_KEY] = s; this.dirtyStates[SPELL_KEY] = s; this.save(); this.emit() }
  /** A word spelt in a practice session or as a bonus word in a game; only the first try counts for progress and rewards. */
  spellWord(word: string, right: boolean, game = 'spelling', extra = 0) {
    this.setSpell(spellRecord(this.spell(), word, right))
    this.attempts.push({ child_id: this.childId, skill_id: `spell:${word}`, game, correct: right, tier: 1 })
    const c = this.child, st = { ...c.stats }
    st.spelled = (st.spelled ?? 0) + (right ? 1 : 0)
    if (right) {
      this.combo++
      const lvl = levelOf(c.xp).level
      c.xp += 10; c.coins += 3 + extra; st.coinsEarned = (st.coinsEarned ?? 0) + 3 + extra
      if (levelOf(c.xp).level > lvl) this.toast('level', `Level ${levelOf(c.xp).level}!`, 'New items may be unlocked in the shop')
      this.questAdd('answer', 1); this.questMax('combo', this.combo); this.goalAdd('questions', 1)
    } else this.combo = 0
    c.stats = st
    this.childDirty = true
    this.planTick({ t: 'spell' })
    this.emit()
  }
  /** English answers right in this game run, and when the last bonus word came up. */
  private bonus = { right: 0, at: 0 }
  /** A word to write in the middle of a game, when one is due: after some English answers right, at most once a minute. */
  bonusWord(): SpellWord | null {
    const b = this.bonus
    if (b.right < BONUS_EVERY || Date.now() - b.at < BONUS_GAP_MS) return null
    b.right = 0; b.at = Date.now()
    return pickWord(this.spell(), this.child.year_level)
  }
  /** A bonus word written in a game: spelling practice, with extra coins when it's right. */
  bonusDone(word: string, right: boolean, game: string) { this.spellWord(word, right, game, BONUS_EXTRA); this.save() }
  starWord(word: string, star: boolean) { this.setSpell(setStar(this.spell(), word, star)) }
  setSpellList(id: string | undefined) { this.setSpell({ ...this.spell(), list: id }) }
  setSpellVoice(voice: string) { this.setSpell({ ...this.spell(), voice }) }
  setSpellPen(pen: Pen) { this.setSpell({ ...this.spell(), pen }) }
  /** A list test passed: the list counts as learnt (apart from words just missed), with a reward. */
  passSpellList(id: string, missed: string[]) {
    this.setSpell(passList(this.spell(), id, missed))
    const c = this.child
    const lvl = levelOf(c.xp).level
    c.xp += 50; c.coins += 20; c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + 20 }
    this.toast('mastered', 'List passed!', `${PATTERN[id]?.title ?? 'Spelling list'}: +50 XP, +20 coins`)
    if (levelOf(c.xp).level > lvl) this.toast('level', `Level ${levelOf(c.xp).level}!`, 'New items may be unlocked in the shop')
    this.childDirty = true
    this.save(); this.emit()
  }

  /* -------- today's plan -------- */
  /** A parent can turn the daily plan off for a child */
  planOn() { return this.child.settings.plan !== false }
  /** Today's plan (made the first time it's asked for each day), or null when it's turned off. */
  plan(): PlanState | null {
    if (!this.planOn()) return null
    const all = (this.fam.states[this.childId] ??= {}), have = all[PLAN_KEY] as PlanState | undefined, d = today()
    if (have?.day === d) return have
    const st = this.states, en = this.en()
    const p = makePlan({
      day: d, dayNum: dayNum(), st,
      maths: { wy: this.wy, all: this.mathsSkills(), pin: this.mathsPins() },
      english: { wy: en.wy, all: this.enSkills(), pin: this.enPins() },
      slow: slowSkills(st, this.mathsSkills())[0], bridge: this.wy >= (GAME.bridge?.minYear ?? 2),
      focus: TOPIC[this.child.settings.focus ?? ''],
    })
    all[PLAN_KEY] = p; this.dirtyStates[PLAN_KEY] = p; this.save()
    return p
  }
  /** Is the plan still to do today? (games that don't help with it wait until then) */
  planOpen() { const p = this.plan(); return !!p && !planDone(p) }
  /** Does this game wait until today's plan is done? */
  planLocked(game: string) {
    const p = this.plan()
    return !!p && !planDone(p) && !gameCounts(p, game, !!GAME[game]?.english, skillById)
  }
  private planTick(e: PlanEvent) {
    const p = this.plan()
    if (!p || planDone(p)) return
    const np = planCount(p, e)
    if (np === p) return
    if (planDone(np)) {
      np.rewarded = true
      const c = this.child
      c.xp += PLAN_XP; c.coins += PLAN_COINS
      c.stats = { ...c.stats, plans: (c.stats.plans ?? 0) + 1, coinsEarned: (c.stats.coinsEarned ?? 0) + PLAN_COINS }
      this.childDirty = true
      this.toast('quest', "Today's plan done!", `+${PLAN_COINS} coins · every game is open now`)
    }
    ;(this.fam.states[this.childId] ??= {})[PLAN_KEY] = np; this.dirtyStates[PLAN_KEY] = np
    if (planDone(np)) this.save()
  }
  /** While a plan step is open, a game that can ask its skill asks only that. */
  private planSkill(game: string, need: Need): Skill | null {
    const p = this.plan()
    if (!p || planDone(p)) return null
    const step = stepFor(p, game, !!GAME[game]?.english, skillById)
    const sk = step?.skill ? skillById(step.skill) : undefined
    return sk && canAsk(sk, need) ? sk : null
  }
  /** A maths question for a game: with a picture only in a game that shows pictures (and never to type an answer). */
  private mathsQ(game: string, need: 'choice' | 'numeric'): TQ {
    const pics = need === 'choice' && PIC_GAMES.includes(game)
    let all = pics ? this.mathsSkills() : this.mathsSkills().filter((s) => !s.pic)
    // some skills (time, chance, symmetry) show a picture only sometimes: try again, then leave out a skill that keeps doing it
    for (let miss = 0; ;) {
      const q = questionFor(this.states, this.wy, need, Math.random, all, this.mathsPins())
      if (pics || !q.pic) return q
      if (++miss >= 3 && all.length > 1) { all = all.filter((s) => s.id !== q.skill); miss = 0 }
    }
  }
  private tierOf(sk: Skill) { return (this.states[sk.id]?.tier ?? 1) as Tier }
  private planQ(game: string, need: 'choice' | 'numeric'): TQ | null {
    const sk = this.planSkill(game, need)
    if (!sk) return null
    for (let i = 0; i < 25; i++) {
      const q = sk.q(this.tierOf(sk))
      if (need === 'numeric' && !q.numeric) continue
      if (q.pic && (need === 'numeric' || !PIC_GAMES.includes(game))) continue
      if (q.fixed) fixedFor(q.prompt, q.fixed)
      return { ...q, tier: this.tierOf(sk) }
    }
    return null
  }

  /** Best speed-round times, per skill */
  speed(): SpeedState { return (this.fam.states[this.childId]?.[SPEED_KEY] as SpeedState | undefined) ?? { kind: 'speed', best: {} } }
  /** A speed round finished: coins, more for a new best time. Returns the best time before this round. */
  speedDone(skill: string, ms: number): number | undefined {
    const sp = this.speed(), was = sp.best[skill], best = was === undefined || ms < was
    if (best) { const ns: SpeedState = { kind: 'speed', best: { ...sp.best, [skill]: ms } }; (this.fam.states[this.childId] ??= {})[SPEED_KEY] = ns; this.dirtyStates[SPEED_KEY] = ns }
    this.planTick({ t: 'speed', skill })
    const c = this.child, coins = SPEED_COINS + (best && was !== undefined ? SPEED_COINS : 0)
    c.xp += 20; c.coins += coins; c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + coins }
    this.lessonDone()
    return was
  }
  /* -------- reading passages -------- */
  reading(): ReadState { return (this.fam.states[this.childId]?.[READ_KEY] as ReadState | undefined) ?? newRead() }
  private setReading(r: ReadState) { (this.fam.states[this.childId] ??= {})[READ_KEY] = r; this.dirtyStates[READ_KEY] = r; this.save(); this.emit() }
  /** The topics a child likes to read about */
  setLikes(likes: Topic[]) { this.setReading({ ...this.reading(), likes }) }
  /** A question about a passage, first try only: it counts for its reading skill, like a lesson question. */
  passageAnswer(skill: string, correct: boolean) { this.answer(skill, correct, this.tierOf(GRAMMAR_SKILL[skill]), 'reading') }
  /** A passage finished: coins (more the first time), and a step of today's plan. `found` of `finds`: "show me where" sentences found. */
  passageDone(id: string, right: number, of: number, found = 0, finds = 0) {
    const r = this.reading(), was = r.done[id]
    this.setReading({ ...r, done: { ...r.done, [id]: { right: Math.max(right, was?.right ?? 0), of, at: Date.now(), n: (was?.n ?? 0) + 1, found, finds } } })
    const coins = was ? READ_AGAIN_COINS : READ_COINS, c = this.child
    c.xp += 20; c.coins += coins; c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + coins }
    this.planTick({ t: 'read' })
    this.lessonDone()
    return coins
  }
  /** A passage read out loud and marked (src/english/readAloud.ts): kept for the report, and coins for a good one. */
  aloudDone(a: Omit<AloudRead, 'at'>) {
    const r = this.reading(), list = r.aloud ?? [], now = Date.now()
    const sameDay = (t: number) => new Date(t).toDateString() === new Date(now).toDateString()
    const good = a.reached >= a.total * 0.8 && a.of > 0 && a.right / a.of >= 0.8
    const coins = good && !list.some((x) => x.id === a.id && sameDay(x.at) && x.reached >= x.total * 0.8 && x.right / Math.max(1, x.of) >= 0.8) ? ALOUD_COINS : 0
    if (coins) { const c = this.child; c.xp += 10; c.coins += coins; c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + coins }; this.childDirty = true }
    this.setReading({ ...r, aloud: [...list, { ...a, at: now }].slice(-ALOUD_KEEP) })
    return coins
  }
  /** Tricky words from the last reading aloud of a passage, said right in practice: a coin each. */
  aloudPractised(id: string, said: string[]) {
    const r = this.reading(), list = [...(r.aloud ?? [])]
    const k = list.map((a) => a.id).lastIndexOf(id)
    if (k < 0) return 0
    const was = list[k].practised ?? [], fresh = said.filter((w) => !was.includes(w))
    list[k] = { ...list[k], practised: [...was, ...fresh] }
    const coins = fresh.length * PRACTISE_COIN
    if (coins) { const c = this.child; c.coins += coins; c.stats = { ...c.stats, coinsEarned: (c.stats.coinsEarned ?? 0) + coins }; this.childDirty = true }
    this.setReading({ ...r, aloud: list })
    return coins
  }
  /** Written methods finished in Bridge Builders, by method. */
  methods(): MethodsState { return (this.fam.states[this.childId]?.[METHODS_KEY] as MethodsState | undefined) ?? { kind: 'methods', done: {} } }
  methodDone(key: string) {
    const m = this.methods(), ns: MethodsState = { kind: 'methods', done: { ...m.done, [key]: (m.done[key] ?? 0) + 1 } }
    ;(this.fam.states[this.childId] ??= {})[METHODS_KEY] = ns; this.dirtyStates[METHODS_KEY] = ns; this.save()
  }
  lessonDone() { this.child.stats = { ...this.child.stats, lessons: (this.child.stats.lessons ?? 0) + 1 }; this.questAdd('learn', 1); this.childDirty = true; this.save(); this.emit() }

  /** The highest level the child has unlocked in one game, from 1. */
  gameLevel(game: string) { return this.child.stats.gameLevel?.[game] ?? 1 }
  /** The level the child chose to play: any unlocked level, their highest by default. */
  playLevel(game: string) { const top = this.gameLevel(game); return Math.min(top, this.child.stats.gamePlay?.[game] ?? top) }
  setPlayLevel(game: string, l: number) {
    const c = this.child, v = Math.max(1, Math.min(this.gameLevel(game), l))
    c.stats = { ...c.stats, gamePlay: { ...(c.stats.gamePlay ?? {}), [game]: v } }
    this.childDirty = true; this.save()
  }

  /** Stars collected towards this game's next level. */
  gameStars(game: string) { return this.child.stats.gameStars?.[game] ?? 0 }

  /** Records a finished game, filling the level bar. Returns the level reached, the new level if it went up, and the bar. */
  gameEnd(game: string, r: GameResult): LevelInfo {
    const c = this.child, st = { ...c.stats }
    st.stars = (st.stars ?? 0) + r.stars
    // Only runs at the highest unlocked level fill the bar; easier levels are practice.
    const was = this.gameLevel(game), played = this.playLevel(game), atTop = played === was
    let have = this.gameStars(game) + (atTop && r.stars >= 2 && was < MAX_GAME_LEVEL ? r.stars : 0), up: number | null = null
    if (have >= LEVEL_STARS) {
      up = was + 1; have = 0
      st.gameLevel = { ...(st.gameLevel ?? {}), [game]: up }
      st.gamePlay = { ...(st.gamePlay ?? {}), [game]: up }
    }
    st.gameStars = { ...(st.gameStars ?? {}), [game]: have }
    st.gamesPlayed = { ...(st.gamesPlayed ?? {}), [game]: (st.gamesPlayed?.[game] ?? 0) + 1 }
    if (r.boss) { st.bosses = (st.bosses ?? 0) + 1; this.questAdd('boss', 1); this.goalAdd('boss', 1) }
    c.stats = st
    const bonus = r.stars * 10
    if (bonus) { c.coins += bonus; this.toast('coins', `+${bonus} coins`, `${r.stars} star${r.stars > 1 ? 's' : ''}`) }
    this.questAdd('stars', r.stars); this.goalAdd('stars', r.stars)
    this.gamesToday.add(game)
    const q = this.quests.find((x) => x.kind === 'games')
    if (q) { const n = Math.max(q.progress, this.gamesToday.size); this.questSet(q, n) }
    this.childDirty = true
    this.checkTrophies()
    this.save()
    this.emit()
    return { level: played, top: was, up, have, need: LEVEL_STARS, max: was >= MAX_GAME_LEVEL }
  }

  /* -------- quests, goals, trophies -------- */
  private questSet(q: Quest, v: number) {
    const was = q.progress >= q.target
    q.progress = Math.min(q.target, v)
    if (!was && q.progress >= q.target) this.toast('quest', 'Quest complete!', q.label)
    void this.store.saveQuests(this.childId, today(), this.quests).catch(() => {})
  }
  questAdd(kind: QuestKind, n: number) { for (const q of this.quests) if (q.kind === kind && q.progress < q.target) this.questSet(q, q.progress + n) }
  questMax(kind: QuestKind, v: number) { for (const q of this.quests) if (q.kind === kind && v > q.progress) this.questSet(q, v) }
  claim(q: Quest) {
    if (q.claimed || q.progress < q.target) return
    q.claimed = true
    this.child.coins += q.reward
    if (this.quests.every((x) => x.claimed)) { this.child.coins += QUEST_BONUS; this.toast('coins', `+${QUEST_BONUS} bonus coins`, 'All daily quests done!') }
    this.childDirty = true
    void this.store.saveQuests(this.childId, today(), this.quests).catch(() => {})
    this.save(); this.emit()
  }
  goalAdd(metric: GoalMetric, n: number) {
    for (const g of this.goals) {
      if (g.metric !== metric) continue
      if (g.ends_on && g.ends_on < today()) continue
      g.progress = Math.min(g.target, g.progress + n)
      if (g.progress >= g.target && !g.achieved_at) { g.achieved_at = new Date().toISOString(); this.toast('goal', 'Goal reached!', `${g.title}: ${g.reward}`) }
      void this.store.saveGoal(g).catch(() => {})
    }
  }
  checkTrophies() {
    const have = (this.fam.trophies[this.childId] ??= [])
    const all = this.states
    const yearsDone = [1, 2, 3, 4, 5, 6, 7, 8].filter((y) => { const p = yearProgress(all, y); return p.total > 0 && p.mastered === p.total })
    for (const t of TROPHIES) {
      if (have.includes(t.id)) continue
      if (t.test(this.child.stats, { streak: this.child.streak, yearsDone })) {
        have.push(t.id); this.toast('trophy', 'Trophy: ' + t.name, t.desc)
        void this.store.addTrophy(this.childId, t.id).catch(() => {})
      }
    }
  }

  /* -------- shop -------- */
  owns(itemId: string) { return (this.fam.inventory[this.childId] ?? []).includes(itemId) }
  async buy(itemId: string, price: number) {
    if (this.child.coins < price || this.owns(itemId)) return false
    this.child.coins -= price
    ;(this.fam.inventory[this.childId] ??= []).push(itemId)
    this.childDirty = true
    await this.store.addItem(this.childId, itemId)
    this.save(); this.emit()
    return true
  }
  equip(slot: string, itemId: string) {
    this.child.equipped = { ...this.child.equipped, [slot]: itemId }
    if (slot === 'avatar') this.child.avatar = itemId
    this.childDirty = true; this.save(); this.emit()
  }

  /* -------- saving -------- */
  save() {
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flush(), 400)
  }
  flush(): Promise<void> {
    if (this.timer) { clearTimeout(this.timer); this.timer = null }
    const states = this.dirtyStates, attempts = this.attempts, childDirty = this.childDirty
    this.dirtyStates = {}; this.attempts = []; this.childDirty = false
    const c = this.child
    this.saving = this.saving.then(async () => {
      try {
        if (childDirty) await this.store.updateChild(c.id, { coins: c.coins, xp: c.xp, streak: c.streak, best_streak: c.best_streak, last_active: c.last_active, working_year: c.working_year, equipped: c.equipped, avatar: c.avatar, stats: c.stats })
        if (Object.keys(states).length) await this.store.saveStates(c.id, states)
        if (attempts.length) await this.store.logAttempts(attempts)
      } catch (e) {
        // keep for the next try
        Object.assign(this.dirtyStates, states); this.attempts.unshift(...attempts); this.childDirty ||= childDirty
        console.warn('save failed', e)
      }
    })
    return this.saving
  }

  /* -------- game context -------- */
  gameCtx(game: string, end: (r: GameResult) => void): GameCtx {
    const c = this.child, eq = c.equipped
    const ship = equippedItem(eq, 'ship'), hero = equippedItem(eq, 'hero'), archer = equippedItem(eq, 'archer')
    let enBoss = false
    // the first bonus word can come 45 seconds in
    this.bonus = { right: 0, at: Date.now() - BONUS_GAP_MS + 45_000 }
    return {
      q: () => this.planQ(game, 'choice') ?? (this.english(game) ? (Math.random() < SPELL_SHARE ? this.spellQ() : this.enQ()) : this.mathsQ(game, 'choice')),
      qNumeric: () => this.planQ(game, 'numeric') ?? this.mathsQ(game, 'numeric'),
      line: () => { const sk = this.planSkill(game, 'line'); return sk ? { ...sk.line!(this.tierOf(sk)), tier: this.tierOf(sk) } : lineFor(this.states, this.wy, this.mathsSkills(), this.mathsPins()) },
      classify: () => { const sk = this.planSkill(game, 'classify'); return sk ? { ...sk.classify!(this.tierOf(sk)), tier: this.tierOf(sk) } : (this.english(game) ? classifyFor(this.states, this.en().wy, this.enSkills(), this.enPins()) : classifyFor(this.states, this.wy, this.mathsSkills(), this.mathsPins())) },
      divisors: () => { const sk = this.planSkill(game, 'divide'); return sk ? { skill: sk.id, divisors: padDivisors(sk.divisors!), tier: this.tierOf(sk) } : divisorsFor(this.states, this.wy, this.mathsSkills(), this.mathsPins()) },
      word: () => { enBoss = this.english(game); return enBoss ? grammarBoss(this.en().wy) : wordProblem(this.band) },
      support: this.word().support,
      report: (skill, correct, tier, slow = false) => {
        const spell = skill.startsWith(SPELL_Q)
        if (correct && (spell || GRAMMAR_SKILL[skill])) this.bonus.right++
        if (spell) this.spellSeen(skill.slice(SPELL_Q.length), correct, game, slow && !correct)
        else this.answer(skill, correct, tier, game, slow && !correct)
      },
      methodSeen: (key) => this.methods().done[key] ?? 0,
      methodDone: (key) => this.methodDone(key),
      reportWord: (clean) => (enBoss ? this.enBoss(clean) : this.wordSolved(clean)),
      skins: {
        ship: skin(ship.sprite!, ship.hue, ship.sat), laser: equippedItem(eq, 'laser').colour!, archer: skin(archer.sprite!, archer.hue, archer.sat),
        serpent: equippedItem(eq, 'serpent').colours!, hero: skin(hero.sprite!, hero.hue, hero.sat),
      },
      relaxed: !!c.settings.relaxed,
      level: this.playLevel(game),
      year: this.wy,
      end,
    }
  }
}

const skillById = (id: string): Skill | undefined => SKILL[id] ?? GRAMMAR_SKILL[id]

const newBlank = (tier: Tier): SkillState => ({ m: 0, tier, seen: 0, correct: 0, streak: 0, miss: 0, mastered: false, stage: 0, due: null, last: 0 })

export const skillCount = SKILLS.length
