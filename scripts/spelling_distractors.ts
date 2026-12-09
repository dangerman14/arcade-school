/*
 * Makes src/english/misspelt.json: the wrong spellings offered in "Which spelling is right?" questions.
 * The rules in src/english/spellQ.ts make likely mistakes; any that is an everyday English word (sing -> sang) is
 * dropped, as it might fit the sentence. Everyday words come from SCOWL (sizes 10 to 50), via the wordlist-english
 * package, which is only needed here:
 *   npm pack wordlist-english && tar xzf wordlist-english-*.tgz
 *   npm run spelling:distractors -- package
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { WORDS } from '../src/english/words'
import { rankMisspellings } from '../src/english/spellQ'

const dir = process.argv[2]
if (!dir) { console.error('Give the folder holding wordlist-english\'s JSON files.'); process.exit(1) }
const common = new Set<string>()
for (const v of ['english', 'australian']) for (const size of [10, 20, 35, 40, 50]) {
  for (const w of JSON.parse(readFileSync(`${dir}/${v}-words-${size}.json`, 'utf8')) as string[]) common.add(w.toLowerCase())
}
const rows = WORDS.map((x) => `  ${JSON.stringify(x.w)}: ${JSON.stringify(rankMisspellings(x, (s) => common.has(s)))}`)
writeFileSync('src/english/misspelt.json', `{\n${rows.join(',\n')}\n}\n`)
const few = WORDS.filter((x) => rankMisspellings(x, (s) => common.has(s)).flat().length < 2).map((x) => x.w)
console.log(`${WORDS.length} words written${few.length ? `; too few wrong spellings for: ${few.join(', ')}` : ''}`)
