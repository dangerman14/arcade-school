/* XP, levels, coins, daily quests, trophies and the shop catalogue. */

export const xpFor = (tier: number) => 10 * tier
export const coinsFor = (tier: number) => 1 + tier

/** Level L starts at 50·L·(L−1) XP: 0, 100, 300, 600, 1000… */
export function levelOf(xp: number) {
  let L = 1
  while (50 * (L + 1) * L <= xp) L++
  const lo = 50 * L * (L - 1), hi = 50 * (L + 1) * L
  return { level: L, into: xp - lo, need: hi - lo, pct: (xp - lo) / (hi - lo) }
}

export const RANKS = ['Cadet', 'Scout', 'Ranger', 'Pilot', 'Captain', 'Commander', 'Ace', 'Legend']
export const rankOf = (level: number) => RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 3))]

/* ---------------- Daily quests ---------------- */

export type QuestKind = 'answer' | 'combo' | 'games' | 'learn' | 'boss' | 'stars' | 'words'
export interface Quest { id: string; kind: QuestKind; label: string; target: number; progress: number; reward: number; claimed: boolean; games?: string[] }

const QUEST_POOL: { kind: QuestKind; label: (n: number) => string; n: [number, number]; reward: number }[] = [
  { kind: 'answer', label: (n) => `Get ${n} answers right`, n: [20, 30], reward: 25 },
  { kind: 'combo', label: (n) => `Hit a ${n}-answer streak`, n: [6, 10], reward: 30 },
  { kind: 'games', label: (n) => `Play ${n} different games`, n: [2, 3], reward: 20 },
  { kind: 'learn', label: () => 'Finish a Learn lesson', n: [1, 1], reward: 30 },
  { kind: 'boss', label: () => 'Defeat a boss', n: [1, 1], reward: 35 },
  { kind: 'stars', label: (n) => `Earn ${n} stars`, n: [5, 8], reward: 25 },
  { kind: 'words', label: (n) => `Solve ${n} word problems`, n: [2, 3], reward: 30 },
]
export const QUEST_BONUS = 50

/** Seeded so both kids see different but stable quests for the day. */
export function dailyQuests(seed: string): Quest[] {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 4294967296
  const pool = [...QUEST_POOL]
  const out: Quest[] = []
  while (out.length < 3) {
    const q = pool.splice(Math.floor(rnd() * pool.length), 1)[0]
    const n = q.n[0] + Math.floor(rnd() * (q.n[1] - q.n[0] + 1))
    out.push({ id: q.kind, kind: q.kind, label: q.label(n), target: n, progress: 0, reward: q.reward, claimed: false })
  }
  return out
}

/* ---------------- Trophies ---------------- */

export interface ChildStats { questions?: number; correct?: number; /** answers that ran out of time */ slow?: number; bosses?: number; stars?: number; bestCombo?: number; days?: number; words?: number; /** words spelt right first time */ spelled?: number; lessons?: number; mastered?: number; coinsEarned?: number; gamesPlayed?: Record<string, number>; gameLevel?: Record<string, number>; gameStars?: Record<string, number>; gamePlay?: Record<string, number>; /** days the daily plan was finished */ plans?: number }

/**
 * Each game has its own level, 1 to MAX_GAME_LEVEL. A level bar fills with the stars from
 * runs that earned 2 or 3 stars; LEVEL_STARS fills it, so levelling takes at least two good runs.
 */
export const MAX_GAME_LEVEL = 10, LEVEL_STARS = 6
export interface Trophy { id: string; name: string; desc: string; icon: string; test: (s: ChildStats, extra: { streak: number; yearsDone: number[] }) => boolean }

export const TROPHIES: Trophy[] = [
  { id: 'first10', name: 'First Steps', desc: 'Get 10 answers right', icon: '★', test: (s) => (s.correct ?? 0) >= 10 },
  { id: 'c100', name: 'Centurion', desc: '100 correct answers', icon: '⬢', test: (s) => (s.correct ?? 0) >= 100 },
  { id: 'c1000', name: 'Number Cruncher', desc: '1,000 correct answers', icon: '⬣', test: (s) => (s.correct ?? 0) >= 1000 },
  { id: 'combo10', name: 'On Fire', desc: '10 in a row', icon: '♨', test: (s) => (s.bestCombo ?? 0) >= 10 },
  { id: 'combo25', name: 'Unstoppable', desc: '25 in a row', icon: '⚡', test: (s) => (s.bestCombo ?? 0) >= 25 },
  { id: 'boss1', name: 'Boss Breaker', desc: 'Defeat a boss', icon: '☠', test: (s) => (s.bosses ?? 0) >= 1 },
  { id: 'boss10', name: 'Boss Hunter', desc: 'Defeat 10 bosses', icon: '♛', test: (s) => (s.bosses ?? 0) >= 10 },
  { id: 'words10', name: 'Story Solver', desc: 'Solve 10 word problems', icon: '✎', test: (s) => (s.words ?? 0) >= 10 },
  { id: 'words50', name: 'Problem Pro', desc: 'Solve 50 word problems', icon: '✒', test: (s) => (s.words ?? 0) >= 50 },
  { id: 'master1', name: 'Skill Unlocked', desc: 'Master your first skill', icon: '◆', test: (s) => (s.mastered ?? 0) >= 1 },
  { id: 'master10', name: 'Skill Collector', desc: 'Master 10 skills', icon: '❖', test: (s) => (s.mastered ?? 0) >= 10 },
  { id: 'streak3', name: 'Three-peat', desc: 'Play 3 days in a row', icon: '☀', test: (_, e) => e.streak >= 3 },
  { id: 'streak7', name: 'Week Warrior', desc: 'Play 7 days in a row', icon: '☼', test: (_, e) => e.streak >= 7 },
  { id: 'streak30', name: 'Monthly Master', desc: 'Play 30 days in a row', icon: '✺', test: (_, e) => e.streak >= 30 },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((y) => ({ id: `year${y}`, name: `Year ${y} Champion`, desc: `Master every Year ${y} skill`, icon: String(y), test: (_: ChildStats, e: { yearsDone: number[] }) => e.yearsDone.includes(y) })),
]

/* ---------------- Shop ---------------- */

export type Slot = 'ship' | 'laser' | 'archer' | 'serpent' | 'hero' | 'avatar' | 'theme'
export interface Item { id: string; slot: Slot; name: string; price: number; /** sprite key */ sprite?: string; /** hue shift in degrees + saturation multiplier for palette skins */ hue?: number; sat?: number; colour?: string; colours?: string[]; level?: number }

export const ITEMS: Item[] = [
  // Star Blaster ships
  { id: 'ship_classic', slot: 'ship', name: 'Falcon', price: 0, sprite: 'ship' },
  { id: 'ship_ember', slot: 'ship', name: 'Ember Falcon', price: 600, sprite: 'ship', hue: 160, sat: 1.1 },
  { id: 'ship_frost', slot: 'ship', name: 'Frost Falcon', price: 600, sprite: 'ship', hue: -30, sat: 0.6 },
  { id: 'ship_gunship', slot: 'ship', name: 'Ironclad', price: 1500, sprite: 'ship2' },
  { id: 'ship_needle', slot: 'ship', name: 'Needle', price: 1500, sprite: 'ship3' },
  { id: 'ship_shadow', slot: 'ship', name: 'Shadow Needle', price: 2500, sprite: 'ship3', hue: 200, sat: 0.3, level: 5 },
  // Laser colours
  { id: 'laser_sun', slot: 'laser', name: 'Sun Laser', price: 0, colour: '#f0a545' },
  { id: 'laser_teal', slot: 'laser', name: 'Teal Laser', price: 300, colour: '#3fa39b' },
  { id: 'laser_coral', slot: 'laser', name: 'Coral Laser', price: 300, colour: '#d9573f' },
  { id: 'laser_cream', slot: 'laser', name: 'Plasma Laser', price: 750, colour: '#efe3c8' },
  // Archer
  { id: 'archer_classic', slot: 'archer', name: 'Ranger', price: 0, sprite: 'archer' },
  { id: 'archer_ember', slot: 'archer', name: 'Ember Ranger', price: 750, sprite: 'archer', hue: 120, sat: 1.1 },
  { id: 'archer_night', slot: 'archer', name: 'Night Ranger', price: 750, sprite: 'archer', hue: 200, sat: 0.5 },
  // Serpent
  { id: 'serp_teal', slot: 'serpent', name: 'Jade Serpent', price: 0, colours: ['#3fa39b', '#2f6f7a'] },
  { id: 'serp_sunset', slot: 'serpent', name: 'Sunset Serpent', price: 500, colours: ['#f0a545', '#d9573f'] },
  { id: 'serp_bone', slot: 'serpent', name: 'Bone Serpent', price: 500, colours: ['#efe3c8', '#8b8677'] },
  { id: 'serp_rainbow', slot: 'serpent', name: 'Prism Serpent', price: 2000, colours: ['#d9573f', '#f0a545', '#efe3c8', '#3fa39b', '#2f6f7a'], level: 4 },
  // Sky Hopper heroes
  { id: 'hero_robot', slot: 'hero', name: 'Bolt', price: 0, sprite: 'hero_robot' },
  { id: 'hero_fox', slot: 'hero', name: 'Rusty', price: 1000, sprite: 'hero_fox' },
  { id: 'hero_knight', slot: 'hero', name: 'Sir Hop', price: 1000, sprite: 'hero_knight' },
  { id: 'hero_gold', slot: 'hero', name: 'Golden Bolt', price: 3000, sprite: 'hero_robot', hue: 150, sat: 1.4, level: 6 },
  // Avatars
  { id: 'av_fox', slot: 'avatar', name: 'Fox', price: 0, sprite: 'av_fox' },
  { id: 'av_owl', slot: 'avatar', name: 'Owl', price: 0, sprite: 'av_owl' },
  { id: 'av_robot', slot: 'avatar', name: 'Robot', price: 0, sprite: 'av_robot' },
  { id: 'av_astro', slot: 'avatar', name: 'Astronaut', price: 0, sprite: 'av_astro' },
  { id: 'av_puppy', slot: 'avatar', name: 'Puppy', price: 300, sprite: 'av_puppy' },
  { id: 'av_golden', slot: 'avatar', name: 'Golden Retriever', price: 400, sprite: 'av_golden' },
  { id: 'av_kitten', slot: 'avatar', name: 'Kitten', price: 300, sprite: 'av_kitten' },
  { id: 'av_bunny', slot: 'avatar', name: 'Bunny', price: 300, sprite: 'av_bunny' },
  { id: 'av_unicorn', slot: 'avatar', name: 'Unicorn', price: 500, sprite: 'av_unicorn' },
  { id: 'av_koala', slot: 'avatar', name: 'Koala', price: 300, sprite: 'av_koala' },
  { id: 'av_panda', slot: 'avatar', name: 'Panda', price: 300, sprite: 'av_panda' },
  { id: 'av_cat', slot: 'avatar', name: 'Pilot Cat', price: 400, sprite: 'av_cat' },
  { id: 'av_frog', slot: 'avatar', name: 'Cool Frog', price: 400, sprite: 'av_frog' },
  { id: 'av_bear', slot: 'avatar', name: 'Bear', price: 400, sprite: 'av_bear' },
  { id: 'av_corgi', slot: 'avatar', name: 'Corgi', price: 300, sprite: 'av_corgi' },
  { id: 'av_dalmatian', slot: 'avatar', name: 'Dalmatian', price: 300, sprite: 'av_dalmatian' },
  { id: 'av_hamster', slot: 'avatar', name: 'Hamster', price: 300, sprite: 'av_hamster' },
  { id: 'av_penguin', slot: 'avatar', name: 'Penguin', price: 300, sprite: 'av_penguin' },
  { id: 'av_girlastro', slot: 'avatar', name: 'Space Explorer', price: 500, sprite: 'av_girlastro' },
  { id: 'av_fairy', slot: 'avatar', name: 'Fairy', price: 800, sprite: 'av_fairy', level: 2 },
  { id: 'av_dragon', slot: 'avatar', name: 'Dragon', price: 1250, sprite: 'av_dragon', level: 3 },
  // App themes
  { id: 'theme_navy', slot: 'theme', name: 'Midnight', price: 0, colour: '#141b2d' },
  { id: 'theme_forest', slot: 'theme', name: 'Forest', price: 750, colour: '#16241f' },
  { id: 'theme_ember', slot: 'theme', name: 'Ember', price: 750, colour: '#2a1a17' },
  { id: 'theme_plum', slot: 'theme', name: 'Plum', price: 750, colour: '#231a2b' },
]
export const ITEM: Record<string, Item> = Object.fromEntries(ITEMS.map((i) => [i.id, i]))
export const FREE_ITEMS = ITEMS.filter((i) => i.price === 0).map((i) => i.id)
export const DEFAULT_EQUIPPED: Record<Slot, string> = {
  ship: 'ship_classic', laser: 'laser_sun', archer: 'archer_classic', serpent: 'serp_teal', hero: 'hero_robot', avatar: 'av_fox', theme: 'theme_navy',
}
export const equippedItem = (eq: Record<string, string> | undefined, slot: Slot): Item => ITEM[eq?.[slot] ?? ''] ?? ITEM[DEFAULT_EQUIPPED[slot]]

/* ---------------- Goals ---------------- */

export type GoalMetric = 'questions' | 'stars' | 'mastered' | 'days' | 'boss' | 'words'
export const GOAL_METRICS: { id: GoalMetric; label: string; unit: string; suggest: number }[] = [
  { id: 'questions', label: 'Correct answers', unit: 'answers', suggest: 500 },
  { id: 'stars', label: 'Stars earned', unit: 'stars', suggest: 60 },
  { id: 'words', label: 'Word problems solved', unit: 'problems', suggest: 30 },
  { id: 'mastered', label: 'Skills mastered', unit: 'skills', suggest: 5 },
  { id: 'days', label: 'Days practised', unit: 'days', suggest: 14 },
  { id: 'boss', label: 'Bosses defeated', unit: 'bosses', suggest: 10 },
]
