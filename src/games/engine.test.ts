import { it, expect } from 'vitest'
import { ask, solved, normAns } from './engine'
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
