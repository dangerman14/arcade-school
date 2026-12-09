/*
 * Letters drawn the way children are taught to form them (src/english/letterShapes.ts), each written many times
 * a little differently and drawn exactly as the app draws handwriting. scripts/train_letters.py learns from these
 * alongside EMNIST, whose letters are mostly adult handwriting: without them a school-style a often reads as o.
 *   npx tsx scripts/letter_samples.ts <folder>     writes <folder>/samples.u8 (28 x 28 images) and labels.u8
 */
import { writeFileSync } from 'node:fs'
import { rasterize } from '../src/english/handwriting'
import { LETTER_SHAPES, LETTER_VARIANTS, CAPITAL_SHAPES, scribble } from '../src/english/letterShapes'

const dir = process.argv[2]
if (!dir) { console.error('Give a folder to write the samples to.'); process.exit(1) }
const PER = 1500, LETTERS = 'abcdefghijklmnopqrstuvwxyz'
let seed = 1000
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
const imgs = new Uint8Array(26 * PER * 784), labels = new Uint8Array(26 * PER)
let n = 0
for (const [k, ch] of [...LETTERS].entries()) {
  const forms = [LETTER_SHAPES[ch], ...(LETTER_VARIANTS[ch] ?? []), CAPITAL_SHAPES[ch]]
  for (let i = 0; i < PER; i++) {
    const v = rasterize(scribble(forms[i % forms.length], rnd, 0.4 + rnd() * 1.4))!
    for (let p = 0; p < 784; p++) imgs[n * 784 + p] = Math.round(v[p] * 255)
    labels[n++] = k
  }
}
writeFileSync(`${dir}/samples.u8`, imgs)
writeFileSync(`${dir}/labels.u8`, labels)
console.log(`${n} letters written to ${dir}`)
