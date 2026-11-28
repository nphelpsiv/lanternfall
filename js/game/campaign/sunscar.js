// Storybook campaign - the Sunscar Expanse: Mirage Bazaar (flying carpets, a tiny genie, and Pip again),
// the Singing Dunes (a stone face that asks riddles) and the Tomb of the Sand King (Shard of Wisdom).

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };
const pipHere = f => f.pip_met && !f.pip_bazaar;
/** Riddle answers in a mixed-up order (the same order all game, different each new game), so the right one isn't always in the same spot. */
const mixed = (c, list) => list.map((x, i) => [x, i, ((c.s.created || 1) % 9973 + [...String(x.label ?? x)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) % 9973, 7)) % 97]).sort((a, b) => a[2] - b[2]).map(x => x[0]);

const KING_RIDDLES = [
  { q: 'What gets wetter and wetter the more it dries?', a: ['A towel', 'The sea', 'A fish'], right: 0 },
  { q: 'The more of them you take, the more you leave behind. What are they?', a: ['Cookies', 'Footsteps', 'Gold coins'], right: 1 },
  { q: 'Last one. What treasure grows bigger every time you share it?', a: ['Gold', 'Sand', 'Friendship'], right: 2 },
];

export default {
  // =================================================================== MIRAGE BAZAAR
  ss_bazaar: {
    mood: 'wonder',
    enter(c, { first }) {
      const f = c.f;
      f.hint_wisdom = 1;
      c.n(first ? 'Mirage Bazaar! Silk tents in every colour, camels chewing thoughtfully, brass lamps glittering, and a smell of cinnamon and oranges. A merchant is selling rugs that are... floating?' : 'Mirage Bazaar bustles and sparkles in the heat.',
        E.spawn('oda', 'merchant', 'Carpet Merchant Oda', 'rug_stall'), E.spawn('zeffi', 'merchant', 'Lamp Seller Zeffi', 'lamp_stall'), E.spawn('saffa', 'elder', 'Storyteller Saffa', 'tea_house'),
        pipHere(f) ? E.spawn('pip', 'pip', 'Pip Thistlewick', 'camels') : null);
      if (first) c.n('Everyone here is talking about the same thing: a shard of golden light that fell into the Tomb of the Sand King, out past the Singing Dunes.', E.discover('ss_dunes'));
      if (pipHere(f)) c.say('pip', 'squeaky', 'YOU again?! Pip is going to get the Wisdom shard first! Pip has a MAP! ...Pip has half a map.', E.emote('pip', 'anger'));
    },
    choices(c) {
      const f = c.f;
      if (f._sub === 'pip') return [
        { id: 'team', label: 'Offer to team up with Pip', kw: /team|together|join/, do: c => {
          f.pip_team = 1; f.pip_bazaar = 1; f.pip_score = (f.pip_score || 0) + 1; sub(c);
          c.say('pip', 'squeaky', 'Team... up? With Pip? Nobody ever wants Pip on their team.', E.emote('pip', '?'));
          c.say('pip', 'squeaky', '...Fine. But only because you have longer legs. And Pip gets to hold the torch!', E.emote('pip', 'heart'));
          c.n('Pip trots off toward the dunes, waving for you to follow. "Pip will meet you at the tomb!"', E.move('pip', 'road_dunes', true), E.despawn('pip'));
        } },
        { id: 'warn', label: 'Warn Pip that the tomb is dangerous', kw: /warn|danger|careful/, do: c => {
          f.pip_bazaar = 1; f.pip_score = (f.pip_score || 0) + 1; sub(c);
          c.say('pip', 'squeaky', 'Dangerous? Pfft! Pip laughs at danger! Ha. Ha. ...Is it very dangerous?', E.emote('pip', 'sweat'));
          c.n('Pip scurries off toward the dunes anyway, looking a little less sure of himself.', E.move('pip', 'road_dunes', true), E.despawn('pip'));
        } },
        { id: 'race', label: 'Race Pip to the tomb!', kw: /race|beat/, do: c => {
          f.pip_bazaar = 1; sub(c);
          c.say('pip', 'squeaky', 'A RACE! Ha! Pip has never lost a race! ...Pip has never been in a race. GO!', E.move('pip', 'road_dunes', true), E.despawn('pip', 'smoke'));
        } },
      ];
      if (f._sub === 'genie') return [
        { id: 'heal', label: 'Wish for everyone to feel wonderful', do: c => this.wish(c, 'Everyone glows golden. Every bruise, every yawn, every grumble - gone!', c.mend('party', 99), c.refill('party', 99)) },
        { id: 'gold', label: 'Wish for treasure', do: c => this.wish(c, 'A shower of coins tinkles down on everyone\'s heads. Ow. Ow. OW. Yay!', c.earn(8)) },
        { id: 'riddle', label: 'Wish to be wise about riddles', do: c => { c.f.riddle_hints = 1; this.wish(c, 'Your head fills with tingly thoughts. You suddenly feel VERY good at riddles. (Riddles will be easier.)', E.fx('sparkle', 'party')); } },
      ];
      return [
        pipHere(f) && { id: 'pip', label: 'Talk to Pip', kw: /pip|goblin/, do: c => { sub(c, 'pip'); c.n(`${c.name} walks over to the camel posts. Pip folds his arms.`, c.walk('camels')); } },
        !f.carpet && { id: 'carpet', label: 'Rent a flying carpet to the dunes (3 gold)', kw: /carpet|fly|rent/, do: c => {
          if (c.gold() < 3) return c.say('oda', 'cheerful', 'Three gold for a flight, friend! ...You could always try your luck haggling.');
          c.say('oda', 'cheerful', 'Hold on tight, and no jumping!', c.pay(3));
          this.fly(c);
        } },
        !f.carpet && !f.haggled && { id: 'haggle', label: 'Haggle with Oda for a cheaper carpet ride', kw: /haggle|bargain|cheap/, do: c => {
          f.haggled = 1;
          c.n(`${c.name} puts on ${c.his} best serious-business face and starts to haggle.`, c.walk('rug_stall'));
          c.roll('charm', 9, 'to haggle a free carpet ride', 'haggle');
        } },
        !f.lamp_bought && { id: 'lamp', label: 'Buy a dusty old brass lamp (2 gold)', kw: /lamp|brass|buy/, do: c => {
          if (c.gold() < 2) return c.say('zeffi', 'cheerful', 'Two gold, my friend! A bargain! Come back when you are richer.');
          f.lamp_bought = 1;
          c.say('zeffi', 'cheerful', 'This old thing? It\'s been sitting on my shelf for a hundred years. It sometimes... hums. Enjoy!', c.walk('lamp_stall'), c.pay(2), c.give('Dusty Brass Lamp'));
        } },
        c.has('Dusty Brass Lamp') && !f.genie && { id: 'rub', label: 'Rub the dusty brass lamp', kw: /rub|lamp|genie/, do: c => {
          f.genie = 1; sub(c, 'genie');
          c.n(`${c.name} rubs the lamp with ${c.his} sleeve. It shakes... it rattles... and POOF! A tiny blue genie, no bigger than a teacup, pops out in a cloud of glitter!`, E.spawn('genie', 'wisp', 'Tiny Genie', c.actor.id), E.fx('smoke', 'genie'), E.fx('sparkle', 'genie'));
          c.say('genie', 'squeaky', 'FREEEEE! A hundred years in a lamp! Thank you! I\'m only a small genie, so you get ONE small wish. Choose carefully!', E.anim('genie', 'spin'));
        } },
        !f.saffa && { id: 'story', label: 'Listen to the storyteller in the tea house', kw: /story|tea|saffa/, do: c => {
          f.saffa = 1; f.riddle_hints = 1;
          c.n(`${c.name} sits on a cushion in the cool tea house. An old storyteller pours mint tea and begins.`, c.walk('tea_house'));
          c.say('saffa', 'old', 'The Sand King was the wisest king who ever lived - and the grumpiest. For a thousand years he has slept in his tomb, waiting for someone clever enough to answer his riddles.');
          c.say('saffa', 'old', 'A secret: his riddles are never about what you THINK. Wet things that dry. Things you leave behind when you walk. And his last riddle is always about the only treasure he never had.', E.emote(c.actor.id, 'idea'));
          c.note('The storyteller said the Sand King loves riddles - and his last one is about a treasure he never had.');
        } },
        { id: 'oasis', label: 'Cool off in the oasis', kw: /oasis|cool|swim|water/, do: c => {
          c.n('Everyone kicks off their boots and dangles their feet in the cool oasis pool. Aaaahhh. A camel wanders over and drinks next to you, very noisily.', c.walk('oasis'), c.mend('party', 3), c.refill('party', 1));
        } },
      ];
    },
    fly(c) {
      c.f.carpet = 1;
      c.go('ss_dunes', 'The carpet rises - wobbles - and WHOOSHES up into the sky! Over the bazaar, over the camels, out across a sea of golden dunes...');
    },
    wish(c, text, ...events) {
      sub(c);
      c.n(text, ...events);
      c.say('genie', 'squeaky', 'Wish granted! Bye-bye! I\'m off to see the world!', E.despawn('genie', 'sparkle'), c.take('Dusty Brass Lamp'));
    },
    rolls: {
      haggle(c) {
        if (c.win || c.part) { c.say('oda', 'cheerful', c.win ? 'Ha! You drive a hard bargain! Free ride - this time!' : 'Fine, fine, ONE gold. You\'re worse than my grandmother.', c.part && c.gold() ? c.pay(1) : null); this.fly(c); }
        else c.say('oda', 'cheerful', 'Ho ho! Nice try, little haggler. Three gold, no less!', E.emote('oda', 'laugh'));
      },
    },
  },

  // =================================================================== THE SINGING DUNES
  ss_dunes: {
    mood: 'wonder',
    enter(c, { first }) {
      const f = c.f;
      if (first) c.add(E.weather('sandstorm'));
      c.n(f.carpet && first ? 'The carpet swoops down and dumps everyone in the sand beside a row of broken columns. The sand HUMS under your feet - like it\'s singing.' : first ? 'The Singing Dunes. Glass-smooth dunes hum in the wind. Broken columns line an old road, and a giant stone face sleeps half-buried in the sand.' : 'The Singing Dunes hum their long, low song.',
        E.spawn('face', 'wisp', 'The Sleeping Queen', 'colossus'));
      if (!f.tomb_open && first) c.say('face', 'old', 'Whooo... disturbs... the Sleeping Queen? Answer my riddle, small ones, and the tomb of the Sand King will open.', E.shake(2));
    },
    reach() { return true; },
    goal(c) { if (!c.f.tomb_open) return 'Open the buried gate of the Sand King\'s tomb.'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'riddle') return mixed(c, [
        { id: 'tomorrow', label: 'Tomorrow', do: c => this.answer(c, true) },
        { id: 'shadow', label: 'Your shadow', do: c => this.answer(c, false) },
        { id: 'wind', label: 'The wind', do: c => this.answer(c, false) },
        { id: 'echo', label: 'An echo', do: c => this.answer(c, false) },
      ]);
      return [
        !f.tomb_open && { id: 'face', label: 'Answer the stone face\'s riddle', kw: /face|riddle|answer|queen/, do: c => {
          sub(c, 'riddle');
          c.n(`${c.name} stands in front of the enormous stone face.`, c.walk('colossus'));
          c.say('face', 'old', 'I am always just ahead of you... but you can never, ever catch me. What am I?');
          if (f.riddle_hints) c.n('(You remember: the riddles are never about what you THINK...)', E.emote(c.actor.id, 'idea'));
        } },
        !f.tomb_open && { id: 'dig', label: 'Dig out the buried gate', kw: /dig|gate|shovel/, do: c => {
          c.n('Everyone starts digging with their hands. Sand flies everywhere!', c.walk('tomb_gate'), E.fx('smoke', 'tomb_gate'));
          c.roll('might', 11, 'to dig out the buried tomb gate', 'dig');
        } },
        !f.wreck && { id: 'wreck', label: 'Search the half-buried wagon', kw: /wagon|wreck|search/, do: c => {
          f.wreck = 1;
          c.n(`${c.name} climbs into the old wagon. Inside: water skins, a few coins... and a nest of something that clicks.`, c.walk('wreck'), c.give('Water Skins'), c.earn(3), E.emote(c.actor.id, '!'));
          c.roll('agility', 7, 'to get out before the scarabs wake up', 'wreck');
        } },
        !f.chimes && { id: 'chimes', label: 'Ring the pilgrims\' wind-chimes', kw: /chime|ring|bell/, do: c => {
          f.chimes = 1;
          c.n(`${c.name} gives the wind-chimes a gentle push. Ting-a-ling... and the whole desert seems to sing along.`, c.walk('chimes'), E.fx('music', 'chimes'), E.sound('chime'));
          c.n('The song fills you up with calm. Everyone feels rested and a bit wiser.', c.refill('party', 3), E.status('party', 'Inspired'));
        } },
        f.tomb_open && { id: 'enter', label: 'Go down into the Tomb of the Sand King', kw: /tomb|enter|down|stairs/, do: c => c.go('ss_tomb', 'The party lights their lanterns and walks down the sandy stairs into the dark. The air is cool, and smells of a thousand years.') },
      ];
    },
    answer(c, right) {
      sub(c);
      if (right) {
        c.f.tomb_open = 1;
        c.me('Tomorrow! You can never catch tomorrow!');
        c.say('face', 'old', 'Wiiiise... small one. The way is open.', E.shake(4), E.fx('smoke', 'tomb_gate'), E.sound('rumble'));
        c.n('With a deep grinding roar, the sand pours away from the buried gate, revealing stone stairs leading down into darkness.', E.xp(4), E.discover('ss_tomb'));
        c.note('We answered the Sleeping Queen\'s riddle and opened the Tomb of the Sand King.');
      } else {
        c.say('face', 'old', 'Nooo... Think again.', E.shake(3));
        c.n('A wave of sand slides down the dune and buries everyone up to their knees. Pfft! (Try again.)', c.hurt('party', 1), E.fx('smoke', 'party'));
      }
    },
    rolls: {
      dig(c) {
        if (c.win || c.part) {
          c.f.tomb_open = 1;
          c.n('Dig, dig, DIG... CLONK! A stone door! Everyone pushes, and it grinds open onto stairs leading down into darkness.', E.sound('door_open'), E.xp(3), E.discover('ss_tomb'));
          if (c.part) c.n('Everyone is very, very tired.', c.hurt('party', 1));
          c.say('face', 'old', 'Hmph. That\'s cheating... but I suppose it is also clever.');
        } else c.n('Every time you dig a hole, the sand slides back in. The stone face chuckles. "Riddles are easier, small ones..."', E.emote(c.actor.id, 'sweat'));
      },
      wreck(c) {
        if (c.win || c.part) c.n(`${c.name} hops out just as a swarm of shiny beetles skitters out of the wagon and burrows into the sand. Phew!`, E.anim(c.actor.id, 'jump'));
        else {
          c.n('Too slow! Two big golden scarabs scuttle out, clicking angrily!', E.spawn('scarab1', 'scarab', 'Scarab', 'wreck'), E.spawn('scarab2', 'scarab', 'Scarab', 'bones'));
          c.fight({ id: 'scarabs', foes: [{ id: 'scarab1', name: 'Scarab', hp: 2 }, { id: 'scarab2', name: 'Scarab', hp: 2 }], target: 9, hit: [1, 1], verb: 'nips', win: 'scarabs', xp: 2 });
        }
      },
      scarabs(c) { c.n('The scarabs flip over, wave their little legs, and scuttle back into the sand.', E.despawn('scarab1', 'smoke'), E.despawn('scarab2', 'smoke')); },
    },
  },

  // =================================================================== TOMB OF THE SAND KING
  ss_tomb: {
    mood: c => (c.f.shard_wisdom ? 'triumph' : 'spooky'),
    reach: c => (c.f.tomb_open ? true : 'The tomb is buried under the sand. The stone face in the Singing Dunes knows how to open it.'),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Tomb of the Sand King. Torches flicker to life by themselves as you enter. A great hall, a floor of sun and moon tiles, two jackal-headed statues... and at the end, on a dais, a golden sarcophagus.' : 'The Tomb of the Sand King. The torches flicker.',
        E.spawn('mummy1', 'mummy', 'Mummy', 'guardians'), E.spawn('mummy2', 'mummy', 'Mummy', 'treasury'), E.anim('mummy1', 'sleep'), E.anim('mummy2', 'sleep'),
        f.king_awake ? E.spawn('king', 'sand_king', 'The Sand King', 'dais') : null);
      if (first && f.pip_met && !f.pip_saved) {
        if (f.pip_team) {
          f.pip_trapped = 1;
          c.n('Pip is already here - he ran ahead! And he has stepped right onto a moon tile. CLICK. The floor under him starts to sink into the sand!', E.spawn('pip', 'pip', 'Pip Thistlewick', 'riddle'), E.emote('pip', '!'));
        } else {
          f.pip_trapped = 1;
          c.n('A squeaky voice echoes through the hall: "HELP! Somebody! Pip stepped on the wrong tile!" Pip is sinking into the floor, sand pouring all around him!', E.spawn('pip', 'pip', 'Pip Thistlewick', 'riddle'), E.emote('pip', '!'), E.anim('pip', 'tremble'));
        }
      }
    },
    goal(c) {
      if (c.f.pip_trapped) return 'Save Pip from the sinking sand!';
      if (!c.f.shard_wisdom) return 'Win the Shard of Wisdom from the Sand King.';
    },
    choices(c) {
      const f = c.f;
      if (f._sub === 'king') {
        const r = KING_RIDDLES[f.kq || 0];
        return mixed(c, r.a.map((a, i) => ({ id: 'a' + i, label: a, do: c => this.answer(c, i === r.right) })));
      }
      if (f._sub === 'greedy') return [
        { id: 'giveback', label: 'Give back the gold and say sorry', kw: /sorry|give|back|return/, do: c => {
          delete f.king_greedy; sub(c);
          c.n(`${c.name} puts the gold back and says sorry. The coins un-stick, and the curse fizzles away.`, c.gold() >= 5 ? c.pay(5) : null, E.unstatus('party', 'Cursed'), E.fx('sparkle', c.actor.id));
          c.say('king', 'booming', 'Hmph. Saying sorry. That is... surprisingly wise.');
          this.startRiddles(c);
        } },
        { id: 'fight', label: 'Refuse and fight the guardians', kw: /fight|refuse/, do: c => { sub(c); this.mummyFight(c); } },
      ];
      if (f._sub === 'treasury') return [
        { id: 'take', label: 'Take a handful of gold', kw: /take|grab|gold/, do: c => {
          f.king_greedy = 1; sub(c);
          c.n(`${c.name} scoops up a handful of gold coins. They're sticky. Very sticky. They won't come off!`, c.earn(5), E.status(c.actor.id, 'Cursed'), E.fx('shadow', c.actor.id));
          c.n('Somewhere in the tomb, something grumbles in its sleep. (Cursed: -1 on rolls.)', E.shake(1));
        } },
        { id: 'leave', label: 'Leave the treasure alone', kw: /leave|alone|no/, do: c => {
          f.king_honest = 1; sub(c);
          c.n(`${c.name} looks at all that gold... and walks away. It isn't ours. Somewhere in the tomb, someone seems to approve.`, E.xp(2));
        } },
      ];
      return [
        f.pip_trapped && { id: 'pip', label: 'Rescue Pip from the sinking sand', kw: /pip|rescue|save|help/, do: c => {
          c.n(`${c.name} throws ${c.self} flat on the floor and reaches for Pip's little green hand!`, c.walk('riddle', c.actor.id, true));
          c.roll(['might', 'agility'], 9, 'to pull Pip out of the sand', 'pip');
        } },
        !f.pip_trapped && !f.floor_crossed && { id: 'floor', label: 'Cross the floor of sun and moon tiles', kw: /floor|tile|cross|sun|moon/, do: c => {
          c.n(`${c.name} looks carefully at the tiles. Sun, moon, sun, moon... some of them wobble.`, c.walk('stair'));
          c.roll('mind', f.riddle_hints || f.explorer ? 7 : 9, 'to find the safe path across the tiles', 'floor');
        } },
        !f.explorer && { id: 'journal', label: 'Read the old explorer\'s journal', kw: /explorer|journal|camp|read/, do: c => {
          f.explorer = 1; f.riddle_hints = 1;
          c.n(`${c.name} picks up a dusty journal from the abandoned camp. The last page says:`, c.walk('explorer'));
          c.n('"Only step on the SUN tiles. The King asks three riddles. Think about towels. Think about walking. And the last answer is not gold - the old fool never had any friends." Then a doodle of a mummy wearing a party hat.', E.emote(c.actor.id, 'idea'));
        } },
        !f.treasury && { id: 'treasury', label: 'Peek into the treasury', kw: /treasury|treasure|gold/, do: c => {
          f.treasury = 1; sub(c, 'treasury');
          c.n(`${c.name} pushes the round stone door. It rolls aside, and... GOLD. Mountains of it. Crowns, cups, coins, a golden camel.`, c.walk('treasury'), E.fx('coins', 'treasure'), E.emote(c.actor.id, 'star'));
        } },
        f.floor_crossed && !f.king_awake && { id: 'knock', label: 'Knock on the golden sarcophagus', kw: /knock|king|sarcophagus|wake/, do: c => {
          f.king_awake = 1;
          c.n(`${c.name} knocks three times. Knock... knock... knock. The lid slides open with a long CREEEAAAK, and a very old, very grumpy king sits up, rubbing his eyes.`, c.walk('sarcophagus'), E.sound('creak'), E.spawn('king', 'sand_king', 'The Sand King', 'sarcophagus'), E.move('king', 'dais'), E.shake(2));
          c.say('king', 'booming', 'WHO DARES WAKE THE SAND KING?! I was having a LOVELY dream about soup.', E.emote('king', 'anger'));
          if (f.king_greedy) {
            c.say('king', 'booming', 'And I smell THIEVES! Someone has my gold on their sticky fingers! Put it back, or face my guardians!', E.emote('king', 'anger'));
            sub(c, 'greedy');
          } else this.startRiddles(c);
        } },
        f.king_awake && !f.shard_wisdom && { id: 'again', label: 'Ask the Sand King for another try', kw: /again|try|riddle/, do: c => {
          if (f.king_greedy) { c.say('king', 'booming', 'Not while my gold is stuck to your fingers, thief!'); return sub(c, 'greedy'); }
          c.say('king', 'booming', 'Again? Hmph. Fine. Nobody visits anyway.'); this.startRiddles(c);
        } },
        f.shard_wisdom && !f.king_bye && { id: 'bye', label: 'Say goodbye to the Sand King', kw: /bye|goodbye|thank/, do: c => {
          f.king_bye = 1;
          c.say('king', 'booming', 'Goodbye, clever ones. And... perhaps visit an old king again, some day? It gets very quiet down here.', E.anim('king', 'wave'));
          c.me('We promise!', E.emote(c.actor.id, 'heart'));
        } },
      ];
    },
    startRiddles(c) {
      c.f.kq = 0; c.f.kr = 0; sub(c, 'king');
      c.say('king', 'booming', 'You seek my Shard of Wisdom? Then answer THREE riddles. Get two right, and it is yours. Get them wrong... and my guardians will have something to say about it.', E.emote('mummy1', '!'));
      c.say('king', 'booming', KING_RIDDLES[0].q);
    },
    answer(c, right) {
      const f = c.f;
      if (right) { f.kr = (f.kr || 0) + 1; c.say('king', 'booming', 'Hmph. Correct.', E.emote('king', '...')); }
      else c.say('king', 'booming', 'WRONG! Ha!', E.emote('king', 'laugh'));
      f.kq = (f.kq || 0) + 1;
      if (f.kq < KING_RIDDLES.length) return c.say('king', 'booming', KING_RIDDLES[f.kq].q);
      sub(c);
      if (f.kr >= 2) {
        c.n('The Sand King is quiet for a long moment. Then he smiles - and a thousand years of dust crack off his face.', E.emote('king', 'heart'));
        c.say('king', 'booming', f.kr === 3 ? 'ALL THREE! Nobody has done that in a thousand years! Friendship... yes. That was the one treasure I never had. Take the shard, wise ones.' : 'Two out of three. Wise enough! Take it.');
        this.winShard(c);
      } else {
        c.say('king', 'booming', 'Not wise enough! GUARDIANS!', E.anim('king', 'cast'));
        this.mummyFight(c);
      }
    },
    winShard(c) {
      c.n('A beam of golden light shoots out of the alcove behind the throne. The Shard of Wisdom floats down into your hands, bright as a little sun.', E.fx('holy', 'shard'), c.walk('shard'), ...c.shard('Wisdom'), E.xp(10));
      if (c.f.king_honest) c.say('king', 'booming', 'And you did not touch my treasure. Take this too - a scarab charm. It always points the way home.', c.give('Scarab Charm'));
      c.note('The Sand King gave us the Shard of Wisdom!');
    },
    mummyFight(c) {
      c.n('The two mummies creak awake, stretch, and shuffle forward with their arms out. "Mmmmmmh!"', E.anim('mummy1', 'revive'), E.anim('mummy2', 'revive'), E.move('mummy2', 'hall'));
      c.fight({ id: 'mummies', foes: [{ id: 'mummy1', name: 'Mummy', hp: 5 }, { id: 'mummy2', name: 'Mummy', hp: 5 }], target: 9, hit: [1, 2], verb: 'wobbles into', win: 'mummies', talked: 'mummies', xp: 4,
        talk: { label: 'Offer to rewrap the mummies\' loose bandages', stat: 'charm', target: 9, reason: 'to make friends with the mummies' } });
    },
    rolls: {
      pip(c) {
        const f = c.f;
        delete f.pip_trapped; f.pip_saved = 1; f.pip_score = (f.pip_score || 0) + 2; c.kind(2);
        if (c.win) c.n(`${c.name} grabs Pip's hand and pulls him out with one big heave! POP!`, E.move('pip', 'stair'), E.anim(c.actor.id, 'celebrate'));
        else c.n(`${c.name} gets yanked halfway into the sand too - but with a lot of wriggling and a LOT of shouting, they both scramble out!`, c.hurt(c.actor.id, c.fumble ? 2 : 1), E.move('pip', 'stair'));
        c.say('pip', 'squeaky', 'You... you saved Pip. Even though Pip is your rival. Even though Pip took your apples. Why?', E.emote('pip', '?'));
        c.me('Because you needed help. That\'s all.');
        c.say('pip', 'squeaky', '...Nobody ever saved Pip before. Pip will not forget this. Pip will NEVER forget.', E.emote('pip', 'heart'), E.xp(3));
        c.n('Pip scurries back up the stairs, rubbing his eyes. "Sand in them. That\'s all. SAND."', E.despawn('pip'));
        c.note('We saved Pip from the sinking sand in the Sand King\'s tomb.');
      },
      floor(c) {
        if (c.win || c.part) {
          c.f.floor_crossed = 1;
          c.n('Sun, sun, skip, sun... Everyone hops across behind you, one tile at a time. You made it!', E.anim(c.actor.id, 'jump'), c.walk('dais'), E.xp(2));
          if (c.part) c.n('...except the very last step, which went "click". A little dart bonks someone on the helmet. Ping!', c.hurt('party', 1));
        } else c.n('CLICK! Wrong tile! Little darts whizz out of the walls! Everybody dives back to the start!', E.fx('arrow', c.actor.id), c.hurt(c.actor.id, c.fumble ? 2 : 1), c.walk('stair'));
      },
      mummies(c) {
        c.n('The mummies sit down with a dusty "oof" and start rewrapping their bandages.', E.anim('mummy1', 'sleep'), E.anim('mummy2', 'sleep'));
        c.say('king', 'booming', 'Hmph! Beaten my guardians, have you? Well. Not wise, perhaps, but BRAVE. And bravery is a kind of wisdom too. Take the shard.', E.emote('king', '...'));
        this.winShard(c);
      },
    },
  },
};
