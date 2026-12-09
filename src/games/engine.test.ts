import { it, expect, describe } from 'vitest'
import { ask, solved, normAns, thinkTime } from './engine'
it('ask/solved', () => {
  expect(ask('7 × 8')).toBe('7 × 8 = ?')
  expect(ask('Which is prime?')).toBe('Which is prime?')
  expect(solved('7 × 8', '56')).toBe('7 × 8 = 56')
  expect(solved("What time is 12 o'clock?", '12:00')).toBe("What time is 12 o'clock? 12:00")
  expect(solved('? + 7 = 15', '8')).toBe('8 + 7 = 15')
  expect(solved('x + 4 = 7. x = ?', '3')).toBe('x + 4 = 7. x = 3')
  expect(normAns('-5')).toBe(normAns('−5'))
  expect(normAns('.5')).toBe('0.5')
  expect(normAns('12.0')).toBe('12')
})

describe('thinkTime', () => {
  it('gives more time for bigger sums and carrying, none for facts and patterns', () => {
    expect(thinkTime('30, 35, ?, 45')).toBe(0)
    expect(thinkTime('7 + 5')).toBe(0)
    expect(thinkTime('6 × 7')).toBe(0)
    expect(thinkTime('34 + 25')).toBe(3)
    expect(thinkTime('47 + 38')).toBe(6)
    expect(thinkTime('65 − 23')).toBe(3)
    expect(thinkTime('62 − 37')).toBe(6)
    expect(thinkTime('458 + 267')).toBe(8)
    expect(thinkTime('23 × 14')).toBe(6)
    expect(thinkTime('3.4 + 2.15')).toBe(2)
  })
  it('gives reading time for long questions, up to 10 seconds in all', () => {
    expect(thinkTime('Which word in this sentence should start with a capital letter?')).toBeGreaterThan(1)
    expect(thinkTime('4,582 + 3,769 ' + 'word '.repeat(40))).toBe(10)
  })
})
