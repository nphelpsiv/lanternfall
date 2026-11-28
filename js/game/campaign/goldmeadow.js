// Storybook campaign - Goldmeadow Vale: Tumbleweed Windmill Farm (a scarecrow that just wants to help),
// the fae court of the Hum Stones (and a ghost knight who never said sorry), and Wayfarer's Crossroads
// (Madame Orrin's fortunes, the pedlar's stall, and some very polite bandits).

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

export default {
  // =================================================================== TUMBLEWEED WINDMILL FARM
  gm_farm: {
    mood: c => (c.f.crows_done && c.f.windmill ? 'calm' : 'mystery'),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'Tumbleweed Windmill Farm. Golden wheat ripples in the wind... but the windmill\'s sails are still, and a flock of crows with purple eyes is gobbling up the cabbages.' : 'Tumbleweed Windmill Farm. ' + (f.windmill ? 'The windmill creaks round and round happily.' : 'The windmill stands still.'),
        E.spawn('hollis', 'farmer', 'Farmer Hollis', 'farmhouse'),
        E.spawn('jack', 'villager_man', f.jack_friend ? 'Scarecrow Jack (friend)' : 'Scarecrow', 'scarecrow'),
        !f.crows_done ? [E.spawn('crow1', 'crow', 'Gloam Crow', 'crops'), E.spawn('crow2', 'crow', 'Gloam Crow', 'chickens')] : null);
      if (first) {
        c.say('hollis', 'gruff', 'Oh! Travellers! Thank goodness. My windmill\'s broke, these nasty purple crows are eating everything, and that scarecrow... that scarecrow MOVES at night! I\'ve seen it!', E.emote('hollis', 'sweat'), E.emote('jack', '...'));
      }
    },
    goal(c) { if (!c.f.crows_done || !c.f.windmill) return 'Help Farmer Hollis: the crows, the windmill, and that spooky scarecrow.'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'jack') return [
        { id: 'intro', label: 'Introduce Jack to Farmer Hollis', kw: /introduce|farmer|hollis/, do: c => {
          c.n(`${c.name} leads the scarecrow by its straw hand over to the farmhouse. Farmer Hollis goes very, very pale.`, c.walk('farmhouse'), E.move('jack', 'yard'), E.emote('hollis', '!'));
          c.roll('charm', 9, 'to convince the farmer that Jack is friendly', 'intro');
        } },
        { id: 'leave', label: 'Tell Jack to keep up the good work', do: c => {
          sub(c); c.say('jack', 'gruff', 'Jack will try! Jack will scare the crows extra-hard tonight!', E.anim('jack', 'wave'));
        } },
      ];
      return [
        !f.jack_met && { id: 'jack', label: 'Sneak up on the creepy scarecrow', kw: /scarecrow|sneak|creepy/, do: c => {
          c.n(`${c.name} creeps through the wheat toward the scarecrow, very... very... quietly...`, c.walk('wheat'));
          c.roll('agility', 9, 'to sneak up on the scarecrow', 'jack');
        } },
        f.jack_met && !f.jack_friend && { id: 'jack2', label: 'Talk to Scarecrow Jack', do: c => { sub(c, 'jack'); c.say('jack', 'gruff', 'Hello again! Jack is still trying to help. The farmer still screams.', c.walk('scarecrow')); } },
        !f.crows_done && { id: 'crows', label: 'Chase the purple crows out of the crops', kw: /crow|chase|bird/, do: c => {
          c.n(`${c.name} charges into the cabbages, waving ${c.his} arms! The crows scatter - then turn around and dive!`, c.walk('crops', c.actor.id, true), E.sound('wind'));
          c.fight({ id: 'crows', foes: [{ id: 'crow1', name: 'Gloam Crow', hp: 3 }, { id: 'crow2', name: 'Gloam Crow', hp: 3 }], target: 9, hit: [1, 1], verb: 'pecks', win: 'crows', talked: 'crows', xp: 3,
            talk: { label: 'Ask the crows very politely to leave', stat: 'charm', target: c.ofClass('witch') ? 7 : 9, reason: 'to talk the crows into leaving' } });
        } },
        !f.windmill && { id: 'mill', label: 'Fix the broken windmill', kw: /windmill|fix|repair/, do: c => {
          c.n(`${c.name} climbs into the windmill. Inside, a giant wooden gear has slipped off its peg.`, c.walk('windmill'));
          c.roll(['might', 'mind'], 9, 'to get the great gear back in place', 'mill');
        } },
        !f.haystack && { id: 'hay', label: 'Jump into the haystacks', kw: /hay|jump/, do: c => {
          f.haystack = 1;
          c.n('One by one, everyone takes a running jump into the biggest haystack. FWUMP! FWUMP! FWUMP! Hay everywhere. Best thing ever.', c.walk('haystacks', c.actor.id, true), E.anim(c.actor.id, 'jump'), E.emote(c.actor.id, 'laugh'), c.refill('party', 2));
        } },
        f.crows_done && f.windmill && !f.farm_reward && { id: 'reward', label: 'Tell Farmer Hollis the farm is fixed', kw: /tell|farmer|reward/, do: c => {
          f.farm_reward = 1; c.kind();
          c.n('Farmer Hollis claps everyone on the back so hard their teeth rattle.', c.walk('farmhouse'), E.emote('hollis', 'heart'));
          c.say('hollis', 'gruff', 'You saved my whole harvest! Here - my wife knitted these wool cloaks for the winter, but you need \'em more. Warm as toast, they are. You\'ll want them if you ever go up north.', c.give('Warm Wool Cloaks'), c.earn(3), E.xp(4));
          c.note('Farmer Hollis gave us warm wool cloaks for the cold.');
        } },
      ];
    },
    rolls: {
      jack(c) {
        const f = c.f;
        f.jack_met = 1; sub(c, 'jack');
        if (c.win || c.part) c.n('From behind the wheat you see it: the scarecrow IS moving! It\'s flapping its arms at the crows... and they\'re not scared at all.', E.anim('jack', 'wave'), E.emote(c.actor.id, '!'));
        else c.n(`A twig snaps. The scarecrow spins around. "BOO?" it says. Everybody screams. The scarecrow screams too.`, E.emote('jack', '!'), E.emote(c.actor.id, '!'), E.anim('jack', 'tremble'));
        c.say('jack', 'gruff', 'Please don\'t be frightened! Jack is a GOOD scarecrow! A bit of magic light fell from the sky and woke Jack up. Jack only wants to help... but the farmer runs away every time.', E.emote('jack', 'sad'));
      },
      intro(c) {
        if (c.win || c.part) {
          c.f.jack_friend = 1; c.kind(); sub(c);
          c.say('hollis', 'gruff', 'A... a helpful scarecrow? Who chases crows for free and never gets tired? Well... welcome to the family, Jack!', E.anim('hollis', 'bow'), E.emote('jack', 'heart'));
          c.add(E.rename('jack', 'Scarecrow Jack (friend)'), E.xp(3));
          c.note('We introduced Scarecrow Jack to Farmer Hollis. They\'re friends now.');
        } else c.n('Farmer Hollis faints. Flat on his back. Jack fans him with his hat. Maybe try again when he wakes up.', E.anim('hollis', 'faint'), E.emote('jack', 'sweat'));
      },
      mill(c) {
        if (c.win || c.part) {
          c.f.windmill = 1;
          c.n('CLUNK! The gear slots back into place. Outside, the great sails creak... and begin to turn!', E.sound('creak'), E.shake(2), E.xp(3));
          if (c.part) c.n('...and the gear pinched your finger on the way. Ouch!', c.hurt(c.actor.id, 1));
        } else c.n(`The gear slips and rolls across the floor, chasing ${c.name} round and round the windmill like a giant wooden wheel.`, c.hurt(c.actor.id, 1), E.anim(c.actor.id, 'spin'));
      },
      crows(c) {
        c.f.crows_done = 1;
        c.n('The crows shake the purple out of their feathers, caw something rude, and fly away for good.', E.despawn('crow1', 'smoke'), E.despawn('crow2', 'smoke'));
      },
    },
  },

  // =================================================================== THE HUM STONES
  gm_stones: {
    mood: 'wonder',
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Hum Stones. A ring of standing stones hums like a hive of bees. On three toadstool thrones sits the fae court: tiny glowing people with wings like stained glass.' : 'The Hum Stones hum. The fae court whispers and giggles as you arrive.',
        E.spawn('thistle', 'fae', 'Queen Thistle', 'thrones'), E.spawn('fae2', 'fae', 'Fae Courtier', 'altar'),
        f.wendel_sorry && !f.wendel_done ? E.spawn('wendel', 'ghost', 'Sir Wendel', 'barrow') : null);
      if (first) c.say('thistle', 'squeaky', 'HALT! Who approaches the Court of Queen Thistle, ruler of moonbeams, mushrooms and mischief?', E.anim('thistle', 'spin'));
    },
    choices(c) {
      const f = c.f;
      if (f._sub === 'fae') return [
        { id: 'riddle', label: 'Play the riddle game', kw: /riddle/, do: c => { sub(c, 'riddle'); c.say('thistle', 'squeaky', 'Riddle me this: What has hands, but cannot clap?'); } },
        { id: 'dance', label: 'Dance the fae reel', kw: /dance/, do: c => {
          c.n(`The stones hum a wild tune. ${c.name} starts to dance. Faster. FASTER!`, c.walk('center'), E.fx('music', 'thistle'), E.anim(c.actor.id, 'spin'));
          c.roll('agility', 9, 'to dance the fae reel without falling over', 'game');
        } },
        { id: 'sing', label: 'Sing a song for the court', kw: /sing|song/, do: c => {
          c.n(`${c.name} clears ${c.his} throat and sings. The fae lean forward on their toadstools.`, c.walk('center'), E.fx('music', c.actor.id));
          c.roll(['charm', 'spirit'], 9, 'to sing a song worthy of the fae', 'game');
        } },
      ];
      if (f._sub === 'riddle') return [
        { id: 'clock', label: 'A clock', do: c => { c.me('A clock!'); this.rolls.game.call(this, Object.assign(c, { win: true, part: false })); } },
        { id: 'tree', label: 'A tree', do: c => { c.me('A tree?'); this.rolls.game.call(this, Object.assign(c, { win: false, part: false, lose: true })); } },
        { id: 'ghost', label: 'A ghost', do: c => { c.me('A ghost!'); this.rolls.game.call(this, Object.assign(c, { win: false, part: false, lose: true })); } },
      ];
      if (f._sub === 'wendel') return [
        { id: 'promise', label: 'Promise to tell his brother he is sorry', do: c => {
          f.wendel_quest = 1; sub(c);
          c.say('wendel', 'old', 'You would do that? Gareth is buried in the old churchyard of Saint Wren, under the mossy stones. Whisper it there. He will hear.', E.emote('wendel', 'heart'), E.discover('hh_chapel'));
          c.goal('Whisper Sir Wendel\'s apology at the chapel\'s old mossy stones.');
          c.n('The ghost fades back into the dark.', E.despawn('wendel', 'smoke'));
        } },
        { id: 'leave', label: 'Back away slowly', do: c => { sub(c); c.n('The ghost sighs and fades back into the dark.', E.despawn('wendel', 'smoke')); } },
      ];
      return [
        !f.fae_boon && { id: 'bow', label: 'Bow to Queen Thistle', kw: /bow|queen|thistle|fae/, do: c => {
          sub(c, 'fae');
          c.n(`${c.name} bows so low ${c.his} nose touches the grass. The fae giggle.`, c.walk('center'), E.anim(c.actor.id, 'bow'));
          c.say('thistle', 'squeaky', 'Polite! I like polite. Play a game with my court, and if you win, I\'ll tell you a secret about those shards everyone is so excited about. Riddle, dance or song?', E.emote('thistle', 'idea'));
        } },
        !f.wendel_quest && !f.wendel_done && { id: 'barrow', label: 'Explore the dark barrow', kw: /barrow|dark|explore/, do: c => {
          sub(c, 'wendel');
          c.n(`${c.name} ducks into the grassy barrow. It's cold inside. A pale knight floats out of the wall, and he looks terribly sad.`, c.walk('barrow'), E.spawn('wendel', 'ghost', 'Sir Wendel', 'barrow'), E.emote('wendel', 'sad'));
          c.say('wendel', 'old', 'Do not be afraid. I am Sir Wendel. Three hundred years ago, I quarrelled with my brother over a game of chess. I never said sorry. Now I cannot rest.');
        } },
        f.wendel_sorry && !f.wendel_done && { id: 'peace', label: 'Tell Sir Wendel his brother heard', kw: /wendel|ghost|brother|tell/, do: c => {
          f.wendel_done = 1; c.kind(2);
          c.n('The ghost knight\'s face lights up like a sunrise. He laughs - a real, warm laugh - and starts to glow gold.', c.walk('barrow'), E.fx('holy', 'wendel'));
          c.say('wendel', 'old', 'He heard! Then I can rest. Take my bell, friends. It is never too late to say sorry - remember that, when you face the one in the tower.', c.give('Ghostly Bell'), E.xp(5));
          c.n('Sir Wendel fades into a shower of golden sparks.', E.despawn('wendel', 'sparkle'));
          c.note('We helped Sir Wendel say sorry to his brother. He gave us his Ghostly Bell.');
        } },
        !f.hawthorn && { id: 'ribbon', label: 'Tie a ribbon on the wishing hawthorn', kw: /ribbon|hawthorn|wish|tree/, do: c => {
          f.hawthorn = 1;
          c.n(`${c.name} ties a ribbon to the old hawthorn and makes a wish. The tree rustles, and soft white petals drift down over everyone.`, c.walk('tree'), E.fx('leaves', 'tree'), c.mend('party', 99), c.refill('party', 3));
        } },
        !f.stone_vision && { id: 'listen', label: 'Put your ear to the tallest humming stone', kw: /listen|stone|hum|ear/, do: c => {
          c.n(`${c.name} presses an ear against the tallest stone. The hum fills ${c.his} whole head...`, c.walk('tall_stone'));
          c.roll('spirit', 9, 'to understand what the stones are humming', 'vision');
        } },
      ];
    },
    rolls: {
      game(c) {
        const f = c.f;
        sub(c);
        if (c.win || c.part) {
          f.fae_boon = 1; f.hint_wisdom = 1; f.hint_hope = 1;
          c.say('thistle', 'squeaky', 'You WIN! How marvellous! The secret: the Shard of Wisdom is kept by the grumpy old Sand King in his tomb, in the burning south. The Shard of Hope sleeps in the ice beneath the dwarves\' mountain hall.', E.fx('confetti', 'thistle'), E.discover('ss_bazaar'), E.discover('ff_hold'));
          c.say('thistle', 'squeaky', 'And a gift! A Glimmerwing Charm. In the grey lands, it will help you remember who you are.', c.give('Glimmerwing Charm'), E.xp(4));
          c.note('Queen Thistle told us where the Shards of Wisdom and Hope are, and gave us a Glimmerwing Charm.');
        } else {
          c.say('thistle', 'squeaky', 'WRONG! Ha ha ha! A forfeit! A forfeit!', E.emote('thistle', 'laugh'));
          c.n(`A puff of fairy dust - and ${c.name} has the hiccups. HIC! (You can try another game.)`, E.fx('sparkle', c.actor.id), E.status(c.actor.id, 'Hiccups'));
        }
      },
      vision(c) {
        if (c.win || c.part) {
          c.f.stone_vision = 1; c.f.lore_vesper = 1;
          c.n('A vision! A tall tower above the clouds. A lonely figure in a grey cloak sitting by a great lantern, writing a letter... and then tearing it up, and crying.', E.flash('#d6b8ff'), E.emote(c.actor.id, 'sad'));
          c.n('The vision fades. The stones hum on, softer now. As if they feel sorry for someone.', E.xp(2));
        } else c.n(`The humming gets louder and LOUDER until ${c.name}'s teeth buzz. Bzzzzz! They stagger away, dizzy.`, E.status(c.actor.id, 'Dizzy'), E.anim(c.actor.id, 'spin'));
      },
    },
  },

  // =================================================================== WAYFARER'S CROSSROADS
  gm_crossroads: {
    mood: c => (c.f._battle ? 'battle' : 'cozy'),
    safe: true,
    restLabel: 'Camp by the fire with the travellers',
    noLeave: c => c.f.bandits && !c.f.bandits_done,
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'Wayfarer\'s Crossroads. Four roads meet around a crackling campfire. Painted caravans, a pedlar\'s stall clinking with jars, and a purple tent with a sign: MADAME ORRIN - FORTUNES TOLD.' : 'Wayfarer\'s Crossroads. The campfire crackles and the travellers wave.',
        E.spawn('orrin', 'witch_npc', 'Madame Orrin', 'fortune'), E.spawn('pockets', 'merchant', 'Pedlar Pockets', 'stall'), E.spawn('trav', 'villager_woman', 'Traveller', 'campfire'));
      if (!f.bandits_done && (first || f.bandits)) {
        f.bandits = 1;
        c.n('But before you can say hello - two figures in masks leap out from behind a caravan!', E.spawn('bess', 'bandit', 'Bandit Bess', 'signpost'), E.spawn('bob', 'bandit', 'Bandit Bob', 'waystone'), E.emote('bess', '!'), E.sound('swish'));
        c.say('bess', 'sly', 'Stand and deliver! Er. Please. Your money or your... um... Bob, what\'s the other one?', E.emote('bob', '?'));
        c.say('bob', 'gruff', 'Your money or we\'ll be very cross.');
      }
    },
    choices(c) {
      const f = c.f;
      if (f.bandits && !f.bandits_done) return [
        c.gold() >= 2 && { id: 'pay', label: 'Pay the bandits two gold', kw: /pay|give|gold/, do: c => {
          f.bandits_done = 1;
          c.n(`${c.name} sighs and hands over two coins. The bandits look... surprised. And a bit guilty.`, c.pay(2), E.emote('bess', 'sweat'));
          c.say('bess', 'sly', 'Oh. That actually worked. Thank you. Sorry. Have a nice day!', E.move('bess', 'road_sunscar', true), E.move('bob', 'road_sunscar', true), E.despawn('bess'), E.despawn('bob'));
        } },
        { id: 'talk', label: 'Ask the bandits why they\'re robbing people', kw: /talk|why|ask/, do: c => {
          c.me('Why are you doing this? You don\'t seem like real bandits.');
          c.roll('charm', 9, 'to get the bandits talking', 'bandits');
        } },
        { id: 'fight', label: 'Fight the bandits!', kw: /fight|attack/, do: c => {
          c.fight({ id: 'bandits', foes: [{ id: 'bess', name: 'Bandit Bess', hp: 5, proper: true }, { id: 'bob', name: 'Bandit Bob', hp: 5, proper: true }], target: 9, hit: [1, 2], verb: 'swings a frying pan at', win: 'banditsWon', talked: 'banditsTalked', xp: 4,
            talk: { label: 'Offer the bandits a better job', stat: 'charm', target: 9, reason: 'to talk the bandits out of fighting' } });
          c.say('bob', 'gruff', 'Uh oh. They\'re fighting back, Bess.');
        } },
      ];
      if (f._sub === 'shop') return [
        { id: 'potion', label: 'Buy a Healing Potion (3 gold)', do: c => this.buy(c, 'Healing Potion', 3) },
        !c.has('Warm Wool Cloaks') && { id: 'cloaks', label: 'Buy warm wool cloaks for the party (3 gold)', do: c => this.buy(c, 'Warm Wool Cloaks', 3) },
        !c.has('Lantern Oil') && !f.lamp_lit && { id: 'oil', label: 'Buy a jar of lantern oil (2 gold)', do: c => this.buy(c, 'Lantern Oil', 2) },
        !f.bought_map && { id: 'map', label: 'Buy a map of the whole realm (2 gold)', do: c => {
          if (c.gold() < 2) return c.say('pockets', 'cheerful', 'Ah, not quite enough coins, friend! Come back when your pockets jingle.');
          f.bought_map = 1;
          c.say('pockets', 'cheerful', 'A fine map! Every road, every river, every place worth a visit!', c.pay(2), ...['ss_bazaar', 'ff_hold', 'ff_pass', 'bs_courtyard', 'sm_docks', 'wp_glade'].map(E.discover));
        } },
        { id: 'done', label: 'Done shopping', do: c => { sub(c); c.say('pockets', 'cheerful', 'Come again! Pockets never forgets a customer!'); } },
      ];
      return [
        !f.orrin && { id: 'fortune', label: 'Have your fortune told by Madame Orrin (1 gold)', kw: /fortune|orrin|tent|crystal/, do: c => {
          f.orrin = 1; f.hint_wisdom = 1; f.hint_hope = 1; f.hint_courage = 1; f.hint_kindness = 1;
          c.n(`${c.name} ducks into the purple tent. Madame Orrin waves her hands over a swirling crystal ball.`, c.walk('crystal_ball'), c.gold() ? c.pay(1) : null, E.move('orrin', 'crystal_ball'), E.fx('sparkle', 'crystal_ball'));
          c.say('orrin', 'whisper', 'I see... four embers. Courage, in the old forest. Kindness, by the sea. Wisdom, in the sand, with a king who loves riddles. Hope, frozen in the ice beneath the dwarves.', E.discover('ss_bazaar'), E.discover('ff_hold'), E.discover('wp_glade'), E.discover('sm_docks'));
          c.say('orrin', 'whisper', `And I see you, ${c.name}... standing in a dark tower, holding out your hand to someone who has forgotten what friends are. Choose kindly, child.`, E.emote(c.actor.id, '!'), E.xp(2));
          c.note('Madame Orrin told us where all four shards are.');
        } },
        { id: 'shop', label: 'Browse the pedlar\'s stall', kw: /shop|buy|pedlar|stall/, do: c => {
          sub(c, 'shop');
          c.n(`${c.name} wanders over to a stall heaped with jars, ropes, cloaks and oddments.`, c.walk('stall'));
          c.say('pockets', 'cheerful', 'Welcome, welcome! Pedlar Pockets has EVERYTHING. Well. Most things. Some things.');
        } },
        { id: 'fire', label: 'Listen to the travellers\' stories by the fire', kw: /fire|stories|travel|rumou?r/, do: c => {
          c.n(`${c.name} sits by the campfire. A traveller leans in to share the latest news.`, c.walk('campfire'));
          const tips = [
            !f.lamp_lit && ['The lighthouse at Saltmere has gone dark. Ships can\'t get home. They say smugglers took the lamp oil.', 'sm_lighthouse'],
            !f.audience && ['The Queen in Brightspire won\'t see anyone. But the guards might let you in if you had something that proved you were on her side...', 'bs_courtyard'],
            !f.mine_open && ['The dwarves of Ironhearth Hold have shut their mine. Something big and cold is down there.', 'ff_hold'],
            !f.tomb_open && ['In the Singing Dunes, there\'s a giant stone face that asks riddles. Answer right, and the sands open.', 'ss_dunes'],
            ['A goblin came through here last week, asking everyone for directions to "the shiny bits". Funny little fellow.', null],
          ].filter(Boolean);
          const [tip, place] = tips[(f.tip = ((f.tip || 0) + 1)) % tips.length];
          c.say('trav', 'cheerful', tip, place ? E.discover(place) : null);
        } },
        { id: 'board', label: 'Read the notice board', kw: /notice|board|read/, do: c => {
          c.n('The notice board is covered in posters:', c.walk('notice_board'));
          c.n('"LOST: one cat, answers to Mittens." "WANTED: brave folk for Ironhearth Hold. Bring a warm coat." And a new one: "Brightspire guards - NO VISITORS FOR THE QUEEN!"', E.discover('ff_hold'), E.discover('bs_courtyard'));
        } },
      ];
    },
    buy(c, item, cost) {
      if (c.gold() < cost) return c.say('pockets', 'cheerful', `That's ${cost} gold, friend, and your pockets are a little light. Come back later!`);
      c.say('pockets', 'cheerful', `One ${item}! Excellent choice. Pockets thanks you!`, c.pay(cost), c.give(item));
    },
    rolls: {
      bandits(c) {
        if (c.win || c.part) {
          c.say('bess', 'sly', '...We used to be lamplighters. Lit every lamp on these roads, every night. Then the Dawnlantern broke and the lamps won\'t stay lit, and nobody needs lamplighters any more.', E.emote('bess', 'sad'));
          this.rolls.banditsTalked.call(this, c);
        } else {
          c.say('bob', 'gruff', 'Talking? Bandits don\'t TALK. Er. Except to say "stand and deliver". Get \'em, Bess!', E.emote('bob', 'anger'));
          c.fight({ id: 'bandits', foes: [{ id: 'bess', name: 'Bandit Bess', hp: 5, proper: true }, { id: 'bob', name: 'Bandit Bob', hp: 5, proper: true }], target: 9, hit: [1, 2], verb: 'swings a frying pan at', win: 'banditsWon', talked: 'banditsTalked', xp: 4,
            talk: { label: 'Offer the bandits a better job', stat: 'charm', target: 9, reason: 'to talk the bandits out of fighting' } });
        }
      },
      banditsTalked(c) {
        c.f.bandits_done = 1; c.kind();
        c.me('When we fix the Dawnlantern, every lamp in the realm will need lighting again. You\'ll be the busiest lamplighters in Aldermere!');
        c.say('bess', 'sly', 'You... you\'d do that? Bob! We\'re going to be lamplighters again!', E.emote('bess', 'heart'), E.anim('bob', 'celebrate'));
        c.say('bob', 'gruff', 'Sorry for the robbing. Here - a lamplighter\'s tip: moths LOVE light. Remember that if you ever meet one bigger than you.', E.xp(3));
        c.add(E.move('bess', 'campfire'), E.move('bob', 'campfire'));
        c.f.moth_tip = 1;
      },
      banditsWon(c) {
        c.f.bandits_done = 1;
        c.n('The bandits drop their frying pans and put their hands up.', E.anim('bess', 'revive'), E.anim('bob', 'revive'));
        c.say('bob', 'gruff', 'We give up! We were rubbish bandits anyway. We used to be lamplighters, you know.', E.emote('bob', 'sad'));
        c.n('They hand back a little purse they stole earlier, and trudge off down the road.', c.earn(3), E.despawn('bess'), E.despawn('bob'));
      },
    },
  },
};
