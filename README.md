# Arcade School

A learning arcade for kids. It starts with **maths** for Years 1 to 8, built around the Australian Curriculum (v9). It has arcade games, coached word problems and on-screen grid paper for written methods. It is designed for tablets first, and also works on laptops and phones. It can be installed as an app (PWA).

Spelling and music are planned as further subjects.

## What's in it

- **Curriculum, Years 1–8:** 89 maths skills. Each skill has three difficulty tiers and a short lesson.
  - **Picture questions** (`src/curriculum/pictures.ts`, drawn by `pic.ts`): shapes (Y1), 3D objects, picture graphs and measuring with a ruler (Y2), column graphs, reading scales (jugs and thermometers), grid maps and chance with spinners (Y3), symmetry, angles and compass directions (Y4), coordinates, measuring angles with a protractor (the inner and outer scales) and area and perimeter on squared paper (Y5), nets of 3D objects, line graphs, and slides, flips and turns on a grid (Y6), angles on parallel lines and pie charts (Y7), volume of prisms and Venn diagrams (Y8). Each picture's answer is checked against the drawing in the tests (`pictures.test.ts`): the point at those coordinates, the squares counted, an L-shape that moves only one way, the angle rules at each crossing, one biggest pie slice. The time skills show a clock face for about half their questions. Each picture is one canvas drawing on a paper card, used in lessons, speed rounds, Banner Brawl (in the sky) and Catapult Keep (over the catapult); in Banner Brawl a picture adds 6 seconds to the timer. The other games never get a picture question: skills that always have a picture are left out there, and a question that happens to have one is asked again.
- **Hands-on lessons** (`src/learn/handson.ts`, drawn by `HandsOn.tsx`): the child does something first and the rule comes after. So far this is Equivalent fractions (Year 4), with fraction bars: guess, shade a bar to match, cut the pieces smaller, test "add 1 to the top and bottom", then join pieces to simplify. Nothing in it is marked; the practice after it is. Other skills show their short teaching text.
  - In practice, a wrong pick in this skill says what mistake leads to that answer ("It looks like you added 3 to the top and the bottom") instead of the general hint, and "Show me with bars" opens bars for that question (a second miss opens them by itself). The games still show the general hint.
  - To add a skill: give it `hands` with its steps in `LESSONS`, give its wrong answers a `why` in `mk`, and give its questions `bars`.
- **Adaptive engine:** It tracks mastery for each skill.
  - The tier goes up after a run of correct answers and down after misses. An answer that ran out of time counts half a miss and costs half as much mastery as a wrong one (the child may know it, just not quickly yet).
  - Mastered skills come back for spaced review after 1, 3, 7, 21 and 60 days.
  - Each child works at a "working year" that starts one year below their school year. It moves up once 70% of that year is mastered.
- **Today's plan:** Each day a child gets three short steps on what needs work most, before the other games open (a parent can turn it off per child):
  - **Maths:** 10 right answers in the skill most needed: one a parent asked to practise, an older-year gap, this year's weakest skill, or the next new one. The child still picks the game. Any game that can ask that skill asks only that skill until the step is done. Games that can't wait, locked, until the plan is done.
  - **Spelling:** 6 words (one practice session).
  - **One more, changing daily:** grammar (8 right), 2 bridges in Bridge Builders, 2 word problems, a reading passage, or a speed round for a skill they're often too slow on.
  - Finishing it gives coins and XP, and the parent area shows today's steps and how many days the plan was finished.
  - **NAPLAN focus** (parent area, Progress, `src/engine/naplan.ts`): a parent can pick one topic for a child, grouped by NAPLAN test. Numeracy: place value, adding and subtracting, times tables and dividing, fractions/decimals/percentages, money, time, measurement, shapes/angles/maps, patterns and algebra, graphs/data/chance, word problems. Reading comprehension. Language conventions: spelling, grammar, punctuation. It is in the plan every day, marked ★ Focus: a maths topic takes the maths step (its skill that isn't going well, else the next at the child's level), reading, grammar, punctuation and word problems take the third step, and spelling makes the spelling step 12 words. Changing it remakes today's plan if it hasn't been started. Topics with nothing to practise yet say from which year.
- **Word problems:** Questions are broken into steps: plan which sum to do, then work it out. Support fades over four levels, from Guided to Solo, as the child solves problems cleanly.
- **Grid paper:** Column addition, subtraction (with regrouping) and long multiplication. Kids write digits with a finger or stylus and the app recognises them. On a computer (or after a mouse click) a number pad appears beside the paper, in Learn and in Bridge Builders: click a box, then click a number or type it. In a word problem, a sum worth writing out (not a times-table fact or one to do in your head) gets a "Grid paper" button in its Solve step, which sets out that exact sum underneath (guided at the Guided level, checked as you go after that).
- **Spelling, Years 1–6:** 547 words in 53 pattern lists that follow the Australian Curriculum's phonics and spelling progression. Each word and its example sentence is recorded with Inworld TTS.
  - Kids hear the word, then the sentence, then write it by hand or type it on letter tiles (a ✍️ Write / ⌨️ Type switch, Write by default on touch screens).
  - Three ways to spell, chosen per child and remembered: ✍️ Word (the default on touch screens), 🔤 Letter, ⌨️ Type (the default with a keyboard).
  - Writing a whole word: the child writes the word on one wide line. Half a second after the pen lifts, the strokes are split into letters by the gaps between them (strokes that overlap across the page, cross, or start on another stroke belong to one letter, so a T or an m stays whole even written big or half finished; an i or j dot joins the stem under it, a lone mark up high is an apostrophe) and each letter is read. A coloured bar under each letter shows how it was split. Capitals read as their small letter, so a word started with a capital, or written all in capitals, still spells right. It reads printed letters with a small gap between them, not joined-up writing: across every word in the lists it gets 100% of words drawn with normal gaps and about 90% with letters touching.
  - Writing by hand, a letter at a time: one letter at a time on a pad with school handwriting lines. When the pen rests, the letter is read on the device and moves up into the word. The reader (`public/letters.json`, 320 KB, loaded only when needed) is a small network trained on EMNIST's 145,600 handwritten letters plus school-style letters drawn by the app itself. It reads 91% of EMNIST's held-out letters, many of them messy adult capitals. A shape that could be either of two letters (l or i, u or v) is taken as the letter the word needs when the reader gives it at least a 15% chance, but a clearly different letter is read as written, so spelling mistakes still show.
  - A wrong attempt shows which letters were wrong and where letters were missing. The child then covers the word and writes it again.
  - Words come back on a spaced schedule (1, 2, 4, 8 and 16 days). A miss starts the word again. A word spelt right on its very first try only needs one more check, about a week later.
  - Too easy? A list test (up to 8 words, one miss allowed) counts the whole list as learnt and moves on. Parents can also set the spelling level (Year 1–6) and skip a list. Year 5 and 6 words are up to 13 letters long; the letter boxes shrink to keep a word on one line. Games only ask "which spelling is right?" about words of up to 11 letters, which fit their buttons.
  - **Our words:** in the parent area (Progress → Spelling), a parent can add up to 40 words of their own for each child, such as the school's weekly list: one per line with an optional sentence after a colon (`beach: We swam at the beach.`), or just words separated by commas. They come first in practice (up to 3 of the 6), have their own card on the Spelling screen with a practice and a test of the whole list, show in the word bank, and come up in the games. They have no recorded clips, so the device's own voice reads them (Australian if it has one). A word that is already in the lists uses its recorded voice and sentence. For the games' wrong spellings, the same rules as the lists make the mistakes, and `public/common-words.txt` (everyday words from SCOWL, loaded only when a child has words of their own) drops any that is a real word; a sound-alike (beech for beach) is only offered when there is a sentence to settle it.
  - Two voices: Maisie (British, the default) and Matilda (Australian). Each voice's clips are in `public/audio/<voice>/`.
  - Kids can star words to put them in "My words". Parents can add any listed word from the report.
  - The games ask about spelling too: when they play English, about 3 in 10 questions show one of the child's own words in its sentence with a gap ("Which spelling is right?"). Starred and still-learning words come up most. The wrong answers are typical mistakes, such as `jumpt`, `freind`, `becuase` and their / there / they're. Picking the wrong one brings the word back to practise in Spelling that day.
  - Bonus words: after 4 English answers right in a game (at most once a minute, the first no sooner than 45 seconds in), the game stops and a bonus word comes up. The child hears it and writes it the way they chose in Spelling (whole word, a letter at a time, or typed). Right first time gives the practice reward plus 5 coins (+8 in all). Either way it counts as spelling practice for that word, and a miss brings it back soon. Skip goes straight back to the game with nothing recorded. The game is frozen while the card is up.
- **Grammar and punctuation, Years 1–6:** 35 skills from the Australian Curriculum Language strand. They cover:
  - capital letters and end marks, and capitals for languages, special days, landmarks and titles (Year 5)
  - nouns, verbs, adjectives, adverbs and prepositions
  - tense, and keeping the tense the same (Year 6)
  - joining words, and joining clauses with although, unless, until and while (Year 5)
  - pronouns, and who, which, whose and where (Year 6)
  - contractions and apostrophes for owning, then all the apostrophe rules together (Year 6)
  - commas in lists, after fronted adverbials, after an opening clause and with names (Year 5)
  - speech marks
  - their / there / they're, and other words people mix up: than / then, whose / who's, quiet / quite, should have (Year 5)
  - modal verbs and how sure they sound, comparing (taller, tallest, better, best, fewer, less), has eaten / have seen (Year 5)
  - active and passive, linking words (However, Therefore, As a result), colons and semicolons (Year 6)

  Above the games is a **Questions: Maths | English | Mix** switch. English plays in Star Blaster, Banner Brawl, Catapult Keep, Sky Hopper and Number Serpent ("Eat the NOUNS"). Their boss fights become "fix the sentence": first say what's wrong, then fix it. The other games stay maths.

  The skills use the same adaptive engine as maths, with their own working year. There are English lessons in Learn, and an English level and skill report in the parent area.
- **Reading comprehension, Years 1–6:** 17 skills from the Australian Curriculum Literacy strand, asked alongside grammar as English questions (in the games, lessons, speed rounds and Today's plan):
  - Year 1: finding it in the text (who, what, where, and "not"), how characters feel
  - Year 2: what happened first (then, before, after), word meaning from clues, who "he", "she" and "they" are
  - Year 3: why it happened (cause and effect), reading between the lines, what will happen next
  - Year 4: the main idea and the best title, why it was written (inform, persuade or entertain), sayings and similes
  - Year 5: fact or opinion, what a character is like (honest, selfish, determined...), figurative language (exaggeration, personification, metaphors)
  - Year 6: the message of a story, mood and tone (including sarcasm), who wrote it and for whom, and whether to trust it

  Each question is a short hand-written text of one or two sentences (`src/english/reading.ts`), a line each, then the question, with a hint that points to the clue. Names are swapped in for variety. Three tiers per skill: one plain sentence, then the answer in one of two sentences with the other as a distractor, then a twist ("not", "before", a feeling that changes, a saying). Within each year, grammar and reading skills take turns, so both are among the first focus skills. In the games, a three-line question shrinks to fit: every line is at most 46 characters, checked on screen in each game that asks English.
- **Reading screen (📖 Reading on the home screen):** longer passages with questions, in `src/english/passages.ts`.
  - The first time, the child picks what they like reading about: animals, space, sport, dinosaurs, the ocean, magic and dragons (they can change it any time). There is a passage for every topic in each of Years 1 to 6 (36 in all): stories, facts, instructions, opinion pieces and poems, from about 45 words in Year 1 to about 180 in Year 6, with headings in some fact texts.
  - The next passage is one not read yet at their English year, on a topic they like, then other topics, then a year easier, then a year harder. Read ones come back last, oldest first.
  - 🔊 Read to me plays a recording of the whole passage in the child's spelling voice (Maisie or Matilda), with each word lit up as it is read (Inworld TTS word timings, `npm run audio:passages`). Without a recording, the device's own voice reads it a sentence at a time.
  - 4 to 6 questions each, a mix of the reading skills. A wrong pick shows a hint and the child tries again. After a right answer, "show me where": the child taps the sentence that proves it. A wrong tap flashes red; after two, the right sentence is shown in yellow.
  - The first try at each question counts for its reading skill, as in a lesson. A finished passage gives 15 coins (5 when read again) and counts as a lesson. Reading a passage is one of the rotating steps in Today's plan.
  - 🎤 **Read it aloud** (family accounts, when a parent turns it on for the child in Children → Edit), live: the microphone streams to Inworld live speech-to-text (`src/english/liveStt.ts`) with a single-use token from the `read-aloud-token` server function, so the Inworld key never reaches the website. Each word turns green as it's read, and a box marks the next word. A word left out gets a red line once two more words are read; a word that sounded different turns orange. Stuck for 4 seconds, the next word glows: tap it (or any word) to hear it, cut from the passage's Read to me recording, with the microphone muted meanwhile. A word heard that way counts as *helped*, not right. Reading wrong then putting it right ("bell… ball") counts as right, with a small ✓, and the child is told they fixed it themselves. It stops by itself after the last word, or at 3 minutes. Then the marks, words right a minute, and the tricky words (misread, left out or helped): tap to hear, or ⭐ Let's try the tricky ones, where each tricky word is shown in its sentence and the child says it, with "Yes!" straight away (1 coin each word). If live listening can't connect, it records instead and the `read-aloud` function marks the whole recording at the end.
  - The marking (`src/english/readAloud.ts`) lines the text up with what was heard, with the fewest changes. Where the child stopped and the title being left out cost nothing; headings left out don't count; numbers said in words match the digits ("nineteen oh eight" for 1908); a long stop (2.5 seconds or more) before a word gets a dot. While reading, a word read right turns green as soon as it's heard (if speech-to-text changes its mind, it goes back to plain), but a misread or skipped word waits until it settles, since the last two words of a live result can still change. Audio goes in 50 ms pieces. Names in the passage are sent as hints to speech-to-text. Reading most of it with 80% or more right gives 5 coins, once a day for each passage. Speech-to-text sometimes tidies up a small slip (it heard "an old" for "a old"), so it is a guide, not a running record.
- **Arcade games:**

  | Game | Maths |
  | --- | --- |
  | Star Blaster | Answers, with a word-problem boss |
  | Bridge Builders | Written methods on handwriting grid paper (column add, subtract with regrouping and across zeros, decimals with the points lined up, long multiply up to 3-digit × 2-digit done in order: the tens row and the adding stay greyed out until the step before is finished, the tens row gets its own carry boxes when it starts, stacked over the first row's (crossed-out) carries, each above the column it's added into, and there are small carry boxes for adding the two rows, short division with remainders, where each right box says why when the sum is checked as you go): the first two goes at each method are guided box by box, whatever the level; every right box adds a stone to its column's pillar, carries swing across on the crane |
  | Catapult Keep | Answers aimed with a drag-back catapult (physics), with a riddle boss |
  | Banner Brawl | Draft an army on a countdown: fast right answers deal gold cards, slower ones silver, misses bronze; recruit, train and line up units, then watch five auto-battles ending with a troll warlord |
  | Critter Crossing | Lead critters home across forest, canyon and river maps: unlock gates, build bridges by division, set lifts on a number line; wobbling critters fall or swim if you're too slow |
  | Number Garrison | Tower defence as a set-cover puzzle: more rule cards than towers, new rules every wave, armoured creatures need two fitting towers; sparks from supply-drop questions rescue leaks |
  | Sky Hopper | Platforms, with a summit word problem |
  | Number Serpent | Classifying numbers: multiples, primes, fractions |
  | Vault Breaker | Typed answers, no multiple choice |
  | Splitter Defence | Division and factors |
  | Number Line Archer | Estimating on a number line |

  Timed questions (Banner Brawl, Sky Hopper) allow extra thinking time for bigger sums: about 3 s more for 2-digit + 2-digit, 3 s more again when it needs carrying or borrowing, more for 3-digit, decimals, bigger times tables and long division, and a little for long word problems (at most 10 s extra). Facts and patterns keep the normal countdown. Relaxed mode in the child's settings removes the timers.

  A question that runs out of time (Banner Brawl, Sky Hopper, Star Blaster) counts as not right for the adaptive engine, but the reports show it apart: "60% right · 25% out of time" means the other 15% were wrong answers. The parent report shows it all time, per day for the last 7 days, and per skill; the child's skill map shows it per skill too.

  Each game has 10 levels. Two- and three-star runs fill a level bar; kids can replay easier levels and parents can set levels from the child's settings.

- **Rewards:** XP, levels and ranks, coins, daily quests and trophies. A locker of skins: avatars, ships, lasers, heroes, serpents, archers and themes.
- **Parent area:** Protected by a PIN. It has a progress report, child profiles, and family or per-child goals with a real-world reward. A bar stays at the top while scrolling: the family account it is signed in to (or that it is a device-only family), the tabs, and on Progress, which child's report it is, with a button for each child.
  - Maths control, in the Progress tab: the maths level (working year), and a setting for every maths skill in Years 1 to 8. **Knows it** counts the skill as mastered so it is skipped, with spaced checks (the first after 3 days); a wrong answer on a check brings it back. **Practise ★** puts a skill from any year into the focus mix on top of the working year's own skills (about 1 question in 4 or 5 at first). **Not yet** means it is never asked, and it is left out when deciding whether to move up a year. A whole year can be marked as known at once. The settings are stored with the child's progress (`maths` state).
  - English control, in the same tab: the English level and the same four settings for every grammar, punctuation and reading skill (stored in the `en` state).
  - Reading report, in the same tab (`src/english/readReport.ts`): passages read, questions right first time (best read of each passage), how often the child found the "show me where" sentence themselves, and the topics they like. The 17 reading skills are grouped into four kinds of question: finding the facts, working it out from clues, words and language, and the big picture, each with how many were right (from passages, lessons and games). When one kind has at least 6 answers and under 60% right, a tip shows for practising it while reading together at home. Then a list of the passages read, with the best score, the sentences found and the date. Then **Reading aloud**, for a child who has it on: words read right, words they fixed themselves and words they tapped to hear, and words right a minute over their last few readings (speed only from readings of most of a passage), next to a rough guide for their school year (the middle of the Hasbrouck and Tindal 2017 norms), the words to practise, and each reading with its tricky words (ticked once said right in practice).
- **Speed rounds** (Learn, ⚡ Speed round): 10 quick questions on one skill against a stopwatch, to beat your best time. There is no limit and nothing to lose: a wrong pick shows the hint and you pick again. It suggests the skills the child often runs out of time on in the games (at least 2 answers and 15% out of time), then this year's skills; the home screen links straight to the slowest one. Number keys pick answers. 5 coins a round, 5 more for a new best (`speed` state).

## Run it locally

```bash
npm install
```

```bash
npm run dev
```

Without Supabase settings the app runs in **demo mode** and saves to the browser's localStorage. "Try it without an account" on the sign-in screen does the same.

### Connect Supabase (accounts and sync across devices)

1. Copy `.env.example` to `.env.local` and fill in the project URL and the publishable key. In the Supabase dashboard these are under Project Settings → API.
2. Apply the SQL in `supabase/migrations/` in filename order. Either paste it into the SQL editor or run `supabase db push`. It creates the tables and the row-level security policies, so each parent only ever sees their own family.
3. In Authentication → URL Configuration, set the Site URL to wherever you deploy.
4. Optional, for 🎤 Read it aloud: deploy the functions with `supabase functions deploy read-aloud --no-verify-jwt` and `supabase functions deploy read-aloud-token --no-verify-jwt` (they check the parent's sign-in themselves), then in Edge Functions → Secrets add `INWORLD_API_KEY`: the Base64 key from the Inworld portal (API Keys). The key stays on the server and never reaches the website. Each family can have at most 120 live readings or 80 recordings a day (the `read_aloud_uses` table counts them; nothing else about the reading is kept).

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm test` | Unit tests. Every generator is checked across all tiers for valid, unique choices. |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run spelling:distractors -- <folder>` | Remakes `src/english/misspelt.json`, the wrong spellings offered in the games, from the rules in `src/english/spellQ.ts`. Any that is an everyday English word is dropped, since it could fit the sentence. Everyday words come from the SCOWL lists in the `wordlist-english` npm package. Unpack it (`npm pack wordlist-english && tar xzf wordlist-english-*.tgz`) and pass the `package` folder. Run it only when the word lists or rules change. |
| `python3 scripts/train_letters.py <emnist-letters.mat> <samples>` | Retrains the handwriting reader into `public/letters.json` (about 4 minutes on 4 cores, numpy and scipy). `<samples>` holds school-style letters made first with `npx tsx scripts/letter_samples.ts <samples>`. `emnist-letters.mat` comes from the EMNIST "Matlab format" download. |
| `npm run audio:spelling` | Generates any missing spelling clips into `public/audio/maisie/` with Inworld TTS (`npm run audio:spelling -- Matilda inworld-tts-2` for another voice and model), and re-records any clip that comes back cut short (needs ffmpeg for that check). It needs an Inworld key in `INWORLD_KEY` (`key:secret`) and is run only when the word lists change. The key never goes into the site. |
| `npm run audio:passages` | Records Read to me for every reading passage into `public/audio/maisie/p/` (`npm run audio:passages -- Matilda` for the other voice): one MP3 per passage and a JSON of when each word starts. Only passages whose text changed are recorded again. Same Inworld key as the spelling audio. A test checks every passage has a recording with one time per word. |

## Deploy

The site is published to GitHub Pages by `.github/workflows/pages.yml` on every push to `main`. It runs the tests, builds, and deploys `dist/`.

- Live site: https://dangerman14.github.io/arcade-school/
- One-time setup: in the repo, Settings → Pages → Source: **GitHub Actions**.
- Supabase: in Authentication → URL Configuration, set the Site URL to the live site and add it under Redirect URLs, so sign-up and password-reset emails link back to the app.

`dist/` is a plain static site, so Vercel, Netlify or Cloudflare Pages work too. Build with `npm run build`, publish `dist`, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Code map

| Folder | What's in it |
| --- | --- |
| `src/curriculum/` | Question generators per year, picture questions and their drawings (`pictures.ts`, `pic.ts`), plus word-problem templates |
| `src/engine/` | Adaptive engine and rewards (pure functions, tested) |
| `src/lib/` | Store (localStorage or Supabase) and `Progress`, which links answers to rewards |
| `src/games/` | Canvas arcade engine and the games. Each game implements `Game` from `engine.ts`. |
| `src/learn/` | Grid paper and digit recognition, and hands-on lessons |
| `src/english/` | Spelling (word lists, spaced-review scheduler, audio playback) grammar and punctuation skills, and reading comprehension |
| `src/screens/` | React screens |

## Credits

- Fonts: [Jersey 10](https://fonts.google.com/specimen/Jersey+10) and [Nunito](https://fonts.google.com/specimen/Nunito), both under the SIL Open Font License.
- Pixel art: generated for this project and processed into a fixed muted palette.
