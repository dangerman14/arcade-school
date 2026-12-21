/*
 * Reading comprehension, Years 1 to 6 (Australian Curriculum: English, Literacy strand, "Interpreting,
 * analysing, evaluating"). Each question is a short text of one or two sentences, a line each, then a
 * question about it on its own line, so it plays in every arcade game that asks plain questions.
 *
 * The texts are written by hand. {G} and {B} are swapped for a girl's and a boy's name, so the same text
 * reads a little differently each time. Answers stay within 11 characters to fit the games' buttons.
 */
import type { Skill, Question, Tier, YearLevel } from '../curriculum/types'
import { pick, shuffle } from '../curriculum/util'

const GIRLS = ['Mia', 'Zara', 'Ava', 'Ruby', 'Isla', 'Chloe', 'Lily', 'Grace']
const BOYS = ['Sam', 'Leo', 'Ben', 'Noah', 'Jack', 'Ollie', 'Max', 'Hugo']

/** tier, text (a line per sentence), question, answer, two wrong answers, hint */
export type Item = [Tier, string, string, string, string, string, string?]

/** A question from one of the skill's texts at this tier, with fresh names. */
function ask(skill: string, items: Item[], t: Tier, why: string): Question {
  const pool = items.filter((i) => i[0] === t)
  const [, text, q, a, w1, w2, hint] = pick(pool.length ? pool : items)
  const g = pick(GIRLS), b = pick(BOYS)
  const fill = (s: string) => s.replace(/\{G\}/g, g).replace(/\{B\}/g, b)
  const answer = fill(a)
  return { skill, prompt: `${fill(text)}\n${fill(q)}`, answer, choices: shuffle([answer, fill(w1), fill(w2)]), hint: fill(hint ?? why), numeric: false }
}

/* ---------------- Year 1 ---------------- */
const FIND: Item[] = [
  [1, '{G} has a red ball.', 'What colour is the ball?', 'red', 'blue', 'green', 'It says "a red ball".'],
  [1, '{B} sat on the mat.', 'Where did {B} sit?', 'on the mat', 'on a bed', 'on a log', 'It says he sat on the mat.'],
  [1, 'The cat is in the box.', 'Where is the cat?', 'in the box', 'on the bed', 'up a tree', 'It says the cat is in the box.'],
  [1, '{G} has two pet fish.', 'How many fish does she have?', 'two', 'one', 'three', 'It says "two pet fish".'],
  [1, '{B} ate a pie for lunch.', 'What did {B} eat?', 'a pie', 'a cake', 'an apple', 'It says he ate a pie.'],
  [1, 'Dad has a big blue van.', 'What does Dad have?', 'a van', 'a bus', 'a bike', 'It says Dad has a van.'],
  [2, '{G} has a cat and a dog.\nThe dog is called Max.', 'Who is Max?', 'the dog', 'the cat', '{G}', 'The second sentence says the dog is called Max.'],
  [2, '{B} has a hat and a kite.\nThe kite is red.', 'What is red?', 'the kite', 'the hat', '{B}', 'The second sentence says the kite is red.'],
  [2, '{G} put her shoes by the door.\nShe put her bag on the bed.', 'Where is the bag?', 'on the bed', 'by the door', 'in the car', 'The second sentence tells where the bag is.'],
  [2, 'The frog sat on a log.\nThe duck swam in the pond.', 'Who was on the log?', 'the frog', 'the duck', 'the fish', 'The first sentence says the frog sat on a log.'],
  [2, '{B} likes apples.\nHis sister likes pears.', 'What does {B} like?', 'apples', 'pears', 'plums', 'Pears are what his sister likes. {B} likes apples.'],
  [2, 'Nan made a cake.\nPop made the tea.', 'Who made the cake?', 'Nan', 'Pop', 'Mum', 'The first sentence says Nan made the cake.'],
  [3, '{G} did not take her hat.\nShe took her coat.', 'What did {G} take?', 'her coat', 'her hat', 'her bag', 'Look for "not": she did NOT take her hat, so she took her coat.'],
  [3, 'The dog is not in the yard.\nIt is in the shed.', 'Where is the dog?', 'in the shed', 'in the yard', 'in the car', 'It is NOT in the yard. The second sentence says it is in the shed.'],
  [3, '{B} has three cats.\nHis friend has one cat.', 'How many cats does {B} have?', 'three', 'one', 'four', 'One cat is his friend\'s. {B} has three.'],
  [3, '{G} wanted a red bike.\nShe got a blue one.', 'What colour is her bike?', 'blue', 'red', 'green', 'She wanted red, but she GOT blue.'],
  [3, 'Mum and {B} went to the beach.\nDad stayed at home.', 'Who stayed at home?', 'Dad', 'Mum', '{B}', 'The second sentence says Dad stayed at home.'],
  [3, 'The big dog is brown.\nThe little dog is white.', 'What colour is the little dog?', 'white', 'brown', 'black', 'Brown is the big dog. The little dog is white.'],
]
const FEEL: Item[] = [
  [1, '{G} got a new puppy.\nShe gave it a big hug.', 'How does {G} feel?', 'happy', 'sad', 'angry', 'A new puppy and a big hug: she feels happy.'],
  [1, '{B} dropped his ice cream.\nHe began to cry.', 'How does {B} feel?', 'sad', 'happy', 'proud', 'Crying is a clue that he feels sad.'],
  [1, 'It was very late.\n{G} yawned and rubbed her eyes.', 'How does {G} feel?', 'tired', 'angry', 'happy', 'Yawning and rubbing your eyes are clues that you are tired.'],
  [1, '{B} heard a loud bang in the dark.\nHe hid under his blanket.', 'How does {B} feel?', 'scared', 'happy', 'proud', 'Hiding is a clue that he is scared.'],
  [1, '{G} won the race.\nShe jumped up and cheered.', 'How does {G} feel?', 'happy', 'sad', 'scared', 'Cheering is a clue that she is happy.'],
  [2, 'Someone took {B}\'s ball.\nHe stamped his feet.', 'How does {B} feel?', 'angry', 'happy', 'sleepy', 'Stamping your feet is a clue that you are angry.'],
  [2, 'Tomorrow is {G}\'s birthday.\nShe can\'t wait!', 'How does {G} feel?', 'excited', 'bored', 'sad', '"She can\'t wait!" is a clue that she is excited.'],
  [2, '{B} drew a great picture.\nHe showed it to everyone.', 'How does {B} feel?', 'proud', 'scared', 'sad', 'Showing everyone your work is a clue that you are proud of it.'],
  [2, '{G} could not find her mum at the shop.\nHer lip began to shake.', 'How does {G} feel?', 'worried', 'proud', 'happy', 'She is lost, and her lip shakes: she is worried.'],
  [2, 'The box moved by itself!\n{B}\'s eyes went wide.', 'How does {B} feel?', 'surprised', 'bored', 'sleepy', 'Wide eyes are a clue that something surprised him.'],
  [3, '{G} was sad when her kite broke.\nThen Dad fixed it.', 'How does {G} feel now?', 'happy', 'sad', 'angry', 'She WAS sad, but Dad fixed the kite, so now she feels happy.'],
  [3, '{B} was scared of the big slide.\nHe went down it and laughed.', 'How did {B} feel at the end?', 'happy', 'scared', 'angry', 'He was scared at first, but laughing at the end shows he was happy.'],
  [3, '{G} won the game.\n{B} lost and stomped off.', 'How does {B} feel?', 'angry', 'happy', 'proud', 'He lost and stomped off: he feels angry.'],
  [3, '{G} had to give a talk.\nHer hands were shaking.', 'How does {G} feel?', 'nervous', 'sleepy', 'bored', 'Shaking hands before a talk are a clue that she is nervous.'],
  [3, 'The puppy chewed {B}\'s shoe.\n{B} frowned at the puppy.', 'How does {B} feel?', 'annoyed', 'happy', 'proud', 'A frown is a clue that he is annoyed.'],
]

/* ---------------- Year 2 ---------------- */
const ORDER: Item[] = [
  [1, '{B} put on his socks.\nThen he put on his shoes.', 'What did he put on first?', 'socks', 'shoes', 'a hat', '"Then" tells you the shoes came after the socks.'],
  [1, '{G} mixed the cake.\nThen she baked it.', 'What did {G} do first?', 'mixed it', 'baked it', 'ate it', '"Then" tells you baking came second.'],
  [1, 'The bell rang.\nThe children went inside.', 'What happened first?', 'bell rang', 'went inside', 'it rained', 'The first sentence tells what happened first.'],
  [1, '{B} brushed his teeth.\nThen he went to bed.', 'What did {B} do first?', 'brush teeth', 'go to bed', 'have a bath', '"Then" tells you bed came after his teeth.'],
  [1, 'First {G} planted a seed.\nNext she watered it.', 'What did she do next?', 'water it', 'plant it', 'pick it', '"Next" comes after "First".'],
  [2, '{B} had lunch after his swim.', 'What did {B} do first?', 'swam', 'had lunch', 'slept', '"After his swim" means the swim came first, even though it is said last.'],
  [2, 'Before school, {G} fed the dog.', 'What did {G} do first?', 'fed the dog', 'school', 'read a book', '"Before school" means she fed the dog first.'],
  [2, '{B} washed his hands before dinner.', 'What did {B} do first?', 'washed', 'ate dinner', 'slept', '"Before dinner" means he washed first.'],
  [2, 'After the rain stopped, we went out.', 'What happened first?', 'rain ended', 'we went out', 'it snowed', '"After the rain stopped" means the rain ended first.'],
  [2, '{G} read a book after she had a bath.', 'What did {G} do first?', 'had a bath', 'read a book', 'went out', '"After she had a bath" means the bath came first.'],
  [3, '{B} ate dinner.\nBefore that, he played soccer.', 'Which came first?', 'soccer', 'dinner', 'bed', '"Before that" means soccer came before dinner.'],
  [3, 'We went to the zoo after the park.\nThen we went home.', 'Where did we go first?', 'the park', 'the zoo', 'home', 'The zoo was AFTER the park, so the park was first.'],
  [3, '{G} wrote a letter.\nBut first she found a pen.', 'What did {G} do first?', 'found a pen', 'wrote', 'posted it', '"But first" tells you she found a pen before writing.'],
  [3, 'The cake went in the oven.\nBefore that, {B} mixed it.', 'What happened first?', 'mixed it', 'baked it', 'ate it', '"Before that" means he mixed it before it went in the oven.'],
  [3, 'After the movie, we had ice cream.\nBefore the movie, we had pizza.', 'What came first?', 'pizza', 'the movie', 'ice cream', 'Pizza was before the movie, and ice cream was after it.'],
]
const WORDS: Item[] = [
  [1, 'The mouse was tiny.\nIt fit in my hand.', 'What does "tiny" mean?', 'very small', 'very fast', 'very old', 'It fit in a hand, so tiny means very small.'],
  [1, 'The soup was boiling.\nSteam came off the top.', 'What does "boiling" mean?', 'very hot', 'very cold', 'very salty', 'Steam is a clue: boiling means very hot.'],
  [1, '{B} was starving.\nHe ate three sandwiches.', 'What does "starving" mean?', 'very hungry', 'very tired', 'very cold', 'Three sandwiches is a clue: starving means very hungry.'],
  [1, 'The room was silent.\nNo one made a sound.', 'What does "silent" mean?', 'very quiet', 'very dark', 'very big', '"No one made a sound" tells you silent means very quiet.'],
  [1, 'The giant was enormous.\nHe was taller than a house.', 'What does "enormous" mean?', 'very big', 'very kind', 'very old', 'Taller than a house: enormous means very big.'],
  [2, '{G} was exhausted after the race.\nShe lay down and slept.', 'What does "exhausted" mean?', 'very tired', 'very happy', 'very fast', 'She lay down and slept, so exhausted means very tired.'],
  [2, '{B} was furious.\nHe slammed the door.', 'What does "furious" mean?', 'very angry', 'very sleepy', 'very sorry', 'Slamming the door is a clue: furious means very angry.'],
  [2, 'The puppy was timid.\nIt hid behind the chair.', 'What does "timid" mean?', 'shy', 'brave', 'loud', 'Hiding is a clue: timid means shy.'],
  [2, 'The old bread was stale.\nIt was hard and dry.', 'What does "stale" mean?', 'not fresh', 'very soft', 'very sweet', 'Old, hard and dry: stale means not fresh.'],
  [2, '{G} gave a huge grin.\nShe was so pleased.', 'What is a "grin"?', 'a smile', 'a frown', 'a yawn', 'She was pleased, so a grin is a big smile.'],
  [2, 'The sun was dazzling.\n{G} had to cover her eyes.', 'What does "dazzling" mean?', 'very bright', 'very small', 'very cold', 'She covered her eyes, so dazzling means very bright.'],
  [3, 'We had to hurry.\nThe bus was about to go.', 'What does "hurry" mean?', 'go fast', 'go slow', 'stop', 'The bus was about to leave, so hurry means go fast.'],
  [3, 'The cat crept across the floor.\nIt did not make a sound.', 'What does "crept" mean?', 'sneaked', 'jumped', 'ran', 'It made no sound, so crept means moved quietly, or sneaked.'],
  [3, 'The bat flew out of the cave.\nIt hung upside down to sleep.', 'What is the bat here?', 'an animal', 'a stick', 'a ball', 'Some words mean two things. This bat flies and sleeps: it is an animal.'],
  [3, '{B} will train for the race.\nHe runs every day.', 'What does "train" mean here?', 'practise', 'a railway', 'a bus', 'Some words mean two things. Here, train means to practise.'],
  [3, 'The river bank was muddy.\nThe ducks sat on it.', 'What is the bank here?', 'riverside', 'a money box', 'a bench', 'A river bank is the land at the side of a river, not a bank for money.'],
]
const WHO: Item[] = [
  [1, '{B} has a dog.\nHe walks it every day.', 'Who is "he"?', '{B}', 'the dog', 'Dad', '"He" stands for {B}, the boy who has the dog.'],
  [1, '{G} found a shell.\nShe gave it to Mum.', 'What did she give to Mum?', 'a shell', 'a hat', 'a cake', '"It" stands for the shell she found.'],
  [1, 'The birds made a nest.\nThey sat in it all day.', 'Who are "they"?', 'the birds', 'the eggs', 'the kids', '"They" stands for the birds.'],
  [1, 'Mum lost her keys.\n{G} found them.', 'What did {G} find?', 'the keys', 'Mum', 'her bag', '"Them" stands for Mum\'s keys.'],
  [1, '{B} and {G} went to the pool.\nThey swam all day.', 'Who swam?', 'both', 'only {B}', 'only {G}', '"They" means {B} and {G}, so both of them swam.'],
  [2, '{B} gave {G} his apple.\nShe ate it.', 'Who ate the apple?', '{G}', '{B}', 'Mum', '"She" is the girl: {G}.'],
  [2, '{G} helped {B} with his kite.\nHe said thank you.', 'Who said thank you?', '{B}', '{G}', 'Dad', '"He" is the boy: {B}.'],
  [2, '{G} told Dad a joke.\nHe laughed and laughed.', 'Who laughed?', 'Dad', '{G}', 'Mum', '"He" is Dad.'],
  [2, '{B} sat next to Nan.\nShe read him a story.', 'Who read the story?', 'Nan', '{B}', 'Mum', '"She" is Nan, and "him" is {B}.'],
  [2, '{G} gave {B} her pencil.', 'Whose pencil was it?', '{G}', '{B}', 'Dad', '"Her pencil" means it belonged to {G}.'],
  [3, 'The dog chased the cat.\nIt ran up a tree.', 'What ran up the tree?', 'the cat', 'the dog', 'a bird', 'The cat was being chased, so it ran up the tree to get away.'],
  [3, 'The kids thanked their teacher.\nShe had made them a cake.', 'Who made the cake?', 'the teacher', 'the kids', 'Mum', '"She" is the teacher, and "them" is the kids.'],
  [3, '{G} and her mum fed the ducks.\nThey quacked loudly.', 'Who quacked?', 'the ducks', '{G}', 'Mum', 'Only ducks quack, so "they" means the ducks here.'],
  [3, 'Dad\'s car would not start.\n{G} helped him fix it.', 'What did they fix?', 'the car', 'Dad', 'a bike', '"It" is the car that would not start. "Him" is Dad.'],
  [3, 'The girls ate their lunch.\nThen they played.', 'Whose lunch was it?', 'the girls\'', 'the boys\'', 'Mum\'s', '"Their lunch" means the lunch belonged to the girls.'],
]

/* ---------------- Year 3 ---------------- */
const WHY: Item[] = [
  [1, '{B} wore a coat because it was cold.', 'Why did {B} wear a coat?', 'it was cold', 'it was hot', 'it was new', 'The word "because" gives the reason.'],
  [1, 'The plant died because no one watered it.', 'Why did the plant die?', 'no water', 'too windy', 'it was old', 'The word "because" gives the reason.'],
  [1, '{G} ran because she was late.', 'Why did {G} run?', 'was late', 'was cold', 'was lost', 'The word "because" gives the reason.'],
  [1, 'The ice cream melted because it was hot.', 'Why did it melt?', 'it was hot', 'it was old', 'it was big', 'The word "because" gives the reason.'],
  [1, '{B} could not see, so he put on his glasses.', 'Why did he put on glasses?', 'to see', 'to swim', 'to sleep', '"So" joins the reason (he could not see) to what he did.'],
  [2, 'The ice cream melted.\nIt was a very hot day.', 'Why did it melt?', 'it was hot', 'it was old', 'it fell', 'The second sentence gives the reason: it was a hot day.'],
  [2, '{G} fell off her bike.\nShe hit a big rock.', 'Why did {G} fall?', 'hit a rock', 'went slow', 'it rained', 'The second sentence tells why she fell.'],
  [2, 'All the windows were wet.\nIt had rained all night.', 'Why were they wet?', 'rain', 'a hose', 'the sea', 'The second sentence tells why: it had rained.'],
  [2, '{B} got a gold star.\nHe read the most books.', 'Why did {B} get a star?', 'read a lot', 'was tall', 'was late', 'He read the most books, so he got the star.'],
  [2, 'The baby woke up.\nThe dog had barked loudly.', 'What woke the baby?', 'the dog', 'the rain', 'a phone', 'The second sentence tells why: the dog barked.'],
  [3, 'The wind blew hard.\nOur tent fell down.', 'What did the wind do?', 'tent fell', 'it rained', 'we swam', 'The tent fell because the wind blew hard.'],
  [3, '{G} forgot her hat at the beach.\nThat night her nose was red.', 'Why was her nose red?', 'sunburn', 'a cold', 'paint', 'No hat at the beach: the sun burnt her nose. You have to put the clues together.'],
  [3, '{B} ate too many lollies.\nLater he had a sore tummy.', 'Why was his tummy sore?', 'lollies', 'the rain', 'running', 'Too many lollies made his tummy sore.'],
  [3, 'The road was icy.\nThe cars drove slowly.', 'Why did cars go slowly?', 'icy road', 'no fuel', 'a race', 'Ice is slippery, so the cars went slowly.'],
  [3, '{G} left the gate open.\nThe dog ran away.', 'How did the dog get out?', 'open gate', 'a hole', 'it jumped', 'The gate was left open, so the dog could get out.'],
]
const CLUES: Item[] = [
  [1, '{G} put on her raincoat and boots.', 'What is the weather like?', 'rainy', 'sunny', 'hot', 'A raincoat and boots are clues that it is raining.'],
  [1, '{B} grabbed his towel and goggles.', 'Where is {B} going?', 'swimming', 'to bed', 'to school', 'A towel and goggles are clues that he is going swimming.'],
  [1, 'The plates were empty.\nEveryone patted their tummies.', 'What had they just done?', 'eaten', 'slept', 'swum', 'Empty plates and full tummies: they had just eaten.'],
  [1, 'Dad lit the candles on the cake.\nWe sang to Nan.', 'What is happening?', 'a birthday', 'a race', 'bedtime', 'Candles on a cake and singing are clues: it is a birthday.'],
  [1, '{B}\'s shoes were covered in mud.', 'Where has {B} been?', 'outside', 'in bed', 'in the bath', 'Mud is a clue that he has been outside.'],
  [2, 'The leaves were orange and falling.\nIt was getting cold.', 'What season is it?', 'autumn', 'summer', 'spring', 'Falling leaves and cooler days are clues for autumn.'],
  [2, '{G} whispered and tiptoed past the cot.', 'Why was she quiet?', 'baby asleep', 'she was sad', 'it was dark', 'A cot is a baby\'s bed: she was quiet so the baby could sleep.'],
  [2, 'The shop was dark.\nThe door was locked.', 'Is the shop open?', 'closed', 'open', 'busy', 'Dark and locked are clues that the shop is closed.'],
  [2, 'Mum looked at the clock.\n"Hurry, or we\'ll miss the bus!"', 'Are they early or late?', 'late', 'early', 'lost', '"Hurry" is a clue that they are running late.'],
  [2, '{B} held his nose.\nThe bin had not been emptied.', 'How did the bin smell?', 'bad', 'nice', 'sweet', 'Holding your nose is a clue that something smells bad.'],
  [3, '{G} said, "Great, more rain."\nShe frowned at the window.', 'How does she really feel?', 'fed up', 'excited', 'sleepy', 'Her words say "great", but her frown shows she is fed up with the rain.'],
  [3, '{B} looked under his pillow.\nHis tooth was gone, but a coin was there!', 'Who had come?', 'tooth fairy', 'Santa', 'the dog', 'A lost tooth swapped for a coin: the tooth fairy.'],
  [3, 'Black clouds filled the sky.\nThere was a flash, then a rumble.', 'What is coming?', 'a storm', 'a party', 'a picnic', 'Black clouds, a flash and a rumble are clues for a storm.'],
  [3, '{G} had flour on her nose.\nThe kitchen smelt sweet.', 'What was she doing?', 'baking', 'painting', 'swimming', 'Flour and a sweet smell are clues that she was baking.'],
  [3, '{B}\'s team cheered.\nHe held up a shiny cup.', 'What happened?', 'they won', 'they lost', 'it rained', 'Cheering and a shiny cup (a trophy) are clues that they won.'],
]
const NEXT: Item[] = [
  [1, '{B} kicked the ball hard.\nIt flew towards the window.', 'What might happen next?', 'it breaks', 'it melts', 'it grows', 'A hard ball flying at a window might break it.'],
  [1, 'Dark clouds filled the sky.\n{G} felt a drop on her arm.', 'What might happen next?', 'it rains', 'it\'s sunny', 'it gets hot', 'Dark clouds and a drop are clues that rain is coming.'],
  [1, '{G} was so tired.\nShe got into bed.', 'What might happen next?', 'she sleeps', 'she swims', 'she runs', 'Tired and in bed: next she will go to sleep.'],
  [1, 'The dog saw a cat.\nIts ears went up.', 'What might the dog do?', 'chase it', 'sleep', 'eat grass', 'Dogs often chase cats, and its ears went up.'],
  [1, '{B} put bread in the toaster.\nHe got out the butter.', 'What will {B} do?', 'eat toast', 'go to bed', 'have a bath', 'Bread in the toaster and butter: he is making toast.'],
  [2, '{G} left her ice cream in the sun.\nShe went to play.', 'What will happen to it?', 'it melts', 'it grows', 'it freezes', 'Ice cream left in the sun melts.'],
  [2, 'The baby\'s lip began to wobble.\nHer eyes filled with tears.', 'What might happen next?', 'she cries', 'she laughs', 'she sleeps', 'A wobbly lip and tears are clues that she will cry.'],
  [2, '{B} stepped onto the ice.\nHis feet started to slide.', 'What might happen next?', 'he falls', 'he flies', 'he swims', 'Sliding feet on ice: he might fall.'],
  [2, 'Mum looked at the muddy dog.\nThen she got a bucket and soap.', 'What will the dog get?', 'a bath', 'a walk', 'a bone', 'A bucket and soap for a muddy dog: it is bath time.'],
  [2, '{G} put her tooth under her pillow.\nThen she went to sleep.', 'What will she find?', 'a coin', 'a cat', 'a shoe', 'Tooth under the pillow: the tooth fairy leaves a coin.'],
  [3, '{B} always forgets his hat.\nToday is sports day.', 'What might {B} forget?', 'his hat', 'his lunch', 'his shoes', 'He ALWAYS forgets his hat, so he will probably forget it today.'],
  [3, '{G} saved her money for weeks.\nToday she went to the toy shop.', 'What will she do?', 'buy a toy', 'sell toys', 'go to bed', 'She saved up and went to the toy shop: she will buy a toy.'],
  [3, 'The sandcastle was close to the water.\nThe waves were getting bigger.', 'What might happen?', 'washes away', 'gets bigger', 'turns gold', 'Bigger waves close to a sandcastle will wash it away.'],
  [3, '{B} heard the ice cream van.\nHe ran to get his money.', 'What will {B} buy?', 'ice cream', 'a bike', 'a book', 'He heard the ice cream van and got his money.'],
  [3, 'The puppy saw the open gate.\nIts tail began to wag.', 'What might it do?', 'run out', 'sleep', 'eat', 'An excited puppy and an open gate: it might run out.'],
]

/* ---------------- Year 4 ---------------- */
const MAIN: Item[] = [
  [1, 'Bees fly from flower to flower.\nThey make honey in their hive.', 'What is it mostly about?', 'bees', 'flowers', 'trees', 'Both sentences are about bees.'],
  [1, 'Koalas sleep for most of the day.\nThey eat gum leaves at night.', 'What is it mostly about?', 'koalas', 'gum trees', 'the night', 'Both sentences tell you about koalas.'],
  [1, 'Penguins cannot fly.\nThey use their wings to swim.', 'What is it mostly about?', 'penguins', 'flying', 'fish', 'Both sentences tell you about penguins.'],
  [1, 'Kangaroos hop on big back legs.\nMothers carry joeys in a pouch.', 'What is it mostly about?', 'kangaroos', 'pouches', 'legs', 'Pouches and legs are details. Both sentences are about kangaroos.'],
  [1, 'Some lizards can drop their tails.\nThis helps them escape from birds.', 'What is it mostly about?', 'lizards', 'birds', 'snakes', 'Birds are a detail. Both sentences are about lizards.'],
  [2, 'Frogs lay eggs in water.\nThe eggs hatch into tadpoles.', 'What is it mostly about?', 'baby frogs', 'fish eggs', 'ponds', 'It tells how frogs start life: baby frogs.'],
  [2, 'Wash your hands before you eat.\nIt stops germs making you sick.', 'What is it mostly about?', 'clean hands', 'eating', 'being sick', 'The main idea is washing your hands. The rest tells why.'],
  [2, 'Long ago, people wrote with feathers.\nThey dipped them in ink.', 'What is it mostly about?', 'old pens', 'birds', 'letters', 'Feathers dipped in ink were the pens of long ago.'],
  [2, 'Recycling turns old things into new.\nOld paper can become new paper.', 'What is it mostly about?', 'recycling', 'books', 'trees', 'Paper is one example. The main idea is recycling.'],
  [2, 'The sun gives us light.\nIt also keeps the Earth warm.', 'What is it mostly about?', 'the sun', 'the moon', 'the Earth', 'Both sentences tell what the sun does.'],
  [3, 'Dogs can smell far better than people.\nSome dogs help find lost hikers.', 'Which is the best title?', 'Super Noses', 'Lost Hikers', 'Cat Tricks', 'A good title fits the whole text: it is about dogs\' amazing noses.'],
  [3, 'Camels can go days without water.\nTheir humps store fat for energy.', 'Which is the best title?', 'Camels', 'Drinking', 'The Beach', 'A good title fits the whole text: both sentences are about camels.'],
  [3, 'Volcanoes are mountains with hot rock inside.\nWhen they erupt, lava flows out.', 'Which is the best title?', 'Volcanoes', 'Snow Peaks', 'Rock Pools', 'A good title fits the whole text: it is all about volcanoes.'],
  [3, 'Some trees lose their leaves in autumn.\nOthers stay green all year.', 'Which is the best title?', 'Tree Leaves', 'Autumn Fun', 'Green Paint', 'A good title fits the whole text: it is about what trees do with their leaves.'],
  [3, 'Spiders spin webs from silk.\nInsects get stuck in the sticky threads.', 'Which is the best title?', 'Spider Webs', 'Insects', 'Silk Shirts', 'A good title fits the whole text: it is about spider webs.'],
]
const PQ = 'Why was it written?'
const PURPOSE: Item[] = [
  [1, 'Sharks have rows of sharp teeth.\nThey grow new ones all the time.', PQ, 'inform', 'entertain', 'persuade', 'It gives facts about sharks, so it was written to inform.'],
  [1, 'Bats sleep upside down in the day.', PQ, 'inform', 'entertain', 'persuade', 'It gives a fact about bats, so it was written to inform.'],
  [1, 'Emus are birds that cannot fly.', PQ, 'inform', 'entertain', 'persuade', 'It gives a fact about emus, so it was written to inform.'],
  [1, 'Once upon a time, a pig wore a crown.\nHe ruled the whole farm.', PQ, 'entertain', 'inform', 'persuade', '"Once upon a time" starts a story, so it was written to entertain.'],
  [1, 'The dragon sneezed.\nThe whole castle caught fire!', PQ, 'entertain', 'inform', 'persuade', 'It is a made-up story, so it was written to entertain.'],
  [1, 'What do you call a sleepy dinosaur?\nA dino-snore!', PQ, 'entertain', 'inform', 'persuade', 'A joke is written to entertain.'],
  [2, 'You should eat more fruit.\nIt is the best snack ever!', PQ, 'persuade', 'inform', 'entertain', '"You should" tries to get you to do something: it is written to persuade.'],
  [2, 'Come to our school fair!\nIt will be the most fun ever.', PQ, 'persuade', 'inform', 'entertain', 'It tries to get you to come: it is written to persuade.'],
  [2, 'Everyone needs a pet.\nGet a puppy today!', PQ, 'persuade', 'inform', 'entertain', 'It tries to get you to buy a puppy: it is written to persuade.'],
  [2, 'Buy Zoom Shoes.\nThey make you run faster!', PQ, 'persuade', 'inform', 'entertain', 'It is an ad trying to get you to buy something: it is written to persuade.'],
  [2, '{G} the cat wanted to fly.\nShe flapped her paws very hard.', PQ, 'entertain', 'inform', 'persuade', 'A made-up story about a cat is written to entertain.'],
  [2, 'The library opens at nine.\nIt closes at five.', PQ, 'inform', 'persuade', 'entertain', 'It gives facts (opening times), so it was written to inform.'],
  [3, 'Bike helmets keep your head safe.\nAlways wear one when you ride!', PQ, 'persuade', 'inform', 'entertain', 'It has a fact, but "Always wear one!" tries to get you to do something: persuade.'],
  [3, 'Did you know an octopus has three hearts?\nIt also has blue blood.', PQ, 'inform', 'persuade', 'entertain', 'It starts with a question, but it gives facts: it was written to inform.'],
  [3, 'Our town needs a new pool.\nThe old one is far too small.', PQ, 'persuade', 'inform', 'entertain', 'It argues that the town NEEDS something: it is written to persuade.'],
  [3, 'A tiny ant carried a huge crumb.\nAll the other ants cheered.', PQ, 'entertain', 'inform', 'persuade', 'Ants don\'t really cheer: it is a story, written to entertain.'],
  [3, 'Turn off the tap to save water.\nEvery drop counts!', PQ, 'persuade', 'inform', 'entertain', 'It tells you what to do and why: it is written to persuade.'],
  [3, 'Lightning is hotter than the sun.\nIt heats the air around it.', PQ, 'inform', 'entertain', 'persuade', 'Surprising, but true facts: it was written to inform.'],
]
const SAYINGS: Item[] = [
  [1, '{B} was as quick as a cheetah.', 'What does it mean?', 'very fast', 'very spotty', 'very hungry', 'Cheetahs are very fast. "As quick as" compares him to one.'],
  [1, 'The baby was as light as a feather.', 'What does it mean?', 'not heavy', 'very loud', 'very tall', 'Feathers weigh almost nothing, so the baby was not heavy.'],
  [1, '{G} was as busy as a bee.', 'What does it mean?', 'very busy', 'very stripy', 'very small', 'Bees work all day. It means she was very busy.'],
  [1, 'The night was as dark as coal.', 'What was the night like?', 'very dark', 'very cold', 'very dusty', 'Coal is black, so the night was very dark.'],
  [1, 'The pillow was as soft as a cloud.', 'What does it mean?', 'very soft', 'very wet', 'very high', 'Clouds look soft and fluffy, so the pillow was very soft.'],
  [2, 'It is raining cats and dogs!', 'What does it mean?', 'heavy rain', 'pets fall', 'light rain', 'It is a saying. It means it is raining very hard.'],
  [2, '{B} has a heart of gold.', 'What does it mean?', 'very kind', 'very rich', 'very sick', 'It is a saying. A heart of gold means very kind.'],
  [2, '{G} got cold feet before the show.', 'What does it mean?', 'nervous', 'chilly', 'sleepy', 'It is a saying. Cold feet means feeling nervous about doing something.'],
  [2, 'Dad said, "Hold your horses!"', 'What does Dad mean?', 'wait', 'go riding', 'hurry up', 'It is a saying. "Hold your horses" means wait or slow down.'],
  [2, 'The test was a piece of cake.', 'What was the test like?', 'very easy', 'very sweet', 'very hard', 'It is a saying. A piece of cake means very easy.'],
  [3, '"You hit the nail on the head!"', 'What does it mean?', 'correct', 'you hit it', 'you missed', 'It is a saying. It means you got it exactly right.'],
  [3, '{G} let the cat out of the bag.', 'What did she do?', 'told secret', 'freed a cat', 'lost a bag', 'It is a saying. It means she told a secret.'],
  [3, '{B} was over the moon about his gift.', 'How did he feel?', 'very happy', 'in space', 'very tired', 'It is a saying. Over the moon means very happy.'],
  [3, 'Time flies when you\'re having fun.', 'What does it mean?', 'goes fast', 'has wings', 'stops', 'It is a saying. Time seems to go fast when you enjoy yourself.'],
  [3, 'Mum said, "Break a leg!" before {G}\'s play.', 'What did Mum mean?', 'good luck', 'be careful', 'go home', 'It is a saying actors use. It means good luck.'],
  [3, 'Our classroom was a zoo today.', 'What was it like?', 'very noisy', 'had animals', 'very quiet', 'It is not a real zoo. It means the class was wild and noisy.'],
]

/* ---------------- Year 5 ---------------- */
const FQ = 'Is it a fact or an opinion?', FW = 'Which word shows it is an opinion?', FS = 'Which sentence is an opinion?'
const FACT: Item[] = [
  [1, 'Sydney is a city in Australia.', FQ, 'fact', 'opinion', 'a question', 'You can check it on a map, so it is a fact.'],
  [1, 'Sydney is the best city in the world.', FQ, 'opinion', 'fact', 'a question', '"Best" is what someone thinks. Not everyone would agree.'],
  [1, 'Water freezes at zero degrees.', FQ, 'fact', 'opinion', 'a question', 'You can test it, so it is a fact.'],
  [1, 'Winter is the most boring season.', FQ, 'opinion', 'fact', 'a question', '"Boring" is what someone feels. Others might love winter.'],
  [1, 'A spider has eight legs.', FQ, 'fact', 'opinion', 'a question', 'You can count them, so it is a fact.'],
  [1, 'Pizza is the tastiest food ever.', FQ, 'opinion', 'fact', 'a question', '"Tastiest" is what someone thinks. It can\'t be proved.'],
  [2, 'Soccer is the best sport to play.', FW, 'best', 'sport', 'play', '"Best" shows what the writer thinks.'],
  [2, 'Broccoli is a disgusting vegetable.', FW, 'disgusting', 'vegetable', 'is', '"Disgusting" is a feeling, not a fact.'],
  [2, 'Everyone should learn to swim.', FW, 'should', 'learn', 'swim', '"Should" tells you what the writer thinks people ought to do.'],
  [2, 'The new movie is really exciting.', FW, 'exciting', 'movie', 'new', '"Exciting" is what the writer felt. Others might be bored.'],
  [2, 'Cats make much better pets than fish.', FW, 'better', 'pets', 'fish', '"Better" is a judgement, so it is an opinion.'],
  [2, 'Our school has a beautiful garden.', FW, 'beautiful', 'school', 'garden', '"Beautiful" is what the writer thinks of it.'],
  [3, 'Koalas eat gum leaves.\nThey are the cutest animals.', FS, 'the second', 'the first', 'both', 'You can check what koalas eat. "Cutest" is just what the writer thinks.'],
  [3, 'Homework is a waste of time.\nMost schools give homework.', FS, 'the first', 'the second', 'both', '"A waste of time" is a view. The second can be checked.'],
  [3, 'The beach is the best place.\nIt has sand and waves.', FS, 'the first', 'the second', 'both', '"Best" is an opinion. Sand and waves are facts.'],
  [3, 'The Moon goes around the Earth.\nIt looks lovely when it is full.', FS, 'the second', 'the first', 'both', '"Lovely" is what the writer thinks. The first is a fact.'],
  [3, 'Chess is a game for two players.\nIt is more fun than cards.', FS, 'the second', 'the first', 'both', '"More fun" is an opinion. The first can be checked.'],
  [3, 'Rugby is too rough for kids.\nIt is played with an oval ball.', FS, 'the first', 'the second', 'both', '"Too rough" is a view. The ball\'s shape is a fact.'],
]
const CQ = (x: string) => `What is ${x} like?`
const CHAR: Item[] = [
  [1, '{G} handed in a wallet she found.', CQ('{G}'), 'honest', 'greedy', 'lazy', 'She gave back something that wasn\'t hers: she is honest.'],
  [1, '{B} gave half his lunch to a friend.', CQ('{B}'), 'generous', 'selfish', 'shy', 'Giving away what you have is generous.'],
  [1, '{G} jumped in to save a drowning dog.', CQ('{G}'), 'brave', 'cowardly', 'lazy', 'She did something dangerous to help: she is brave.'],
  [1, '{B} always says please and thank you.', CQ('{B}'), 'polite', 'rude', 'bossy', 'Please and thank you are good manners: he is polite.'],
  [1, '{G} waited an hour without a fuss.', CQ('{G}'), 'patient', 'grumpy', 'bossy', 'Waiting calmly is being patient.'],
  [1, '{B} asks questions about everything.', CQ('{B}'), 'curious', 'bored', 'lazy', 'Wanting to know about everything is being curious.'],
  [2, '{B} kept the biggest slice for himself.\nHe didn\'t share any.', CQ('{B}'), 'selfish', 'generous', 'kind', 'Keeping the most for yourself is selfish.'],
  [2, '{G} told everyone what to do.\nShe never let others choose.', CQ('{G}'), 'bossy', 'shy', 'patient', 'Always telling others what to do is bossy.'],
  [2, '{B} left his bike out in the rain.\nHe lost his hat too.', CQ('{B}'), 'careless', 'careful', 'honest', 'He doesn\'t look after his things: careless.'],
  [2, '{G} practised piano every day.\nShe kept going for a whole year.', CQ('{G}'), 'determined', 'lazy', 'careless', 'Sticking at something for a long time shows she is determined.'],
  [2, '{B} hid behind Mum at the party.\nHe spoke only in a whisper.', CQ('{B}'), 'shy', 'bossy', 'rude', 'Hiding and whispering are clues that he is shy.'],
  [2, '{G} broke a vase.\nShe said sorry and paid for it.', CQ('{G}'), 'responsible', 'careless', 'sneaky', 'She owned up and fixed it: that is responsible.'],
  [3, '{G} laughed when {B} fell over.\nThen she just walked away.', CQ('{G}'), 'unkind', 'helpful', 'brave', 'Laughing and not helping is unkind.'],
  [3, '{B} was scared of heights.\nStill, he climbed to the top.', CQ('{B}'), 'brave', 'cowardly', 'lazy', 'Being brave isn\'t having no fear. It\'s doing it anyway.'],
  [3, '{G} said, "It was my fault."\nNo one had seen her do it.', CQ('{G}'), 'honest', 'sneaky', 'bossy', 'She could have kept quiet, but she told the truth.'],
  [3, '{B} saw a new kid alone.\nHe asked him to join the game.', CQ('{B}'), 'friendly', 'shy', 'rude', 'Including someone new is friendly.'],
  [3, '{G} wouldn\'t give up on the puzzle.\nAt midnight, she finished it.', CQ('{G}'), 'determined', 'lazy', 'careless', 'Not giving up shows she is determined.'],
  [3, '{B} said he\'d help, then hid.\nHe does it every time.', CQ('{B}'), 'unreliable', 'helpful', 'honest', 'You can\'t count on him: he is unreliable.'],
]
const MEAN = 'What does it mean?'
const FIGURE: Item[] = [
  [1, '"I\'ve told you a million times!"', MEAN, 'many times', 'a million', 'once', 'It is an exaggeration (hyperbole): it means many, many times.'],
  [1, '{B}\'s school bag weighed a tonne.', MEAN, 'very heavy', 'very light', 'very full', 'A bag can\'t really weigh a tonne. It is an exaggeration for very heavy.'],
  [1, '{G} was so hungry she could eat a horse.', MEAN, 'very hungry', 'has a horse', 'not hungry', 'It is an exaggeration: she was very hungry.'],
  [1, 'The queue went on forever.', MEAN, 'very long', 'very short', 'very fast', 'Nothing really goes on forever. It means very long.'],
  [1, '{B} was dying of thirst after the run.', MEAN, 'thirsty', 'sick', 'sleepy', 'He wasn\'t really dying. It is an exaggeration for very thirsty.'],
  [2, 'The wind howled at the window.', 'What does "howled" tell you?', 'it was loud', 'it was wet', 'it was calm', 'The wind is given an animal\'s noise (personification): it was loud and wild.'],
  [2, 'The old car coughed and died.', 'What happened to the car?', 'it stopped', 'it got sick', 'it sped up', 'Cars can\'t cough or die. It means it spluttered and stopped.'],
  [2, 'The sun smiled down on us.', 'What was the day like?', 'sunny', 'stormy', 'dark', 'The sun can\'t smile. It means it was a bright, sunny day.'],
  [2, 'The leaves danced in the breeze.', 'What were the leaves doing?', 'moving', 'sleeping', 'growing', 'Leaves can\'t dance. It means they moved about in the wind.'],
  [2, 'My alarm clock screamed at me.', MEAN, 'it was loud', 'it broke', 'it was soft', 'Clocks can\'t scream. It means it rang very loudly.'],
  [2, 'The stairs groaned under Dad\'s feet.', 'What did the stairs do?', 'creaked', 'broke', 'sang', 'Stairs can\'t groan. It means they creaked.'],
  [3, '{B} is a walking dictionary.', MEAN, 'knows words', 'is a book', 'walks a lot', 'It is a metaphor: he knows lots of words, like a dictionary does.'],
  [3, 'The classroom was an oven today.', MEAN, 'very hot', 'had food', 'very cold', 'It is a metaphor: the room was as hot as an oven.'],
  [3, 'Mum is a real night owl.', MEAN, 'stays up', 'has wings', 'eats mice', 'It is a metaphor: like an owl, she stays up late.'],
  [3, '{G}\'s bedroom was a pigsty.', MEAN, 'very messy', 'had pigs', 'very clean', 'It is a metaphor: the room was as messy as a pig\'s pen.'],
  [3, 'The maths test was a breeze.', MEAN, 'very easy', 'very windy', 'very hard', 'It is a metaphor: it was as easy as a breeze blowing by.'],
  [3, 'The giant had a heart of stone.', MEAN, 'very unkind', 'strong', 'sick', 'It is a metaphor: his heart was hard and cold, so he was unkind.'],
]

/* ---------------- Year 6 ---------------- */
const TQ = 'What is the message?'
const THEME: Item[] = [
  [1, 'The hare raced ahead, then napped.\nThe slow tortoise won.', TQ, 'keep going', 'run fast', 'sleep more', 'The tortoise never stopped. Slow and steady wins.'],
  [1, '{B} told one lie, then another.\nSoon he was in big trouble.', TQ, 'be honest', 'tell jokes', 'hide things', 'His lies made things worse, so the message is to be honest.'],
  [1, '{G} fell off her bike again and again.\nAt last she rode it.', TQ, 'never quit', 'buy a bike', 'stay home', 'She kept trying until she did it.'],
  [1, 'No ant could lift the crumb alone.\nTogether, they carried it.', TQ, 'teamwork', 'eat crumbs', 'be strong', 'They did it together: teamwork.'],
  [1, '{B} shared his new toys.\nSoon everyone wanted to play.', TQ, 'share', 'be rich', 'hide toys', 'Sharing made him friends.'],
  [2, 'The boy cried "Wolf!" for fun.\nWhen a wolf came, nobody helped.', TQ, 'be honest', 'run fast', 'keep sheep', 'After his tricks, no one believed him: tell the truth.'],
  [2, '{B} rushed his model to go and play.\nIt fell apart the next day.', TQ, 'take care', 'play more', 'buy models', 'Rushing ruined it. Take care over your work.'],
  [2, '{G} saved a little every week.\nBy summer she had enough.', TQ, 'save up', 'spend it', 'give up', 'Saving a little at a time adds up.'],
  [2, 'The ant worked all summer.\nThe grasshopper played, then starved.', TQ, 'plan ahead', 'play more', 'sing songs', 'The ant got ready for winter. Plan ahead.'],
  [2, 'The crow dropped pebbles in the jug.\nThe water rose, and it drank.', TQ, 'be clever', 'drink more', 'give up', 'It solved the problem by thinking: use your brain.'],
  [3, '{B} cheated to win the game.\nHe won, but he felt empty.', TQ, 'play fair', 'always win', 'try harder', 'Winning by cheating didn\'t feel good. Play fair.'],
  [3, '{G} chose the scruffy dog.\nIt became her best friend.', TQ, 'don\'t judge', 'get a dog', 'wash dogs', 'She didn\'t judge it by its looks.'],
  [3, 'The tall tree mocked the reed.\nIn the storm, the tree fell; the reed bent.', TQ, 'be flexible', 'grow tall', 'stay still', 'The reed bent and survived. Being flexible can be stronger.'],
  [3, 'Two kids wanted the last swing.\nThey took turns and both had fun.', TQ, 'take turns', 'be first', 'go home', 'Taking turns meant they both won.'],
  [3, 'The lion let the mouse go.\nLater, the mouse freed the lion.', TQ, 'help others', 'eat mice', 'be a lion', 'Even the small can help, and kindness comes back.'],
  [3, '{B} helped an old man up the hill.\nThe man turned out to be a king.', TQ, 'be kind', 'climb hills', 'find kings', 'Kindness to anyone can be rewarded.'],
]
const MQ = 'What is the mood?'
const TONE: Item[] = [
  [1, 'The house was dark and silent.\nA door creaked open.', MQ, 'spooky', 'cheerful', 'silly', 'Dark, silent and a creaking door make it spooky.'],
  [1, 'Balloons bobbed and music played.\nEveryone was laughing.', MQ, 'cheerful', 'spooky', 'sad', 'Balloons, music and laughing make it cheerful.'],
  [1, 'Rain fell on the empty park.\nThe swings hung still.', MQ, 'gloomy', 'exciting', 'funny', 'Rain, empty and still make it feel gloomy.'],
  [1, 'Birds sang softly by the lake.\nThe water was calm.', MQ, 'peaceful', 'scary', 'angry', 'Soft songs and calm water make it peaceful.'],
  [1, 'The crowd roared as the ball flew.\nIt was the final kick!', MQ, 'exciting', 'sleepy', 'gloomy', 'A roaring crowd and a final kick make it exciting.'],
  [2, 'Shadows crept across the floor.', 'Which word makes it creepy?', 'crept', 'floor', 'across', 'Shadows that "creep" sound alive and sneaky.'],
  [2, 'The lake lay calm in the morning sun.', 'Which word makes it peaceful?', 'calm', 'lake', 'morning', '"Calm" sets a peaceful mood.'],
  [2, 'Thunder crashed over the hills.', 'Which word makes it frightening?', 'crashed', 'over', 'hills', '"Crashed" is a loud, scary word.'],
  [2, 'Giggles bubbled up from the tent.', 'Which word makes it happy?', 'Giggles', 'tent', 'up', 'Giggles are a happy sound.'],
  [2, 'The wind wailed through the trees.', 'Which word makes it creepy?', 'wailed', 'trees', 'through', 'A wail is a long, sad cry, which makes it eerie.'],
  [3, '"Oh great," {B} muttered.\n"Another flat tyre."', 'What is his tone?', 'annoyed', 'delighted', 'calm', 'He says "great" but he means the opposite (sarcasm): he is annoyed.'],
  [3, '"We did it!" {G} cried.\n"We actually won!"', 'What is her tone?', 'thrilled', 'bored', 'angry', 'Exclamation marks and "actually won" show she is thrilled.'],
  [3, 'Please, please let me go!\nI will never ask again.', 'What is the tone?', 'pleading', 'bossy', 'calm', '"Please, please" is begging, or pleading.'],
  [3, 'Clean your room. Now.\nI will not ask again.', 'What is the tone?', 'stern', 'playful', 'worried', 'Short, strict sentences give a stern tone.'],
  [3, 'I miss you every day.\nThe house is so quiet now.', 'What is the tone?', 'sad', 'cheerful', 'angry', 'Missing someone and a quiet house give a sad tone.'],
  [3, 'Wow, a whole day of maths.\nI can hardly wait.', 'What is the tone?', 'sarcastic', 'excited', 'serious', 'The words sound keen, but the writer means the opposite: sarcastic.'],
]
const WQ = 'Who probably wrote it?', AQ = 'Who is it written for?', DQ = 'Who might disagree?', RQ = 'Should you trust it?'
const WRITER: Item[] = [
  [1, 'Our pies are the best in town!\nCome in today.', WQ, 'a pie shop', 'a doctor', 'a school', 'It wants you to come in and buy pies.'],
  [1, 'Dear Mum, camp is great.\nI miss your cooking!', WQ, 'a child', 'a teacher', 'a chef', 'Someone at camp writing to their mum.'],
  [1, 'Bring a hat for sports day.\nThe bus leaves at nine.', WQ, 'a teacher', 'a baker', 'a pilot', 'It gives school information.'],
  [1, 'Lost: a grey cat called Smudge.\nPlease ring if found.', WQ, 'the owner', 'a vet', 'the cat', 'The person who lost the cat wants it back.'],
  [1, 'Take one tablet twice a day.\nKeep away from children.', WQ, 'a doctor', 'a chef', 'a coach', 'Instructions about medicine.'],
  [2, 'Don\'t forget your library book!\nMiss Lee, Room 4', AQ, 'students', 'doctors', 'toddlers', 'A teacher is reminding her class.'],
  [2, 'Kids! Collect all six toys.\nOnly in Yummy Pops cereal.', AQ, 'children', 'adults', 'farmers', 'It starts with "Kids!" and is about toys.'],
  [2, 'Dear parents, the trip costs $10.\nPlease pay by Friday.', AQ, 'parents', 'students', 'bus drivers', 'It starts "Dear parents" and asks for money.'],
  [2, 'Plant tomatoes in spring.\nWater them every day.', AQ, 'gardeners', 'swimmers', 'babies', 'It tells you how to grow tomatoes.'],
  [2, 'Players must arrive by 8 am.\nBring your boots and water.', AQ, 'the players', 'shoppers', 'the umpire', 'It says "Players must arrive".'],
  [3, 'Toy Town has the best toys!\nSigned, the owner of Toy Town.', DQ, 'other shops', 'the owner', 'Toy Town', 'The owner wants you to shop there. Other toy shops would not agree.'],
  [3, 'Cats are the perfect pet.\nFrom the Cat Lovers Club.', DQ, 'dog lovers', 'cat lovers', 'the club', 'A cat club will always say cats are best. Dog lovers might not agree.'],
  [3, 'Homework should be banned!\nBy {B}, aged 11.', DQ, 'teachers', '{B}', 'his friends', 'Teachers set homework, so many would disagree.'],
  [3, 'Our town needs a skate park.\nFrom the Skate Club.', 'Why is the writer keen?', 'they skate', 'they swim', 'they cook', 'The Skate Club would use the park.'],
  [3, 'Sugar is not that bad for you.\nFrom Sweet Treats Lollies.', RQ, 'not fully', 'yes, fully', 'yes, always', 'A lolly company makes money from sugar, so it may be one-sided.'],
  [3, 'Brush your teeth twice a day.\nFrom the Dental Association.', RQ, 'yes, mostly', 'no, never', 'no, it lies', 'Dentists know about teeth and don\'t sell lollies, so it is a fair source.'],
]

/* ---------------- the skills ---------------- */
/** Each skill's texts, for the tests. */
export const READING_TEXTS: Record<string, Item[]> = {}
const rd = (id: string, year: YearLevel, title: string, blurb: string, teach: string[], items: Item[]): Skill => {
  READING_TEXTS[id] = items
  return { id, year, strand: 'reading', title, blurb, teach, q: (t: Tier) => ask(id, items, t, teach[0]) }
}

export const READING: Skill[] = [
  rd('r1-find', 1, 'Finding it in the text', 'Who, what, where?', ['The answer is in the words. Read them again and find it.', 'Look out for "not": "not in the yard" means somewhere else.'], FIND),
  rd('r1-feel', 1, 'How do they feel?', 'Clues about feelings', ['What someone does gives clues about how they feel.', 'Crying is a clue for sad. Cheering is a clue for happy. Yawning is a clue for tired.'], FEEL),
  rd('r2-order', 2, 'What happened first?', 'first, then, before, after', ['Words like first, then and next tell the order.', '"Before" and "after" can swap it around: "Lunch after his swim" means the swim was first.'], ORDER),
  rd('r2-words', 2, 'Word meaning from clues', 'Working out new words', ['Don\'t know a word? Read the sentences around it for clues.', '"The mouse was tiny. It fit in my hand." So tiny means very small.', 'Some words have two meanings. The clues tell you which one.'], WORDS),
  rd('r2-who', 2, 'Who is it about?', 'he, she, it, they', ['Words like he, she, it and they stand for someone or something already named.', 'To find who it is, look back at who was named before.'], WHO),
  rd('r3-why', 3, 'Why did it happen?', 'Cause and effect', ['Things happen for a reason. Look for "because" and "so".', 'Sometimes the reason is in another sentence, with no "because".'], WHY),
  rd('r3-clues', 3, 'Reading between the lines', 'What the text doesn\'t say', ['Writers don\'t always say everything. You add up the clues.', 'A raincoat and boots? It must be raining.'], CLUES),
  rd('r3-next', 3, 'What will happen next?', 'Predicting from clues', ['Use the clues and what you already know to guess what comes next.', 'Ice cream in the sun? It will melt.'], NEXT),
  rd('r4-main', 4, 'What is it mostly about?', 'The main idea', ['The main idea is what the whole text is about, not just one detail.', 'A good title fits all of the sentences.'], MAIN),
  rd('r4-purpose', 4, 'Why was it written?', 'Inform, persuade or entertain', ['To inform: it gives facts.', 'To persuade: it tries to make you think or do something.', 'To entertain: a story, joke or poem, for fun.'], PURPOSE),
  rd('r4-sayings', 4, 'Sayings and similes', 'as busy as a bee', ['A simile compares two things with "as" or "like": as quick as a cheetah.', 'A saying doesn\'t mean what the words say: "raining cats and dogs" means heavy rain.'], SAYINGS),
  rd('r5-fact', 5, 'Fact or opinion?', 'What can be checked, and what someone thinks', ['A fact can be checked: a spider has eight legs.', 'An opinion is what someone thinks or feels: spiders are scary.', 'Words like best, should, boring and beautiful are clues for an opinion.'], FACT),
  rd('r5-char', 5, 'What is the character like?', 'Honest, selfish, brave...', ['Writers show what a character is like through what they do and say.', 'Gives back a wallet? Honest. Keeps the biggest slice? Selfish.', 'Think of a word for the kind of person they are.'], CHAR),
  rd('r5-figure', 5, 'Figurative language', 'Metaphors, exaggeration, personification', ['Exaggeration (hyperbole) makes things bigger than they are: a bag that weighs a tonne.', 'Personification gives things human actions: the wind howled.', 'A metaphor says one thing IS another: the room was an oven.'], FIGURE),
  rd('r6-theme', 6, 'What is the message?', 'The lesson of the story', ['Many stories teach a lesson, or message, without saying it.', 'Ask: what happened in the end, and why? What should we learn from it?'], THEME),
  rd('r6-tone', 6, 'Mood and tone', 'Spooky, peaceful, sarcastic', ['The mood is the feeling a text gives you: spooky, cheerful, peaceful.', 'Writers choose words to set the mood: creaked, crept, wailed.', 'Tone is how the writer or speaker sounds: stern, pleading, sarcastic.'], TONE),
  rd('r6-writer', 6, 'Writer and audience', 'Who wrote it, for whom, and is it fair?', ['Ask who wrote it and who it is for: an ad is written to sell, a letter to a friend.', 'Someone who gains from it may tell only one side.', 'Think about who might disagree.'], WRITER),
]
