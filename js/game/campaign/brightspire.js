// Storybook campaign - Brightspire: the Castle Courtyard (getting past the guards), the Throne of Dawn
// (Queen Amberlyn, her blessing, and the grand celebration at the very end), and the Under-Keep
// (a dungeon you can sneak into... or wake up in, and have to escape from).

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

export default {
  // =================================================================== THE CASTLE COURTYARD
  bs_courtyard: {
    mood: 'calm',
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Castle Courtyard of Brightspire. Banners snap in the wind, a silver fountain splashes around a statue of the first queen, and guards in shiny armour stand everywhere. High above, the castle\'s great lantern-tower is dark.' : f.ending ? 'The Castle Courtyard is decorated with flowers and ribbons. Everyone is smiling.' : 'The Castle Courtyard. The guards stand to attention.',
        E.spawn('brams', 'knight_npc', 'Captain Brams', 'steps'), E.spawn('guard1', 'guard', 'Guard', 'palace_door'), E.spawn('guard2', 'guard', 'Guard', 'sentry'));
      if (first && !f.audience) c.say('brams', 'gruff', 'Halt, travellers! By order of the Queen\'s council, nobody enters the palace. The Queen is... unwell. She sees no one.', E.anim('brams', 'nod'));
    },
    goal(c) { if (!c.f.audience && !c.f.ending) return 'Get past the guards and see Queen Amberlyn.'; },
    choices(c) {
      const f = c.f;
      return [
        !f.audience && c.has('Torn Royal Map') && { id: 'map', label: 'Show the guards Rowan\'s torn royal map', kw: /map|rowan|show/, do: c => {
          c.n(`${c.name} unrolls the torn map. Captain Brams sees the royal seal in the corner and goes pale.`, c.walk('steps'), E.emote('brams', '!'));
          c.say('brams', 'gruff', 'That\'s Rowan\'s map - our messenger! Rowan sent you? Then the Queen will want to see you at once. Forgive me!');
          this.audience(c);
        } },
        !f.audience && c.shards() > 0 && { id: 'shard', label: 'Show the guards an Ember Shard', kw: /shard|ember|show/, do: c => {
          c.n(`${c.name} holds up a glowing Ember Shard. Every guard in the courtyard gasps. One drops his spear.`, c.walk('steps'), E.fx('holy', c.actor.id), E.emote('guard1', '!'));
          c.say('brams', 'gruff', 'A piece of the Dawnlantern! You\'re... you\'re the heroes! Open the doors!');
          this.audience(c);
        } },
        !f.audience && { id: 'ask', label: 'Ask politely to see the Queen', kw: /ask|please|queen|see/, do: c => {
          c.me('Please, Captain. We\'re trying to fix the Dawnlantern. We really need to talk to the Queen.', c.walk('steps'));
          c.roll('charm', f.met_messenger ? 9 : 11, 'to convince the captain to let you in', 'ask');
        } },
        !f.trained && { id: 'train', label: 'Train with the guards in the yard', kw: /train|practi[cs]e|spar/, do: c => {
          f.trained = 1;
          c.n(`The guards are practising sword drills. They wave ${c.name} over to join in.`, c.walk('training'), E.move('guard2', 'training'));
          c.roll(['might', 'agility'], 9, 'to keep up with the royal guards', 'train');
        } },
        !f.dungeon_known && { id: 'cellar', label: 'Sneak through the low iron door in the wall', kw: /sneak|cellar|iron|door/, do: c => {
          c.n(`While the guards look the other way, ${c.name} creeps toward a low iron door half-hidden by ivy...`, c.walk('cellar'));
          c.roll('agility', 9, 'to slip through the door unseen', 'cellar');
        } },
        f.audience && { id: 'throne', label: 'Walk up the palace steps to the Throne of Dawn', kw: /throne|palace|steps|queen/, do: c => c.go('bs_throne', 'The great palace doors swing open. The party walks into a long hall of stained glass...') },
      ];
    },
    audience(c) {
      c.f.audience = 1;
      c.n('The guards stand aside and the great doors swing open.', E.move('guard1', 'garden_e'), E.sound('door_open'), E.discover('bs_throne'), E.xp(2));
    },
    rolls: {
      ask(c) {
        if (c.win || c.part) { c.say('brams', 'gruff', 'Hmm. You have honest faces. And honestly... the Queen could use some hope. Go on, then.', E.anim('brams', 'bow')); this.audience(c); }
        else if (c.fumble) {
          c.say('brams', 'gruff', 'Fix the Dawnlantern? A likely story! You\'re spies! Guards - take them to the Under-Keep!', E.emote('brams', 'anger'), E.move('guard1', c.actor.id, true));
          c.f.jailed = 1; c.f.dungeon_known = 1;
          c.go('bs_dungeon', 'The guards march everyone down a winding stair and into a damp cell. CLANG goes the door.');
        } else c.say('brams', 'gruff', 'Sorry. Orders are orders. If you had some PROOF you were on the Queen\'s side... maybe.', E.emote('brams', '...'));
      },
      train(c) {
        if (c.win || c.part) c.n(`${c.name} keeps up with every drill! The guards nod, impressed. "Not bad at all!"`, E.anim(c.actor.id, 'attack'), E.status(c.actor.id, 'Inspired'), E.xp(3));
        else c.n(`${c.name} gets tangled in ${c.his} own feet and sits down in the fountain. The guards try very hard not to laugh. They fail.`, E.fx('water', c.actor.id), E.emote('guard2', 'laugh'));
      },
      cellar(c) {
        c.f.dungeon_known = 1;
        if (c.win || c.part) c.go('bs_dungeon', 'Nobody sees! The party slips through the iron door and down a winding stair into the dark Under-Keep.');
        else {
          c.say('brams', 'gruff', 'Oi! Where do you think you\'re going? Sneaking into the castle? Into a CELL with you!', E.emote('brams', 'anger'));
          c.f.jailed = 1;
          c.go('bs_dungeon', 'The guards march everyone down the stairs and into a damp cell. CLANG goes the door.');
        }
      },
    },
  },

  // =================================================================== THE THRONE OF DAWN
  bs_throne: {
    mood: c => (c.f.ending ? 'triumph' : 'sad'),
    safe: true,
    restLabel: 'Rest in the royal guest rooms',
    reach: c => (c.f.audience || c.f.ending ? true : 'The guards cross their spears. "Nobody sees the Queen without permission!"'),
    enter(c, { first }) {
      const f = c.f;
      if (f.ending && !f.celebrated) return this.celebrate(c);
      c.n(first ? 'The Throne of Dawn. Sunlight should pour through these stained-glass windows - but everything is dim and grey. On the throne sits a queen who looks almost see-through, as if she is fading away.' : f.ending ? 'The Throne of Dawn glows with golden light.' : 'The Throne of Dawn is dim and quiet.',
        E.spawn('queen', 'queen', 'Queen Amberlyn', 'throne'), f.met_messenger ? E.spawn('rowan', 'hooded_stranger', 'Rowan', 'war_table') : null);
      if (first && !f.ending) {
        c.say('queen', 'whisper', 'Visitors... at last. Come closer. My light is fading along with the Dawnlantern\'s.', E.emote('queen', 'sad'));
        if (f.met_messenger) c.say('rowan', 'whisper', 'Your Majesty! These are the heroes I told you about!', E.anim('rowan', 'wave'));
      }
    },
    goal(c) { if (!c.f.queen_blessing && !c.f.ending) return 'Speak with Queen Amberlyn.'; },
    choices(c) {
      const f = c.f;
      if (f.ending) return [
        !f.dance && { id: 'dance', label: 'Dance at the celebration', kw: /dance/, do: c => {
          f.dance = 1;
          c.n('The musicians strike up a jig, and everyone dances - heroes, guards, the Queen, and every friend you made along the way.', E.fx('music', 'carpet'), E.fx('confetti', 'carpet'), ...c.heroes.map(h => E.anim(h.id, 'spin')));
        } },
        { id: 'talk', label: 'Talk to Queen Amberlyn', kw: /queen|talk/, do: c => {
          c.say('queen', 'cheerful', f.ending === 'redeemed' ? 'Vesper and I are writing letters again. Every single day. I will never forget to write back again.' : 'Vesper is resting in the palace gardens. When she is ready, I will be there to talk. It is never too late to be a friend.', E.emote('queen', 'heart'));
        } },
      ];
      return [
        !f.queen_blessing && { id: 'kneel', label: 'Kneel and speak with Queen Amberlyn', kw: /kneel|queen|talk|speak/, do: c => {
          f.queen_blessing = 1; f.lore_queen = 1; f.hint_courage = f.hint_wisdom = f.hint_kindness = f.hint_hope = 1;
          c.n(`${c.name} kneels before the throne. The Queen smiles, very tired.`, c.walk('dais'), E.anim(c.actor.id, 'bow'));
          c.say('queen', 'whisper', 'You know of the Dawnlantern, and the four Ember Shards. Find them all, take them to the Obsidian Spire, and place them in the great lock on its gate.');
          c.say('queen', 'whisper', 'And the one who waits there... Vesper. Vesper was my dearest friend, when we were young. She went to keep the Lantern, and wrote me letters every day. I wrote back... for a while. Then I became Queen, and got so busy, and I... forgot.', E.emote('queen', 'sad'));
          c.say('queen', 'whisper', 'If you see Vesper, tell her I\'m sorry. Tell her I never stopped being her friend.');
          c.n('She lifts her hand. A small golden light floats out of it and settles around the party like a warm cloak.', E.fx('holy', 'party'), c.give('Queen\'s Lantern-Light'), c.mend('party', 99), E.discover('gr_wastes'), E.xp(5));
          c.say('queen', 'whisper', 'My Lantern-Light. It will carry you through the Gloam mist. Go safely, heroes.');
          c.note('Queen Amberlyn gave us her Lantern-Light to pass through the Gloam. Vesper was once her best friend - she is sorry she stopped writing.');
        } },
        !f.war_table && { id: 'table', label: 'Study the council\'s map table', kw: /map|table|council/, do: c => {
          f.war_table = 1;
          c.n(`${c.name} looks over the map table, covered in worried notes and little flags. Every place in the realm is marked.`, c.walk('war_table'), ...['wp_glade', 'gm_crossroads', 'sm_docks', 'ss_bazaar', 'ff_hold', 'ff_pass', 'gr_wastes'].map(E.discover));
          if (f.met_messenger) c.say('rowan', 'whisper', 'The Gloamreach is past the eastern road. Nobody who goes in without a light comes back the same. Be careful.');
        } },
        !f.cradle && { id: 'cradle', label: 'Look at the empty golden cradle', kw: /cradle|empty|lantern/, do: c => {
          f.cradle = 1;
          c.n('A great golden cradle, empty. This is where a reflection of the Dawnlantern\'s light used to burn, to keep the castle warm. There\'s a tiny engraving on the side: "For Amber - from V. Friends forever."', c.walk('cradle'), E.emote(c.actor.id, 'sad'));
        } },
        !f.armour && { id: 'armour', label: 'Try on an old suit of armour', kw: /armou?r|suit|try/, do: c => {
          f.armour = 1;
          c.n(`${c.name} climbs into a suit of armour. It's WAY too big. CLANK. CLANK. CRASH. The Queen laughs for the first time in a month.`, c.walk('armour'), E.anim(c.actor.id, 'faint'), E.emote('queen', 'laugh'), E.anim(c.actor.id, 'revive'));
        } },
        { id: 'leave', label: 'Return to the courtyard', kw: /leave|courtyard|back/, do: c => c.go('bs_courtyard', 'The party bows and walks back down the long red carpet.') },
      ];
    },
    celebrate(c) {
      const f = c.f;
      f.celebrated = 1;
      c.n('Brightspire has never looked like this. The great lantern-tower blazes gold. Bells ring all over the city. The Throne of Dawn is so full of sunshine you have to squint.',
        E.time('day'), E.spawn('queen', 'queen', 'Queen Amberlyn', 'dais'), E.sound('bells'),
        f.met_messenger ? E.spawn('rowan', 'hooded_stranger', 'Rowan', 'war_table') : null,
        f.ending === 'redeemed' ? E.spawn('vesper', 'vesper', 'Vesper', 'throne') : null,
        f.torvald_friend ? E.spawn('torvald', 'drunk_warrior', 'Torvald', 'armour') : null,
        f.pip_friend ? E.spawn('pip', 'pip', 'Pip Thistlewick', 'carpet') : null,
        f.meg_friend ? E.spawn('meg', 'pirate', 'Captain Meg', 'windows') : null,
        f.nettle_friend ? E.spawn('nettle', 'witch_npc', 'Old Nettle', 'gallery') : null);
      c.add(E.fanfare(), E.fx('confetti', 'dais'));
      c.say('queen', 'cheerful', `People of Aldermere! These are the heroes who put the Dawnlantern back together: ${c.partyNames()}!`, E.anim('queen', 'celebrate'));
      if (f.ending === 'redeemed') {
        c.n('Next to the Queen stands Vesper - not in grey shadows now, but in a plain blue cloak, holding the Queen\'s hand.', E.emote('vesper', 'heart'), E.emote('queen', 'heart'));
        c.say('vesper', 'whisper', 'I will keep the Lantern again. But this time, I won\'t be alone. You\'ll write, won\'t you? All of you?');
      } else c.say('queen', 'cheerful', 'And Vesper is safe, and resting. When she wakes, we will all be there for her. Nobody should ever be that lonely again.');
      const friends = [f.torvald_friend && ['torvald', 'Torvald gives everyone a hug so big their feet leave the ground.'], f.pip_friend && ['pip', 'Pip is wearing a tiny crown made of apple peel. "Pip has a home now," he says. "It\'s you lot."'],
        f.meg_friend && ['meg', 'Captain Meg tips her hat. "Honest fishermen now, the lot of us!"'], f.nettle_friend && ['nettle', 'Old Nettle grumbles that she hates parties - and is first on the dance floor.']].filter(Boolean);
      for (const [id, line] of friends) c.n(line, E.emote(id, 'heart'));
      c.n('The Queen pins a golden medal on each hero. On the back it says: "For Courage, Wisdom, Kindness and Hope."', ...c.heroes.map(h => c.give('Medal of the Dawn', h.id)), E.xp(10), ...c.heroes.map(h => E.anim(h.id, 'celebrate')));
      c.n('THE END. ...Or is it? The realm is safe and bright now, but there are still friends to visit, and corners you never explored. Keep wandering as long as you like!', E.fx('levelup', 'dais'));
      c.note('THE END: The Dawnlantern burns again, and Aldermere is saved!');
      c.goal('The Dawnlantern burns again! Wander the realm and visit your friends.');
    },
  },

  // =================================================================== THE UNDER-KEEP
  bs_dungeon: {
    mood: c => (c.f.jailed ? 'tense' : 'spooky'),
    reach: c => (c.f.dungeon_known ? true : 'You don\'t know the way into the Under-Keep. (Most people try to stay OUT of dungeons.)'),
    noLeave: c => !!c.f.jailed,
    links: () => [{ to: 'hh_sewers', label: 'Crawl through the drain to the Underhollow', text: 'The party squeezes through the rusty drain and slides down a long slimy pipe... SPLOOSH! Right into the Underhollow.' }],
    enter(c, { first }) {
      const f = c.f;
      c.n(f.jailed ? 'The Under-Keep. Damp stone walls, scratchy straw, a dripping bucket. The cell door is locked tight. The jailer snores at his table, and the ring of keys hangs on a post just out of reach.' : first ? 'The Under-Keep: rows of empty cells beneath the castle. A jailer snores at a table. From the far cell, someone coughs.' : 'The Under-Keep drips and echoes.',
        E.spawn('jailer', 'guard', 'Jailer Grumbold', 'guard_table'), E.anim('jailer', 'sleep'), !f.jasper_free ? E.spawn('jasper', 'elder', 'Old Jasper', 'cell_3') : null,
        f.jailed ? c.heroes.map((h, i) => E.move(h.id, i % 2 ? 'cell_4' : 'cell_1')) : null);
    },
    wake(c) {
      const f = c.f;
      f.jailed = 1; f.dungeon_known = 1;
      c.n('Scratchy straw. A drip, drip, drip. Iron bars. Oh dear.', c.mend('party', 6), ...c.heroes.map((h, i) => E.move(h.id, i % 2 ? 'cell_4' : 'cell_1')),
        E.spawn('jailer', 'guard', 'Jailer Grumbold', 'guard_table'), !f.jasper_free ? E.spawn('jasper', 'elder', 'Old Jasper', 'cell_3') : null);
      for (const h of c.heroes) for (const s of h.status) c.add(E.unstatus(h.id, s));
      c.say('jailer', 'gruff', 'Awake, are we? A royal patrol found you lot knocked out on the road and thought you were bandits. You\'ll stay in there till the Captain sorts it out. Which could be... a while.', E.anim('jailer', 'nod'));
      c.say('jailer', 'gruff', 'Now hush. I\'m having a nap.', E.anim('jailer', 'sleep'));
      c.note('We were knocked out - and woke up in the dungeon under Brightspire castle!');
    },
    goal(c) { if (c.f.jailed) return 'Escape from the Under-Keep!'; },
    choices(c) {
      const f = c.f;
      if (f.jailed) return [
        { id: 'keys', label: 'Fish for the keys with a long piece of straw', kw: /keys|fish|straw|reach/, do: c => {
          c.n(`${c.name} ties three bits of straw and a bootlace together and reaches through the bars toward the key ring...`, c.walk('cell_2'));
          c.roll('agility', 9, 'to hook the keys without waking the jailer', 'keys');
        } },
        !f.loose_stone && { id: 'stone', label: 'Search the walls for a loose stone', kw: /stone|wall|search|loose|tunnel/, do: c => {
          c.n(`${c.name} runs ${c.his} fingers along every stone in the cell. Tap... tap... tap... thunk?`, c.walk('cell_5'));
          c.roll('mind', 7, 'to find the loose stone', 'stone');
        } },
        f.loose_stone && { id: 'tunnel', label: 'Squeeze through the hole behind the loose stone', kw: /squeeze|hole|tunnel|escape/, do: c => {
          delete f.jailed;
          c.go('hh_sewers', 'One by one, everyone squeezes through the hole, crawls along a tunnel, and tumbles out of a pipe - SPLOOSH - into the Underhollow, right under Hearthollow!');
        } },
        { id: 'talk', label: 'Talk the jailer into letting you out', kw: /talk|jailer|convince|please/, do: c => {
          c.me('Excuse me? Mister Jailer? There\'s been a big mistake. We\'re the good guys!');
          c.roll('charm', f.met_messenger || c.shards() ? 7 : 9, 'to convince the jailer you are not bandits', 'talk');
        } },
        { id: 'pick', label: 'Pick the lock', cls: ['rogue'], do: c => {
          c.n(`${c.name} pulls a hairpin out of ${c.his} boot. The guards always forget to check boots.`, E.emote(c.actor.id, 'idea'));
          c.roll('agility', 7, 'to pick the cell lock', 'pick');
        } },
        { id: 'wait', label: 'Wait for someone to notice', kw: /wait/, do: c => {
          f.jail_wait = (f.jail_wait || 0) + 1;
          if (f.jail_wait < 2) return c.n('You wait. And wait. The jailer snores. A rat waves at you. Time passes very slowly in a dungeon.', E.time(c.s.time === 'night' ? 'dawn' : 'dusk'));
          c.n('Footsteps on the stairs! Captain Brams comes down with a lantern, looks at you... and his eyes go wide.', E.spawn('brams', 'knight_npc', 'Captain Brams', 'stairs'), E.move('brams', 'guard_table'));
          c.say('brams', 'gruff', f.met_messenger || c.shards() ? 'GRUMBOLD! These are the heroes Rowan told us about! Let them out this INSTANT! I\'m so sorry, friends. The Queen will see you right away.' : 'Hmm. You don\'t look like bandits. You look like... very sleepy heroes. Out you come. Sorry about that.', E.anim('jailer', 'jump'));
          this.free(c, f.met_messenger || c.shards() > 0);
        } },
        !f.jasper_talk && !f.jasper_free && { id: 'jasper', label: 'Whisper to the old prisoner in the next cell', kw: /jasper|prisoner|old|whisper/, do: c => {
          f.jasper_talk = 1; f.moth_tip = 1;
          c.say('jasper', 'old', 'Psst. I\'m Jasper. Old lamplighter. They locked me up for complaining that the castle lamps had all gone out. Ha!', E.emote('jasper', 'laugh'));
          c.say('jasper', 'old', 'Here\'s a secret, for when you get out: the moth-knights at the Spire? They\'re moths. And what do moths love more than anything? A bright light.', E.emote(c.actor.id, 'idea'));
        } },
      ];
      return [
        !f.store && { id: 'store', label: 'Search the confiscated store room', kw: /store|search|room/, do: c => {
          f.store = 1;
          c.n(`${c.name} rummages through boxes of confiscated stuff: a rubber chicken, a lute with no strings, forty-two spoons... and a Healing Potion and a little purse of coins!`, c.walk('store'), c.give('Healing Potion'), c.earn(3));
        } },
        !f.jasper_free && { id: 'free', label: 'Let old Jasper out of his cell', kw: /jasper|free|let|out/, do: c => {
          f.jasper_free = 1; c.kind();
          c.n(`${c.name} takes the keys and unlocks the old lamplighter's cell. Jasper hobbles out, beaming.`, c.walk('cell_3'), E.sound('door_open'), E.move('jasper', 'stairs'));
          c.say('jasper', 'old', 'Free! Bless you. Remember: moths love a bright light! And if you ever light the Dawnlantern again, I\'ll light every lamp in Brightspire!', E.emote('jasper', 'heart'), E.despawn('jasper'));
          f.moth_tip = 1;
        } },
        { id: 'up', label: 'Climb the stairs to the courtyard', kw: /stairs|up|courtyard|leave/, do: c => c.go('bs_courtyard', 'The party climbs the winding stair and blinks in the daylight of the castle courtyard.') },
      ];
    },
    free(c, audience) {
      const f = c.f;
      delete f.jailed;
      c.n('CLUNK. The cell door swings open. Freedom!', E.sound('door_open'), ...c.heroes.map(h => E.move(h.id, 'guard_table')), E.xp(2));
      if (audience) { f.audience = 1; c.add(E.discover('bs_throne')); }
    },
    rolls: {
      keys(c) {
        if (c.win || c.part) {
          c.n('The straw hook catches the key ring... wobble... wobble... GOT IT! Click, clunk, the door swings open.', E.sound('click'));
          if (c.part) c.n('...but the keys jingle, and the jailer snorts and half-wakes. "Mmmph... five more minutes, mum..." He goes back to sleep.', E.emote('jailer', 'zzz'));
          this.free(c, false);
        } else c.n('The key ring slips off the hook and lands with a CLANG. The jailer snorts, opens one eye, and moves the keys further away. Then goes back to sleep.', E.emote('jailer', 'anger'));
      },
      stone(c) {
        if (c.win || c.part) { c.f.loose_stone = 1; c.n('This stone wobbles! Behind it: a dark hole, and the smell of old sewers. Someone dug an escape tunnel long ago!', E.fx('smoke', 'cell_5'), E.emote(c.actor.id, 'idea')); }
        else c.n('Every stone is solid. Except your fingernails, which are now very dirty.', E.emote(c.actor.id, 'sweat'));
      },
      talk(c) {
        if (c.win || c.part) {
          c.say('jailer', 'gruff', c.shards() || c.f.met_messenger ? 'Wait... you\'re the heroes from the stories? The ones with the shiny shards? Oh, BUTTONS. The Captain\'s going to be so cross with me. Out you come, out you come!' : 'Hmph. Fine. You don\'t LOOK like bandits. Bandits have better hats. Off you go.', E.anim('jailer', 'jump'), E.move('jailer', 'keys'));
          this.free(c, !!(c.shards() || c.f.met_messenger));
        } else c.say('jailer', 'gruff', 'That\'s what all the bandits say. Zzzzz.', E.anim('jailer', 'sleep'));
      },
      pick(c) {
        if (c.win || c.part) { c.n('Click-click-CLUNK. The lock pops open. The jailer doesn\'t even stir.', E.sound('click')); this.free(c, false); }
        else c.n('SNAP! The hairpin breaks. Well, there are always more hairpins. Somewhere.', E.emote(c.actor.id, 'sweat'));
      },
    },
  },
};

