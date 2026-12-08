import { it, expect } from 'vitest'
import { createHash } from 'node:crypto'
import { _sha256js } from './store'

it('fallback sha256 matches node', () => {
  for (const s of ['', 'mq:1234', 'a'.repeat(100), 'héllo wörld']) {
    const b = new TextEncoder().encode(s)
    const mine = [..._sha256js(b)].map((x) => x.toString(16).padStart(2, '0')).join('')
    expect(mine).toBe(createHash('sha256').update(Buffer.from(b)).digest('hex'))
  }
})
