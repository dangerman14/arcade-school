/*
 * Reading passages for the Reading screen, Years 1 to 6: one per year for each interest topic, so a child
 * can read about what they like. Stories, facts, instructions, opinion pieces and a poem.
 *
 * Each question practises one of the reading skills (src/english/reading.ts), so answers here count towards
 * the same skills as the reading questions in the games. `ev` is a piece of the one sentence (or poem line)
 * that shows the answer: after a right answer the child taps that sentence ("show me where").
 */
import type { YearLevel } from '../curriculum/types'

export type Topic = 'animals' | 'space' | 'sport' | 'dinos' | 'ocean' | 'magic'
export const TOPICS: { id: Topic; icon: string; name: string }[] = [
  { id: 'animals', icon: '🐾', name: 'Animals' },
  { id: 'space', icon: '🚀', name: 'Space' },
  { id: 'sport', icon: '⚽', name: 'Sport' },
  { id: 'dinos', icon: '🦕', name: 'Dinosaurs' },
  { id: 'ocean', icon: '🌊', name: 'The ocean' },
  { id: 'magic', icon: '🐉', name: 'Magic and dragons' },
]
export type Kind = 'story' | 'facts' | 'how-to' | 'opinion' | 'poem'
export const KIND_NAME: Record<Kind, string> = { story: 'Story', facts: 'Facts', 'how-to': 'How to', opinion: 'Opinion', poem: 'Poem' }

/** A question: the reading skill it practises, three choices, and the sentence that shows the answer. */
export interface PQ { skill: string; q: string; a: string; w: [string, string]; ev?: string; hint: string }
/** A paragraph (or a poem's verse): an optional heading, then its sentences (or lines). */
export interface Para { h?: string; s: string[] }
export interface Passage { id: string; year: YearLevel; topic: Topic; kind: Kind; title: string; paras: Para[]; qs: PQ[] }

const q = (skill: string, question: string, a: string, w: [string, string], hint: string, ev?: string): PQ => ({ skill, q: question, a, w, hint, ev })
const P = (...s: string[]): Para => ({ s })
const H = (h: string, ...s: string[]): Para => ({ h, s })
const INFORM: [string, string] = ['to persuade', 'to entertain']

export const PASSAGES: Passage[] = [
  /* ---------------- animals ---------------- */
  {
    id: 'pip', year: 1, topic: 'animals', kind: 'story', title: 'Pip the Puppy',
    paras: [P('Pip is a little brown puppy.', 'He lives with Ella and her dad.', 'Pip loves to dig in the garden.'), P('One day, Pip dug a big hole.', 'He found an old red ball!', 'Ella threw the ball, and Pip ran to get it.', 'Then Pip was tired, so he had a nap in the sun.')],
    qs: [
      q('r1-find', 'What colour is Pip?', 'brown', ['black', 'white'], 'The first sentence says Pip is a little brown puppy.', 'little brown puppy'),
      q('r1-find', 'What did Pip find in the hole?', 'an old red ball', ['a bone', 'a shoe'], 'Read what happened after he dug the hole.', 'old red ball'),
      q('r1-feel', 'How does Pip feel about digging?', 'happy', ['scared', 'angry'], 'Pip LOVES to dig, so digging makes him happy.', 'loves to dig'),
      q('r2-order', 'What did Pip do last?', 'had a nap', ['dug a hole', 'found a ball'], 'The last sentence tells what he did at the end.', 'had a nap'),
    ],
  },
  {
    id: 'wombats', year: 2, topic: 'animals', kind: 'facts', title: 'Wombats',
    paras: [P('Wombats are Australian animals with short legs and strong claws.', 'They dig long tunnels called burrows.', 'A wombat sleeps in its burrow during the day.', 'At night, it comes out to eat grass and roots.'), P('A mother wombat carries her baby in a pouch.', 'Her pouch faces backwards, so no dirt gets in when she digs.', 'Wombats might look slow, but they can run very fast!')],
    qs: [
      q('r2-words', 'What is a burrow?', 'a tunnel', ['a baby', 'a claw'], 'It says wombats dig long tunnels CALLED burrows.', 'called burrows'),
      q('r1-find', 'When does a wombat eat?', 'at night', ['in the morning', 'at lunchtime'], 'Find the sentence about eating grass and roots.', 'At night'),
      q('r3-why', 'Why does the pouch face backwards?', 'so no dirt gets in', ['so the baby can see', 'to keep it warm'], 'Look for "so": it gives the reason.', 'faces backwards'),
      q('r1-find', 'Can wombats run fast?', 'yes, very fast', ['no, they are slow', 'only in water'], 'They might LOOK slow, but read the last sentence.', 'run very fast'),
      q('r4-main', 'What is it mostly about?', 'wombats', ['tunnels', 'grass'], 'Tunnels and grass are details. The whole text is about wombats.'),
    ],
  },
  {
    id: 'possum', year: 3, topic: 'animals', kind: 'story', title: 'The Midnight Visitor',
    paras: [
      P('Every night, something knocked over the rubbish bin outside Jai\'s house.', 'In the morning there was rubbish everywhere, and Dad grumbled as he cleaned it up.'),
      P('"I\'m going to find out who is doing this," Jai said.', 'That night, he waited by the window with a torch.'),
      P('Just after midnight, he heard a crash.', 'Jai switched on the torch.', 'Two big, shiny eyes stared back at him.', 'A furry tail curled around the bin, and tiny pink hands were full of banana peel.'),
      P('Jai laughed. "It\'s a possum!"', 'The next day, Jai and Dad put a heavy brick on the bin lid.'),
    ],
    qs: [
      q('r2-words', 'What does "grumbled" mean?', 'complained', ['laughed', 'sang'], 'Dad had to clean up a mess. How would he sound?', 'Dad grumbled'),
      q('r1-find', 'When did Jai hear the crash?', 'just after midnight', ['at lunchtime', 'at sunrise'], 'Find the sentence with the crash.', 'Just after midnight'),
      q('r3-clues', 'Which clue tells you it was a possum?', 'a furry tail and pink hands', ['a loud bark', 'big feathers'], 'Jai worked it out from what he saw in the torchlight.', 'furry tail'),
      q('r3-why', 'Why did they put a brick on the lid?', 'to keep the possum out', ['to fix the bin', 'to make it heavier to carry'], 'A heavy lid is hard for a possum to open.', 'heavy brick'),
      q('r3-next', 'What will probably happen tonight?', 'the possum can\'t open the bin', ['the bin flies away', 'Jai sleeps outside'], 'Think about what a heavy brick on the lid will do.', 'heavy brick'),
    ],
  },
  {
    id: 'classpet', year: 4, topic: 'animals', kind: 'opinion', title: 'Every Class Needs a Pet',
    paras: [
      P('Every classroom should have a class pet.', 'A pet, such as a guinea pig or a goldfish, makes a classroom a happier place.'),
      P('Firstly, a class pet teaches responsibility.', 'Students take turns to feed it, give it fresh water and clean its home.', 'When everyone shares the job, everyone learns to care.'),
      P('Secondly, pets help students feel calm.', 'Watching a fish glide slowly around its tank can help a worried student relax.'),
      P('Some people say that pets are too much work.', 'However, with a roster, each student only needs to help once or twice a term.'),
      P('A class pet is a small change that makes a big difference.', 'Ask your teacher about getting one today!'),
    ],
    qs: [
      q('r4-purpose', 'Why was it written?', 'to persuade', ['to inform', 'to entertain'], 'It tries to make you agree and do something: "Ask your teacher today!"'),
      q('r4-main', 'What is the writer\'s main idea?', 'classrooms should have a pet', ['goldfish swim slowly', 'guinea pigs are cute'], 'The first sentence says what the writer thinks. The rest gives reasons.', 'should have a class pet'),
      q('r2-words', 'What does "responsibility" mean here?', 'looking after something', ['running very fast', 'being the boss'], 'Read the next sentence: feeding, water, cleaning.', 'teaches responsibility'),
      q('r3-why', 'How does the writer answer "too much work"?', 'use a roster', ['buy a robot', 'get a bigger tank'], 'Look for "However".', 'roster'),
      q('r1-find', 'What does watching a fish help with?', 'feeling calm', ['learning to count', 'feeding the fish'], 'Find the sentence about the fish.', 'glide slowly'),
    ],
  },

  /* ---------------- space ---------------- */
  {
    id: 'boxrocket', year: 1, topic: 'space', kind: 'story', title: 'The Box Rocket',
    paras: [P('Zoe made a rocket from a big box.', 'She painted it silver and drew stars on the side.', '"Three, two, one, blast off!" she yelled.', 'Zoe pretended to fly to the moon.'), P('Then her cat jumped into the box too.', 'Now the rocket had two astronauts!')],
    qs: [
      q('r1-find', 'What did Zoe make the rocket from?', 'a big box', ['a tin can', 'a bed'], 'The first sentence tells you.', 'big box'),
      q('r1-find', 'What colour did she paint it?', 'silver', ['red', 'blue'], 'Find the sentence about painting.', 'painted it silver'),
      q('r1-feel', 'How does Zoe feel?', 'excited', ['sad', 'sleepy'], 'She yelled "Blast off!" That is a clue.', 'she yelled'),
      q('r2-who', 'Who are the two astronauts?', 'Zoe and her cat', ['Zoe and Mum', 'two dogs'], 'Who was in the box at the end?', 'cat jumped'),
    ],
  },
  {
    id: 'moon', year: 2, topic: 'space', kind: 'facts', title: 'The Moon',
    paras: [P('The moon is the closest thing to Earth in space.', 'It does not make its own light.', 'Instead, the moon shines because sunlight bounces off it.'), P('The moon has no air, no water and no wind.', 'Because there is no wind, the footprints left by astronauts are still there today!', 'The moon goes around the Earth about once every month.')],
    qs: [
      q('r2-words', 'What does "closest" mean?', 'nearest', ['biggest', 'brightest'], 'The moon is closer to Earth than anything else in space.', 'closest thing'),
      q('r3-why', 'Why does the moon shine?', 'sunlight bounces off it', ['it is on fire', 'it has lights'], 'Look for "because".', 'sunlight bounces'),
      q('r3-why', 'Why are the footprints still there?', 'there is no wind', ['astronauts guard them', 'they are painted on'], 'Look for "because".', 'footprints'),
      q('r1-find', 'How often does the moon go around the Earth?', 'about once a month', ['once a day', 'once a year'], 'Find the last sentence.', 'once every month'),
      q('r4-main', 'What is it mostly about?', 'the moon', ['astronauts', 'the wind'], 'Every sentence tells you something about the moon.'),
    ],
  },
  {
    id: 'stars', year: 3, topic: 'space', kind: 'story', title: 'Night Sky Camp',
    paras: [
      P('Grandpa and Arlo drove far away from the bright city lights.', 'They set up a tent in a quiet paddock and waited for the sun to go down.'),
      P('When it was dark, Arlo gasped.', 'The sky was crowded with thousands of stars, far more than he ever saw at home.', 'Grandpa pointed to four bright stars in the shape of a kite.', '"That\'s the Southern Cross," he said. "Sailors used it to find their way."'),
      P('Arlo yawned, but he did not want to go to sleep.', 'He wanted to count every single star.', 'Grandpa smiled and passed him a warm blanket.'),
    ],
    qs: [
      q('r3-clues', 'Why did they drive away from the city?', 'to see the stars better', ['to buy a tent', 'to meet sailors'], 'City lights make stars hard to see. Arlo saw far more stars than at home.', 'city lights'),
      q('r1-feel', 'Why did Arlo gasp?', 'he was amazed', ['he was scared', 'he was cold'], 'Read what he saw in the next sentence.', 'crowded with thousands'),
      q('r2-words', 'What does "crowded" mean here?', 'full of', ['empty of', 'far from'], 'There were THOUSANDS of stars.', 'crowded with thousands'),
      q('r1-find', 'What did sailors use the Southern Cross for?', 'to find their way', ['to tell the time', 'to catch fish'], 'Grandpa tells you.', 'find their way'),
      q('r3-clues', 'Was Arlo tired?', 'yes, he yawned', ['no, not at all', 'no, he was hungry'], 'He did not WANT to sleep, but one clue shows he was tired.', 'Arlo yawned'),
    ],
  },
  {
    id: 'station', year: 4, topic: 'space', kind: 'facts', title: 'Living on the Space Station',
    paras: [
      P('The International Space Station is a giant science lab that circles the Earth about 400 kilometres above our heads.', 'Astronauts live there for months at a time.'),
      H('Floating', 'Because the station is always falling around the Earth, everything inside floats.', 'Astronauts sleep in sleeping bags tied to the wall, so they don\'t drift around at night.'),
      H('Food and water', 'Food comes in packets, and drinks are sucked through straws.', 'Water is precious, so even sweat is cleaned and turned back into drinking water!'),
      H('Staying strong', 'Floating is easy on muscles and bones, so they can grow weak.', 'To stay strong, astronauts exercise for about two hours every day.'),
    ],
    qs: [
      q('r4-main', 'What is it mostly about?', 'life on the space station', ['how rockets launch', 'drinking straws'], 'The headings help: floating, food and water, staying strong.'),
      q('r1-find', 'Why are sleeping bags tied to the wall?', 'so astronauts don\'t drift', ['to keep them warm', 'so they are tidy'], 'Look under the heading "Floating".', 'tied to the wall'),
      q('r2-words', 'What does "precious" mean here?', 'very valuable', ['very dirty', 'very cold'], 'They even clean and reuse sweat, so water must matter a lot.', 'precious'),
      q('r3-why', 'Why do astronauts exercise every day?', 'to keep muscles and bones strong', ['to get warm', 'to fix the station'], 'Look under "Staying strong".', 'two hours'),
      q('r4-main', 'Which heading would tell you about meals?', 'Food and water', ['Floating', 'Staying strong'], 'Headings tell you what each part is about.'),
      q('r4-purpose', 'Why was it written?', 'to inform', INFORM, 'It gives facts about the space station.'),
    ],
  },

  /* ---------------- sport ---------------- */
  {
    id: 'bigkick', year: 1, topic: 'sport', kind: 'story', title: 'The Big Kick',
    paras: [P('Leo had a new soccer ball.', 'He kicked it to his sister, Amy.', 'Amy kicked it back, hard!', 'The ball flew over the fence.'), P('"Oh no!" said Leo.', 'Then a dog ran up with the ball in its mouth.')],
    qs: [
      q('r1-find', 'What did Leo have?', 'a new soccer ball', ['a new bike', 'a new kite'], 'The first sentence tells you.', 'new soccer ball'),
      q('r2-who', 'Who is Amy?', 'Leo\'s sister', ['Leo\'s dog', 'Leo\'s mum'], 'Read the second sentence.', 'his sister'),
      q('r1-find', 'Where did the ball go?', 'over the fence', ['up a tree', 'into a pond'], 'Find what happened after Amy kicked it.', 'over the fence'),
      q('r1-feel', 'How did Leo feel when the ball went over?', 'worried', ['happy', 'sleepy'], '"Oh no!" is a clue.', 'Oh no'),
      q('r2-order', 'What happened last?', 'a dog brought the ball', ['Amy kicked it', 'Leo kicked it'], 'The last sentence tells you.', 'dog ran up'),
    ],
  },
  {
    id: 'bounce', year: 2, topic: 'sport', kind: 'how-to', title: 'How to Bounce a Basketball',
    paras: [
      H('You will need', 'A basketball and some flat, hard ground.'),
      H('Steps', 'First, stand with your feet apart and your knees a little bent.', 'Next, push the ball down with the tips of your fingers, not your palm.', 'Then, let the ball bounce back up to your waist.', 'Keep your eyes looking forward, not down at the ball.'),
      P('Practise every day, and soon you will bounce without looking!'),
    ],
    qs: [
      q('r2-order', 'What do you do first?', 'stand with your feet apart', ['push the ball down', 'look forward'], 'Look for the word "First".', 'First, stand'),
      q('r1-find', 'Which part of your hand pushes the ball?', 'your fingertips', ['your palm', 'your thumb'], 'Read the "Next" step.', 'tips of your fingers'),
      q('r1-find', 'How high should the ball bounce?', 'up to your waist', ['over your head', 'to your knees'], 'Read the "Then" step.', 'to your waist'),
      q('r2-words', 'What does "practise" mean?', 'do it again and again', ['buy a new ball', 'watch a game'], 'You do it EVERY DAY to get better.', 'Practise every day'),
      q('r4-purpose', 'Why was it written?', 'to inform', INFORM, 'Instructions inform you how to do something.'),
    ],
  },
  {
    id: 'carnival', year: 3, topic: 'sport', kind: 'story', title: 'The Last Lap',
    paras: [
      P('It was the school swimming carnival, and Priya was in the last race of the day.', 'Her stomach felt like it was full of butterflies.'),
      P('The whistle blew, and Priya dived in.', 'She kicked hard and pulled the water with long, strong arms.', 'At the turn, she was in third place.'),
      P('On the last lap, Priya remembered what her coach always said: "Finish strong."', 'She swam faster than she ever had before.', 'Her hand touched the wall at the very same moment as the girl beside her.'),
      P('The judges looked at each other. "It\'s a tie!" they called.', 'Priya grinned from ear to ear.'),
    ],
    qs: [
      q('r4-sayings', 'Butterflies in her stomach? What does it mean?', 'she was nervous', ['she ate insects', 'she was hungry'], 'It is a saying for the fluttery feeling before something big.', 'butterflies'),
      q('r2-order', 'What happened right after the whistle blew?', 'Priya dived in', ['she touched the wall', 'the judges called'], 'Look at the start of the second paragraph.', 'dived in'),
      q('r1-find', 'What place was Priya in at the turn?', 'third', ['first', 'last'], 'Find the word "turn".', 'third place'),
      q('r3-why', 'Why did Priya swim faster on the last lap?', 'she remembered her coach', ['she saw a shark', 'the water got warmer'], 'What did she remember?', 'Finish strong'),
      q('r1-feel', 'How did Priya feel at the end?', 'very happy', ['angry', 'bored'], '"Grinned from ear to ear" means a huge smile.', 'grinned'),
    ],
  },
  {
    id: 'marathon', year: 4, topic: 'sport', kind: 'facts', title: 'Why Is a Marathon So Long?',
    paras: [
      P('A marathon is a running race that is just over 42 kilometres long.', 'That is a strange number, so where did it come from?'),
      H('An old story', 'The name comes from a story from ancient Greece.', 'A messenger is said to have run all the way from a town called Marathon to the city of Athens, to tell the people that a battle had been won.'),
      H('The extra bit', 'The first marathons were about 40 kilometres.', 'At the 1908 Olympic Games in London, the course was made a little longer, so that the race could finish in front of the royal family\'s seats.', 'That distance became the one used today.'),
      H('Marathons now', 'Today, thousands of everyday people run marathons all over the world.', 'Most of them train for months, running a little further each week.'),
    ],
    qs: [
      q('r1-find', 'Where does the name "marathon" come from?', 'a town in Greece', ['a famous runner', 'a London street'], 'Look under "An old story".', 'town called Marathon'),
      q('r3-why', 'Why was the 1908 race made longer?', 'to finish near the royal family', ['to make it harder', 'because they got lost'], 'Look for "so that".', 'royal family'),
      q('r2-words', 'What does "ancient" mean?', 'very old', ['very fast', 'very far'], 'It is a story from long, long ago.', 'ancient Greece'),
      q('r3-clues', 'How do most people get ready for a marathon?', 'they train for months', ['they eat lots of cake', 'they rest for a week'], 'Look under "Marathons now".', 'train for months'),
      q('r4-main', 'Which is the best title for the whole text?', 'How the Marathon Began', ['Greek Battles', 'The Royal Family'], 'A good title fits every part, not just one detail.'),
    ],
  },

  /* ---------------- dinosaurs ---------------- */
  {
    id: 'dinosizes', year: 1, topic: 'dinos', kind: 'facts', title: 'Big and Small Dinosaurs',
    paras: [P('Some dinosaurs were very big.', 'Brachiosaurus was taller than a house.', 'It ate leaves from the tops of trees.'), P('Some dinosaurs were very small.', 'Compsognathus was the size of a chicken.', 'It ran fast and ate bugs and lizards.')],
    qs: [
      q('r1-find', 'Which dinosaur was taller than a house?', 'Brachiosaurus', ['Compsognathus', 'a chicken'], 'Find the word "house".', 'taller than a house'),
      q('r1-find', 'What did Brachiosaurus eat?', 'leaves', ['bugs', 'fish'], 'Read the sentence after "taller than a house".', 'ate leaves'),
      q('r1-find', 'How big was Compsognathus?', 'the size of a chicken', ['as big as a bus', 'taller than a house'], 'Find the word "chicken".', 'size of a chicken'),
      q('r4-main', 'What is it mostly about?', 'big and small dinosaurs', ['chickens', 'houses'], 'The title gives you a clue.'),
    ],
  },
  {
    id: 'dinoegg', year: 2, topic: 'dinos', kind: 'story', title: 'The Egg in the Sandpit',
    paras: [P('Sam found a strange egg in the sandpit.', 'It was green with yellow spots.', 'That night, the egg began to wobble.'), P('Crack! A tiny head poked out.', 'It had big eyes and a little horn on its nose.', '"A baby dinosaur!" Sam whispered.', 'The baby gave a small squeak and snuggled into Sam\'s hand.')],
    qs: [
      q('r1-find', 'Where did Sam find the egg?', 'in the sandpit', ['in a nest', 'at the shop'], 'The first sentence tells you.', 'in the sandpit'),
      q('r2-order', 'What happened first?', 'the egg wobbled', ['a head poked out', 'the baby squeaked'], 'The egg wobbled before it cracked.', 'began to wobble'),
      q('r2-words', 'What does "snuggled" mean?', 'cuddled up close', ['ran away', 'bit hard'], 'The baby was in Sam\'s hand, warm and safe.', 'snuggled'),
      q('r1-feel', 'How did the baby feel in Sam\'s hand?', 'safe', ['angry', 'scared'], 'Snuggling in is a clue that it felt safe.', 'snuggled'),
      q('r3-next', 'What might Sam do next?', 'look after the baby', ['throw it away', 'go to the beach'], 'Sam whispered, and the baby snuggled in. He cares about it.'),
    ],
  },
  {
    id: 'fossils', year: 3, topic: 'dinos', kind: 'facts', title: 'How Do We Know About Dinosaurs?',
    paras: [
      P('Nobody has ever seen a living dinosaur, so how do we know so much about them?', 'The answer is fossils.'),
      P('A fossil can form when an animal dies and is quickly covered by mud or sand.', 'Over millions of years, the mud turns into rock, and the bones slowly turn to stone too.'),
      P('Scientists called palaeontologists dig up fossils very carefully, using brushes and small picks.', 'By studying the bones, they can work out how big a dinosaur was.', 'Fossil teeth give clues about food: sharp teeth were for meat, and flat teeth were for plants.'),
    ],
    qs: [
      q('r2-words', 'What is a palaeontologist?', 'a scientist who digs up fossils', ['a kind of dinosaur', 'a small pick'], 'The sentence tells you what they are called and what they do.', 'palaeontologists'),
      q('r2-order', 'What happens first when a fossil forms?', 'the animal is covered in mud', ['the mud turns to rock', 'scientists dig it up'], 'Read the second paragraph in order.', 'quickly covered'),
      q('r3-clues', 'A dinosaur had flat teeth. What did it eat?', 'plants', ['meat', 'rocks'], 'Find what flat teeth were for.', 'flat teeth'),
      q('r3-why', 'Why do they dig with brushes?', 'so the fossils don\'t break', ['to paint them', 'to clean their hands'], 'They dig VERY CAREFULLY.', 'brushes'),
      q('r4-main', 'What is it mostly about?', 'how we learn about dinosaurs', ['how to brush teeth', 'mud and sand'], 'The first sentence asks the question the whole text answers.'),
    ],
  },
  {
    id: 'trex', year: 4, topic: 'dinos', kind: 'poem', title: 'Tiny Arms',
    paras: [
      P('Tyrannosaurus, king of old,', 'with teeth like daggers, fierce and bold,', 'could crush a bone with just one bite', 'and stomp so loud it shook the night.'),
      P('But ask him, "Rex, please wave hello!"', 'and you would hear a grumpy "No."', 'For though his jaws were huge and strong,', 'his little arms were not that long.'),
      P('He couldn\'t clap, he couldn\'t wave,', 'he couldn\'t brush his teeth or shave.', 'So if you meet him, don\'t be rude,', 'just smile, and never mention food!'),
    ],
    qs: [
      q('r4-purpose', 'Why was it written?', 'to entertain', ['to inform', 'to persuade'], 'A funny poem is written to entertain.'),
      q('r4-sayings', '"Teeth like daggers" tells you his teeth were...', 'long and sharp', ['shiny and silver', 'small and blunt'], 'It is a simile: it compares his teeth to daggers, which are sharp knives.', 'like daggers'),
      q('r3-why', 'Why did Rex say "No" to waving?', 'his arms were too short', ['he was asleep', 'he was shy'], 'Read the last line of the second verse.', 'not that long'),
      q('r2-words', 'What does "fierce" mean?', 'scary and wild', ['soft and kind', 'slow and sleepy'], 'He has dagger teeth and crushes bones.', 'fierce and bold'),
      q('r3-clues', 'Why should you never mention food?', 'he might eat you', ['he is on a diet', 'he can\'t cook'], 'Think about what a T. rex eats.', 'mention food'),
    ],
  },

  /* ---------------- ocean ---------------- */
  {
    id: 'rockpool', year: 1, topic: 'ocean', kind: 'story', title: 'At the Rock Pool',
    paras: [P('Mia and Dad went to the beach.', 'They looked in a rock pool.', 'Mia saw a red crab.', 'It walked sideways!'), P('Then she saw a starfish with five arms.', 'Mia did not touch it.', 'She just looked.')],
    qs: [
      q('r1-find', 'Where did they look?', 'in a rock pool', ['in a shop', 'in a tree'], 'Read the second sentence.', 'rock pool'),
      q('r1-find', 'What colour was the crab?', 'red', ['blue', 'green'], 'Find the crab.', 'red crab'),
      q('r1-find', 'How did the crab walk?', 'sideways', ['backwards', 'on two legs'], 'Find what the crab did.', 'sideways'),
      q('r1-find', 'How many arms did the starfish have?', 'five', ['three', 'eight'], 'Find the starfish.', 'five arms'),
      q('r2-order', 'What did Mia see first?', 'a crab', ['a starfish', 'a fish'], 'She saw the starfish THEN.', 'red crab'),
    ],
  },
  {
    id: 'turtles', year: 2, topic: 'ocean', kind: 'facts', title: 'Sea Turtle Babies',
    paras: [P('Sea turtles spend almost all of their lives in the ocean.', 'But a mother turtle comes back to the beach to lay her eggs.', 'She digs a hole in the sand with her flippers and lays about one hundred eggs.'), P('After about two months, the baby turtles hatch.', 'They dig their way out and race to the sea, usually at night.', 'The dark helps them hide from hungry birds.')],
    qs: [
      q('r1-find', 'Where does a mother turtle lay her eggs?', 'on the beach', ['in the sea', 'in a tree'], 'Read the second sentence.', 'back to the beach'),
      q('r1-find', 'About how many eggs does she lay?', 'one hundred', ['two', 'ten'], 'Find the number.', 'one hundred eggs'),
      q('r2-order', 'What do the babies do after they hatch?', 'race to the sea', ['lay eggs', 'dig a nest'], 'Read the second paragraph.', 'race to the sea'),
      q('r3-why', 'Why do the babies go at night?', 'to hide from birds', ['it is cooler', 'to see the moon'], 'The last sentence gives the reason.', 'dark helps'),
      q('r4-main', 'What is it mostly about?', 'how baby turtles start life', ['hungry birds', 'digging holes'], 'Birds and holes are details.'),
    ],
  },
  {
    id: 'bottle', year: 3, topic: 'ocean', kind: 'story', title: 'The Message in a Bottle',
    paras: [
      P('While building a sandcastle, Noah spotted something glinting in the waves.', 'He waded out and grabbed it: an old glass bottle with a cork in the top.', 'Inside was a rolled-up piece of paper.'),
      P('Mum helped him pull out the cork and unroll the paper.', 'The ink had faded, but they could still read it.', '"Hello! My name is Rosa. I am ten, and I live in New Zealand. If you find this, please write to me!"'),
      P('"New Zealand is right across the Tasman Sea," said Mum.', '"This bottle has travelled a very long way."', 'That night, Noah wrote the best letter of his life.'),
    ],
    qs: [
      q('r2-words', 'What does "glinting" mean?', 'shining', ['sinking', 'swimming'], 'Glass in sunny water flashes and shines.', 'glinting'),
      q('r1-find', 'Where does Rosa live?', 'New Zealand', ['in Noah\'s town', 'under the sea'], 'Read Rosa\'s message.', 'Hello!'),
      q('r3-clues', 'What clue shows the message was old?', 'the ink had faded', ['it was rolled up', 'it had a cork'], 'Ink fades over a long time.', 'faded'),
      q('r3-clues', 'Who did Noah write to?', 'Rosa', ['Mum', 'his teacher'], 'Rosa asked the finder to write to her.', 'best letter'),
      q('r1-feel', 'How did Noah feel about writing back?', 'excited', ['bored', 'angry'], '"The best letter of his life" shows he really cared.', 'best letter'),
    ],
  },
  {
    id: 'straws', year: 4, topic: 'ocean', kind: 'opinion', title: 'Say No to Plastic Straws',
    paras: [
      P('Every day, millions of plastic straws are used once and then thrown away.', 'We should stop using them.'),
      P('Plastic straws are a big problem for ocean animals.', 'Straws that end up in the sea can be swallowed by turtles, birds and fish, and can make them very sick.', 'A plastic straw can take hundreds of years to break down.'),
      P('There are easy ways to fix this.', 'You can use a metal or paper straw, or simply drink straight from the cup!'),
      P('Some people say that one straw won\'t make a difference.', 'But if every family made this small change, millions fewer straws would end up in our oceans.', 'Next time you order a drink, say, "No straw, please!"'),
    ],
    qs: [
      q('r4-purpose', 'Why was it written?', 'to persuade', ['to inform', 'to entertain'], 'It tries to make you change what you do.'),
      q('r4-main', 'What does the writer want you to do?', 'stop using plastic straws', ['go swimming', 'save turtles\' eggs'], 'The writer says it straight out near the start.', 'should stop'),
      q('r1-find', 'How long can a straw take to break down?', 'hundreds of years', ['one week', 'ten years'], 'Find "break down".', 'hundreds of years'),
      q('r3-why', 'Why are straws a problem for turtles?', 'they can swallow them', ['they block the sun', 'they are too loud'], 'Read the second paragraph.', 'swallowed'),
      q('r3-clues', 'How does the writer answer "one straw won\'t matter"?', 'lots of small changes add up', ['straws are tasty', 'turtles like straws'], 'Look for "But if every family...".', 'every family'),
    ],
  },

  /* ---------------- magic ---------------- */
  {
    id: 'bubbles', year: 1, topic: 'magic', kind: 'story', title: 'The Little Dragon',
    paras: [P('Ruby was a little red dragon.', 'She wanted to breathe fire like her mum.', 'She huffed and she puffed.', 'But only bubbles came out!', 'Ruby was sad.'), P('Then her friends saw the bubbles.', 'They laughed and played in them.', 'Ruby smiled. Bubbles were fun too!')],
    qs: [
      q('r1-find', 'What did Ruby want to do?', 'breathe fire', ['fly to the moon', 'eat cake'], 'Read the second sentence.', 'breathe fire'),
      q('r1-find', 'What came out when she puffed?', 'bubbles', ['fire', 'smoke'], 'Find the word "only".', 'only bubbles'),
      q('r1-feel', 'How did Ruby feel when only bubbles came out?', 'sad', ['happy', 'angry'], 'The story tells you.', 'Ruby was sad'),
      q('r1-feel', 'How did Ruby feel at the end?', 'happy', ['sad', 'scared'], 'She smiled. Her feelings changed!', 'Ruby smiled'),
    ],
  },
  {
    id: 'wizardhat', year: 2, topic: 'magic', kind: 'story', title: 'The Wizard\'s Hat',
    paras: [P('Old Wizard Bram had a tall blue hat with silver moons on it.', 'One windy morning, the hat blew off his head and landed on a goat.', 'The goat nibbled a silver moon and began to float!'), P('It drifted over the village, bleating loudly.', 'Bram waved his wand and said, "Down, goat, down!"', 'Slowly, the goat floated back to the ground, and Bram got his hat back.', 'From then on, he tied it on with string.')],
    qs: [
      q('r1-find', 'What was on Bram\'s hat?', 'silver moons', ['gold stars', 'red spots'], 'The first sentence tells you.', 'silver moons'),
      q('r3-why', 'Why did the hat come off?', 'it was windy', ['a goat took it', 'Bram threw it'], 'Find what kind of morning it was.', 'windy morning'),
      q('r3-why', 'What made the goat float?', 'nibbling a silver moon', ['the wind', 'Bram\'s wand'], 'Read what the goat did.', 'nibbled'),
      q('r2-words', 'What does "drifted" mean?', 'floated slowly', ['ran fast', 'fell down'], 'The goat was floating through the air.', 'drifted'),
      q('r3-why', 'Why did Bram tie his hat on?', 'so it wouldn\'t blow away', ['to look smart', 'to feed the goat'], 'Think about what happened to the hat.', 'tied it on'),
    ],
  },
  {
    id: 'well', year: 3, topic: 'magic', kind: 'story', title: 'The Wishing Well',
    paras: [
      P('In the middle of the forest stood an old stone well covered in moss.', 'People said that if you dropped in a coin and made a wish, it would come true, but only if the wish was for someone else.'),
      P('Tilly had one coin left, and she wanted a new bike more than anything.', 'But her friend Omar had been sick in bed for a week, and he was missing the school play.'),
      P('Tilly held the coin over the well for a long time.', 'Then she closed her eyes and whispered, "I wish Omar would get better."', 'The water sparkled like a thousand tiny stars.'),
      P('The next morning, Omar knocked on her door with a big smile.', '"I feel much better," he said.'),
    ],
    qs: [
      q('r1-find', 'What was the rule for wishes?', 'it had to be for someone else', ['you needed two coins', 'only at night'], 'Find "only if".', 'only if'),
      q('r3-clues', 'Why did Tilly hold the coin for a long time?', 'she was deciding what to wish', ['her arm was stuck', 'the coin was heavy'], 'She wanted a bike, but her friend was sick.', 'long time'),
      q('r3-clues', 'What kind of person is Tilly?', 'kind', ['greedy', 'lazy'], 'She used her last coin to help a friend.', 'I wish Omar'),
      q('r4-sayings', '"Sparkled like a thousand tiny stars" describes...', 'the water', ['the coin', 'Omar'], 'A simile compares two things. What sparkled?', 'sparkled'),
      q('r3-next', 'Did the wish come true?', 'yes, Omar got better', ['no, he stayed sick', 'Tilly got a bike'], 'Read the last paragraph.', 'much better'),
    ],
  },
  {
    id: 'bookshop', year: 4, topic: 'magic', kind: 'story', title: 'The Green Door',
    paras: [
      P('Ivy had walked past Mr Penn\'s bookshop a hundred times, but she had never noticed the small green door at the back.', 'Today it was open just a crack, and a warm, golden light spilled across the dusty floor.'),
      P('She glanced at Mr Penn.', 'He was snoring in his armchair, a newspaper over his face.', 'Ivy tiptoed to the door and peeked through.'),
      P('On the other side was a library so tall that its shelves disappeared into the clouds.', 'Books flapped through the air like birds, and a staircase spiralled up forever.', 'A book with a cracked red cover fluttered down and landed in her hands.', 'On the cover, in curly gold letters, was her own name.'),
      P('Ivy\'s heart thumped.', 'Behind her, Mr Penn gave a sleepy cough.'),
    ],
    qs: [
      q('r2-words', 'What does "spilled" mean here?', 'spread out', ['was dropped', 'got wet'], 'Light can\'t really spill, but it can spread across the floor.', 'spilled'),
      q('r3-clues', 'Why did Ivy tiptoe?', 'so she wouldn\'t wake Mr Penn', ['her shoes were wet', 'the floor was hot'], 'What was Mr Penn doing?', 'snoring'),
      q('r4-sayings', '"Books flapped through the air like birds" means the books...', 'were flying', ['were singing', 'had feathers'], 'It is a simile: the books moved the way birds do.', 'like birds'),
      q('r1-find', 'What was on the red book\'s cover?', 'Ivy\'s name', ['a map', 'a bird'], 'Read the end of the third paragraph.', 'her own name'),
      q('r1-feel', 'How did Ivy feel at the end?', 'nervous and excited', ['bored', 'sleepy'], 'A thumping heart is a clue.', 'heart thumped'),
      q('r3-next', 'What might happen next?', 'Mr Penn wakes up', ['Ivy goes to school', 'the door turns blue'], 'Mr Penn gave a sleepy cough.', 'sleepy cough'),
    ],
  },
  /* ---------------- Years 5 and 6 ---------------- */
  {
    id: 'echidna', year: 5, topic: 'animals', kind: 'facts', title: 'The Echidna: A Spiky Puzzle',
    paras: [
      P('At first glance, an echidna looks like a small, spiky ball with a long nose.', 'But this shy Australian animal is one of the strangest creatures on Earth.'),
      H('An egg-laying mammal', 'Echidnas are mammals, but unlike almost every other mammal, they lay eggs.', 'A mother lays a single soft egg and keeps it in a pouch on her belly.', 'After about ten days, a tiny baby called a puggle hatches.', 'It stays in the pouch until its spines start to grow.'),
      H('A sticky dinner', 'Echidnas have no teeth.', 'Instead, they use their strong claws to break open ant nests and termite mounds.', 'Then they flick out a long, sticky tongue to scoop up the insects.'),
      H('Staying safe', 'An echidna\'s spines are really stiff, thick hairs.', 'When danger comes, it curls into a prickly ball, or digs straight down into the soil until only its spines show.'),
    ],
    qs: [
      q('r4-main', 'What is the text mostly about?', 'the echidna and how it lives', ['ants and termites', 'how all mammals lay eggs'], 'Look at the title and the headings: they are all about the echidna.'),
      q('r1-find', 'What is a baby echidna called?', 'a puggle', ['a joey', 'a pup'], 'Look under "An egg-laying mammal".', 'called a puggle'),
      q('r2-words', 'What does "single" mean here?', 'just one', ['very soft', 'a few'], 'A mother lays a single egg, then one baby hatches.', 'single soft egg'),
      q('r3-why', 'Why does an echidna need a sticky tongue?', 'to scoop up insects, since it has no teeth', ['to clean its spines', 'to drink water'], 'Look under "A sticky dinner".', 'sticky tongue'),
      q('r1-find', 'What does an echidna do when danger comes?', 'curls up or digs down', ['runs up a tree', 'swims away'], 'Look under "Staying safe".', 'curls into'),
      q('r5-fact', '"One of the strangest creatures on Earth" is...', 'an opinion', ['a fact', 'a question'], '"Strangest" is what the writer thinks. Someone else might not agree.', 'strangest creatures'),
    ],
  },
  {
    id: 'blackout', year: 5, topic: 'space', kind: 'story', title: 'The Night the Lights Went Out',
    paras: [
      P('When the storm knocked out the power, the whole street went black.', 'Kai\'s little brother wailed, and Mum hunted through the drawers for candles.'),
      P('"Brilliant," muttered Kai\'s sister, Nell, staring at her dead phone. "Just brilliant."'),
      P('Kai pulled on his jacket and stepped into the backyard.', 'Above him, the clouds had cleared, and the sky was blazing with stars.', 'A pale, misty band stretched from one side of the sky to the other, like spilt milk.'),
      P('"Nell, come and look!" he called.', 'Nell sighed loudly, but she came out.', 'For a long moment, neither of them said a word.'),
      P('"That\'s the Milky Way," Nell whispered at last. "It\'s our galaxy. Every one of those stars is a sun."', 'Kai felt very small, and very lucky.'),
      P('When the lights flickered back on an hour later, Nell reached over and switched off the porch light.', '"Five more minutes," she said.'),
    ],
    qs: [
      q('r6-tone', 'When Nell says "Just brilliant," she really means...', 'this is annoying', ['this is wonderful', 'her phone works'], 'Her phone is dead. She says the opposite of what she means.', 'Just brilliant'),
      q('r2-words', 'What does "blazing" mean here?', 'shining brightly', ['burning down', 'very hot'], 'The sky was full of bright stars.', 'blazing with stars'),
      q('r4-sayings', '"Like spilt milk" describes...', 'the misty band across the sky', ['a mess in the kitchen', 'the storm clouds'], 'It is a simile. What was pale and misty?', 'spilt milk'),
      q('r1-find', 'What is the Milky Way?', 'our galaxy', ['a cloud', 'a comet'], 'Nell tells Kai.', 'our galaxy'),
      q('r1-feel', 'How did Kai feel looking at the stars?', 'small and lucky', ['bored', 'angry'], 'The story tells you.', 'very small'),
      q('r3-clues', 'Why did Nell switch off the porch light?', 'so they could keep looking at the stars', ['to save power', 'because Mum asked'], 'Lights make stars hard to see. What did she say next?', 'switched off the porch light'),
    ],
  },
  {
    id: 'teamsport', year: 5, topic: 'sport', kind: 'opinion', title: 'Why Every Kid Should Play a Team Sport',
    paras: [
      P('Every child in Australia should play at least one team sport.', 'Whether it is netball, soccer, cricket or basketball, being part of a team is one of the best experiences you can have.'),
      P('Firstly, team sport keeps you fit and healthy.', 'Kids who play sport run, jump and throw for hours without even noticing that they are exercising.'),
      P('Secondly, you learn to work with others.', 'A team only wins when everyone plays their part, passes the ball and listens to the coach.'),
      P('Finally, team sport teaches you how to lose.', 'Nobody wins every game, and learning to shake hands after a loss is a skill you will use for the rest of your life.'),
      P('Some people say that team sport is too competitive.', 'However, most junior clubs care more about fun and fairness than about winning.'),
      P('So grab your boots, find a local club, and give it a go!'),
    ],
    qs: [
      q('r4-purpose', 'Why was it written?', 'to persuade', ['to inform', 'to entertain'], 'It tries to get you to join a team: "give it a go!"'),
      q('r4-main', 'What is the writer\'s main opinion?', 'every child should play a team sport', ['netball is the best sport', 'winning matters most'], 'The first sentence says it. The rest gives reasons.', 'at least one team sport'),
      q('r5-fact', 'Which of these is an opinion?', 'a team is one of the best experiences', ['netball is a team sport', 'nobody wins every game'], 'Look for a word like "best": it is what the writer thinks.', 'best experiences'),
      q('r2-words', 'What does "competitive" mean here?', 'all about winning', ['very friendly', 'very tiring'], 'The next sentence talks about winning.', 'too competitive'),
      q('r3-why', 'How does the writer answer "too competitive"?', 'junior clubs care about fun and fairness', ['you will win more games', 'coaches are always kind'], 'Look for "However".', 'fun and fairness'),
      q('r1-find', 'What skill will you use for the rest of your life?', 'shaking hands after a loss', ['running fast', 'throwing a ball'], 'Look under the reason that starts "Finally".', 'rest of your life'),
    ],
  },
  {
    id: 'claw', year: 5, topic: 'dinos', kind: 'story', title: 'The Claw',
    paras: [
      P('The sun beat down on the dusty paddock as Ruby scraped at the red dirt with her brush.', 'She had been on the outback dinosaur dig for three days, and so far she had found nothing but rocks.'),
      P('"Patience," said Dr Okafor, the palaeontologist in charge. "Fossils have waited a hundred million years. They can wait a little longer."'),
      P('Ruby sighed and kept brushing.', 'Then her brush hit something smooth.', 'Slowly, carefully, she swept away the dirt.', 'A long, curved shape appeared, shiny and dark, with a sharp point at one end.'),
      P('"Dr Okafor!" she called, trying not to shout. "I think it\'s a claw!"'),
      P('Dr Okafor knelt beside her and peered at it through a magnifying glass for a long time.', 'Then a huge grin spread across her face.', '"Ruby," she said, "you may have just found a new kind of dinosaur."'),
    ],
    qs: [
      q('r5-figure', '"The sun beat down" means...', 'it was very hot and sunny', ['the sun hit Ruby', 'it was raining'], 'The sun can\'t really beat. It means it shone down hard.', 'sun beat down'),
      q('r2-words', 'What is a palaeontologist?', 'a scientist who studies fossils', ['a kind of dinosaur', 'a farmer'], 'She is in charge of a dinosaur dig.', 'palaeontologist in charge'),
      q('r5-char', 'What is Ruby like?', 'patient and careful', ['lazy and careless', 'bossy and loud'], 'She kept brushing, slowly and carefully.', 'Slowly, carefully'),
      q('r1-find', 'What did Ruby find?', 'a claw', ['a tooth', 'an egg'], 'Read what she called out.', 'it\'s a claw'),
      q('r1-feel', 'How did Dr Okafor feel about the claw?', 'delighted', ['annoyed', 'bored'], 'Look at her face.', 'huge grin'),
      q('r6-theme', 'What is the message of the story?', 'patience pays off', ['digging is boring', 'always shout when you find something'], 'Three days of nothing, but she kept going.'),
    ],
  },
  {
    id: 'nightreef', year: 5, topic: 'ocean', kind: 'poem', title: 'The Reef at Night',
    paras: [
      P('When the sun slips under the sea', 'and the reef turns blue and grey,', 'the night shift starts to wake up', 'from where it hid all day.'),
      P('The coral opens tiny arms', 'to catch what drifts nearby,', 'a moray eel slides from its cave', 'with one unblinking eye.'),
      P('A parrotfish blows a slimy bubble', 'and tucks itself inside,', 'while the octopus, master of disguise,', 'turns rock-coloured to hide.'),
      P('So when you snorkel in the sun', 'and think you\'ve seen it all,', 'remember half the reef is waiting', 'for the night to fall.'),
    ],
    qs: [
      q('r5-figure', '"The night shift starts to wake up" means...', 'night animals become busy', ['workers arrive', 'the sun rises'], 'A night shift works at night. Which creatures come out at night?', 'night shift'),
      q('r1-find', 'Where does the parrotfish sleep?', 'inside a slimy bubble', ['in a cave', 'under the sand'], 'Read the third verse.', 'slimy bubble'),
      q('r2-words', 'What does "unblinking" mean?', 'not closing', ['very sleepy', 'blinking fast'], 'Un- means not.', 'unblinking eye'),
      q('r5-figure', '"Master of disguise" tells you the octopus...', 'is very good at hiding', ['wears a mask', 'is the boss of the reef'], 'Read the next line.', 'master of disguise'),
      q('r3-why', 'Why does the octopus turn rock-coloured?', 'so it is hard to see', ['because it is cold', 'to look pretty'], 'The line tells you why.', 'rock-coloured'),
      q('r4-main', 'What is the poem mostly about?', 'what happens on the reef at night', ['snorkelling in the day', 'how coral grows'], 'Every verse is about the reef after dark.'),
    ],
  },
  {
    id: 'broom', year: 5, topic: 'magic', kind: 'story', title: 'The Borrowed Broom',
    paras: [
      P('Hazel was not allowed to touch Grandma\'s broom.', 'It leaned in the corner of the kitchen, old and crooked, with bristles that twitched whenever someone walked past.'),
      P('But Grandma had gone to the market, and the broom seemed to be watching Hazel with interest.', '"Just one tiny ride," Hazel whispered. "Around the garden. She\'ll never know."'),
      P('The moment she sat on it, the broom shot straight up through the open window.', 'The garden shrank to the size of a postage stamp.', 'Hazel clung on, her knuckles white and her stomach somewhere near her shoes.'),
      P('"Down!" she shouted. "Please, please go down!"', 'The broom did a lazy loop around a cloud, then zoomed home and dropped Hazel in a pile of leaves.'),
      P('Grandma was standing at the gate with her shopping bags.', 'She raised one eyebrow.', '"I see you\'ve met Twiggy," she said. "Tomorrow, I\'ll teach you how to steer."'),
    ],
    qs: [
      q('r5-figure', '"The garden shrank to the size of a postage stamp" shows...', 'she was very high up', ['the garden got smaller', 'she was posting a letter'], 'The garden didn\'t really shrink. It looked tiny from far above.', 'postage stamp'),
      q('r5-figure', '"Her stomach somewhere near her shoes" means...', 'she felt sick with fright', ['she dropped her lunch', 'she was hungry'], 'It is an exaggeration for a sinking, scared feeling.', 'stomach somewhere'),
      q('r6-tone', 'What is Hazel\'s tone when she shouts "Please, please go down!"?', 'pleading', ['bossy', 'calm'], 'Saying "please" twice is begging.', 'Please, please'),
      q('r3-clues', 'Who is Twiggy?', 'the broom', ['Grandma\'s cat', 'Hazel\'s friend'], 'What had Hazel just ridden?', 'met Twiggy'),
      q('r5-char', 'What is Grandma like?', 'calm and understanding', ['angry and strict', 'scared and upset'], 'She doesn\'t shout. She offers to teach Hazel.', 'how to steer'),
      q('r3-next', 'What will probably happen tomorrow?', 'Grandma teaches Hazel to fly the broom', ['Hazel is sent to her room', 'the broom flies away for good'], 'Read the last thing Grandma says.', 'how to steer'),
    ],
  },
  {
    id: 'magpie', year: 6, topic: 'animals', kind: 'story', title: 'Swooping Season',
    paras: [
      P('Every September, the magpie in the big gum tree on Banksia Street declared war on Theo.', 'The moment his bike rolled past, a black-and-white shape would dive out of the branches, wings whooshing, beak snapping just above his helmet.'),
      P('"I\'m going to get that bird," Theo announced, slamming his bag down on the kitchen table. "Tomorrow I\'ll take a water pistol and soak it."'),
      P('Nan put down her cup of tea.', '"Have you ever wondered why it swoops?" she asked.', 'Theo shrugged. "Because it\'s evil?"'),
      P('"Because it\'s a dad," said Nan. "Somewhere in that tree is a nest full of chicks. He doesn\'t know you\'re just riding to school. He thinks you\'re a giant coming for his babies."'),
      P('Theo thought about that.', 'The next morning, he left five minutes early and took the long way round, past the park.', 'It added a few minutes to his ride, but nothing swooped.'),
      P('Weeks later, he spotted three fluffy grey young magpies hopping clumsily across the oval, squawking for food.', 'Their dad stood guard nearby, and this time, he didn\'t even look at Theo.'),
    ],
    qs: [
      q('r5-figure', '"Declared war on Theo" means the magpie...', 'kept attacking him', ['wrote him a letter', 'made friends with him'], 'It is a metaphor. Read what the magpie did when he rode past.', 'declared war'),
      q('r5-char', 'At the start, what is Theo like?', 'angry and wanting revenge', ['calm and patient', 'scared of Nan'], 'What does he plan to do to the bird?', 'get that bird'),
      q('r3-why', 'Why does the magpie swoop?', 'to protect its chicks', ['because it is evil', 'to steal Theo\'s lunch'], 'Nan explains it.', 'nest full of chicks'),
      q('r3-clues', 'How did Theo solve the problem?', 'he went a different way to school', ['he soaked the magpie', 'he stopped riding'], 'Read what he did the next morning.', 'long way round'),
      q('r3-clues', 'Why did the magpie ignore Theo at the end?', 'its chicks had grown up', ['it was asleep', 'Theo had a water pistol'], 'What had happened to the chicks by then?', 'didn\'t even look'),
      q('r6-theme', 'What is the message of the story?', 'try to understand why others act as they do', ['magpies are dangerous', 'always carry a water pistol'], 'Theo stopped being angry once he understood the magpie.'),
    ],
  },
  {
    id: 'mars', year: 6, topic: 'space', kind: 'facts', title: 'Mars: Our Next Home?',
    paras: [
      P('Mars is the fourth planet from the Sun, and for hundreds of years, people have wondered whether we could one day live there.', 'Space agencies are now planning to send astronauts to Mars, but it would be one of the hardest journeys humans have ever attempted.'),
      H('A long way from home', 'Depending on where the planets are in their orbits, the trip could take six to nine months.', 'Astronauts would need to carry all their food, water and air with them, because there would be nowhere to stop on the way.'),
      H('A cold, red desert', 'Mars gets its rusty colour from iron in its dust.', 'Its air is very thin and mostly carbon dioxide, so humans could not breathe it.', 'The average temperature is about minus 60 degrees Celsius.'),
      H('Why go?', 'Scientists believe Mars once had rivers and lakes.', 'If tiny living things ever existed there, finding signs of them would tell us that life might be common in the universe.'),
      H('Is it worth it?', 'Some people argue that the money should be spent on solving problems on Earth instead.', 'Others say that exploring space has always led to inventions that help us at home.', 'What do you think?'),
    ],
    qs: [
      q('r4-main', 'Which heading tells you about the weather on Mars?', 'A cold, red desert', ['Why go?', 'A long way from home'], 'Headings tell you what each part is about.'),
      q('r1-find', 'Why is Mars red?', 'there is iron in its dust', ['it is very hot', 'its rivers are red'], 'Look under "A cold, red desert".', 'rusty colour'),
      q('r3-why', 'Why couldn\'t humans breathe on Mars?', 'its air is thin and mostly carbon dioxide', ['it is too windy', 'it has too much oxygen'], 'Look under "A cold, red desert".', 'mostly carbon dioxide'),
      q('r2-words', 'What does "attempted" mean?', 'tried', ['finished', 'forgotten'], 'Nobody has been to Mars yet.', 'attempted'),
      q('r5-fact', '"Exploring space has always led to useful inventions" is...', 'what some people say', ['a proven fact', 'a question'], 'The writer says "Others say": it is their view.', 'Others say'),
      q('r6-writer', 'Why does the writer end by asking what you think?', 'to get you to make up your own mind', ['to test your maths', 'because the facts are wrong'], 'The last part gives both sides, then asks you.', 'What do you think'),
    ],
  },
  {
    id: 'pass', year: 6, topic: 'sport', kind: 'story', title: 'The Pass',
    paras: [
      P('There was one minute left in the grand final, and the Kestrels were level with the Sharks at two goals each.', 'The crowd stamped on the metal stands so hard that the whole ground seemed to shake.'),
      P('Lena dribbled the ball down the left wing, past one defender, then another.', 'This was her moment.', 'She had scored in every game that season, and everyone expected her to shoot.'),
      P('But out of the corner of her eye, Lena saw Sophie standing alone near the far post.', 'Sophie was the quietest player on the team.', 'She had spent most of the season on the bench, and she had never scored a goal.'),
      P('Two Sharks defenders closed in on Lena like a pair of jaws.', 'She had a split second to decide.'),
      P('Lena chipped the ball across the box.', 'Sophie blinked, stuck out her foot, and the ball bounced off her boot and rolled, almost lazily, into the corner of the net.'),
      P('The siren sounded.', 'For a moment Sophie just stood there, as if she couldn\'t believe it.', 'Then the whole team buried her in a cheering, screaming hug, and Lena cheered the loudest of all.'),
    ],
    qs: [
      q('r6-tone', 'What is the mood at the start?', 'tense and exciting', ['calm and peaceful', 'sad and gloomy'], 'One minute left, a tied score and a shaking ground.', 'stamped on the metal stands'),
      q('r3-why', 'Why did everyone expect Lena to shoot?', 'she had scored in every game', ['she was the captain', 'Sophie was hurt'], 'Read the second paragraph.', 'every game that season'),
      q('r4-sayings', '"Closed in on Lena like a pair of jaws" means the defenders...', 'came at her from both sides', ['tried to bite her', 'were real sharks'], 'It is a simile: two defenders, like a top and bottom jaw.', 'pair of jaws'),
      q('r5-char', 'What does passing to Sophie show about Lena?', 'she puts the team first', ['she was scared to shoot', 'she couldn\'t see the goal'], 'She gave up her own chance so a teammate could score.', 'chipped the ball'),
      q('r1-feel', 'How did Sophie feel when she scored?', 'shocked, then thrilled', ['bored', 'angry'], 'She just stood there at first.', 'couldn\'t believe it'),
      q('r6-theme', 'What is the message of the story?', 'helping others can matter more than glory', ['always take the shot', 'quiet players can\'t score'], 'Lena could have been the hero, but she chose to help Sophie.'),
    ],
  },
  {
    id: 'feathers', year: 6, topic: 'dinos', kind: 'facts', title: 'Dinosaurs with Feathers',
    paras: [
      P('For more than a hundred years, books and films showed dinosaurs as giant lizards with scaly, grey-green skin.', 'But in the last few decades, new discoveries have changed that picture completely.'),
      H('The first feathers', 'In 1996, a farmer in China found the fossil of a small dinosaur called Sinosauropteryx.', 'Around its body was a fuzzy layer of thin, hair-like feathers, pressed into the rock.', 'It was the first time feathers had been found on a dinosaur that was clearly not a bird.'),
      H('Colours from the past', 'Scientists have even worked out what colour some dinosaurs were.', 'By studying tiny shapes inside fossil feathers with powerful microscopes, they found that Sinosauropteryx had a tail striped with reddish-brown and white.'),
      H('Not just for flying', 'Most feathered dinosaurs could not fly.', 'Their feathers probably kept them warm, helped them show off to a mate, or kept their eggs cosy in the nest.'),
      H('Living dinosaurs', 'Today, most scientists agree that birds are a kind of dinosaur.', 'So the next time a pigeon pecks at your chips, remember: you are being robbed by a dinosaur!'),
    ],
    qs: [
      q('r4-main', 'What is the main idea of the text?', 'many dinosaurs had feathers', ['all dinosaurs were grey', 'pigeons steal chips'], 'Every part of the text is about dinosaur feathers.'),
      q('r1-find', 'Where was Sinosauropteryx found?', 'in China', ['in Australia', 'in a museum'], 'Look under "The first feathers".', 'farmer in China'),
      q('r2-words', 'What does "decades" mean?', 'periods of ten years', ['dinosaur bones', 'scientists'], 'It is a measure of time, like a century.', 'few decades'),
      q('r1-find', 'Besides flying, what could feathers be for?', 'keeping warm and showing off', ['digging and swimming', 'scaring away birds'], 'Look under "Not just for flying".', 'kept them warm'),
      q('r5-fact', 'In "Their feathers probably kept them warm", what does "probably" show?', 'scientists are not completely sure', ['it is definitely true', 'it is the writer\'s joke'], '"Probably" means likely, but not proven.', 'probably'),
      q('r6-writer', 'Why does the writer end with a pigeon stealing chips?', 'to make the idea fun and easy to picture', ['to warn you about pigeons', 'to sell bird seed'], 'It is a funny, everyday picture of a bird being a dinosaur.', 'pecks at your chips'),
    ],
  },
  {
    id: 'balloons', year: 6, topic: 'ocean', kind: 'opinion', title: 'Let\'s Stop Releasing Balloons',
    paras: [
      P('At weddings, school events and other celebrations, people sometimes let go of hundreds of balloons and watch them drift into the sky.', 'It looks beautiful, but what goes up must come down, and balloon releases should be banned.'),
      P('Firstly, balloons are deadly to sea life.', 'Many released balloons end up in the ocean, where sea turtles mistake the floating rubber for jellyfish, one of their favourite foods.', 'Seabirds swallow them too, and the strings can tangle around their wings and necks.'),
      P('Secondly, there is no such thing as a truly safe balloon.', 'Some are sold as "biodegradable", but they can take months or even years to break down in salt water, which is plenty of time to harm an animal.'),
      P('Supporters of balloon releases say they are a harmless way to remember someone or to celebrate.', 'However, there are better choices that do no damage at all, such as blowing bubbles, planting a tree or lighting candles.'),
      P('Some places in Australia already have laws against large balloon releases.', 'It is time for everyone else to follow.', 'Let\'s keep our celebrations colourful, and our oceans clean.'),
    ],
    qs: [
      q('r4-purpose', 'Why was it written?', 'to persuade', ['to inform', 'to entertain'], 'It argues that something "should be banned".'),
      q('r4-main', 'What does the writer want?', 'balloon releases to be banned', ['more balloons at weddings', 'turtles to eat more jellyfish'], 'The writer says it at the end of the first paragraph.', 'should be banned'),
      q('r4-sayings', 'The saying "what goes up must come down" reminds us that the balloons...', 'land somewhere, often in the sea', ['float up for ever', 'are very cheap'], 'Read where released balloons end up.', 'must come down'),
      q('r3-why', 'Why do turtles swallow balloons?', 'they think they are jellyfish', ['they like the taste of rubber', 'they are tangled in the strings'], 'Read the second paragraph.', 'mistake the floating rubber'),
      q('r2-words', 'What does "biodegradable" mean?', 'able to break down naturally', ['made of rubber', 'safe to eat'], 'Read the rest of the sentence: "take months or even years to break down".', 'biodegradable'),
      q('r6-writer', 'How does the writer deal with the other side\'s view?', 'suggests better choices instead', ['ignores it', 'agrees with it'], 'Look for "However".', 'better choices'),
    ],
  },
  {
    id: 'mapmaker', year: 6, topic: 'magic', kind: 'story', title: 'The Mapmaker\'s Apprentice',
    paras: [
      P('Nobody in the town of Wyncombe knew how old the mapmaker was.', 'Some said she had drawn the first map of the world; others said she had simply forgotten to stop living.'),
      P('Ezra had been her apprentice for a year, but she had never let him touch the map in the locked glass case.', 'It showed a coastline he had never seen, with islands that drifted across the paper when no one was looking.'),
      P('One stormy night, the mapmaker did not come home.', 'Her lamp was cold, and a note lay on the workbench in her spidery writing: "If I am not back by the full moon, follow the blue island."'),
      P('Ezra\'s hands shook as he unlocked the case.', 'On the map, a tiny blue island was creeping towards the edge of the paper, and beside it, so small he almost missed it, was a dot of red ink in the shape of a boat.'),
      P('He took a deep breath, rolled up the map and pulled on his coat.', 'Outside, the rain had stopped, and a full, silver moon was rising over the harbour.'),
    ],
    qs: [
      q('r2-words', 'What is an apprentice?', 'someone learning a job from an expert', ['a kind of map', 'a sailor'], 'Ezra works for the mapmaker, but isn\'t allowed to touch the special map yet.', 'her apprentice'),
      q('r5-figure', '"Forgotten to stop living" is a funny way of saying she was...', 'very, very old', ['very forgetful', 'very sick'], 'It is an exaggeration about her age.', 'forgotten to stop'),
      q('r6-tone', 'What is the mood of the story?', 'mysterious', ['silly', 'peaceful'], 'A stormy night, a missing mapmaker and a magic map.'),
      q('r3-clues', 'Who might the red boat on the map be?', 'the mapmaker', ['a storm', 'Ezra'], 'She is missing, and her note says to follow the blue island.', 'shape of a boat'),
      q('r5-char', 'What does Ezra\'s choice show about him?', 'he is brave and loyal', ['he is greedy', 'he is lazy'], 'His hands shook, but he went anyway, to find her.', 'deep breath'),
      q('r3-next', 'What will Ezra probably do next?', 'follow the blue island to find her', ['go back to bed', 'sell the map'], 'The note said "by the full moon". What is rising?', 'silver moon'),
    ],
  },

]
export const PASSAGE: Record<string, Passage> = Object.fromEntries(PASSAGES.map((p) => [p.id, p]))

/** Every sentence (or poem line) in order, numbered from 0. Headings are not sentences. */
export const sentences = (p: Passage): string[] => p.paras.flatMap((x) => x.s)
/** The number of the sentence a question's evidence points to, or -1. */
export function evidence(p: Passage, pq: PQ): number {
  if (!pq.ev) return -1
  return sentences(p).findIndex((s) => s.includes(pq.ev!))
}
/** Words in the text, for a "about N words" label */
export const wordCount = (p: Passage) => sentences(p).join(' ').split(/\s+/).length

/** The text read aloud, in order: the title, then each heading and sentence. Read to me highlights these words. */
export const readOrder = (p: Passage): string[] => [p.title, ...p.paras.flatMap((x) => (x.h ? [x.h, ...x.s] : x.s))]
/** The words of one piece of text, as shown and as timed in the audio */
export const words = (s: string): string[] => s.split(/\s+/).filter(Boolean)

/* ---------------- what a child has read ---------------- */
/** Saved with the child's states under READ_KEY. */
export interface ReadState {
  kind: 'read'
  /** topics the child likes; unset until they have been asked */
  likes?: Topic[]
  /**
   * passages finished: best score (right first time, out of), when last read, how many times read, and at the
   * last read, how many "show me where" sentences the child found by themselves, out of how many asked
   */
  done: Record<string, { right: number; of: number; at: number; n: number; found?: number; finds?: number }>
  /** readings out loud, marked by speech-to-text (src/english/readAloud.ts), newest last */
  aloud?: AloudRead[]
}
/**
 * A reading out loud: words right of those reached, how far they got, words right a minute, and words to practise.
 * Read live: words tapped to hear (helped), words put right by the child, and tricky words then said right.
 */
export interface AloudRead { id: string; at: number; right: number; of: number; reached: number; total: number; wcpm: number; tricky: string[]; helped?: number; selfFixed?: number; practised?: string[] }
/** Readings out loud kept for the report */
export const ALOUD_KEEP = 60
export const READ_KEY = 'read'
export const newRead = (): ReadState => ({ kind: 'read', done: {} })

/**
 * Passages for a child at this English year, best first: ones not read yet before ones read, their year
 * before an easier year before a harder one, and topics they like first. Read ones come back oldest first.
 */
export function readingList(st: ReadState, wy: number): Passage[] {
  const likes = st.likes?.length ? st.likes : TOPICS.map((t) => t.id)
  const near = PASSAGES.filter((p) => Math.abs(p.year - wy) <= 1 || (wy === 1 && p.year <= 2))
  const yearRank = (p: Passage) => (p.year === wy ? 0 : p.year < wy ? 1 : 2)
  const key = (p: Passage): number[] => {
    const d = st.done[p.id]
    return [d ? 1 : 0, d ? d.at : 0, yearRank(p), likes.includes(p.topic) ? 0 : 1]
  }
  return near.sort((a, b) => {
    const ka = key(a), kb = key(b)
    for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] - kb[i]
    return 0
  })
}
