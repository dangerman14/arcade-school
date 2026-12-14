/*
 * Spelling word lists, Years 1–6, grouped by the spelling patterns the Australian Curriculum teaches each year.
 * Every word has a sentence, read aloud after the word: it settles which word is meant (their / there / they're).
 * Each word's audio is made once ahead of time (scripts/spelling-audio.mjs) and served from ./audio/.
 */

export interface SpellWord {
  w: string
  /** sentence read after the word */
  s: string
  /** the part of the word to highlight when showing the correct spelling */
  focus: string
  pattern: string
  year: number
}
export interface Pattern { id: string; year: number; title: string; tip: string }

type Raw = [word: string, sentence: string, focus?: string]
interface RawPattern { id: string; title: string; tip: string; focus?: string; words: Raw[] }

const Y: Record<number, RawPattern[]> = {
  1: [
    {
      id: 'y1-short-a', title: 'Short a', tip: 'Say each sound: c-a-t. The a in the middle is short, like in "apple".', focus: 'a',
      words: [['cat', 'The cat is asleep on my bed.'], ['hat', 'Put on your hat in the sun.'], ['map', 'We looked at the map to find the park.'], ['bag', 'My lunch is in my bag.'], ['jam', 'I like jam on my toast.'], ['van', 'The ice cream van is here!'], ['ran', 'The dog ran to the gate.'], ['sad', 'He was sad when it rained.'], ['pan', 'Dad cooked eggs in a pan.'], ['dad', 'My dad can whistle.']],
    },
    {
      id: 'y1-short-e-i', title: 'Short e and i', tip: 'e as in "egg", i as in "insect". Listen for the middle sound.', focus: '[ei]',
      words: [['pen', 'Can I borrow a pen?'], ['bed', 'It is time for bed.'], ['leg', 'The frog has a long back leg.'], ['red', 'The fire truck is red.'], ['ten', 'I can count to ten.'], ['wet', 'The grass is wet.'], ['pig', 'The pig rolled in the mud.'], ['sit', 'Please sit on the mat.'], ['lip', 'I bit my lip.'], ['bin', 'Put the rubbish in the bin.'], ['big', 'An elephant is big.'], ['dig', 'Dogs love to dig.']],
    },
    {
      id: 'y1-short-o-u', title: 'Short o and u', tip: 'o as in "octopus", u as in "umbrella".', focus: '[ou]',
      words: [['dog', 'The dog wagged its tail.'], ['hot', 'The sand is hot.'], ['pot', 'The soup is in the pot.'], ['box', 'The toys are in a box.'], ['top', 'Climb to the top of the hill.'], ['sun', 'The sun is shining.'], ['bus', 'We catch the bus to school.'], ['cup', 'I drink milk from a cup.'], ['mud', 'My boots are covered in mud.'], ['hug', 'Give Nan a hug.'], ['run', 'I can run fast.'], ['nut', 'The squirrel found a nut.']],
    },
    {
      id: 'y1-sh-ch-th', title: 'sh, ch and th', tip: 'Two letters make one sound: sh in "ship", ch in "chip", th in "this".', focus: 'sh|ch|th',
      words: [['ship', 'The ship sailed out to sea.'], ['shop', 'We went to the shop for bread.'], ['fish', 'A fish swims in the pond.'], ['dish', 'Put the dish in the sink.'], ['chip', 'Can I have a chip?'], ['chin', 'There is jam on your chin.'], ['much', 'Thank you very much.'], ['rich', 'The king was very rich.'], ['this', 'This is my book.'], ['that', 'That is your book.'], ['then', 'We ate lunch and then we played.'], ['with', 'Come and play with me.'], ['bath', 'The baby splashed in the bath.']],
    },
    {
      id: 'y1-ck-ll-ss-ff', title: 'ck, ll, ss and ff', tip: 'After a short vowel, the end sound is often doubled: ck, ll, ss, ff.', focus: 'ck|ll|ss|ff',
      words: [['duck', 'The duck swam across the lake.'], ['kick', 'Kick the ball to me.'], ['back', 'Come back soon!'], ['sock', 'I lost a sock.'], ['bell', 'The school bell rang.'], ['hill', 'We rolled down the hill.'], ['doll', 'She has a rag doll.'], ['kiss', 'Mum gave me a kiss.'], ['mess', 'My room is a mess.'], ['off', 'Turn off the light.'], ['cliff', 'A bird sat on the cliff.'], ['puff', 'The dragon let out a puff of smoke.']],
    },
    {
      id: 'y1-ng', title: 'ng', tip: 'n and g together make the sound at the end of "ring".', focus: 'ng',
      words: [['ring', 'She wears a gold ring.'], ['sing', 'Let\'s sing a song.'], ['king', 'The king sat on his throne.'], ['long', 'A snake has a long body.'], ['song', 'That is my favourite song.'], ['bang', 'The door shut with a bang.']],
    },
    {
      id: 'y1-sight', title: 'Tricky words', tip: 'These words don\'t sound like they look. Look carefully and remember them.',
      words: [['the', 'The cat sat on the mat.', 'e'], ['was', 'It was a sunny day.', 'a'], ['said', '"Hello," said the teacher.', 'ai'], ['are', 'We are going to the beach.', 'are'], ['they', 'They are my friends.', 'ey'], ['you', 'Are you ready?', 'ou'], ['have', 'I have a new bike.', 've'], ['come', 'Come inside, it is raining.', 'o'], ['some', 'Can I have some water?', 'o'], ['what', 'What is your name?', 'wh'], ['one', 'I have one brother.', 'one'], ['my', 'This is my teddy.', 'y']],
    },
  ],
  2: [
    {
      id: 'y2-blends', title: 'Blends', tip: 'Two consonants side by side, and you hear them both: f-r in "frog", s-t in "stop".', focus: '^[bcdfgps][lr]|^s[tw]|[nlm][dtkp]$|st$',
      words: [['frog', 'A green frog jumped into the pond.'], ['stop', 'Stop at the red light.'], ['flag', 'The flag is blowing in the wind.'], ['drum', 'He banged the drum.'], ['crab', 'A crab walks sideways.'], ['plan', 'We made a plan for the weekend.'], ['swim', 'I can swim in the deep end.'], ['grip', 'Keep a tight grip on the rope.'], ['step', 'Mind the step.'], ['tent', 'We slept in a tent.'], ['milk', 'Pour the milk on your cereal.'], ['jump', 'Jump over the puddle.'], ['hand', 'Put your hand up.'], ['lost', 'I lost my hat at the park.']],
    },
    {
      id: 'y2-ai-ay', title: 'ai and ay', tip: 'ai and ay both say the long a sound. ay usually comes at the end of a word.', focus: 'ai|ay',
      words: [['rain', 'The rain is falling on the roof.'], ['train', 'The train is late.'], ['paint', 'Let\'s paint a picture.'], ['wait', 'Please wait for me.'], ['tail', 'The dog wagged its tail.'], ['snail', 'A snail is very slow.'], ['play', 'Can I play outside?'], ['day', 'Today is a good day.'], ['stay', 'Stay close to me.'], ['away', 'The bird flew away.'], ['say', 'What did you say?'], ['tray', 'Carry the cups on a tray.']],
    },
    {
      id: 'y2-ee-ea', title: 'ee and ea', tip: 'ee and ea both say the long e sound, as in "tree" and "eat".', focus: 'ee|ea',
      words: [['tree', 'The koala climbed the tree.'], ['green', 'Grass is green.'], ['feet', 'Wipe your feet at the door.'], ['sleep', 'Babies sleep a lot.'], ['week', 'There are seven days in a week.'], ['three', 'I am three years older than my sister.'], ['eat', 'Let\'s eat lunch.'], ['sea', 'We swam in the sea.'], ['team', 'Our team won the game.'], ['beach', 'We built a sandcastle at the beach.'], ['dream', 'I had a funny dream.'], ['leaf', 'A leaf fell from the tree.']],
    },
    {
      id: 'y2-oa-ow', title: 'oa and ow', tip: 'oa and ow can both say the long o sound, as in "boat" and "snow".', focus: 'oa|ow',
      words: [['boat', 'We rowed the boat across the lake.'], ['coat', 'Wear a coat, it is cold.'], ['road', 'Look both ways before you cross the road.'], ['soap', 'Wash your hands with soap.'], ['goat', 'The goat ate the grass.'], ['snow', 'The mountain is covered in snow.'], ['grow', 'Plants need water to grow.'], ['slow', 'The turtle is slow.'], ['show', 'Show me your drawing.'], ['yellow', 'Bananas are yellow.']],
    },
    {
      id: 'y2-split-e', title: 'Magic e', tip: 'An e on the end makes the vowel say its name: cap becomes cape, kit becomes kite.', focus: '[aeiou][^aeiou]e$',
      words: [['cake', 'We had cake at the party.'], ['make', 'Let\'s make a card for Nan.'], ['game', 'That was a fun game.'], ['plate', 'Put your plate in the sink.'], ['bike', 'I ride my bike to school.'], ['time', 'What time is it?'], ['like', 'I like ice cream.'], ['smile', 'She has a big smile.'], ['home', 'It is time to go home.'], ['rope', 'Hold on to the rope.'], ['nose', 'A dog has a wet nose.'], ['cute', 'The puppy is so cute.'], ['tube', 'Squeeze the toothpaste tube.']],
    },
    {
      id: 'y2-oo', title: 'oo', tip: 'oo can be long, as in "moon", or short, as in "book".', focus: 'oo',
      words: [['moon', 'The moon is bright tonight.'], ['food', 'The dog wants its food.'], ['spoon', 'Eat your soup with a spoon.'], ['room', 'Tidy your room.'], ['zoo', 'We saw lions at the zoo.'], ['book', 'Read me a book.'], ['look', 'Look at the rainbow!'], ['good', 'That was a good idea.'], ['foot', 'I hurt my foot.'], ['wood', 'The table is made of wood.']],
    },
    {
      id: 'y2-ar-or-ir', title: 'ar, or, er, ir and ur', tip: 'A vowel followed by r makes a new sound: car, fork, her, bird, turn.', focus: 'ar|or|er|ir|ur',
      words: [['car', 'Dad washed the car.'], ['park', 'We played at the park.'], ['star', 'I saw a shooting star.'], ['farm', 'Cows live on the farm.'], ['fork', 'Eat with a knife and fork.'], ['horse', 'She rode the horse.'], ['short', 'My hair is short.'], ['her', 'I gave her a present.'], ['bird', 'A bird sang in the tree.'], ['girl', 'The girl kicked a goal.'], ['turn', 'It is your turn.'], ['burn', 'The sun can burn your skin.']],
    },
    {
      id: 'y2-ou-ow', title: 'ou and ow', tip: 'ou and ow can both make the "ow!" sound, as in "out" and "cow".', focus: 'ou|ow',
      words: [['out', 'Let\'s go out to play.'], ['cloud', 'A big cloud covered the sun.'], ['loud', 'The music is too loud.'], ['house', 'Come to my house.'], ['mouth', 'Open your mouth wide.'], ['cow', 'The cow said moo.'], ['down', 'Sit down, please.'], ['town', 'We went into town.'], ['brown', 'The bear is brown.'], ['owl', 'An owl hoots at night.']],
    },
    {
      id: 'y2-ing-ed', title: 'Adding -ing and -ed', tip: 'Add -ing for now and -ed for the past: jump, jumping, jumped.', focus: 'ing$|ed$',
      words: [['jumping', 'The kids are jumping on the trampoline.'], ['playing', 'We are playing tag.'], ['singing', 'The birds are singing.'], ['reading', 'I am reading a good book.'], ['jumped', 'The cat jumped onto the fence.'], ['helped', 'I helped Mum cook dinner.'], ['looked', 'We looked for the lost key.'], ['painted', 'She painted a rainbow.'], ['wanted', 'I wanted a turn on the swing.'], ['played', 'We played cricket after school.']],
    },
    {
      id: 'y2-plurals', title: 'Plurals with -s and -es', tip: 'Most words just add s. Words ending in s, x, sh or ch add es.', focus: 'es$|s$',
      words: [['dogs', 'Two dogs ran past.'], ['cats', 'The cats are hungry.'], ['trees', 'Tall trees grow in the forest.'], ['boxes', 'We packed the boxes.'], ['foxes', 'Foxes hunt at night.'], ['dishes', 'I help wash the dishes.'], ['wishes', 'Make three wishes.'], ['lunches', 'Pack the lunches for school.'], ['buses', 'Two buses stopped at the corner.']],
    },
    {
      id: 'y2-tricky', title: 'Tricky words', tip: 'These words break the rules. Look, say, cover, write and check.',
      words: [['because', 'I wore a hat because it was sunny.', 'au'], ['could', 'Could you help me?', 'oul'], ['would', 'Would you like a drink?', 'oul'], ['should', 'You should brush your teeth.', 'oul'], ['friend', 'My friend sits next to me.', 'ie'], ['people', 'Lots of people came to the show.', 'eo'], ['water', 'Plants need water.', 'a'], ['school', 'We walk to school.', 'ch'], ['once', 'Once upon a time there was a dragon.', 'o'], ['many', 'There are many stars in the sky.', 'a'], ['any', 'Do you have any pets?', 'a'], ['again', 'Can we do that again?', 'ai']],
    },
  ],
  3: [
    {
      id: 'y3-igh', title: 'igh', tip: 'igh says the long i sound, as in "night". The g and h are silent.', focus: 'igh',
      words: [['night', 'Owls fly at night.'], ['light', 'Turn on the light.'], ['bright', 'The sun is very bright.'], ['high', 'The kite flew high in the sky.'], ['fight', 'My brother and I had a pillow fight.'], ['might', 'It might rain today.'], ['flight', 'Our flight leaves in the morning.'], ['tight', 'These shoes are too tight.']],
    },
    {
      id: 'y3-silent', title: 'Silent letters', tip: 'Some letters are written but not heard: the k in "knee", the w in "write", the b in "lamb".', focus: '^k(?=n)|^w(?=r)|b$',
      words: [['knee', 'I scraped my knee.'], ['knock', 'Knock on the door.'], ['know', 'I know the answer.'], ['knife', 'Cut the apple with a knife.'], ['write', 'Write your name at the top.'], ['wrong', 'That answer is wrong.'], ['wrap', 'Help me wrap the present.'], ['lamb', 'The lamb followed its mother.'], ['thumb', 'I hurt my thumb on the door.'], ['climb', 'Let\'s climb the tree.']],
    },
    {
      id: 'y3-drop-e', title: 'Drop the e, add -ing', tip: 'When a word ends in e, drop the e before adding -ing: make, making.', focus: 'ing$',
      words: [['making', 'We are making pancakes.'], ['riding', 'She is riding her bike.'], ['hoping', 'I am hoping for sunshine.'], ['smiling', 'Why are you smiling?'], ['writing', 'I am writing a story.'], ['having', 'We are having fun.'], ['coming', 'Are you coming to the party?'], ['taking', 'He is taking the dog for a walk.']],
    },
    {
      id: 'y3-double', title: 'Doubling the last letter', tip: 'Short vowel, one consonant at the end? Double it before adding -ing, -ed, -er or -est: run, running.', focus: '(.)\\1(?=ing|ed|er|est)',
      words: [['running', 'The kids are running a race.'], ['swimming', 'We went swimming at the pool.'], ['hopping', 'The kangaroo is hopping away.'], ['sitting', 'The cat is sitting on the wall.'], ['stopped', 'The bus stopped at the corner.'], ['clapped', 'Everyone clapped at the end.'], ['bigger', 'An elephant is bigger than a mouse.'], ['hottest', 'Today is the hottest day of the year.']],
    },
    {
      id: 'y3-homophones', title: 'Homophones', tip: 'These words sound the same but mean different things. Listen to the sentence to know which one.',
      words: [['there', 'Put the box over there.', 'ere'], ['their', 'The kids packed their bags.', 'eir'], ['they\'re', 'They\'re going to the beach.', '\'re'], ['two', 'I have two sisters.', 'wo'], ['too', 'Can I come too?', 'oo'], ['to', 'We walked to the shop.', 'o'], ['here', 'Come over here.', 'ere'], ['hear', 'I can hear the birds.', 'ear'], ['see', 'I can see the moon.', 'ee'], ['right', 'Turn right at the corner.', 'igh'], ['blue', 'The sky is blue.', 'ue'], ['blew', 'The wind blew my hat off.', 'ew'], ['new', 'I have new shoes.', 'ew'], ['knew', 'I knew the answer.', 'kn']],
    },
    {
      id: 'y3-suffix', title: 'Adding -ly, -ful and -less', tip: 'Suffixes go on the end: quick, quickly. Note -ful has only one l.', focus: 'ly$|ful$|less$',
      words: [['quickly', 'The rabbit ran away quickly.'], ['slowly', 'Walk slowly near the pool.'], ['sadly', 'The dog looked at me sadly.'], ['helpful', 'You were very helpful today.'], ['careful', 'Be careful with the glass.'], ['useful', 'A torch is useful when camping.'], ['careless', 'It was careless to leave the gate open.'], ['hopeless', 'The broken umbrella was hopeless in the wind.']],
    },
    {
      id: 'y3-un-re', title: 'Prefixes un- and re-', tip: 'Prefixes go at the start: un- means "not", re- means "again".', focus: '^un|^re',
      words: [['unhappy', 'The puppy was unhappy in the rain.'], ['unlock', 'Unlock the door with the key.'], ['undo', 'Can you undo this knot?'], ['unkind', 'It is unkind to laugh at people.'], ['redo', 'I had to redo my drawing.'], ['replay', 'Let\'s replay the game.'], ['return', 'Return your library books on Friday.'], ['refill', 'Refill your water bottle.']],
    },
    {
      id: 'y3-y-ies', title: 'Changing y to ies', tip: 'Consonant then y? Change the y to i and add es: baby, babies.', focus: 'ies$',
      words: [['babies', 'The babies are asleep.'], ['ponies', 'We fed the ponies some carrots.'], ['cities', 'Sydney and Melbourne are big cities.'], ['families', 'Lots of families came to the fair.'], ['berries', 'We picked berries in the garden.'], ['stories', 'Grandpa tells the best stories.']],
    },
    {
      id: 'y3-tricky', title: 'Tricky words', tip: 'These are worth learning by heart. Look at the tricky part, then cover and write.',
      words: [['beautiful', 'What a beautiful sunset.', 'eau'], ['different', 'Every snowflake is different.', 'ere'], ['enough', 'Have you had enough to eat?', 'ough'], ['favourite', 'Blue is my favourite colour.', 'our'], ['minute', 'Wait a minute, please.', 'ute'], ['often', 'We often go to the beach.', 't'], ['through', 'We walked through the forest.', 'ough'], ['thought', 'I thought it would rain.', 'ough'], ['caught', 'I caught the ball.', 'augh'], ['busy', 'Mum is very busy today.', 'u']],
    },
  ],
  4: [
    {
      id: 'y4-tion', title: '-tion', tip: 'The "shun" sound at the end of a word is usually spelt -tion.', focus: 'tion',
      words: [['station', 'We waited at the train station.'], ['action', 'That was a great action movie.'], ['nation', 'Australia is a nation.'], ['question', 'Can I ask a question?'], ['mention', 'Did she mention the party?'], ['fiction', 'Fairy tales are fiction.'], ['direction', 'Which direction is north?'], ['invention', 'The wheel was a great invention.'], ['collection', 'He has a collection of shells.'], ['attention', 'Please pay attention.']],
    },
    {
      id: 'y4-dis-mis-pre', title: 'Prefixes dis-, mis- and pre-', tip: 'dis- and mis- mean "not" or "wrongly"; pre- means "before". Keep the whole base word: mis + spell = misspell.', focus: '^dis|^mis|^pre',
      words: [['disagree', 'I disagree with you.'], ['disappear', 'The magician made the coin disappear.'], ['dislike', 'I dislike cold showers.'], ['misspell', 'Try not to misspell your name.'], ['mistake', 'Everyone makes a mistake sometimes.'], ['misbehave', 'The puppy likes to misbehave.'], ['preview', 'We watched a preview of the film.'], ['prepare', 'Let\'s prepare for the test.']],
    },
    {
      id: 'y4-ous', title: '-ous', tip: 'The ending -ous means "full of": danger, dangerous.', focus: 'ous$',
      words: [['famous', 'She wants to be a famous singer.'], ['nervous', 'I feel nervous before a test.'], ['enormous', 'A blue whale is enormous.'], ['dangerous', 'Crossing without looking is dangerous.'], ['various', 'The shop sells various kinds of bread.'], ['jealous', 'He was jealous of his brother\'s bike.'], ['curious', 'Cats are curious animals.'], ['generous', 'It was generous of you to share.']],
    },
    {
      id: 'y4-contractions', title: 'Contractions', tip: 'Two words squashed into one. The apostrophe goes where the letters were taken out: do not, don\'t.', focus: '\'',
      words: [['can\'t', 'I can\'t reach the top shelf.'], ['don\'t', 'Don\'t forget your hat.'], ['didn\'t', 'I didn\'t hear the bell.'], ['it\'s', 'It\'s raining again.'], ['won\'t', 'The car won\'t start.'], ['we\'re', 'We\'re going camping.'], ['you\'re', 'You\'re my best friend.'], ['she\'s', 'She\'s the captain of the team.'], ['couldn\'t', 'I couldn\'t find my shoes.'], ['shouldn\'t', 'You shouldn\'t run near the pool.']],
    },
    {
      id: 'y4-irregular', title: 'Irregular plurals', tip: 'Some words change instead of adding s: child, children. Words ending in f or fe often change to ves.', focus: 'ves$|ren$|ee|ice$|o(?=m)',
      words: [['children', 'The children lined up for lunch.'], ['women', 'Two women ran the marathon.'], ['mice', 'The mice ate the cheese.'], ['teeth', 'Brush your teeth twice a day.'], ['geese', 'The geese flew south.'], ['knives', 'Be careful with the knives.'], ['leaves', 'The leaves turn red in autumn.'], ['wolves', 'Wolves live in packs.'], ['halves', 'Cut the orange into halves.']],
    },
    {
      id: 'y4-ture-sure', title: '-ture and -sure', tip: '-ture sounds like "cher" and -sure sounds like "zher": picture, treasure.', focus: 'ture$|sure$',
      words: [['picture', 'Draw a picture of your family.'], ['adventure', 'We went on an adventure in the bush.'], ['future', 'In the future, I want to be a vet.'], ['nature', 'We went for a nature walk.'], ['creature', 'A strange creature lived in the cave.'], ['furniture', 'We moved the furniture.'], ['measure', 'Measure the table with a ruler.'], ['treasure', 'The pirates buried their treasure.'], ['pleasure', 'It was a pleasure to meet you.']],
    },
    {
      id: 'y4-ie-ei', title: 'ie and ei', tip: 'i before e, except after c, when it says "ee": believe, but receive.', focus: 'ie|ei',
      words: [['believe', 'I believe in you.'], ['piece', 'Can I have a piece of cake?'], ['field', 'The cows are in the field.'], ['chief', 'The fire chief gave a talk.'], ['shield', 'The knight held up his shield.'], ['thief', 'The thief stole the jewels.'], ['receive', 'Did you receive my letter?'], ['ceiling', 'There is a spider on the ceiling.']],
    },
    {
      id: 'y4-ough', title: 'ough', tip: 'ough can make lots of sounds: tough, cough, though, bought. Learn each one.', focus: 'ough',
      words: [['tough', 'This steak is tough.'], ['rough', 'The sea was rough today.'], ['cough', 'Cover your mouth when you cough.'], ['though', 'It was cold, though it was sunny.'], ['although', 'Although it rained, we had fun.'], ['bought', 'Mum bought me a new book.'], ['brought', 'I brought my lunch from home.'], ['fought', 'The two cats fought over the fish.']],
    },
    {
      id: 'y4-tricky', title: 'Tricky words', tip: 'These have silent or surprising letters. Spot the tricky part before you cover it.',
      words: [['island', 'We sailed to a small island.', 's'], ['castle', 'The king lived in a castle.', 't'], ['library', 'We borrowed books from the library.', 'rar'], ['guard', 'A guard stood at the gate.', 'u'], ['heart', 'Your heart pumps blood.', 'ea'], ['height', 'What is your height?', 'eigh'], ['weight', 'The bag is a heavy weight.', 'eigh'], ['eight', 'A spider has eight legs.', 'eigh'], ['answer', 'Do you know the answer?', 'w'], ['separate', 'Keep the red and blue pencils separate.', 'par'], ['necessary', 'It is necessary to wear a hat in the sun.', 'c'], ['surprise', 'We planned a surprise party.', 'sur']],
    },
  ],
  5: [
    {
      id: 'y5-able-ible', title: '-able and -ible', tip: 'Can you hear a whole word before the ending? Then it is usually -able: comfort + able. If not, it is often -ible: poss-ible.', focus: 'able$|ible$',
      words: [['comfortable', 'This old couch is very comfortable.'], ['reasonable', 'That is a reasonable price for a bike.'], ['valuable', 'The ring is old and valuable.'], ['available', 'Is the swimming pool available on Saturday?'], ['enjoyable', 'We had an enjoyable day at the beach.'], ['possible', 'Is it possible to see the stars tonight?'], ['terrible', 'The storm made a terrible noise.'], ['visible', 'The island was visible from the boat.'], ['sensible', 'Wearing a hat in the sun is sensible.'], ['horrible', 'The medicine tasted horrible.'], ['incredible', 'The view from the mountain was incredible.']],
    },
    {
      id: 'y5-cian-sion', title: '-cian, -sion and -ssion', tip: 'All say "shun". -cian is for people and their jobs (musician). -ssion often comes from a word ending in ss or mit: discuss, discussion; permit, permission.', focus: 'cian$|ssion$|sion$',
      words: [['musician', 'The musician played the guitar.'], ['electrician', 'The electrician fixed the lights.'], ['magician', 'The magician pulled a rabbit out of a hat.'], ['optician', 'The optician checked my eyes.'], ['television', 'Turn off the television at dinner.'], ['decision', 'It was a hard decision to make.'], ['explosion', 'The fireworks made a loud explosion.'], ['confusion', 'There was confusion about the time.'], ['discussion', 'We had a class discussion about pets.'], ['permission', 'Ask for permission before you leave.'], ['expression', 'She had a happy expression on her face.'], ['admission', 'Admission to the museum is free.']],
    },
    {
      id: 'y5-ance-ence', title: '-ance and -ence', tip: 'These sound the same, so learn them by family: important, importance; different, difference.', focus: 'ance$|ence$',
      words: [['distance', 'We could see the city in the distance.'], ['importance', 'The coach talked about the importance of teamwork.'], ['appearance', 'The koala made a surprise appearance.'], ['balance', 'Hold out your arms to keep your balance.'], ['entrance', 'Meet me at the front entrance.'], ['difference', 'Can you spot the difference?'], ['silence', 'There was silence in the library.'], ['science', 'We did an experiment in science.'], ['confidence', 'Practice gives you confidence.'], ['absence', 'Her absence was noticed by everyone.'], ['evidence', 'The detective found evidence in the garden.']],
    },
    {
      id: 'y5-homophones', title: 'Homophones', tip: 'Homophones sound the same but are spelt differently and mean different things. Listen to the sentence to know which one.',
      words: [['allowed', 'Dogs are not allowed on this beach.', 'ow'], ['aloud', 'Read the poem aloud to the class.', 'ou'], ['passed', 'We passed the school on the way home.', 'ssed'], ['past', 'The bus drove past our house.', 'st'], ['weather', 'The weather is sunny today.', 'wea'], ['whether', 'I can\'t decide whether to swim or surf.', 'whe'], ['guessed', 'I guessed the answer right.', 'ssed'], ['guest', 'Our guest stayed for dinner.', 'st'], ['who\'s', 'Who\'s coming to the party?', '\''], ['whose', 'Whose hat is this?', 'se']],
    },
    {
      id: 'y5-silent', title: 'Silent letters', tip: 'Some letters are written but not heard. Say the word in a funny way to remember them: k-night, w-rist, dou-b-t.',
      words: [['knight', 'The knight rode a white horse.', '^k'], ['knowledge', 'She has a lot of knowledge about sharks.', '^k'], ['kneel', 'Kneel down to tie your shoe.', '^k'], ['wrist', 'He wears a watch on his wrist.', '^w'], ['wreck', 'Divers explored the old ship wreck.', '^w'], ['doubt', 'I doubt it will rain today.', 'b'], ['autumn', 'The leaves fall in autumn.', 'n$'], ['column', 'Add up the numbers in each column.', 'n$'], ['rhyme', 'Cat and hat rhyme.', 'h'], ['ghost', 'The ghost story was spooky.', 'h'], ['scissors', 'Cut the paper with scissors.', 'sc'], ['whistle', 'The coach blew the whistle.', 't']],
    },
    {
      id: 'y5-prefixes', title: 'Prefixes inter-, sub-, super-, anti- and auto-', tip: 'inter- means between, sub- under, super- above or more, anti- against, auto- self. Keep the whole base word after the prefix.', focus: '^inter|^sub|^super|^anti|^auto',
      words: [['international', 'It was an international soccer match.'], ['interview', 'The reporter did an interview with the captain.'], ['internet', 'We looked it up on the internet.'], ['submarine', 'The submarine dived under the waves.'], ['subway', 'Walk through the subway under the road.'], ['supermarket', 'We buy our food at the supermarket.'], ['superhero', 'My favourite superhero can fly.'], ['anticlockwise', 'Turn the lid anticlockwise to open it.'], ['antibiotic', 'The doctor gave her an antibiotic.'], ['autograph', 'The cricketer signed my autograph book.'], ['automatic', 'The doors are automatic.']],
    },
    {
      id: 'y5-doubling', title: 'Doubling before -ed and -ing', tip: 'A short vowel, then one consonant, at the end of a stressed part? Double it before -ed or -ing: begin, beginning. In Australia we double the l as well: travel, travelled.', focus: 'nn|tt|ll|rr|pp|dd',
      words: [['beginning', 'The beginning of the book was exciting.'], ['forgotten', 'I have forgotten my lunch.'], ['travelled', 'We travelled to Perth by plane.'], ['cancelled', 'The game was cancelled because of rain.'], ['preferred', 'She preferred the blue one.'], ['occurred', 'The accident occurred at night.'], ['regretted', 'He regretted eating so much cake.'], ['admitted', 'The boy admitted he broke the window.'], ['equipped', 'The car is equipped with a spare tyre.'], ['committed', 'The team was committed to winning.'], ['forbidden', 'Running near the pool is forbidden.']],
    },
    {
      id: 'y5-tricky', title: 'Tricky words', tip: 'Look carefully at the tricky part, say it in a funny way (veg-e-table), then cover it and write.',
      words: [['definitely', 'I will definitely be there.', 'ite'], ['environment', 'We must look after the environment.', 'nm'], ['government', 'The government builds roads and schools.', 'nm'], ['vegetable', 'Carrot is my favourite vegetable.', 'eta'], ['temperature', 'The temperature reached 40 degrees.', 'era'], ['especially', 'I love fruit, especially mangoes.', 'ecial'], ['restaurant', 'We ate at a Thai restaurant.', 'aur'], ['medicine', 'Take your medicine after dinner.', 'ici'], ['immediately', 'Come inside immediately!', 'mm'], ['occasion', 'A birthday is a special occasion.', 'cc'], ['interrupt', 'Please don\'t interrupt me.', 'rr']],
    },
  ],
  6: [
    {
      id: 'y6-greek', title: 'Greek roots', tip: 'Many science words are built from Greek parts: tele (far), photo (light), graph (write), micro (small), scope (look), phone (sound), bio (life), geo (earth), therm (heat).', focus: 'tele|photo|graph|micro|scope|phone|bio|geo|therm',
      words: [['telephone', 'The telephone rang during dinner.'], ['telescope', 'We looked at the moon through a telescope.'], ['photograph', 'Mum took a photograph of us at the beach.'], ['paragraph', 'Start a new paragraph for a new idea.'], ['microscope', 'We looked at an ant under the microscope.'], ['microphone', 'The singer held the microphone.'], ['biology', 'Biology is the study of living things.'], ['geography', 'In geography we learnt about rivers.'], ['thermometer', 'The thermometer said it was hot.'], ['periscope', 'The captain looked through the periscope.']],
    },
    {
      id: 'y6-latin', title: 'Latin roots', tip: 'port (carry), struct (build), dict (say), rupt (break), spect (look). Find the root, then add the parts around it.', focus: 'port|struct|dict|rupt|spect',
      words: [['transport', 'Trains are a fast way to transport goods.'], ['export', 'Farmers export wheat to other countries.'], ['portable', 'A laptop is a portable computer.'], ['structure', 'The bridge is a strong structure.'], ['construct', 'They will construct a new school.'], ['dictionary', 'Look up the word in a dictionary.'], ['predict', 'Can you predict the ending of the story?'], ['erupt', 'The volcano could erupt at any time.'], ['bankrupt', 'The shop went bankrupt and closed.'], ['inspect', 'The vet will inspect the horse.'], ['spectator', 'Every spectator cheered at the final.']],
    },
    {
      id: 'y6-ious-eous', title: '-ious and -eous', tip: 'Both say "us". After a soft g it is -eous, to keep the g soft: gorgeous, courageous. Most others are -ious: delicious, precious.', focus: 'ious$|eous$',
      words: [['delicious', 'The pavlova was delicious.'], ['precious', 'The necklace is very precious to her.'], ['suspicious', 'The dog was suspicious of the stranger.'], ['ambitious', 'He is ambitious and works hard.'], ['anxious', 'I felt anxious before my test.'], ['obvious', 'The answer was obvious.'], ['conscious', 'Be conscious of how much water you use.'], ['gorgeous', 'What a gorgeous sunset.'], ['courageous', 'The courageous lifesaver swam out to help.'], ['outrageous', 'The price of the shoes was outrageous.']],
    },
    {
      id: 'y6-cial-tial', title: '-cial and -tial', tip: 'Both say "shul". After a vowel it is usually -cial (special, official); after a consonant usually -tial (essential, partial). Initial and financial break the rule.', focus: 'cial$|tial$',
      words: [['special', 'Today is a special day.'], ['official', 'The official blew the whistle.'], ['social', 'Ants are social insects.'], ['crucial', 'This goal is crucial to win the match.'], ['artificial', 'The pitch is made of artificial grass.'], ['essential', 'Water is essential for life.'], ['partial', 'There was a partial eclipse of the sun.'], ['potential', 'She has the potential to be a great swimmer.'], ['confidential', 'The letter was confidential.'], ['initial', 'Write your initial at the bottom.'], ['financial', 'The bank gives financial advice.']],
    },
    {
      id: 'y6-not-prefixes', title: 'Prefixes il-, im-, ir- and in-', tip: 'These all mean "not". Use il- before l (illegal), im- before m or p (impossible), ir- before r (irregular). That is why some of these words have a double letter.', focus: '^il|^im|^ir|^in',
      words: [['illegal', 'It is illegal to drive without a licence.'], ['illegible', 'His messy writing was illegible.'], ['illogical', 'That answer is illogical.'], ['immature', 'It was immature to laugh at her.'], ['impossible', 'Nothing is impossible if you try.'], ['impatient', 'The children were impatient for lunch.'], ['imperfect', 'The vase was imperfect but still pretty.'], ['irregular', 'The shape had irregular sides.'], ['irresponsible', 'Leaving the gate open was irresponsible.'], ['incorrect', 'One of the answers was incorrect.'], ['inaccurate', 'The old map was inaccurate.']],
    },
    {
      id: 'y6-hidden-vowels', title: 'Hidden vowels', tip: 'Some vowels go quiet when we say a word quickly. Say it slowly to hear every part: bus-i-ness, cat-e-gor-y, jew-el-ler-y.',
      words: [['business', 'Her business sells surfboards.', 'usi'], ['category', 'Sort the animals into each category.', 'teg'], ['desperate', 'The thirsty dog was desperate for water.', 'era'], ['frightening', 'The thunder was frightening.', 'ening'], ['interest', 'I have an interest in dinosaurs.', 'ter'], ['miniature', 'He made a miniature train set.', 'ia'], ['parliament', 'Parliament makes the laws in Canberra.', 'ia'], ['marvellous', 'We had a marvellous holiday.', 'ell'], ['jewellery', 'She keeps her jewellery in a box.', 'ell'], ['literature', 'We read some classic literature.', 'era']],
    },
    {
      id: 'y6-pairs', title: 'Tricky pairs', tip: 'Practice and advice are things (nouns); practise and advise are doing words (verbs). Dessert has two s\'s because you always want seconds!',
      words: [['practice', 'I have netball practice on Tuesday.', 'ce$'], ['practise', 'You need to practise your piano.', 'se$'], ['advice', 'Thanks for the good advice.', 'ce$'], ['advise', 'I advise you to wear a hat.', 'se$'], ['effect', 'The medicine had a good effect.', '^e'], ['affect', 'Rain can affect the game.', '^a'], ['dessert', 'We had ice cream for dessert.', 'ss'], ['desert', 'Camels can live in the desert.', 's'], ['stationary', 'The car was stationary at the lights.', 'ary$'], ['stationery', 'Pens, paper and rulers are stationery.', 'ery$']],
    },
    {
      id: 'y6-plurals', title: 'Plurals of -o and -f words', tip: 'Many words ending in o add -es: potato, potatoes. Music words and short words just add s: pianos, photos. Many words ending in f change to -ves: thief, thieves.', focus: 'oes$|os$|ves$',
      words: [['potatoes', 'We had roast potatoes for dinner.'], ['tomatoes', 'Grandpa grows tomatoes in his garden.'], ['heroes', 'Firefighters are real heroes.'], ['echoes', 'Our voices made echoes in the cave.'], ['volcanoes', 'Some volcanoes are still active.'], ['pianos', 'The music room has two pianos.'], ['photos', 'We took lots of photos on holiday.'], ['kangaroos', 'We saw kangaroos in the paddock.'], ['thieves', 'The thieves ran away with the jewels.'], ['loaves', 'The baker made ten loaves of bread.'], ['scarves', 'We wore scarves to the footy.']],
    },
    {
      id: 'y6-tricky', title: 'Tricky words', tip: 'These catch out adults too. Look for the double letters and the surprising parts, then cover and write.',
      words: [['accommodate', 'The hotel can accommodate fifty guests.', 'ccomm'], ['embarrass', 'Please don\'t embarrass me in front of my friends.', 'rrass'], ['rhythm', 'Clap along to the rhythm.', 'h'], ['conscience', 'Let your conscience guide you.', 'sci'], ['guarantee', 'The toaster has a one year guarantee.', 'u'], ['privilege', 'It is a privilege to be captain.', 'leg'], ['queue', 'We waited in the queue for tickets.', 'ueue'], ['sincerely', 'Yours sincerely, Sam.', 'ely'], ['recommend', 'I recommend this book.', 'mm'], ['opportunity', 'This is a great opportunity.', 'pp'], ['exaggerate', 'Don\'t exaggerate, it wasn\'t that big!', 'gg']],
    },
  ],
}

export const PATTERNS: Pattern[] = []
export const WORDS: SpellWord[] = []
for (const [yr, ps] of Object.entries(Y)) for (const p of ps) {
  PATTERNS.push({ id: p.id, year: +yr, title: p.title, tip: p.tip })
  for (const [w, s, f] of p.words) WORDS.push({ w, s, focus: f ?? p.focus ?? '', pattern: p.id, year: +yr })
}
export const WORD: Record<string, SpellWord> = Object.fromEntries(WORDS.map((x) => [x.w, x]))
export const PATTERN: Record<string, Pattern> = Object.fromEntries(PATTERNS.map((p) => [p.id, p]))
/** The highest year with word lists */
export const SPELL_TOP = Math.max(...PATTERNS.map((p) => p.year))

/** Where the tricky part of a word is, for highlighting: [start, end) or null. */
export function focusRange(x: SpellWord): [number, number] | null {
  if (!x.focus) return null
  const m = new RegExp(x.focus).exec(x.w)
  return m && m[0] ? [m.index, m.index + m[0].length] : null
}

/** File name for a word's audio: letters, digits and dashes only. */
export const audioName = (w: string) => w.toLowerCase().replace(/'/g, '-')

/* ---------------- A family's own words ---------------- */

/** The list id of a child's own words, added by a parent (for example the school's weekly list). */
export const OWN_ID = 'own'
export const OWN_MAX = 40
/** The longest own word: the letter boxes fit 13 letters on one line. */
export const OWN_LEN = 13
export interface OwnWord { w: string; s?: string }
PATTERN[OWN_ID] = { id: OWN_ID, year: 0, title: 'Our words', tip: 'Say it slowly, find the tricky part, then look, cover, write and check.' }

/** The active child's own words. A word that is also in the lists is that list's word (with its recorded voice). */
export const OWN: SpellWord[] = []
let ownKey = ''
/**
 * Make one child's own words the current ones: they join WORDS and WORD with the list id OWN_ID, so practice,
 * the word bank and the games use them like any other word. Called whenever that child's spelling state is read.
 */
export function setOwnWords(list: OwnWord[] | undefined) {
  const key = JSON.stringify(list ?? [])
  if (key === ownKey) return
  ownKey = key
  if (list?.length) loadCommon()
  for (let i = WORDS.length - 1; i >= 0; i--) if (WORDS[i].pattern === OWN_ID) { delete WORD[WORDS[i].w]; WORDS.splice(i, 1) }
  OWN.length = 0
  for (const o of list ?? []) {
    if (OWN.some((x) => x.w === o.w)) continue
    let x = WORD[o.w]
    if (!x) { x = { w: o.w, s: o.s ?? '', focus: '', pattern: OWN_ID, year: 0 }; WORDS.push(x); WORD[o.w] = x }
    OWN.push(x)
  }
}
/*
 * Everyday English words (SCOWL sizes 10 to 35, public/common-words.txt; see common-words-COPYRIGHT.txt), loaded
 * only when a child has words of their own: a wrong spelling offered in the games must not be a real word
 * (shell -> shall). The lists' words have theirs checked ahead of time (scripts/spelling_distractors.ts).
 */
let common: Set<string> | null = null, loading = false
function loadCommon() {
  if (common || loading || typeof window === 'undefined') return
  loading = true
  fetch('./common-words.txt').then((r) => (r.ok ? r.text() : '')).then((t) => { if (t) common = new Set(t.split('\n')) })
    .catch(() => { /* offline: try again later */ }).finally(() => { loading = false })
}
/** Is this an everyday word? Null until the list has loaded. */
export const commonWord = (s: string): boolean | null => (common ? common.has(s) : null)
/** For tests: the everyday words to use. */
export const setCommon = (ws: Iterable<string>) => { common = new Set(ws) }

/** A word added by a parent, not one of the lists: it has no recorded voice, so the device reads it. */
export const isOwn = (w: string) => WORD[w]?.pattern === OWN_ID

/** Tidy a typed word: lowercase letters and apostrophes only. Returns why not, if it can't be used. */
export function cleanOwn(raw: string): { w: string } | { why: string } {
  const w = raw.trim().toLowerCase().replace(/[’‘`]/g, "'")
  if (!w) return { why: 'empty' }
  if (!/^[a-z']+$/.test(w)) return { why: `"${raw.trim()}" has something other than letters in it` }
  if (w.replace(/'/g, '').length < 2) return { why: `"${raw.trim()}" is too short` }
  if (w.length > OWN_LEN) return { why: `"${raw.trim()}" is longer than ${OWN_LEN} letters` }
  return { w }
}
/** Does a sentence use the word? (Then the games can show it with a gap.) */
export const usesWord = (w: string, s: string) => new RegExp(`(^|[^a-z'])${w.replace(/'/g, "['’]")}($|[^a-z'])`, 'i').test(s)

/**
 * One line typed by a parent: a word and its sentence ("beach: We swam at the beach."), or words alone, split by
 * commas or spaces ("beach, sand, waves").
 */
export function parseOwn(text: string): { add: OwnWord[]; bad: string[] } {
  const add: OwnWord[] = [], bad: string[] = []
  for (const line of text.split(/\n/)) {
    const m = /^\s*([^:\t–—]+?)\s*(?::|\t| - | – | — )\s*(.+)$/.exec(line)
    const items: [string, string | undefined][] = m ? [[m[1], m[2].trim()]] : line.split(/[,;\s]+/).filter(Boolean).map((w) => [w, undefined])
    for (const [raw, s] of items) {
      const c = cleanOwn(raw)
      if ('why' in c) { if (c.why !== 'empty') bad.push(c.why) }
      else if (!add.some((o) => o.w === c.w)) add.push(s ? { w: c.w, s } : { w: c.w })
    }
  }
  return { add, bad }
}
