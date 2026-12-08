import { describe, expect, it } from 'vitest'
import { GAMES, suggestGame } from './index'

describe('suggestGame', () => {
  it('never suggests the game just played', () => {
    for (const g of GAMES) expect(suggestGame({}, g.id).id).not.toBe(g.id)
  })
  it('prefers the game played least', () => {
    const played = Object.fromEntries(GAMES.map((g) => [g.id, 5]))
    played.vault = 1
    expect(suggestGame(played, 'blaster').id).toBe('vault')
  })
  it('with nothing played, suggests the next game in the list', () => {
    expect(suggestGame({}, GAMES[0].id).id).toBe(GAMES[1].id)
    expect(suggestGame({}, GAMES[GAMES.length - 1].id).id).toBe(GAMES[0].id)
  })
})
