import { BLASTER } from './blaster'
import { SPLITTER } from './splitter'
import { ARCHER } from './archer'
import { SERPENT } from './serpent'
import { VAULT } from './vault'
import { HOPPER } from './hopper'
import { CATAPULT } from './catapult'
import { CROSSING } from './crossing'
import { GARRISON } from './garrison'
import { BRAWL } from './brawl'
import { BRIDGE } from './bridge'
import type { GameInfo } from './engine'

export const GAMES: GameInfo[] = [BLASTER, BRAWL, BRIDGE, CATAPULT, CROSSING, GARRISON, HOPPER, SERPENT, VAULT, SPLITTER, ARCHER]
export const GAME: Record<string, GameInfo> = Object.fromEntries(GAMES.map((g) => [g.id, g]))
export type { GameInfo, GameCtx, GameResult } from './engine'
export { levelName } from './engine'

/** Another game to try next: the one played least, then the next in the list after this one. */
export function suggestGame(played: Record<string, number>, current: string, ok: (id: string) => boolean = () => true): GameInfo {
  const at = GAMES.findIndex((g) => g.id === current)
  const all = GAMES.map((_, i) => GAMES[(at + 1 + i) % GAMES.length]).filter((g) => g.id !== current)
  const order = all.some((g) => ok(g.id)) ? all.filter((g) => ok(g.id)) : all
  return order.reduce((best, g) => ((played[g.id] ?? 0) < (played[best.id] ?? 0) ? g : best), order[0])
}
