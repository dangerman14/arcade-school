import { BLASTER } from './blaster'
import { SPLITTER } from './splitter'
import { ARCHER } from './archer'
import { SERPENT } from './serpent'
import { VAULT } from './vault'
import { HOPPER } from './hopper'
import type { GameInfo } from './engine'

export const GAMES: GameInfo[] = [BLASTER, HOPPER, SERPENT, VAULT, SPLITTER, ARCHER]
export const GAME: Record<string, GameInfo> = Object.fromEntries(GAMES.map((g) => [g.id, g]))
export type { GameInfo, GameCtx, GameResult } from './engine'
