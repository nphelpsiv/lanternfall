// Storybook campaign - the Gloamreach: the Ashen Hush (lost lanterns, stone travellers, Pip lost in the
// grey), the Gate of the Obsidian Spire (moth-knights and the four-shard lock) and the Lantern Heart,
// where the heroes meet Vesper. Everything kind the party did earlier makes the best ending easier.

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

/** How hard it is to reach Vesper's heart: every kindness and every true story told brings it down. */
function vesperTarget(c) {
  const f = c.f;
  let t = 13;
  if (f.v_why) t -= 1;
  if (f.v_letters) t -= 1;
  if (f.v_queen) t -= 2;
  if (f.v_nettle) t -= 1;
  if (f.v_bell) t -= 1;
  if (f.v_pip) t -= 2;
  if (f.lore_vesper) t -= 1;
  if ((f.kindness || 0) >= 6) t -= 1;
  if (f.v_waver) t -= 2;
  return Math.max(7, t);
}

export default {
  // =================================================================== THE ASHEN HUSH
  gr_wastes: {
    mood: c => (c.f.ending ? 'calm' : 'spooky'),
    reach: c => (c.f.queen_blessing || c.f.ending ? true : 'A wall of thick purple mist blocks the road. Everything that goes in forgets the way out. Only a royal light could guide you through... (Maybe the Queen in Brightspire can help.)'),
    enter(c, { first }) {
      const f = c.f;
      if (f.ending) return c.n('The Ashen Hush isn\'t grey any more. Grass is poking up through the ash, and the lost lanterns on the old tree are all glowing gold.');
      c.n(first ? 'The Ashen Hush. Everything is grey: grey ground, grey trees, grey sky. No birds. No wind. The Queen\'s Lantern-Light glows around the party like a little bubble of warmth, and the mist curls away from it.' : 'The Ashen Hush. The Queen\'s light keeps the mist at bay.',
        !f.hounds_done ? [E.spawn('hound1', 'gloam_hound', 'Gloam Hound', 'road'), E.spawn('hound2', 'gloam_hound', 'Gloam Hound', 'statues')] : null,
        f.pip_met && !f.pip_found ? E.spawn('pip', 'pip', 'Pip Thistlewick', 'camp') : null);
      if (!f.hounds_done) c.n('Out of the mist slink two hounds made of shadow, with eyes like purple coals. They growl - a sound like rocks grinding.', E.emote('hound1', 'anger'), E.sound('growl'));
    },
    noLeave: c => !c.f.hounds_done && !c.f.ending,
    goal(c) { if (!c.f.ending) return c.f.hounds_done ? 'Cross the Ashen Hush to the Obsidian Spire.' : 'Get past the Gloam hounds.'; },
    choices(c) {
      const f = c.f;
      if (f.ending) return [];
      if (!f.hounds_done) return [
        { id: 'light', label: 'Hold the Queen\'s Lantern-Light high', kw: /light|lantern|queen|hold/, do: c => {
          c.n(`${c.name} lifts the Queen's Lantern-Light as high as ${c.he} can. It flares up, golden and bright!`, E.fx('holy', c.actor.id), E.flash('#fff3b0'));
          c.roll('spirit', 9, 'to drive back the hounds with light', 'hounds');
        } },
        { id: 'fight', label: 'Fight the Gloam hounds', kw: /fight|attack/, do: c => this.houndFight(c) },
      ];
      if (f._sub === 'pip') return [
        { id: 'remember', label: 'Help Pip remember who he is', kw: /remember|help|pip/, do: c => {
          if (c.has('Glimmerwing Charm')) {
            c.n(`${c.name} hangs the fae's Glimmerwing Charm around Pip's neck. It sparkles - and his eyes clear like the sky after rain.`, E.fx('sparkle', 'pip'));
            return this.rolls.pipBack.call(this, c);
          }
          c.me('Pip! It\'s us! Remember the apples? The Underhollow? Your letters to your mum and dad?');
          c.roll('charm', f.pip_letters ? 7 : 9, 'to help Pip remember', 'pip');
        } },
        { id: 'leave', label: 'Leave Pip to rest', do: c => { sub(c); c.n('You tuck Pip\'s blanket around him. He doesn\'t notice.', E.emote('pip', '...')); } },
      ];
      return [
        f.pip_met && !f.pip_found && { id: 'camp', label: 'Search the little abandoned camp', kw: /camp|search|pip|tent/, do: c => {
          f.pip_found = 1;
          c.n(`${c.name} looks into the tiny tent. Curled up inside, grey as the ash around him, is Pip.`, c.walk('camp'), E.emote(c.actor.id, '!'));
          if ((f.pip_score || 0) >= 3) {
            c.n('He looks up - and the grey drains out of him the moment he sees you. "FRIENDS!" he squeaks.', E.fx('sparkle', 'pip'));
            return this.rolls.pipBack.call(this, c);
          }
          sub(c, 'pip');
          c.say('pip', 'squeaky', 'Who... who are you? Who is Pip? Pip came here for something... but the grey made Pip forget.', E.emote('pip', '?'));
        } },
        !f.lore_tree && { id: 'tree', label: 'Light the lost lanterns on the Lantern Tree', kw: /tree|lantern|lost/, do: c => {
          c.n(`${c.name} reaches up to the dead old tree, hung with a hundred cold lanterns, and touches one with the Queen's light...`, c.walk('tree'));
          c.roll('spirit', 9, 'to rekindle the lost lanterns', 'tree');
        } },
        !f.statues && { id: 'statues', label: 'Try to wake the travellers turned to stone', kw: /statue|stone|traveller|wake/, do: c => {
          c.n(`${c.name} walks among the grey stone travellers. They stood still in the Gloam so long, they forgot how to move.`, c.walk('statues'));
          if (c.has('Blessed Water')) { c.n('A splash of Sister Maple\'s blessed water on each stone face...', c.take('Blessed Water'), E.fx('holy', 'statues')); return this.rolls.statues.call(this, Object.assign(c, { win: true })); }
          if (c.has('Ghostly Bell')) { c.n('You ring Sir Wendel\'s Ghostly Bell. Its clear, sad note rings out across the grey...', E.sound('bell')); return this.rolls.statues.call(this, Object.assign(c, { win: true })); }
          c.roll(['spirit', 'charm'], 11, 'to wake the stone travellers', 'statues');
        } },
        !f.pool && { id: 'pool', label: 'Look into the Forgetting Pool (don\'t drink!)', kw: /pool|look|water/, do: c => {
          f.pool = 1;
          c.n(`${c.name} kneels at the edge of the purple pool and looks at ${c.his} reflection. It ripples...`, c.walk('pool'));
          if (c.has('Glimmerwing Charm')) { c.n('The Glimmerwing Charm glows. The water shows not your face, but a child\'s - a lonely little face in a tower window, waving at birds. Vesper, long ago.', E.fx('sparkle', 'pool'), E.emote(c.actor.id, 'sad')); f.lore_vesper = 1; return; }
          c.roll('mind', 9, 'to see the truth in the pool without forgetting', 'pool');
        } },
        { id: 'road', label: 'Follow the road to the Obsidian Spire', kw: /road|spire|follow|gate/, do: c => c.go('gr_gate', 'The party follows the old Lantern Road, past dead lamp posts, until a huge black tower rises out of the mist ahead.') },
      ];
    },
    houndFight(c) {
      c.fight({ id: 'hounds', foes: [{ id: 'hound1', name: 'Gloam Hound', hp: 5 }, { id: 'hound2', name: 'Gloam Hound', hp: 5 }], target: 9, hit: [1, 2], verb: 'lunges at', win: 'houndsGone', talked: 'houndsGone', xp: 5,
        talk: { label: 'Hold the Queen\'s light high', stat: 'spirit', target: 9, reason: 'to drive back the hounds with light' } });
    },
    rolls: {
      hounds(c) {
        if (c.win || c.part) this.rolls.houndsGone.call(this, c);
        else { c.n('The light flickers. The hounds flinch... and then charge!', E.sound('growl')); this.houndFight(c); }
      },
      houndsGone(c) {
        c.f.hounds_done = 1;
        c.n('The hounds whimper, shrink into little puffs of purple smoke, and blow away. Just shadows, after all.', E.despawn('hound1', 'smoke'), E.despawn('hound2', 'smoke'));
      },
      pip(c) {
        if (c.win || c.part) this.rolls.pipBack.call(this, c);
        else {
          sub(c); c.f.pip_spire = 1;
          c.say('pip', 'squeaky', 'Pip doesn\'t know you! Pip has to find... the tower. The tower has the answer.', E.emote('pip', 'sweat'));
          c.n('Pip scurries off into the mist toward the Spire.', E.move('pip', 'road_out', true), E.despawn('pip'));
        }
      },
      pipBack(c) {
        const f = c.f;
        sub(c); f.pip_friend = 1; delete f.pip_spire;
        c.say('pip', 'squeaky', 'Pip remembers! Pip remembers EVERYTHING! The Gloam Warden promised Pip a home. But Pip doesn\'t need that any more. Pip has friends. Pip is coming with you!', E.anim('pip', 'jump'), E.emote('pip', 'heart'), E.xp(3));
        c.n('Pip packs up his tiny tent in about two seconds flat and marches beside you.', E.move('pip', 'road'));
        c.note('We found Pip lost in the Ashen Hush. He remembered us - and he\'s our friend now.');
      },
      tree(c) {
        if (c.win || c.part) {
          c.f.lore_tree = 1; c.f.lore_vesper = 1;
          c.n('One lantern flickers on. Then another. Then all of them, glowing gold! Each one holds a memory - and they\'re all the same person\'s.', E.fx('sparkle', 'tree'), E.flash('#ffe6a0'));
          c.n('A young Keeper, laughing with a friend called Amber. The Keeper writing letters by the Lantern. Waiting by the window. Waiting. Waiting. And finally... the Keeper blowing out a candle, and whispering: "Nobody is coming."', E.emote(c.actor.id, 'sad'), E.xp(3));
          c.note('The Lantern Tree showed us Vesper\'s memories. Vesper waited and waited for friends who never came.');
        } else c.n('The lanterns stay cold. The tree is too sad to listen right now.', E.emote(c.actor.id, '...'));
      },
      statues(c) {
        c.f.statues = 1;
        if (c.win || c.part) {
          c.kind(2);
          c.n('Colour creeps back into the stone faces. A finger twitches. Then a nose sneezes. The travellers stretch, yawn, and look around in wonder!', E.fx('sparkle', 'statues'), E.spawn('trav1', 'villager_man', 'Traveller', 'statues'), E.spawn('trav2', 'villager_woman', 'Traveller', 'ruins'));
          c.say('trav2', 'cheerful', 'We were so tired, we just... stopped. And forgot to start again. Thank you! Here - it\'s all we have.', c.earn(5), E.xp(3));
          c.n('The travellers hurry back west toward home, waving.', E.despawn('trav1'), E.despawn('trav2'));
        } else c.n('The stone stays stone. Maybe something blessed - or something with a clear, kind sound - would help.', E.emote(c.actor.id, 'sad'));
      },
      pool(c) {
        if (c.win || c.part) { c.f.lore_vesper = 1; c.n('The water shows a child in a tower window, waving at birds... a lonely little face. Vesper, long ago.', E.emote(c.actor.id, 'sad')); }
        else c.n(`${c.name}'s reflection smiles... and for a moment, ${c.name} can't remember ${c.his} own name! A friend has to remind ${c.him}. Spooky.`, E.status(c.actor.id, 'Dizzy'), E.emote(c.actor.id, '?'));
      },
    },
  },

  // =================================================================== GATE OF THE OBSIDIAN SPIRE
  gr_gate: {
    mood: c => (c.f.gate_open ? 'wonder' : 'tense'),
    reach: c => (c.f.seen_gr_wastes ? true : 'You\'ll have to cross the Ashen Hush first.'),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Gate of the Obsidian Spire. A narrow causeway crosses a starry abyss to two enormous black gates. In the middle of the gates is a lock shaped like a lantern - with four empty sockets.' : f.gate_open ? 'The great gates of the Spire stand open.' : 'The Gate of the Obsidian Spire looms above you.',
        !f.knights_done ? [E.spawn('moth1', 'moth_knight', 'Moth Knight', 'causeway_end'), E.spawn('moth2', 'moth_knight', 'Moth Knight', 'causeway')] : null,
        f.pip_friend ? E.spawn('pip', 'pip', 'Pip', 'road') : null);
      if (!f.knights_done && first) c.say('moth1', 'whisper', 'None... shall... pass. The Warden wishes to be alone. Turn back, small lights.', E.anim('moth1', 'attack'));
    },
    goal(c) {
      if (!c.f.knights_done) return 'Get past the moth-winged knights.';
      if (!c.f.gate_open) return c.shards() >= 4 ? 'Place the four Ember Shards in the lock.' : `You need all four Ember Shards to open the gate (you have ${c.shards()}).`;
    },
    choices(c) {
      const f = c.f;
      if (!f.knights_done) return [
        c.has('Lavender Pouch') && { id: 'lavender', label: 'Open Old Nettle\'s lavender pouch', kw: /lavender|pouch|nettle/, do: c => {
          c.n(`${c.name} opens the pouch. A cloud of purple lavender puffs out... and the moth-knights start sneezing! AH-CHOO! AH-CHOOOO!`, c.take('Lavender Pouch'), E.fx('smoke', 'moth1'), E.emote('moth1', 'sweat'), E.emote('moth2', 'sweat'));
          this.rolls.knightsGone.call(this, c);
        } },
        { id: 'light', label: 'Hold up a bright light for the moths', kw: /light|lantern|shine|bright/, do: c => {
          c.n(`${c.name} holds up the brightest light ${c.he} has. The moth-knights freeze. Their antennae twitch. Their eyes go big and round...`, E.fx('holy', c.actor.id));
          c.roll('spirit', f.moth_tip ? 7 : 9, 'to dazzle the moth-knights with light', 'light');
        } },
        { id: 'fight', label: 'Fight the moth-winged knights', kw: /fight|attack/, do: c => this.knightFight(c) },
      ];
      return [
        !f.gate_open && { id: 'lock', label: 'Place the Ember Shards in the great lock', kw: /lock|shard|place|gate|open/, do: c => {
          const n = c.shards();
          c.n(`${c.name} walks up to the great gates and looks at the lantern-shaped lock.`, c.walk('gates'));
          if (n < 4) return c.n(`The lock has four empty sockets. You have ${n} shard${n === 1 ? '' : 's'}. The gate won't open until every socket is full. (Find the rest and come back!)`, E.emote(c.actor.id, 'sweat'));
          f.gate_open = 1;
          c.n('Courage. Wisdom. Kindness. Hope. One by one, each shard clicks into its socket and lights up: red-gold, golden, pink, pale blue.', E.fx('holy', 'gates'), E.sound('click'));
          c.n('With a sound like a giant waking up, the great gates swing open. Inside, a long stair spirals up into the stars.', E.shake(5), E.flash('#ffffff'), E.sound('door_open'), E.fanfare(), E.xp(5), E.discover('gr_heart'));
          c.n('The shards slide out of the lock and back into your hands. They hum, as if they know where they belong.');
          c.note('We opened the Gate of the Obsidian Spire with the four Ember Shards.');
        } },
        f.gate_open && { id: 'climb', label: 'Climb the long stair to the Lantern Heart', kw: /climb|stair|up|heart/, do: c => c.go('gr_heart', 'Up and up the stair spirals, round and round, until the walls fall away and there is nothing around you but stars...') },
      ];
    },
    knightFight(c) {
      c.fight({ id: 'knights', foes: [{ id: 'moth1', name: 'Moth Knight', hp: 6 }, { id: 'moth2', name: 'Moth Knight', hp: 6 }], target: 9, hit: [1, 2], verb: 'slashes a dusty wing at', win: 'knightsGone', talked: 'knightsGone', xp: 5,
        talk: { label: 'Hold up a bright light', stat: 'spirit', target: c.f.moth_tip ? 7 : 9, reason: 'to dazzle the moth-knights with light' } });
    },
    rolls: {
      light(c) {
        if (c.win || c.part) {
          c.n('The moth-knights flutter toward the light, completely hypnotised, and spin round and round it in happy circles. "Prettyyyy..."', E.anim('moth1', 'spin'), E.anim('moth2', 'spin'), E.fx('sparkle', c.actor.id));
          this.rolls.knightsGone.call(this, c);
        } else { c.n('The light isn\'t quite bright enough. The knights shake their dusty heads and raise their wings to fight!'); this.knightFight(c); }
      },
      knightsGone(c) {
        c.f.knights_done = 1;
        c.n('The moth-knights flutter off over the abyss, toward the distant stars. The causeway is clear!', E.despawn('moth1', 'sparkle'), E.despawn('moth2', 'sparkle'), E.xp(2));
      },
    },
  },

  // =================================================================== THE LANTERN HEART
  gr_heart: {
    mood: c => (c.f.ending ? 'triumph' : c.f._battle ? 'battle' : 'sad'),
    reach: c => (c.f.gate_open ? true : 'The gates of the Obsidian Spire are shut tight.'),
    noLeave: c => !c.f.ending,
    enter(c, { first }) {
      const f = c.f;
      if (f.ending) {
        c.n('The Lantern Heart blazes with golden light. The Dawnlantern burns, whole again, warming the whole realm.', E.fx('holy', 'lantern'),
          f.ending === 'redeemed' ? E.spawn('vesper', 'vesper', 'Vesper the Keeper', 'lantern') : null);
        if (f.ending === 'redeemed') c.say('vesper', 'whisper', 'Visitors! Real visitors! Come in, come in. I\'ve just made tea.', E.emote('vesper', 'heart'));
        return;
      }
      c.n('The Lantern Heart. You stand on a floating island of black stone among the stars. In the middle stands the Dawnlantern - huge, cracked, and dark, with one tiny ember still flickering deep inside.',
        E.spawn('vesper', 'vesper', 'Vesper the Gloam Warden', 'before_lantern', 16), f.pip_friend ? E.spawn('pip', 'pip', 'Pip', 'stairs') : null, E.fx('shadow', 'vesper'));
      c.n('Beside it stands a tall figure in a cloak of shadow and moth-wings. Vesper, the Gloam Warden.', E.face('vesper', c.actor.id));
      c.say('vesper', 'whisper', first ? 'So. You climbed all this way. With my shards. To take my darkness away.' : 'You came back.', E.emote('vesper', '...'));
      if (first) c.say('vesper', 'whisper', 'Do you know how long I kept that light? A hundred years. Alone. Up here, where nobody ever came. Not once.', E.anim('vesper', 'tremble'));
      c.goal('Face Vesper, the Gloam Warden.');
    },
    goal(c) { if (!c.f.ending) return 'Face Vesper, the Gloam Warden - and decide how this story ends.'; },
    choices(c) {
      const f = c.f;
      if (f.ending) return [
        f.ending === 'redeemed' && { id: 'tea', label: 'Have tea with Vesper', kw: /tea|vesper|talk/, do: c => {
          c.say('vesper', 'whisper', 'I\'ve had nine letters this week. NINE. One from a goblin, which was mostly drawings of apples. It was the best letter I ever got.', E.emote('vesper', 'laugh'));
        } },
        { id: 'look', label: 'Look through the old telescope at the realm', kw: /telescope|look/, do: c => {
          c.n('Through the brass telescope you can see the whole realm, glowing: the Sleeping Griffin, the Grandmother Oak, the lighthouse beam sweeping the sea...', c.walk('telescope'));
        } },
        { id: 'home', label: 'Head back down the stair', kw: /down|home|leave|back/, do: c => c.go('gr_gate', 'The party walks back down the long, glittering stair.') },
      ];
      return [
        !f.v_why && { id: 'why', label: 'Ask Vesper why she broke the Dawnlantern', kw: /why|ask/, do: c => {
          f.v_why = 1;
          c.me('Why did you do it? Why break the Lantern?');
          c.say('vesper', 'whisper', 'I wrote letters. Every day. To the Queen, to the witch in the bog, to everyone I ever knew. For a while, they wrote back. Then they stopped. All of them.', E.emote('vesper', 'sad'));
          c.say('vesper', 'whisper', 'I thought... if nobody would come up to the light, I would bring the dark down to everyone. Then everyone would know how lonely it feels.');
        } },
        !f.v_letters && { id: 'letters', label: 'Read the letters in the lonely little nook', kw: /letter|nook|read/, do: c => {
          f.v_letters = 1;
          c.n(`${c.name} walks to a little corner with a worn chair, a cot, and a huge pile of letters, all sealed. None were ever sent.`, c.walk('nook'));
          c.n('"Dear Amber, it has been forty years since your last letter. I hope you are well. I saved you a seat by the Lantern. I always will."', E.emote(c.actor.id, 'sad'));
          c.say('vesper', 'whisper', 'Put those down. Please.', E.emote('vesper', 'sweat'));
        } },
        f.lore_queen && !f.v_queen && { id: 'queen', label: 'Tell Vesper that Queen Amberlyn is sorry', kw: /queen|amber|sorry/, do: c => {
          f.v_queen = 1;
          c.me('The Queen told us to tell you something. She\'s sorry. She got busy and forgot to write, and she\'s been sorry ever since. She said she never stopped being your friend.');
          c.n('Vesper goes very, very still.', E.emote('vesper', '!'));
          c.say('vesper', 'whisper', 'Amber... said that? ...No. No, it\'s a trick.', E.anim('vesper', 'tremble'));
        } },
        f.lore_nettle && !f.v_nettle && { id: 'nettle', label: 'Tell Vesper that Old Nettle misses her letters', kw: /nettle|witch/, do: c => {
          f.v_nettle = 1;
          c.me('Old Nettle misses you too. She said she got busy with her potions and forgot to write back. She\'s sorry.');
          c.say('vesper', 'whisper', 'Nettle... still stirring that horrible cabbage potion, I suppose.', E.emote('vesper', '...'));
          c.n('For just a second, it looks like Vesper almost smiled.');
        } },
        c.has('Ghostly Bell') && !f.v_bell && { id: 'bell', label: 'Ring Sir Wendel\'s Ghostly Bell', kw: /bell|ring|wendel/, do: c => {
          f.v_bell = 1;
          c.n(`${c.name} rings the ghostly bell. One clear, gentle note floats out among the stars, and with it, a faint voice: "It is never too late to say sorry..."`, E.sound('bell'), E.fx('sparkle', 'party'));
          c.n('Vesper flinches, and the shadows around her shrink a little.', E.emote('vesper', 'sad'));
        } },
        f.pip_friend && !f.v_pip && { id: 'pip', label: 'Let Pip speak to Vesper', kw: /pip|goblin/, do: c => {
          f.v_pip = 1;
          c.n('Pip marches right up to the Gloam Warden and puts his little hands on his hips.', E.move('pip', 'before_lantern'));
          c.say('pip', 'squeaky', 'You promised Pip a home, if Pip brought you the shards. But Pip found something better on the way. Pip found FRIENDS. And friends are a home. You could have one too, you know. These ones are very good. They share apples.', E.emote('pip', 'heart'));
          c.say('vesper', 'whisper', '...', E.emote('vesper', 'sad'));
        } },
        f.pip_spire && !f.pip_friend && !f.v_pip && { id: 'pip2', label: 'Call out to Pip, hiding behind the Lantern', kw: /pip/, do: c => {
          f.v_pip = 1; f.pip_friend = 1;
          c.n('A small green face peeks out from behind the Dawnlantern. Pip! Up here, away from the grey, he remembers everything - and he runs to your side.', E.spawn('pip', 'pip', 'Pip', 'lantern'), E.move('pip', 'stairs', true), E.emote('pip', 'heart'));
          c.say('pip', 'squeaky', 'Pip remembers now! Pip is sorry he forgot you. Pip is on YOUR side!');
        } },
        c.has('Torvald\'s Horn') && !f.v_horn && { id: 'horn', label: 'Blow Torvald\'s horn', kw: /horn|torvald|blow/, do: c => {
          f.v_horn = 1;
          c.n(`${c.name} blows the horn. HOOOOOOOONNNNNK! It echoes down the stair, all the way down, and far away...`, E.sound('horn'));
          c.n('Then: thump. Thump. THUMP THUMP THUMP. Up the stair comes Torvald, shaking like a leaf, carrying FIVE lanterns - but here.', E.spawn('torvald', 'drunk_warrior', 'Torvald', 'stairs'), E.move('torvald', 'socket_courage', true), E.shake(2));
          c.say('torvald', 'booming', 'Torvald is VERY scared of the dark! But Torvald promised! TORVALD IS HERE!', E.emote('torvald', 'sweat'), E.fx('holy', 'torvald'));
          c.n('Even Vesper looks startled.', E.emote('vesper', '!'));
        } },
        { id: 'friend', label: 'Offer Vesper your friendship', kw: /friend|hand|offer|kind|hug/, do: c => {
          c.n(`${c.name} steps forward and holds out ${c.his} hand.`, c.walk('vesper'));
          c.me('We came all this way. We\'re here now. You don\'t have to be alone any more. Will you be our friend?');
          c.roll(['spirit', 'charm'], vesperTarget(c), 'to reach Vesper\'s lonely heart', 'friend');
        } },
        { id: 'fight', label: 'Fight Vesper', kw: /fight|attack|battle/, do: c => {
          c.say('vesper', 'whisper', 'So that is how it ends. Very well.', E.anim('vesper', 'cast'), E.fx('shadow', 'vesper'), E.shake(3));
          this.vesperFight(c);
        } },
      ];
    },
    vesperFight(c) {
      const f = c.f;
      c.fight({ id: 'vesper', foes: [{ id: 'vesper', name: 'Vesper', hp: f.v_horn ? 12 : 16, proper: true }], target: 9, hit: [1, 3], verb: 'flings a wave of shadow at', win: 'beaten', talked: 'redeemed', xp: 8, flee: false,
        talk: { label: 'Lower your weapons and offer friendship', stat: 'spirit', target: vesperTarget(c), reason: 'to reach Vesper\'s lonely heart' } });
      if (f.v_horn) c.n('Torvald roars and charges first - "FOR FRIENDS!" - and knocks Vesper back a step!', E.move('torvald', 'vesper', true), E.anim('torvald', 'attack', 'vesper'), E.fx('impact', 'vesper'));
    },
    relight(c) {
      c.n('Together, everyone lifts the four Ember Shards to the broken Dawnlantern. Courage. Wisdom. Kindness. Hope. They float out of your hands and slot into the cracks like the last pieces of a puzzle.', c.walk('lantern'), E.fx('holy', 'socket_courage'), E.fx('holy', 'socket_wisdom'), E.fx('holy', 'socket_kindness'), E.fx('holy', 'socket_hope'));
      c.n('The tiny ember inside flickers... grows... and BLAZES! Golden light pours out of the Spire, across the Gloamreach, over the mountains and forests and fields and sea, all the way to Hearthollow, where every lantern in Lantern Square flickers back on at once.', E.flash('#fff3b0'), E.shake(4), E.fx('levelup', 'lantern'), E.fanfare(), E.time('dawn'));
    },
    rolls: {
      friend(c) {
        if (c.win) return this.rolls.redeemed.call(this, c);
        if (c.part) {
          c.f.v_waver = 1;
          c.n('Vesper\'s hand twitches toward yours... and stops. The shadows flicker.', E.emote('vesper', '?'));
          c.say('vesper', 'whisper', 'I... I want to believe you. But everyone always leaves. Why would you be different?');
          c.n('(So close! Try again - or tell Vesper something true.)');
        } else {
          c.say('vesper', 'whisper', 'LIES! Everyone says that, and then they forget! Just like they all forgot me!', E.anim('vesper', 'attack', c.actor.id), E.fx('shadow', c.actor.id), c.hurt(c.actor.id, 2), E.shake(3));
          this.vesperFight(c);
        }
      },
      redeemed(c) {
        const f = c.f;
        delete f._battle;
        f.ending = 'redeemed';
        c.n('Slowly... very slowly... Vesper reaches out and takes your hand. The shadow-cloak cracks like an eggshell and falls away, and underneath is just a person. A tired, sad person in a plain blue coat, who hasn\'t been hugged in a hundred years.', E.fx('holy', 'vesper'), E.rename('vesper', 'Vesper'), E.anim('vesper', 'revive'));
        c.n('So everybody hugs her. All at once. A big, squashy group hug.', E.fx('hearts', 'vesper'), ...c.heroes.map(h => E.move(h.id, 'vesper')));
        c.say('vesper', 'whisper', 'I\'m sorry. I\'m so sorry. I\'ll help you fix it. Let\'s light it together.', E.emote('vesper', 'heart'));
        this.relight(c);
        c.say('vesper', 'whisper', 'Look. Look at it! It\'s so beautiful. I forgot how beautiful. ...Will you write to me? All of you?', E.emote('vesper', 'heart'));
        c.n('Everyone promises. And this time, it\'s a promise everyone keeps.', E.xp(15));
        c.note('We offered Vesper our friendship - and together, we relit the Dawnlantern! The Gloam is gone.');
        c.go('bs_throne', 'Far below, in Brightspire, the bells have begun to ring...');
      },
      beaten(c) {
        const f = c.f;
        f.ending = 'defeated';
        c.n('With one last flicker, Vesper\'s shadow-armour shatters like black glass. Underneath is just a tired person in a plain blue coat, who sits down on the stone floor and puts her head in her hands.', E.fx('explosion', 'vesper'), E.rename('vesper', 'Vesper'), E.anim('vesper', 'revive'));
        c.say('vesper', 'whisper', 'Go on, then. Light it. I\'m... I\'m so tired of the dark anyway.', E.emote('vesper', 'sad'));
        this.relight(c);
        c.n('In the golden light, Vesper looks up at the Lantern - and at you - and whispers, "...thank you." It\'s the start of something. Maybe, one day, a friendship.', E.emote('vesper', '...'), E.xp(12));
        c.note('We beat Vesper and relit the Dawnlantern. The Gloam is gone - and maybe Vesper can heal too.');
        c.go('bs_throne', 'Far below, in Brightspire, the bells have begun to ring...');
      },
    },
  },
};
