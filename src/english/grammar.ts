/*
 * Grammar and punctuation, Years 1 to 6 (Australian Curriculum: English, Language strand).
 * Each skill makes multiple-choice questions, so it plays in any arcade game that uses plain questions,
 * and some make "eat the ..." rounds for Number Serpent. Prompts either end in "?" or have a "___" gap,
 * and `fixed` holds the sentence written correctly, for feedback.
 */
import type { Skill, Question, Tier, ClassifyRound, WordProblem, WordStep, YearLevel } from '../curriculum/types'
import { pick, shuffle } from '../curriculum/util'
import type { SkillSetting } from '../engine/adaptive'
import { READING } from './reading'

/* ---------------- word banks (chosen so each word is clearly one kind) ---------------- */
const NOUNS = ['cat', 'dog', 'tree', 'apple', 'school', 'frog', 'bike', 'bed', 'house', 'book', 'chair', 'shoe', 'bird', 'cake', 'hat', 'boat', 'girl', 'teacher', 'horse', 'river', 'pencil', 'garden']
const VERBS = ['ran', 'jumped', 'swam', 'ate', 'sang', 'wrote', 'slept', 'threw', 'climbed', 'laughed', 'kicked', 'hopped', 'shouted', 'cried']
const ADJS = ['big', 'red', 'happy', 'tall', 'soft', 'cold', 'tiny', 'funny', 'green', 'loud', 'shiny', 'sleepy', 'fluffy', 'muddy']
const ADVS = ['quickly', 'slowly', 'loudly', 'softly', 'happily', 'carefully', 'quietly', 'bravely', 'sadly', 'gently']
const PREPS = ['under', 'behind', 'beside', 'between', 'through', 'above', 'below', 'inside', 'across', 'near']
const NAMES = ['sam', 'mia', 'leo', 'zara', 'ben', 'ava', 'noah', 'ruby']
const DAYS = ['monday', 'tuesday', 'friday', 'saturday', 'sunday']
const MONTHS = ['january', 'march', 'may', 'july', 'october', 'december']
const PLACES = ['sydney', 'perth', 'darwin', 'hobart', 'australia', 'brisbane']
const cap = (w: string) => w[0].toUpperCase() + w.slice(1)

/** A question with its choices shuffled. */
function mk(skill: string, prompt: string, answer: string, wrong: string[], hint: string, fixed?: string): Question {
  return { skill, prompt, answer, choices: shuffle([answer, ...wrong.slice(0, 2)]), hint, numeric: false, fixed }
}
const two = <T,>(a: readonly T[], not: T[] = []): T[] => shuffle(a.filter((x) => !not.includes(x))).slice(0, 2)
/** n different items */
const some = <T,>(a: readonly T[], n: number): T[] => shuffle([...a]).slice(0, n)
/** Classify round: about 45% of items fit. */
const eat = (skill: string, rule: string, yes: readonly string[], no: readonly string[]): ClassifyRound =>
  ({ skill, rule, item: () => (Math.random() < 0.45 ? { label: pick(yes), ok: true } : { label: pick(no), ok: false }) })

/* ---------------- Year 1 ---------------- */
const e1caps = (t: Tier): Question => {
  // the sentence is right apart from one word that should have a capital
  const pool: [string, string][] = t === 1
    ? [[`We saw ${pick(NAMES)} at the park.`, 'name'], [`Mum and i went to the shop.`, 'i'], [`${cap(pick(NAMES))} and i like to swim.`, 'i']]
    : t === 2
      ? [[`We swim on ${pick(DAYS)}.`, 'day'], [`My party is in ${pick(MONTHS)}.`, 'month'], [`Can ${pick(NAMES)} come and play?`, 'name']]
      : [[`We flew to ${pick(PLACES)} last week.`, 'place'], [`Next ${pick(DAYS)} we go to the zoo.`, 'day'], [`My dog and i love the beach.`, 'i']]
  const [s] = pick(pool)
  const words = s.replace(/[.?!]/g, '').split(' ')
  const target = words.find((w, i) => i > 0 && (w === 'i' || NAMES.includes(w) || DAYS.includes(w) || MONTHS.includes(w) || PLACES.includes(w)))!
  const others = words.filter((w, i) => i > 0 && w !== target && w.length > 1 && w === w.toLowerCase())
  const fixed = s.split(' ').map((w) => (w.replace(/[.?!]/g, '') === target ? (target === 'i' ? 'I' : cap(w)) : w)).join(' ')
  return mk('e1-caps', `${s}\nWhich word needs a capital?`, target, two(others), 'Names of people, places, days and months start with a capital letter. So does "I".', fixed)
}
const END_S: [string, string][] = [
  ['Can you help me', '?'], ['What is your name', '?'], ['Where is my hat', '?'], ['Do you like cake', '?'],
  ['I have a red bike', '.'], ['The cat is asleep', '.'], ['We went to the beach', '.'], ['My dad cooks dinner', '.'],
  ['Watch out', '!'], ['What a huge wave', '!'], ['Stop that dog', '!'], ['Hooray, we won', '!'],
]
const e1end = (t: Tier): Question => {
  const pool = t === 1 ? END_S.filter(([, m]) => m !== '!') : END_S
  const [s, m] = pick(pool)
  // a comma is the clearly-wrong choice: "." and "!" can both end some sentences
  return mk('e1-end', `${s}___`, m, m === '?' ? ['.', ','] : ['?', ','], m === '?' ? 'A question asks something, so it ends with a question mark.' : m === '!' ? 'Strong feeling or a shout ends with an exclamation mark.' : 'A telling sentence ends with a full stop.', `${s}${m}`)
}
const e1nouns = (t: Tier): Question => {
  if (t < 3) return mk('e1-nouns', 'Which word is a noun?', pick(NOUNS), [pick(VERBS), pick(ADJS)], 'A noun names a person, place, animal or thing.')
  const n = pick(NOUNS), v = pick(VERBS), a = pick(ADJS)
  return mk('e1-nouns', `The ${a} ${n} ${v}.\nWhich word is the noun?`, n, [a, v], 'Ask: which word names a thing? You can put "the" in front of a noun.', `The ${a} ${n} ${v}.`)
}
const e1verbs = (t: Tier): Question => {
  if (t === 1) return mk('e1-verbs', 'Which word is a verb (a doing word)?', pick(VERBS), [pick(NOUNS), pick(ADJS)], 'A verb tells what someone does: ran, jumped, ate.')
  const n = pick(NOUNS.filter((x) => !['school', 'house', 'tree', 'river', 'garden', 'book', 'chair', 'bed', 'pencil', 'cake', 'apple', 'shoe', 'hat', 'boat', 'bike'].includes(x))), v = pick(['jumped', 'ran', 'slept', 'sang', 'hopped', 'cried', 'laughed'])
  if (t === 2) return mk('e1-verbs', `The ${n} ___ all day.`, v, [pick(NOUNS), pick(ADJS)], 'The gap needs a doing word: what did it do?', `The ${n} ${v} all day.`)
  const a = pick(ADJS)
  return mk('e1-verbs', `The ${a} ${n} ${v} away.\nWhich word is the verb?`, v, [a, n], 'Find the doing word: what did the animal do?', `The ${a} ${n} ${v} away.`)
}
const PLURAL: [string, string, string][] = [
  ['cat', 'cats', 'cates'], ['dog', 'dogs', 'doges'], ['book', 'books', 'bookes'], ['frog', 'frogs', 'froges'], ['hat', 'hats', 'hates'],
  ['box', 'boxes', 'boxs'], ['bus', 'buses', 'buss'], ['dish', 'dishes', 'dishs'], ['brush', 'brushes', 'brushs'], ['fox', 'foxes', 'foxs'], ['lunch', 'lunches', 'lunchs'],
]
const e1plural = (t: Tier): Question => {
  const pool = t === 1 ? PLURAL.slice(0, 5) : t === 2 ? PLURAL : PLURAL.slice(5)
  const [one, many, bad] = pick(pool), n = pick(['two', 'three', 'four', 'five'])
  return mk('e1-plural', `One ${one}, ${n} ___`, many, [bad, one], many.endsWith('es') ? 'Words ending in s, x, sh or ch add -es: box, boxes.' : 'For more than one, most words just add -s.', `One ${one}, ${n} ${many}.`)
}

/* ---------------- Year 2 ---------------- */
const e2adj = (t: Tier): Question => {
  if (t === 1) return mk('e2-adj', 'Which word is an adjective (a describing word)?', pick(ADJS), [pick(NOUNS), pick(VERBS)], 'An adjective describes a noun: big, red, happy.')
  const n = pick(['dog', 'cat', 'frog', 'horse', 'bird']), a = pick(ADJS), v = pick(['ran', 'slept', 'jumped', 'sang'])
  if (t === 2) return mk('e2-adj', `The ___ ${n} ${v}.`, a, [pick(VERBS.filter((x) => x !== v)), pick(ADVS)], 'The gap is before a noun, so it needs a describing word.', `The ${a} ${n} ${v}.`)
  const a2 = pick(['muddy', 'cold', 'green'].filter((x) => x !== a))
  return mk('e2-adj', `A ${a} ${n} ${v} into the ${a2} pond.\nWhich word describes the ${n}?`, a, [a2, v], `Which word tells you what the ${n} is like?`, `A ${a} ${n} ${v} into the ${a2} pond.`)
}
const REG: [string, string][] = [['walk', 'walked'], ['jump', 'jumped'], ['play', 'played'], ['kick', 'kicked'], ['help', 'helped'], ['laugh', 'laughed'], ['call', 'called'], ['look', 'looked']]
const DOUBLE: [string, string][] = [['hop', 'hopped'], ['stop', 'stopped'], ['skip', 'skipped'], ['clap', 'clapped'], ['drop', 'dropped']]
const IRREG: [string, string, string][] = [['go', 'went', 'goed'], ['eat', 'ate', 'eated'], ['run', 'ran', 'runned'], ['see', 'saw', 'seed'], ['swim', 'swam', 'swimmed'], ['catch', 'caught', 'catched'], ['bring', 'brought', 'bringed'], ['write', 'wrote', 'writed']]
const OBJ: Record<string, string> = { walk: 'to school', jump: 'over the log', play: 'tag', kick: 'the ball', help: 'Dad', laugh: 'at the joke', call: 'Nan', look: 'at the stars', hop: 'to the gate', stop: 'at the corner', skip: 'down the path', clap: 'loudly', drop: 'my lunch', go: 'to the beach', eat: 'a pie', run: 'home', see: 'a whale', swim: 'in the sea', catch: 'a fish', bring: 'my hat', write: 'a story' }
const e2past = (t: Tier): Question => {
  if (t === 3) {
    const [v, past, bad] = pick(IRREG)
    return mk('e2-past', `Yesterday I ___ ${OBJ[v]}.`, past, [bad, v], `Some verbs change completely in the past: ${v} becomes ${past}.`, `Yesterday I ${past} ${OBJ[v]}.`)
  }
  const [v, past] = pick(t === 1 ? REG : DOUBLE)
  const wrong = t === 1 ? [v + 'ing', v] : [v + 'ed', v]
  return mk('e2-past', `Yesterday I ___ ${OBJ[v]}.`, past, wrong, t === 1 ? 'Yesterday means the past: add -ed.' : `Short words like ${v} double the last letter before -ed: ${past}.`, `Yesterday I ${past} ${OBJ[v]}.`)
}
const CONJ: [string, string, string, string][] = [
  // first part, joining word, second part, why
  ['I was hungry', 'so', 'I ate an apple', '"so" joins a reason to what happened next.'],
  ['It was raining', 'so', 'we stayed inside', '"so" joins a reason to what happened next.'],
  ['I like cats', 'but', 'I love dogs more', '"but" joins two ideas that are different.'],
  ['The sun was out', 'but', 'it was cold', '"but" joins two ideas that are different.'],
  ['We had pizza', 'and', 'we had ice cream', '"and" adds another idea.'],
  ['Sam can sing', 'and', 'he can dance', '"and" adds another idea.'],
  ['I wore my coat', 'because', 'it was cold', '"because" gives the reason.'],
  ['We ran inside', 'because', 'it started to rain', '"because" gives the reason.'],
  ['You can have juice', 'or', 'you can have milk', '"or" gives a choice.'],
]
const e2conj = (t: Tier): Question => {
  const pool = t === 1 ? CONJ.filter((c) => c[1] === 'and' || c[1] === 'but') : t === 2 ? CONJ.filter((c) => c[1] !== 'or') : CONJ
  const [a, j, b, why] = pick(pool)
  // wrong joins that clearly don't make sense here
  const wrong = { and: ['because', 'or'], but: ['so', 'because'], so: ['because', 'or'], because: ['so', 'or'], or: ['so', 'because'] }[j]!
  return mk('e2-conj', `${a} ___ ${b}.`, j, wrong, why, `${a} ${j} ${b}.`)
}
const KINDS: [string, string][] = [
  ['Shut the door.', 'Command'], ['Put on your hat.', 'Command'], ['Please sit down.', 'Command'], ['Pass me the ball.', 'Command'],
  ['Where is the cat?', 'Question'], ['Can we go now?', 'Question'], ['Who ate my pie?', 'Question'],
  ['The bus is late.', 'Statement'], ['I have two sisters.', 'Statement'], ['Frogs can jump.', 'Statement'],
  ['What a mess!', 'Exclamation'], ['How amazing!', 'Exclamation'], ['What a big dog!', 'Exclamation'],
]
const e2kinds = (t: Tier): Question => {
  const pool = t === 1 ? KINDS.filter(([, k]) => k !== 'Exclamation' && k !== 'Command') : t === 2 ? KINDS.filter(([, k]) => k !== 'Exclamation') : KINDS
  const [s, k] = pick(pool)
  const kinds = t === 1 ? ['Question', 'Statement', 'Command'] : ['Question', 'Statement', 'Command', 'Exclamation']
  return mk('e2-kinds', `${s}\nWhat kind of sentence is this?`, k, two(kinds, [k]), { Command: 'A command tells someone to do something.', Question: 'A question asks something and ends with ?', Statement: 'A statement tells a fact and ends with a full stop.', Exclamation: 'An exclamation shows strong feeling and ends with !' }[k]!)
}
const CONTR: [string, string, string, string][] = [
  ['do not', "don't", 'dont', "do'nt"], ['can not', "can't", 'cant', "ca'nt"], ['is not', "isn't", 'isnt', "is'nt"], ['I am', "I'm", 'Im', "Ia'm"],
  ['did not', "didn't", 'didnt', "did'nt"], ['it is', "it's", 'its', "i'ts"], ['we are', "we're", 'were', "w'ere"], ['you are', "you're", 'your', "yo'ure"],
  ['she is', "she's", 'shes', "s'hes"], ['will not', "won't", "willn't", 'wont'], ['could not', "couldn't", 'couldnt', "could'nt"],
]
const e2contr = (t: Tier): Question => {
  const pool = t === 1 ? CONTR.slice(0, 5) : t === 2 ? CONTR.slice(0, 9) : CONTR.slice(4)
  const [full, short, a, b] = pick(pool)
  return mk('e2-contr', `${full} = ___`, short, [a, b], `The apostrophe goes where letters were taken out: ${full} → ${short}.`, `${full} = ${short}`)
}
const AN: string[] = ['apple', 'egg', 'elephant', 'owl', 'umbrella', 'igloo', 'orange', 'ant', 'octopus', 'hour']
const A_: string[] = ['dog', 'ball', 'cake', 'horse', 'unicorn', 'uniform', 'house', 'tree', 'bike']
const e2an = (t: Tier): Question => {
  const useAn = Math.random() < 0.5
  const pool = useAn ? (t === 3 ? AN : AN.filter((w) => w !== 'hour')) : (t === 3 ? A_ : A_.filter((w) => !w.startsWith('uni')))
  const w = pick(pool), ans = useAn ? 'an' : 'a'
  return mk('e2-an', `I saw ___ ${w}.`, ans, [useAn ? 'a' : 'an', pick(['some', 'two'])], w === 'hour' ? '"hour" starts with a vowel sound (our), so it is "an hour".' : w.startsWith('uni') ? `"${w}" starts with a "you" sound, so it is "a ${w}".` : 'Use "an" before a vowel sound (a, e, i, o, u), and "a" before other sounds.', `I saw ${ans} ${w}.`)
}

/* ---------------- Year 3 ---------------- */
const e3pron = (t: Tier): Question => {
  const pool: [string, string, string[], string][] = t === 1
    ? [['Sam lost ___ hat.', 'his', ['him', 'he'], 'Sam'], ['Mia fed ___ dog.', 'her', ['she', 'hers'], 'Mia'], ['The kids ate ___ lunch.', 'their', ['them', 'they'], 'The kids']]
    : t === 2
      ? [['Dad called. ___ is coming home.', 'He', ['Him', 'His'], 'Dad'], ['Zara won. We cheered for ___.', 'her', ['she', 'hers'], 'Zara'], ['The dogs barked. ___ were hungry.', 'They', ['Them', 'Their'], 'The dogs']]
      : [['Leo and ___ went to the park.', 'I', ['me', 'my'], 'Leo and I'], ['Nan gave the book to Ben and ___.', 'me', ['I', 'my'], 'Ben and me'], ['___ and I are best friends.', 'She', ['Her', 'Hers'], 'she and I']]
  const [s, a, w, who] = pick(pool)
  return mk('e3-pron', s, a, w, t === 3 ? 'Take the other person out and check it still sounds right: "I went", "gave it to me".' : `The pronoun stands for ${who}.`, s.replace('___', a))
}
const e3adv = (t: Tier): Question => {
  const v = pick(['ran', 'walked', 'sang', 'whispered', 'shouted', 'crept'])
  const fit: Record<string, string[]> = { ran: ['quickly', 'happily'], walked: ['slowly', 'carefully'], sang: ['loudly', 'happily'], whispered: ['softly', 'quietly'], shouted: ['loudly'], crept: ['quietly', 'slowly', 'carefully'] }
  const a = pick(fit[v])
  if (t === 1) return mk('e3-adv', 'Which word is an adverb (tells how)?', pick(ADVS), [pick(ADJS), pick(NOUNS)], 'An adverb tells how something is done. Many end in -ly.')
  const base = a.replace(/ily$/, 'y').replace(/ly$/, '')
  if (t === 2) return mk('e3-adv', `The fox ${v} ___.`, a, [base, pick(ADJS.filter((x) => x !== base))], 'To say how it was done, use an adverb: add -ly.', `The fox ${v} ${a}.`)
  return mk('e3-adv', `Mia ${v} ${a} to the gate.\nWhich word tells how?`, a, [v, 'gate'], 'The adverb tells how Mia did it.', `Mia ${v} ${a} to the gate.`)
}
const OWN: [string, string][] = [['dog', 'bone'], ['cat', 'bowl'], ['girl', 'bike'], ['teacher', 'desk'], ['baby', 'toy'], ['boy', 'kite'], ['bird', 'nest']]
const e3poss = (t: Tier): Question => {
  if (t < 3) {
    const [o, thing] = pick(OWN)
    return mk('e3-poss', `the ${thing} of the ${o} = the ___ ${thing}`, `${o}'s`, [`${o}s`, `${o}s'`], `One owner: add 's. The ${thing} belongs to the ${o}, so: the ${o}'s ${thing}.`, `the ${o}'s ${thing}`)
  }
  const n = pick(NAMES), thing = pick(['hat', 'bag', 'scooter', 'lunch'])
  return mk('e3-poss', `This is ___ ${thing}.`, `${cap(n)}'s`, [`${cap(n)}s`, `${cap(n)}s'`], `It belongs to ${cap(n)}: add 's.`, `This is ${cap(n)}'s ${thing}.`)
}
const e3agree = (t: Tier): Question => {
  const pool: [string, string, string[]][] = t === 1
    ? [['The dogs ___ barking.', 'are', ['is', 'am']], ['The dog ___ barking.', 'is', ['are', 'am']], ['I ___ happy.', 'am', ['is', 'are']], ['We ___ late.', 'are', ['is', 'am']]]
    : t === 2
      ? [['The kids ___ at the park yesterday.', 'were', ['was', 'is']], ['My nan ___ at home yesterday.', 'was', ['were', 'are']], ['We ___ tired after the race.', 'were', ['was', 'is']], ['I ___ first in the line.', 'was', ['were', 'are']]]
      : [['My brother and I ___ going to the movies.', 'are', ['is', 'am']], ['Each of the birds ___ a nest.', 'has', ['have', 'having']], ['The box of toys ___ heavy.', 'is', ['are', 'were']], ['Sam and Leo ___ to school.', 'walk', ['walks', 'walking']]]
  const [s, a, w] = pick(pool)
  return mk('e3-agree', s, a, w, 'Match the verb to who is doing it: one (is, was, has) or more than one (are, were, have).', s.replace('___', a))
}
const LISTS: [string, string[]][] = [
  ['I ate', ['eggs', 'ham', 'toast']], ['We packed', ['hats', 'towels', 'snacks']], ['I saw', ['ducks', 'geese', 'swans']],
  ['Mum bought', ['milk', 'bread', 'apples']], ['We need', ['pens', 'glue', 'paper']], ['The flag is', ['red', 'blue', 'white']],
]
const e3comma = (t: Tier): Question => {
  const [start, items] = pick(LISTS)
  const four = t === 3
  const list = four ? [...items, pick(['jam', 'rope', 'owls', 'tape', 'cheese'])] : items
  const plain = `${start} ${list.slice(0, -1).join(' ')} and ${list.at(-1)}.`
  const fixed = `${start} ${list.slice(0, -1).join(', ')} and ${list.at(-1)}.`
  if (four) return mk('e3-comma', `${plain}\nHow many commas does it need?`, '2', ['1', '3'], 'Put a comma between each item in a list, but not before "and".', fixed)
  return mk('e3-comma', `${plain}\nWhich word needs a comma after it?`, list[0], [list[1], 'and'], 'Put a comma between items in a list, but not before "and".', fixed)
}

/* ---------------- Year 4 ---------------- */
const MANY: [string, string, string][] = [['girls', 'bags', 'girl'], ['dogs', 'bones', 'dog'], ['birds', 'nests', 'bird'], ['teachers', 'desks', 'teacher'], ['players', 'boots', 'player']]
const IRR_MANY: [string, string][] = [['children', 'toys'], ['men', 'hats'], ['women', 'bikes'], ['people', 'votes']]
const e4poss = (t: Tier): Question => {
  if (t === 3) {
    const [p, thing] = pick(IRR_MANY)
    return mk('e4-poss', `the ${thing} of the ${p} = the ___ ${thing}`, `${p}'s`, [`${p}s'`, `${p}s`], `"${p}" doesn't end in s, so just add 's: the ${p}'s ${thing}.`, `the ${p}'s ${thing}`)
  }
  const [p, thing, one] = pick(MANY)
  if (t === 1) return mk('e4-poss', `the ${thing} of the ${p} = the ___ ${thing}`, `${p}'`, [`${one}'s`, p], `More than one owner ending in s: add the apostrophe after the s: the ${p}' ${thing}.`, `the ${p}' ${thing}`)
  const many = Math.random() < 0.5
  return mk('e4-poss', `${many ? `All the ${p}` : `The ${one}`} had ${thing}. They were the ___ ${thing}.`, many ? `${p}'` : `${one}'s`, many ? [`${one}'s`, p] : [`${p}'`, p], many ? 'Many owners: apostrophe after the s.' : 'One owner: add \'s.', `They were the ${many ? `${p}'` : `${one}'s`} ${thing}.`)
}
const SPEECH: [string, string, string][] = [['Come here', 'said Mum', ','], ['Watch out', 'yelled Leo', '!'], ['Can I play', 'asked Ava', '?'], ['I am hungry', 'said Ben', ','], ['Where is my bag', 'asked Noah', '?'], ['We won', 'shouted Zara', '!']]
const e4speech = (t: Tier): Question => {
  const [said, who, m] = pick(t === 1 ? SPEECH.filter((x) => x[2] !== ',') : SPEECH)
  const right = `${m}"`, wrong = [`"${m}`, m === ',' ? '."' : ',"']
  return mk('e4-speech', `"${said}___ ${who}.`, right, wrong, m === ',' ? 'The comma goes inside the speech marks, before the closing ".' : 'The ? or ! goes inside the speech marks.', `"${said}${m}" ${who}.`)
}
const e4prep = (t: Tier): Question => {
  if (t === 1) return mk('e4-prep', 'Which word is a preposition (tells where)?', pick(PREPS), [pick(ADVS), pick(NOUNS)], 'A preposition tells where something is: under, behind, between.')
  const [s, a, w]: [string, string, string[]] = pick([
    ['The cat hid ___ the bed.', 'under', ['quickly', 'happy']], ['We walked ___ the bridge.', 'across', ['slowly', 'green']], ['The ball is ___ the two boxes.', 'between', ['bigger', 'carefully']],
    ['The bird flew ___ the clouds.', 'above', ['softly', 'flew']], ['I sat ___ my friend.', 'beside', ['happy', 'gently']], ['The train went ___ the tunnel.', 'through', ['fast', 'loud']],
  ] as [string, string, string[]][])
  if (t === 2) return mk('e4-prep', s, a, w, 'The gap tells where: you need a preposition.', s.replace('___', a))
  const full = s.replace('___', a)
  return mk('e4-prep', `${full}\nWhich word tells where?`, a, two(full.replace('.', '').split(' ').filter((x) => x !== a && x.length > 2 && x.toLowerCase() !== 'the')), 'The preposition tells where.', full)
}
const FRONT: [string, string][] = [['After lunch', 'we played outside'], ['At the beach', 'we built a sandcastle'], ['Early in the morning', 'the birds sang'], ['Without a sound', 'the cat crept in'], ['Last week', 'we went camping'], ['Under the bridge', 'a troll was waiting']]
const e4front = (t: Tier): Question => {
  const [f, rest] = pick(FRONT)
  const last = f.split(' ').at(-1)!, after = rest.split(' ')[0], end = rest.split(' ').at(-1)!
  if (t === 1) return mk('e4-front', `${f}___ ${rest}.`, ',', ['.', '!'], 'A comma goes after a fronted adverbial (words at the start that say when, where or how).', `${f}, ${rest}.`)
  return mk('e4-front', `${f} ${rest}.\nWhich word needs a comma after it?`, last, [after, end], `"${f}" says when, where or how, and comes first, so it is followed by a comma.`, `${f}, ${rest}.`)
}
const e4tense = (t: Tier): Question => {
  const [base, past, ing]: [string, string, string] = pick([['go', 'went', 'going'], ['swim', 'swam', 'swimming'], ['eat', 'ate', 'eating'], ['ride', 'rode', 'riding'], ['play', 'played', 'playing']] as [string, string, string][])
  const it = { go: 'to the shops', swim: 'at the pool', eat: 'pancakes', ride: 'my bike', play: 'cricket' }[base]!
  const when = t === 1 ? 'past' : t === 2 ? pick(['past', 'future']) : pick(['past', 'future', 'now'])
  const [w, a] = when === 'past' ? ['Last Sunday I', past] : when === 'future' ? ['Tomorrow I will', base] : ['Right now I am', ing]
  const wrong = [past, base, ing].filter((x) => x !== a)
  return mk('e4-tense', `${w} ___ ${it}.`, a, wrong, when === 'past' ? '"Last Sunday" is the past.' : when === 'future' ? '"Tomorrow I will" is the future: will + the verb.' : '"Right now I am" is happening now: am + -ing.', `${w} ${a} ${it}.`)
}
const HOMO: [string, string, string[], string][] = [
  ['___ going to win.', "They're", ['Their', 'There'], '"They\'re" means "they are".'], ['Put it over ___.', 'there', ['their', "they're"], '"there" is a place.'], ['The kids lost ___ ball.', 'their', ['there', "they're"], '"their" means it belongs to them.'],
  ['___ my best friend.', "You're", ['Your', 'Yore'], '"You\'re" means "you are".'], ['Is this ___ hat?', 'your', ["you're", 'yore'], '"your" means it belongs to you.'],
  ['I have ___ dogs.', 'two', ['to', 'too'], '"two" is the number 2.'], ['Can I come ___?', 'too', ['to', 'two'], '"too" means "as well" or "very".'], ['We walked ___ school.', 'to', ['too', 'two'], '"to" shows where you are going.'],
  ['The dog wagged ___ tail.', 'its', ["it's", "its'"], '"its" means belonging to it (no apostrophe).'], ['___ raining again.', "It's", ['Its', "Its'"], '"It\'s" means "it is".'],
]
const e4homo = (t: Tier): Question => {
  const pool = t === 1 ? HOMO.slice(5, 8) : t === 2 ? HOMO.slice(0, 8) : HOMO
  const [s, a, w, why] = pick(pool)
  return mk('e4-homo', s, a, w, why, s.replace('___', a))
}

/* ---------------- Year 5 ---------------- */
/** sentence with a gap, the joining word, two that don't make sense there, why */
const SUBCONJ: [string, string, string[], string][] = [
  ['Wait here ___ the bell rings.', 'until', ['although', 'whereas'], '"until" means up to the time that something happens.'],
  ["We can't go out ___ the rain stops.", 'until', ['although', 'whereas'], '"until" means up to the time that something happens.'],
  ['Dad cooked dinner ___ we set the table.', 'while', ['unless', 'whereas'], '"while" means at the same time.'],
  ['Brush your teeth ___ you go to bed.', 'before', ['although', 'whereas'], '"before" tells you which comes first.'],
  ['The dog barked ___ the postie came.', 'when', ['although', 'unless'], '"when" tells you the time it happened.'],
  ['We will be late ___ we hurry.', 'unless', ['because', 'so that'], '"unless" means "if not": we\'ll be late if we don\'t hurry.'],
  ["I won't swim ___ the water is warm.", 'unless', ['whereas', 'so'], '"unless" means "if not": no swim if the water isn\'t warm.'],
  ['I went outside ___ it was raining.', 'although', ['unless', 'whereas'], '"although" joins two ideas that seem to clash.'],
  ['She kept running ___ she was tired.', 'although', ['unless', 'so that'], '"although" joins two ideas that seem to clash.'],
  ['Mia likes tea, ___ Leo likes juice.', 'whereas', ['unless', 'until'], '"whereas" shows how two things are different.'],
  ['We stayed inside ___ it was so cold.', 'since', ['unless', 'whereas'], '"since" can mean "because".'],
]
const SUBCL: [string, string, string[]][] = [
  ['Although it was cold, we swam.', 'Although', ['cold', 'swam']],
  ['When the bell rang, we ran out.', 'When', ['bell', 'ran']],
  ['We stayed in because it rained.', 'because', ['stayed', 'rained']],
  ['If you hurry, you can come too.', 'If', ['hurry', 'come']],
  ['I read a book while I waited.', 'while', ['read', 'waited']],
  ['Unless it rains, we will play.', 'Unless', ['rains', 'play']],
]
const e5subconj = (t: Tier): Question => {
  if (t === 3) {
    const [s, a, w] = pick(SUBCL)
    return mk('e5-subconj', `${s}\nWhich word starts the subordinate clause?`, a, w, 'The subordinate clause can\'t stand on its own. It starts with a joining word like when, if, because or although.')
  }
  const pool = t === 1 ? SUBCONJ.filter((c) => ['until', 'while', 'before', 'when'].includes(c[1])) : SUBCONJ
  const [s, a, w, why] = pick(pool)
  return mk('e5-subconj', s, a, w, why, s.replace('___', a))
}
const MODAL_GAP: [string, string, string[]][] = [
  ['It is the law. You ___ wear a seatbelt.', 'must', ['might', 'may']],
  ['Stop! You ___ not cross on a red light.', 'must', ['might', 'could']],
  ['Take a coat. It ___ rain later.', 'might', ['must', 'shall']],
  ["I'm not sure. I ___ come to the party.", 'might', ['must', 'shall']],
  ['Ask Mum. She ___ say yes.', 'might', ['must', 'shall']],
]
const MODAL_SURE: [string[], string, string][] = [
  [['must', 'might', 'could'], 'must', 'most'], [['will', 'may', 'might'], 'will', 'most'], [['must', 'should', 'may'], 'must', 'most'],
  [['might', 'will', 'must'], 'might', 'least'], [['could', 'must', 'will'], 'could', 'least'], [['may', 'should', 'must'], 'may', 'least'],
]
const MODAL_LEVEL: [string, string, string][] = [
  ['You must wear a helmet.', 'must', 'high'], ['We will win the game.', 'will', 'high'], ['You should eat your greens.', 'should', 'medium'],
  ['It would be nice to go.', 'would', 'medium'], ['It might snow tonight.', 'might', 'low'], ['You could try the red one.', 'could', 'low'], ['We may be a bit late.', 'may', 'low'],
]
const MODALS = ['must', 'will', 'shall', 'should', 'would', 'might', 'could', 'may', 'can']
const e5modal = (t: Tier): Question => {
  if (t === 1) {
    const [s, a, w] = pick(MODAL_GAP)
    return mk('e5-modal', s, a, w, a === 'must' ? '"must" means there is no choice.' : '"might" means it is possible, but not certain.', s.replace('___', a))
  }
  if (t === 2) {
    const [ws, a, k] = pick(MODAL_SURE)
    return mk('e5-modal', `Which word sounds the ${k} sure?`, a, ws.filter((x) => x !== a), 'must and will are very sure (high). should and would are in the middle. might, could and may are not very sure (low).')
  }
  const [s, w, lvl] = pick(MODAL_LEVEL)
  return mk('e5-modal', `${s}\nHow strong is "${w}": high, medium or low?`, lvl, ['high', 'medium', 'low'].filter((x) => x !== lvl), 'High: must, will. Medium: should, would. Low: might, could, may.')
}
/** tier, sentence, answer, two wrong */
const COMPARE: [Tier, string, string, string[]][] = [
  [1, 'Leo is ___ than his little brother.', 'taller', ['tallest', 'more tall']],
  [1, 'A cheetah is ___ than a horse.', 'faster', ['fastest', 'more fast']],
  [1, 'Of all the puppies, Max is the ___.', 'smallest', ['smaller', 'most small']],
  [1, 'Mia is the ___ girl in her class.', 'tallest', ['taller', 'most tall']],
  [1, 'Which is ___: a mouse or a horse?', 'heavier', ['heaviest', 'more heavy']],
  [2, 'This is the ___ pie I have ever had.', 'best', ['goodest', 'better']],
  [2, 'My cold is ___ today than yesterday.', 'worse', ['worst', 'badder']],
  [2, 'That was the ___ film ever!', 'worst', ['baddest', 'worse']],
  [2, 'A phone is ___ than a brick.', 'more useful', ['usefuller', 'most useful']],
  [2, 'Your drawing is ___ than mine.', 'better', ['gooder', 'best']],
  [3, 'I have ___ marbles than you.', 'fewer', ['less', 'lesser']],
  [3, 'There is ___ milk than yesterday.', 'less', ['fewer', 'lesser']],
  [3, 'Of the two twins, Ava is the ___.', 'older', ['oldest', 'more old']],
  [3, 'There were ___ people than last year.', 'fewer', ['less', 'lesser']],
  [3, 'Which of the two bags is ___?', 'lighter', ['lightest', 'more light']],
]
const e5compare = (t: Tier): Question => {
  const [, s, a, w] = pick(COMPARE.filter((c) => c[0] === t))
  const hint = a === 'fewer' ? 'Use "fewer" for things you can count (marbles) and "less" for things you can\'t (milk).'
    : a === 'less' ? 'Use "less" for things you can\'t count, like milk or water.'
      : ['best', 'worse', 'worst', 'better'].includes(a) ? 'good, better, best. bad, worse, worst.'
        : a.startsWith('more') ? 'Long words use "more" and "most" instead of -er and -est.'
          : a === 'older' || a === 'lighter' ? 'Comparing two? Use -er. Three or more? Use -est.'
            : a.endsWith('est') ? 'Comparing three or more? Use -est: the tallest.' : 'Comparing two things? Use -er and "than": taller than.'
  return mk('e5-compare', s, a, w, hint, s.replace('___', a))
}
/** tier, sentence, answer, two wrong */
const PERFECT: [Tier, string, string, string[]][] = [
  [1, 'She has ___ all her lunch.', 'eaten', ['ate', 'eated']],
  [1, 'I have ___ that film twice.', 'seen', ['saw', 'seed']],
  [1, 'They have ___ home already.', 'gone', ['went', 'goed']],
  [1, 'Have you ___ your homework?', 'done', ['did', 'doed']],
  [1, 'Who has ___ my pencil?', 'taken', ['took', 'taked']],
  [2, 'He has ___ a letter to Nan.', 'written', ['wrote', 'writed']],
  [2, 'She has ___ the ball over the fence.', 'thrown', ['threw', 'throwed']],
  [2, 'We have ___ in the sea today.', 'swum', ['swam', 'swimmed']],
  [2, 'The kids have ___ their lunches.', 'brought', ['brang', 'bringed']],
  [2, 'The bell had ___ before we got there.', 'rung', ['rang', 'ringed']],
  [2, 'Our team has ___ the cup!', 'won', ['winned', 'wins']],
  [3, 'Yesterday I ___ a whale.', 'saw', ['seen', 'seed']],
  [3, 'Last week we ___ to Perth.', 'went', ['gone', 'goed']],
  [3, 'She ___ her dinner an hour ago.', 'ate', ['eaten', 'eated']],
  [3, 'The vase was ___ into pieces.', 'broken', ['broke', 'breaked']],
  [3, 'I ___ my homework last night.', 'did', ['done', 'doed']],
]
const e5perfect = (t: Tier): Question => {
  const [, s, a, w] = pick(PERFECT.filter((c) => c[0] === t))
  const hint = /\b(has|have|had|was)\b[^_]*___/i.test(s) ? `After has, have, had or was, use the special past form: ${a}.` : `It happened at a set time in the past, with no "has" or "have", so use "${a}".`
  return mk('e5-perfect', s, a, w, hint, s.replace('___', a))
}
const OPENERS: [string, string][] = [
  ['When the bell rang', 'we ran outside'], ['If it rains', 'we will stay in'], ['Although she was tired', 'Ava kept going'],
  ['Because the bus was late', 'we missed it'], ['While Dad cooked', 'we set the table'], ['Before you leave', 'turn off the light'], ['As soon as we arrived', 'it began to rain'],
]
const NAMED: [string, string][] = [
  ["Yes I'd love to come.", 'Yes'], ["No we can't stay.", 'No'], ['Mia can you pass the salt?', 'Mia'], ['Ben look at this!', 'Ben'], ['Well that was a surprise.', 'Well'], ['Come here Max.', 'here'],
]
const e5comma = (t: Tier): Question => {
  if (t === 3) {
    const [s, a] = pick(NAMED)
    const others = s.replace(/[.?!]/g, '').split(' ').filter((x) => x !== a && x.length > 1)
    const fixed = s.replace(new RegExp(`\\b${a}\\b`), `${a},`)
    return mk('e5-comma', `${s}\nWhich word needs a comma after it?`, a, two(others), a === 'here' ? 'Put a comma before the name of someone you are talking to.' : ['Yes', 'No', 'Well'].includes(a) ? 'Put a comma after yes, no or well at the start.' : 'Put a comma after the name of someone you are talking to.', fixed)
  }
  const [f, rest] = pick(OPENERS)
  const last = f.split(' ').at(-1)!, after = rest.split(' ')[0], end = rest.split(' ').at(-1)!
  if (t === 1) return mk('e5-comma', `${f}___ ${rest}.`, ',', ['.', '!'], 'When a sentence starts with the subordinate clause, put a comma after it.', `${f}, ${rest}.`)
  return mk('e5-comma', `${f} ${rest}.\nWhich word needs a comma after it?`, last, [after, end], `"${f}" can't stand on its own and comes first, so a comma follows it.`, `${f}, ${rest}.`)
}
/** tier, sentence, answer, two wrong, why */
const MIXUP: [Tier, string, string, string[], string][] = [
  [1, 'My dog is bigger ___ yours.', 'than', ['then', 'that'], '"than" compares. "then" means next.'],
  [1, 'We had lunch, ___ we went swimming.', 'then', ['than', 'that'], '"then" means next. "than" compares.'],
  [1, '___ did you put my hat?', 'Where', ['Were', 'Wear'], '"where" asks about a place.'],
  [1, 'We ___ late for school.', 'were', ['where', 'wear'], '"were" is the past of "are".'],
  [2, '___ bag is this?', 'Whose', ["Who's", 'Whos'], '"whose" asks who owns it. "who\'s" means "who is".'],
  [2, '___ coming to the party?', "Who's", ['Whose', 'Whos'], '"who\'s" means "who is".'],
  [2, 'Please be ___ in the library.', 'quiet', ['quite', 'quit'], '"quiet" means not noisy. "quite" means "fairly".'],
  [2, 'The film was ___ good.', 'quite', ['quiet', 'quit'], '"quite" means "fairly". "quiet" means not noisy.'],
  [2, "Don't ___ your ticket.", 'lose', ['loose', 'loss'], '"lose" is the opposite of find. "loose" is the opposite of tight.'],
  [2, 'My tooth is ___ and wobbly.', 'loose', ['lose', 'loss'], '"loose" is the opposite of tight.'],
  [3, 'I should ___ brought a coat.', 'have', ['of', 'off'], '"should have" can sound like "should of", but it is always "have".'],
  [3, 'We could ___ won that game!', 'have', ['of', 'off'], '"could have" can sound like "could of", but it is always "have".'],
  [3, 'You must ___ been tired.', 'have', ['of', 'off'], '"must have" can sound like "must of", but it is always "have".'],
  [3, '___ going to be late!', "We're", ['Were', 'Where'], '"we\'re" means "we are".'],
  [3, 'This box is heavier ___ that one.', 'than', ['then', 'that'], '"than" compares two things.'],
]
const e5confused = (t: Tier): Question => {
  const [, s, a, w, why] = pick(MIXUP.filter((m) => m[0] === t))
  return mk('e5-confused', s, a, w, why, s.replace('___', a))
}
/** tier, sentence with one proper noun not capitalised, that word, hint */
const PROPER: [Tier, string, string, string][] = [
  [1, 'We learn french on Fridays.', 'french', 'Languages start with a capital: French.'],
  [1, 'My uncle speaks japanese.', 'japanese', 'Languages start with a capital: Japanese.'],
  [1, 'Our neighbour is greek.', 'greek', 'Where people are from starts with a capital: Greek.'],
  [1, 'Mars is closer to us than jupiter.', 'jupiter', 'Planets are names, so they start with a capital.'],
  [1, 'Dr smith checked my ears.', 'smith', 'People\'s names start with a capital, after a title like Dr too.'],
  [2, 'We march on anzac Day.', 'anzac', 'Special days start with a capital: Anzac Day.'],
  [2, 'We had a picnic on australia Day.', 'australia', 'Special days start with a capital: Australia Day.'],
  [2, 'Have you ever climbed uluru?', 'uluru', 'Names of places and landmarks start with a capital.'],
  [2, 'The murray River is very long.', 'murray', 'Every word in a place name gets a capital: Murray River.'],
  [3, "Our class read Charlotte's web.", 'web', 'The main words of a book title start with capitals.'],
  [3, 'We went to see the Sydney opera House.', 'opera', 'Every main word in a name gets a capital: Sydney Opera House.'],
  [3, 'We swam in the Indian ocean.', 'ocean', 'Every word in a place name gets a capital: Indian Ocean.'],
  [3, 'Mum works at Sunny Hill hospital.', 'hospital', 'Every word in a name gets a capital: Sunny Hill Hospital.'],
]
const e5caps = (t: Tier): Question => {
  const [, s, target, hint] = pick(PROPER.filter((p) => p[0] === t))
  const others = s.replace(/[.?!]/g, '').split(' ').filter((w, i) => i > 0 && w !== target && w.length > 1 && w === w.toLowerCase() && w !== 'the')
  return mk('e5-caps', `${s}\nWhich word needs a capital?`, target, two(others), hint, s.replace(new RegExp(`\\b${target}\\b`), cap(target)))
}

/* ---------------- Year 6 ---------------- */
const BY: [string, string, string, string, string][] = [
  ['The window was smashed by a ball.', 'What smashed the window?', 'a ball', 'the window', 'a bird'],
  ['The song was sung by the choir.', 'Who sang the song?', 'the choir', 'the song', 'the band'],
  ['The fish was caught by Nan.', 'Who caught the fish?', 'Nan', 'the fish', 'Pop'],
  ['The mouse was chased by the cat.', 'Who did the chasing?', 'the cat', 'the mouse', 'the dog'],
  ['The cup was won by our team.', 'Who won the cup?', 'our team', 'the cup', 'no one'],
  ['The cake was eaten by the dog.', 'Who ate the cake?', 'the dog', 'the cake', 'Dad'],
]
const ACTIVE = ['The dog ate the cake.', 'Nan caught a big fish.', 'Our team won the cup.', 'The cat chased the mouse.', 'A ball smashed the window.']
const BE: [string, string, string[]][] = [
  ['The ball ___ kicked by Sam.', 'was', ['were', 'did']], ['The cakes ___ eaten by the kids.', 'were', ['was', 'did']],
  ['The letters ___ written by hand.', 'were', ['was', 'did']], ['The road ___ closed by police.', 'was', ['were', 'did']],
  ['The kids ___ told to wait outside.', 'were', ['was', 'did']], ['The bridge ___ built in 1932.', 'was', ['were', 'did']],
]
const e6voice = (t: Tier): Question => {
  if (t === 1) {
    const [s, q, a, w1, w2] = pick(BY)
    return mk('e6-voice', `${s}\n${q}`, a, [w1, w2], 'In a passive sentence, the one doing it comes after "by".', s)
  }
  if (t === 2) {
    const passive = Math.random() < 0.5, s = passive ? pick(BY)[0] : pick(ACTIVE), a = passive ? 'passive' : 'active'
    return mk('e6-voice', `${s}\nIs it active or passive?`, a, [passive ? 'active' : 'passive', 'a command'], passive ? 'The thing it happened to comes first, then "was ... by": passive.' : 'The one doing it comes first: active.', s)
  }
  const [s, a, w] = pick(BE)
  return mk('e6-voice', s, a, w, 'Passive sentences use was (one) or were (more than one) with the verb.', s.replace('___', a))
}
const REL: [Tier, string, string, string[]][] = [
  [1, 'The girl ___ won the race is my cousin.', 'who', ['which', 'whose']],
  [1, 'The book ___ I borrowed was great.', 'which', ['who', 'whose']],
  [1, 'Our teacher, ___ is from Perth, loves art.', 'who', ['which', 'whose']],
  [1, 'The bike, ___ was red, was stolen.', 'which', ['who', 'where']],
  [2, 'This is the park ___ we play soccer.', 'where', ['who', 'whose']],
  [2, 'That is the shop ___ I got my shoes.', 'where', ['who', 'whose']],
  [2, 'The boy ___ dog barks lives next door.', 'whose', ['who', 'which']],
  [2, 'The man ___ car broke down called us.', 'whose', ['who', 'which']],
  [2, 'The girl ___ hat blew away is upset.', 'whose', ['who', 'which']],
]
const RELFIND: [string, string, string[]][] = [
  ['The boy who lives next door is ten.', 'who', ['boy', 'lives']], ['The cake, which was huge, was gone.', 'which', ['cake', 'huge']],
  ['That is the beach where we swam.', 'where', ['beach', 'swam']], ['The girl whose bag was lost cried.', 'whose', ['girl', 'lost']],
]
const e6relative = (t: Tier): Question => {
  if (t === 3) {
    const [s, a, w] = pick(RELFIND)
    return mk('e6-relative', `${s}\nWhich word starts the relative clause?`, a, w, 'A relative clause adds information about a noun. It starts with who, which, whose, where or that.')
  }
  const [, s, a, w] = pick(REL.filter((r) => r[0] === t || (t === 2 && r[0] === 1 && Math.random() < 0.3)))
  const why = { who: '"who" is for people.', which: '"which" is for things and animals.', where: '"where" is for places.', whose: '"whose" shows who something belongs to.' }[a]!
  return mk('e6-relative', s, a, w, why, s.replace('___', a))
}
const SAME: [string, string, string[]][] = [
  ['We went to the beach and ___ a sandcastle.', 'built', ['build', 'building']],
  ['She walks to school and ___ the bus home.', 'catches', ['caught', 'catching']],
  ['He opened the door and ___ inside.', 'looked', ['looks', 'looking']],
  ['When I got home, I ___ a snack.', 'made', ['make', 'makes']],
  ['Tomorrow we will pack and ___ early.', 'leave', ['left', 'leaving']],
  ['The dog barks whenever someone ___.', 'knocks', ['knocked', 'knocking']],
  ['Last night it rained and the wind ___.', 'howled', ['howls', 'will howl']],
  ['I eat breakfast, then I ___ my teeth.', 'brush', ['brushed', 'brushing']],
]
const SHIFT: [string, string, string[], string][] = [
  ['We ran to the park and play on the swings.', 'play', ['ran', 'park'], 'We ran to the park and played on the swings.'],
  ['Yesterday she opened the box and finds a pup.', 'finds', ['opened', 'box'], 'Yesterday she opened the box and found a pup.'],
  ['Last week we visit Nan and ate her cake.', 'visit', ['ate', 'Nan'], 'Last week we visited Nan and ate her cake.'],
  ['Every morning I wake up and brushed my teeth.', 'brushed', ['wake', 'morning'], 'Every morning I wake up and brush my teeth.'],
  ['Yesterday Leo kicks the ball and scored.', 'kicks', ['scored', 'ball'], 'Yesterday Leo kicked the ball and scored.'],
]
const e6tense = (t: Tier): Question => {
  if (t === 3) {
    const [s, a, w, fixed] = pick(SHIFT)
    return mk('e6-tense', `${s}\nWhich verb is in the wrong tense?`, a, w, 'Keep the verbs in the same tense. Words like "yesterday" and "every morning" tell you which.', fixed)
  }
  const pool = t === 1 ? SAME.slice(0, 4) : SAME
  const [s, a, w] = pick(pool)
  return mk('e6-tense', s, a, w, 'Keep the tense the same as the other verbs in the sentence.', s.replace('___', a))
}
/** tier, first sentence, linking word, rest of the second sentence, two wrong, why */
const LINK: [Tier, string, string, string, string[], string][] = [
  [1, 'First, mix the flour and eggs.', 'Next', 'pour it into a tin.', ['However', 'For example'], '"Next" tells you what comes after.'],
  [1, 'We drove for hours and hours.', 'Finally', 'we reached the beach.', ['However', 'For example'], '"Finally" tells you it is at the end.'],
  [1, 'Mum cooked dinner.', 'Meanwhile', 'Dad set the table.', ['Therefore', 'For example'], '"Meanwhile" means at the same time.'],
  [1, 'Put on your shoes.', 'Then', 'grab your bag.', ['However', 'For example'], '"Then" tells you what comes after.'],
  [2, 'It was raining heavily.', 'However', 'the match went ahead.', ['Therefore', 'For example'], '"However" shows a contrast: rain, but the match still went ahead.'],
  [2, 'The shop was closed.', 'Therefore', 'we went home.', ['However', 'For example'], '"Therefore" means "so": it shows a result.'],
  [2, 'Many animals live in the bush.', 'For example', 'koalas and wombats do.', ['However', 'Therefore'], '"For example" gives an example.'],
  [2, 'The test was hard.', 'However', 'I still passed.', ['Therefore', 'For example'], '"However" shows a contrast.'],
  [3, 'I studied hard all week.', 'As a result', 'I passed the test.', ['However', 'Instead'], '"As a result" shows what happened because of it.'],
  [3, "We didn't go to the beach.", 'Instead', 'we went to the pool.', ['For example', 'Firstly'], '"Instead" means in place of something else.'],
  [3, 'Exercise keeps you fit.', 'Furthermore', 'it helps you sleep.', ['However', 'Instead'], '"Furthermore" adds another point.'],
  [3, 'Cats sleep most of the day.', 'In contrast', 'dogs need lots of exercise.', ['Therefore', 'For example'], '"In contrast" shows how two things are different.'],
  [3, 'The team trained every day.', 'As a result', 'they won the cup.', ['However', 'Meanwhile'], '"As a result" shows what happened because of it.'],
]
const e6link = (t: Tier): Question => {
  const [, a, j, b, w, why] = pick(LINK.filter((l) => l[0] === t))
  return mk('e6-link', `${a}\n___, ${b}`, j, w, why, `${a} ${j}, ${b}`)
}
const COLON: [string, string][] = [
  ['Bring three things', 'a hat, food and water.'], ['I have two pets', 'a cat and a dog.'], ['We grow three herbs', 'mint, basil and sage.'],
  ['The sign has two colours', 'red and white.'], ['You need two things', 'paper and glue.'],
]
const SEMI: [string, string][] = [
  ['It was late', 'we went home.'], ['Mia loves maths', 'Leo loves art.'], ['The sun set', 'the stars came out.'],
  ['I was tired', 'I went to bed early.'], ['The rain stopped', 'we went outside.'],
]
const e6colon = (t: Tier): Question => {
  if (t === 1 || (t === 3 && Math.random() < 0.5)) {
    const [a, b] = pick(COLON)
    if (t === 3) {
      const last = a.split(' ').at(-1)!, first = b.split(' ').find((x) => x.length > 2)!.replace(/[,.]/g, '')
      return mk('e6-colon', `${a} ${b}\nWhich word needs a colon after it?`, last, [first, a.split(' ')[0]], 'A colon goes after a full sentence, just before the list it introduces.', `${a}: ${b}`)
    }
    return mk('e6-colon', `${a}___ ${b}`, ':', [';', '?'], 'A colon introduces a list.', `${a}: ${b}`)
  }
  const [a, b] = pick(SEMI)
  return mk('e6-colon', `${a}___ ${b}`, ';', [',', '?'], 'Two sentences that go together can be joined with a semicolon. A comma alone is not strong enough.', `${a}; ${b}`)
}
/** tier, sentence, answer, two wrong, why */
const APOS: [Tier, string, string, string[], string][] = [
  [1, 'I bought three ___ at the shop.', 'apples', ["apple's", "apples'"], 'Just more than one, not owning anything: no apostrophe.'],
  [1, 'The ___ are ripe.', 'bananas', ["banana's", "bananas'"], 'Just more than one, not owning anything: no apostrophe.'],
  [1, '___ been raining all day.', "It's", ['Its', "Its'"], '"It\'s" means "it has" or "it is".'],
  [1, 'The cat licked ___ paw.', 'its', ["it's", "its'"], '"its" means belonging to it. No apostrophe.'],
  [2, 'All the ___ bags were wet.', "girls'", ["girl's", 'girls'], 'Many owners ending in s: the apostrophe goes after the s.'],
  [2, 'Both ___ tails were wagging.', "dogs'", ["dog's", 'dogs'], 'Two dogs own the tails: apostrophe after the s.'],
  [2, 'The ___ hats were on the bench.', "children's", ["childrens'", 'childrens'], '"children" has no s, so add \'s.'],
  [2, "My ___ bike has a flat tyre.", "sister's", ["sisters'", 'sisters'], 'One sister owns it: \'s.'],
  [3, 'The ___ shoes were by the door.', "men's", ["mens'", 'mens'], '"men" has no s, so add \'s.'],
  [3, 'Two ___ ago we went camping.', 'weeks', ["week's", "weeks'"], 'Just more than one week, not owning anything: no apostrophe.'],
  [3, 'The ___ nests were high up.', "birds'", ["bird's", 'birds'], 'Many birds, so the apostrophe goes after the s.'],
  [3, '___ been a long day.', "It's", ['Its', "Its'"], '"It\'s" here means "it has".'],
]
const e6apos = (t: Tier): Question => {
  const [, s, a, w, why] = pick(APOS.filter((x) => x[0] === t))
  return mk('e6-apos', s, a, w, why, s.replace('___', a))
}

/* ---------------- the skills ---------------- */
const sk = (id: string, year: YearLevel, strand: 'grammar' | 'punctuation', title: string, blurb: string, teach: string[], q: (t: Tier) => Question, extra: Partial<Skill> = {}): Skill =>
  ({ id, year, strand, title, blurb, teach, q, ...extra })

const GRAMMAR_ONLY: Skill[] = [
  sk('e1-caps', 1, 'punctuation', 'Capital letters', 'Names, places, days, months and "I"', ['Every sentence starts with a capital letter.', 'Names of people and places start with a capital: Sam, Perth.', 'Days and months do too: Monday, July.', 'And always write "I" as a capital.'], e1caps),
  sk('e1-end', 1, 'punctuation', 'Ending a sentence', 'Full stop, question mark or exclamation mark', ['A telling sentence ends with a full stop.', 'A question ends with a question mark: Can you help me?', 'A shout or strong feeling ends with an exclamation mark: Watch out!'], e1end),
  sk('e1-nouns', 1, 'grammar', 'Nouns', 'Words that name things', ['A noun names a person, place, animal or thing: girl, school, dog, ball.', 'Test it: can you put "the" or "a" in front of it?'], e1nouns, { classify: () => eat('e1-nouns', 'Eat the NOUNS (naming words)', NOUNS, [...VERBS, ...ADJS]) }),
  sk('e1-verbs', 1, 'grammar', 'Verbs', 'Doing words', ['A verb is a doing word: run, jump, eat, sing.', 'Every sentence needs a verb: The dog ran.'], e1verbs, { classify: () => eat('e1-verbs', 'Eat the VERBS (doing words)', VERBS, [...NOUNS, ...ADJS]) }),
  sk('e1-plural', 1, 'grammar', 'More than one', 'Adding -s or -es', ['For more than one, most words add -s: cat, cats.', 'Words ending in s, x, sh or ch add -es: box, boxes. dish, dishes.'], e1plural, { classify: () => eat('e1-plural', 'Eat words that mean MORE THAN ONE', PLURAL.map((p) => p[1]), PLURAL.map((p) => p[0])) }),
  sk('e2-adj', 2, 'grammar', 'Adjectives', 'Describing words', ['An adjective describes a noun: a big dog, a red ball.', 'It tells you what something is like: its size, colour or feel.'], e2adj, { classify: () => eat('e2-adj', 'Eat the ADJECTIVES (describing words)', ADJS, [...NOUNS, ...VERBS]) }),
  sk('e2-past', 2, 'grammar', 'Past tense', 'Things that already happened', ['For the past, most verbs add -ed: walk, walked.', 'Short words double the last letter: hop, hopped.', 'Some change completely: go, went. eat, ate.'], e2past, { classify: () => eat('e2-past', 'Eat the PAST TENSE verbs', [...REG.map((r) => r[1]), ...DOUBLE.map((r) => r[1]), ...IRREG.map((r) => r[1])], [...REG.map((r) => r[0]), ...IRREG.map((r) => r[0]), ...REG.map((r) => r[0] + 'ing')]) }),
  sk('e2-conj', 2, 'grammar', 'Joining words', 'and, but, so, because, or', ['Joining words link two ideas into one sentence.', '"and" adds, "but" shows a difference, "so" tells what happened next.', '"because" gives a reason, "or" gives a choice.'], e2conj),
  sk('e2-kinds', 2, 'punctuation', 'Kinds of sentences', 'Statements, questions, commands, exclamations', ['A statement tells: The bus is late.', 'A question asks: Where is the cat?', 'A command tells someone to do something: Shut the door.', 'An exclamation shows strong feeling: What a mess!'], e2kinds),
  sk('e2-contr', 2, 'punctuation', 'Contractions', "don't, can't, it's", ['Two words can be squashed into one: do not → don\'t.', 'The apostrophe goes where the missing letters were.'], e2contr, { classify: () => eat('e2-contr', 'Eat the words with the apostrophe in the RIGHT place', CONTR.map((c) => c[1]), CONTR.map((c) => c[3])) }),
  sk('e2-an', 2, 'grammar', 'a or an', 'a dog, an apple', ['Use "an" before a vowel sound: an apple, an egg.', 'Use "a" before other sounds: a dog, a cake.', 'Listen to the sound: an hour, a unicorn.'], e2an),
  sk('e3-pron', 3, 'grammar', 'Pronouns', 'he, she, they, his, her, I, me', ['A pronoun stands in for a noun so you don\'t repeat it: Sam lost his hat.', 'Say "Leo and I went", but "gave it to Leo and me". Take the other person out to check.'], e3pron),
  sk('e3-adv', 3, 'grammar', 'Adverbs', 'Words that tell how', ['An adverb tells how something is done: She ran quickly.', 'Many adverbs end in -ly: slowly, loudly, happily.'], e3adv, { classify: () => eat('e3-adv', 'Eat the ADVERBS (they tell how)', ADVS, [...ADJS, ...VERBS]) }),
  sk('e3-poss', 3, 'punctuation', 'Apostrophes for owning', "the dog's bone", ["To show something belongs to one owner, add 's: the dog's bone.", "Names too: Sam's hat."], e3poss),
  sk('e3-agree', 3, 'grammar', 'is or are, was or were', 'Making the verb match', ['One person or thing: is, was, has.', 'More than one: are, were, have.', 'With "I": I am, I was.'], e3agree),
  sk('e3-comma', 3, 'punctuation', 'Commas in lists', 'eggs, ham and toast', ['Put a comma between each item in a list.', 'Don\'t put a comma before the "and": eggs, ham and toast.'], e3comma),
  sk('e4-poss', 4, 'punctuation', 'Apostrophes with plurals', "the girls' bags", ["One owner: the girl's bag.", "More than one owner ending in s: the girls' bags (apostrophe after the s).", "Plurals without s add 's: the children's toys."], e4poss),
  sk('e4-speech', 4, 'punctuation', 'Speech marks', '"Come here," said Mum.', ['Speech marks go around the words someone says.', 'The comma, ? or ! goes inside the closing speech marks: "Can I play?" asked Ava.'], e4speech),
  sk('e4-prep', 4, 'grammar', 'Prepositions', 'Words that tell where', ['A preposition tells where something is: under, behind, between, through.', 'The cat hid under the bed.'], e4prep, { classify: () => eat('e4-prep', 'Eat the PREPOSITIONS (they tell where)', PREPS, [...ADVS, ...ADJS]) }),
  sk('e4-front', 4, 'punctuation', 'Fronted adverbials', 'After lunch, we played.', ['Words at the start that say when, where or how are a fronted adverbial.', 'Put a comma after them: After lunch, we played outside.'], e4front),
  sk('e4-tense', 4, 'grammar', 'Past, present and future', 'went, am going, will go', ['Past: Last Sunday I went.', 'Now: Right now I am going.', 'Future: Tomorrow I will go.'], e4tense),
  sk('e4-homo', 4, 'grammar', 'their, there, they\'re', 'Words that sound the same', ['their = belongs to them. there = a place. they\'re = they are.', 'your = belongs to you. you\'re = you are.', 'to, too (also, very) and two (2). its (belongs to it), it\'s (it is).'], e4homo),
  sk('e5-subconj', 5, 'grammar', 'Joining clauses', 'although, unless, until, while', ['A main clause makes sense on its own: we swam.', 'A subordinate clause doesn\'t: although it was cold. It needs the main clause.', 'Joining words like although, unless, until, while, when and since start a subordinate clause.'], e5subconj),
  sk('e5-modal', 5, 'grammar', 'How sure? Modal verbs', 'must, should, might', ['Modal verbs show how sure or how strong something is.', 'High: must, will. Medium: should, would. Low: might, could, may.', 'You must wear a seatbelt (no choice). It might rain (maybe).'], e5modal, { classify: () => eat('e5-modal', 'Eat the MODAL verbs (must, might...)', MODALS, [...NOUNS, ...ADJS]) }),
  sk('e5-compare', 5, 'grammar', 'Comparing', 'taller, tallest, better, best', ['Comparing two: add -er and use "than": taller than.', 'Comparing three or more: add -est: the tallest.', 'Long words use more and most: more useful. Some change: good, better, best; bad, worse, worst.', 'Fewer is for things you can count; less is for things you can\'t.'], e5compare, { classify: () => eat('e5-compare', 'Eat the words for THREE OR MORE (-est)', ['tallest', 'fastest', 'smallest', 'heaviest', 'best', 'worst', 'oldest'], ['taller', 'faster', 'smaller', 'heavier', 'better', 'worse', 'older']) }),
  sk('e5-perfect', 5, 'grammar', 'has eaten, had gone', 'Verbs after has, have and had', ['After has, have or had, many verbs change: I ate, but I have eaten.', 'I saw, I have seen. I went, I have gone. I did, I have done.', 'Never "I seen" or "I done": they need has or have.'], e5perfect, { classify: () => eat('e5-perfect', 'Eat the words that go after HAS (has eaten)', ['eaten', 'seen', 'gone', 'done', 'taken', 'written', 'thrown', 'swum', 'rung', 'broken'], ['ate', 'saw', 'went', 'did', 'took', 'wrote', 'threw', 'swam', 'rang', 'broke']) }),
  sk('e5-comma', 5, 'punctuation', 'Commas in longer sentences', 'When it rang, we ran.', ['When a sentence starts with a subordinate clause, put a comma after it: When the bell rang, we ran outside.', 'Put a comma after yes, no or well at the start: Yes, please.', 'Use commas around the name of someone you talk to: Mia, can you help?'], e5comma),
  sk('e5-confused', 5, 'grammar', 'Words people mix up', 'than, then, whose, should have', ['than compares (bigger than); then means next.', 'whose asks who owns it; who\'s means who is.', 'quiet is not noisy; quite means fairly. lose is the opposite of find; loose is the opposite of tight.', 'It is always "should have", never "should of".'], e5confused),
  sk('e5-caps', 5, 'punctuation', 'Capitals for names of things', 'French, Anzac Day, Indian Ocean', ['Languages and where people are from: French, Greek.', 'Special days, planets and landmarks: Anzac Day, Jupiter, Uluru.', 'Every main word of a name or title: Sydney Opera House, Charlotte\'s Web.'], e5caps),
  sk('e6-voice', 6, 'grammar', 'Active and passive', 'The ball was kicked by Sam.', ['Active: the one doing it comes first: Sam kicked the ball.', 'Passive: the thing it happened to comes first: The ball was kicked by Sam.', 'Passive sentences use was or were, and often "by".'], e6voice),
  sk('e6-relative', 6, 'grammar', 'who, which, whose, where', 'Relative clauses', ['A relative clause adds information about a noun: the girl who won.', 'who is for people, which is for things and animals, where is for places.', 'whose shows who owns something: the boy whose dog barks.'], e6relative),
  sk('e6-tense', 6, 'grammar', 'Keeping the tense the same', 'went and built, not went and build', ['In one sentence or story, keep the verbs in the same tense.', 'We went to the beach and built a sandcastle (both past).', 'Time words like yesterday, every day and tomorrow tell you which tense.'], e6tense),
  sk('e6-link', 6, 'grammar', 'Linking words', 'However, Therefore, For example', ['Linking words join ideas between sentences, usually with a comma after them.', 'Time: First, Next, Meanwhile, Finally.', 'Contrast: However, In contrast. Result: Therefore, As a result.', 'Adding: Furthermore, For example.'], e6link),
  sk('e6-colon', 6, 'punctuation', 'Colons and semicolons', 'Bring three things: a hat, food and water.', ['A colon (:) goes after a full sentence to introduce a list: I have two pets: a cat and a dog.', 'A semicolon (;) joins two sentences that go closely together: It was late; we went home.', 'A comma alone can\'t join two sentences.'], e6colon),
  sk('e6-apos', 6, 'punctuation', 'Apostrophes: all the rules', "apples, dogs', children's, its", ['Just more than one? No apostrophe: three apples.', "One owner: 's (the dog's bone). Many owners ending in s: s' (the dogs' bones).", "Plurals without s add 's: the children's hats.", "its = belongs to it. it's = it is or it has."], e6apos),
]
/**
 * All the English skills the games and lessons ask: grammar, punctuation and reading. Within each year, grammar
 * and reading take turns, so the year's first focus skills (the first three not yet mastered) include both.
 */
export const GRAMMAR: Skill[] = [1, 2, 3, 4, 5, 6].flatMap((y) => {
  const g = GRAMMAR_ONLY.filter((s) => s.year === y), r = READING.filter((s) => s.year === y)
  return Array.from({ length: Math.max(g.length, r.length) }, (_, i) => [g[i], r[i]]).flat().filter((s): s is Skill => !!s)
})
export const GRAMMAR_SKILL: Record<string, Skill> = Object.fromEntries(GRAMMAR.map((s) => [s.id, s]))

/* ---------------- boss: fix the sentence ---------------- */
/** What can be wrong with a sentence, the question that finds it, and the youngest year it suits. */
interface Fault { label: string; year: number; make: () => { bad: string; good: string; ask: string; answer: string; wrong: string[]; hint: string } }
const FAULTS: Fault[] = [
  { label: 'Capital letter', year: 1, make: () => { const n = pick(NAMES), d = pick(DAYS); return { bad: `${n} went swimming on ${cap(d)}.`, good: `${cap(n)} went swimming on ${cap(d)}.`, ask: 'Which word needs a capital?', answer: n, wrong: ['went', 'swimming'], hint: 'Names start with a capital letter.' } } },
  { label: 'End mark', year: 1, make: () => { const [s, m] = pick(END_S.filter((x) => x[1] === '?')); return { bad: `${s}.`, good: `${s}${m}`, ask: 'What should it end with?', answer: m, wrong: ['.', '!'], hint: 'It asks something, so it needs a question mark.' } } },
  { label: 'Past tense', year: 2, make: () => { const [v, past, bad] = pick(IRREG); return { bad: `Yesterday we ${bad} ${OBJ[v]}.`, good: `Yesterday we ${past} ${OBJ[v]}.`, ask: `What should "${bad}" be?`, answer: past, wrong: [v, past + 'ed'], hint: `The past of ${v} is ${past}.` } } },
  { label: 'Apostrophe', year: 2, make: () => {
    const [plain, short, s] = pick([['dont', "don't", 'I _ like rain.'], ['cant', "can't", 'We _ find the cat.'], ['isnt', "isn't", 'It _ cold today.'], ['didnt', "didn't", 'She _ see the bus.']] as [string, string, string][])
    return { bad: s.replace('_', plain), good: s.replace('_', short), ask: `How do you write "${plain}"?`, answer: short, wrong: [plain, plain + "'"], hint: 'The apostrophe goes where the letters were taken out.' }
  } },
  { label: 'Comma', year: 3, make: () => { const [start, items] = pick(LISTS); return { bad: `${start} ${items[0]} ${items[1]} and ${items[2]}.`, good: `${start} ${items[0]}, ${items[1]} and ${items[2]}.`, ask: 'Which word needs a comma after it?', answer: items[0], wrong: [items[1], 'and'], hint: 'Commas separate the items in a list.' } } },
  { label: 'Wrong word', year: 4, make: () => { const [s, a, w, why] = pick(HOMO.slice(0, 5)); const bad = s.replace('___', w[0]); return { bad, good: s.replace('___', a), ask: `What should "${w[0]}" be?`, answer: a, wrong: [w[0], w[1]], hint: why } } },
  { label: 'Verb form', year: 5, make: () => { const [, s, a, w] = pick(PERFECT.filter((p) => p[0] < 3)); const bad = s.replace('___', w[0]); return { bad, good: s.replace('___', a), ask: `What should "${w[0]}" be?`, answer: a, wrong: [w[0], w[1]], hint: `After has, have or had, use "${a}".` } } },
  { label: 'Comparing', year: 5, make: () => { const [, s, a, w] = pick(COMPARE.filter((c) => c[0] === 2)); const bad = s.replace('___', w[0]); return { bad, good: s.replace('___', a), ask: `What should "${w[0]}" be?`, answer: a, wrong: [w[0], w[1]], hint: 'good, better, best. bad, worse, worst.' } } },
  { label: 'Tense mix-up', year: 6, make: () => { const [s, a, w, good] = pick(SHIFT); const fix = good.split(' ').find((x, i) => x !== s.split(' ')[i])!; return { bad: s, good, ask: `What should "${a}" be?`, answer: fix, wrong: [a, w[0]], hint: 'Keep the verbs in the same tense.' } } },
]
/** Mistakes that could be named either way, so they aren't offered as the wrong name for each other. */
const CLASH: Record<string, string[]> = {
  'Past tense': ['Verb form', 'Tense mix-up'], 'Verb form': ['Past tense', 'Tense mix-up'], 'Tense mix-up': ['Past tense', 'Verb form'],
  'Comparing': ['Wrong word'], 'Wrong word': ['Comparing'],
}
/**
 * A "fix the sentence" boss in the shape of a word problem: for each mistake, first say what kind of
 * mistake it is (the plan step), then fix it.
 */
export function grammarBoss(year: number): WordProblem {
  const ok = FAULTS.filter((f) => f.year <= Math.max(1, year))
  const faults = some(ok, year >= 3 ? 3 : 2)
  const steps: WordStep[] = faults.map((f) => {
    const m = f.make()
    return {
      planPrompt: `${m.bad}\nWhat needs fixing?`, plan: f.label, planWrong: two(FAULTS.filter((x) => x.year <= Math.max(4, year)).map((x) => x.label), [f.label, ...(CLASH[f.label] ?? [])]), planHint: m.hint,
      calcPrompt: `${m.bad}\n${m.ask}`, expr: `${m.bad}\n${m.ask}`, answer: m.answer, wrong: m.wrong.filter((w) => w !== m.answer).slice(0, 2), numeric: 0,
    }
  })
  return { skill: 'grammar-boss', text: 'The Sentence Smasher has scrambled some sentences! Work out what is wrong with each one, then fix it.', steps, final: 'Every sentence fixed!', english: true }
}

/* ---------------- per-child English settings ---------------- */
export type Subject = 'maths' | 'english' | 'mix'
/** Saved with the child's skill states under EN_KEY. */
export interface EnState {
  kind: 'en'
  /** English year being worked on, 1 to EN_TOP */
  wy: number
  /** what the arcade games ask */
  subject: Subject
  /** a parent's settings for each grammar skill, as for maths (MathsPrefs) */
  set?: Record<string, SkillSetting>
}
export const EN_KEY = 'en'
export const EN_TOP = 6
/** Start a year below school year (like maths), so they start winning. */
export const newEn = (schoolYear: number): EnState => ({ kind: 'en', wy: Math.max(1, Math.min(EN_TOP, schoolYear - 1)), subject: 'maths' })
