// Storybook campaign - Hearthollow: the Sleeping Griffin (Torvald at the door, the royal messenger),
// Lantern Square (Pip the goblin, Tilly's lost kitten), the Chapel of Saint Wren and the Underhollow.

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

export default {
  // =================================================================== THE SLEEPING GRIFFIN
  hh_tavern: {
    mood: 'cozy',
    safe: true,
    restLabel: 'Rent a cozy room upstairs for the night (2 gold)',
    noLeave: c => !c.f.torvald_passed,
    rest(c) {
      const free = c.gold() < 2;
      c.n(free ? 'Mabel sees your empty pockets and waves a hand. "Sleep by the fire, dearies. On the house."' : 'Mabel hands over a big iron key. The beds upstairs are soft, the quilts are thick, and Biscuit sleeps on somebody\'s feet.',
        free ? null : c.pay(2), c.mend('party', 30), c.refill('party', 30), E.time('dawn'));
      for (const h of c.heroes) { h.luckUsed = false; h.unstoppableUsed = false; }
      c.n('Morning sunlight pours through the round windows. Everyone feels wonderful!');
    },
    enter(c, { start }) {
      const f = c.f;
      if (start) {
        c.n('The night the great Dawnlantern shattered, a cold purple mist crept through the village of Hearthollow. Inside the Sleeping Griffin tavern, the fire crackles and everyone talks in whispers.', [
          E.spawn('mabel', 'innkeeper', 'Mabel', 'behind_bar'),
          E.spawn('bard', 'bard', 'Fennick the Bard', 'stage'),
          E.spawn('stranger', 'hooded_stranger', 'Hooded Stranger', 'balcony'),
          E.spawn('villager', 'villager_woman', 'Nervous Villager', 'table_mid'),
          E.spawn('biscuit', 'cat', 'Biscuit the cat', 'fireplace'),
          E.spawn('torvald', 'drunk_warrior', 'Torvald', 'door', 14),
          E.fx('music', 'bard'), E.anim('biscuit', 'sleep'),
        ]);
        c.n(`Our heroes - ${c.partyNames()} - have only just met. But tonight, that is about to change.`);
        c.n('A giant warrior with a horned helmet stands in front of the only door. He sways like a tree in the wind. He has clearly had FAR too much ale.', E.emote('torvald', 'anger'), E.anim('torvald', 'tremble'));
        c.say('torvald', 'booming', 'NOBODY leaves tonight! Not with those... shadows out there. Torvald has decided. Go back to your seats!', E.shake(2));
        c.say('mabel', 'gruff', 'Don\'t mind him, travellers. Though I wouldn\'t try pushing past him either. What\'ll it be?', E.emote('mabel', '...'));
        c.note('We met in the Sleeping Griffin. A huge warrior named Torvald is blocking the door.');
        return;
      }
      c.n('The Sleeping Griffin is as warm as ever. Mabel looks up from polishing a mug and grins.', [
        E.spawn('mabel', 'innkeeper', 'Mabel', 'behind_bar'), E.spawn('biscuit', 'cat', 'Biscuit the cat', 'fireplace'),
        E.spawn('bard', 'bard', 'Fennick the Bard', 'stage'), E.anim('biscuit', 'sleep'),
        E.spawn('torvald', 'drunk_warrior', f.torvald_friend ? 'Torvald (friend)' : 'Torvald', 'table_fire'),
        !f.met_messenger ? E.spawn('stranger', 'hooded_stranger', 'Hooded Stranger', 'balcony') : null,
      ]);
      c.say('mabel', 'gruff', c.shards() ? `Well, look who it is! Word is you've found ${c.shards()} of those shards. The whole village is talking!` : 'Back already? Kettle\'s on.');
      if (f.torvald_friend) c.say('torvald', 'booming', 'Friends! Torvald has been practising being brave. He slept with only THREE candles last night!', E.emote('torvald', 'heart'));
    },
    goal(c) {
      if (!c.f.torvald_passed) return 'Find a way past Torvald and out of the tavern.';
      if (!c.f.met_messenger) return 'Talk to the hooded stranger on the balcony - then head out into the world.';
    },
    choices(c) {
      const f = c.f;
      if (f._sub === 'stranger') return [
        !f.asked_who && { id: 'who', label: 'Ask who they are', do: c => {
          f.asked_who = 1;
          c.say('stranger', 'whisper', 'My name is Rowan. I am a messenger of Queen Amberlyn of Brightspire. Or... I was, until the shadows chased me here.', E.anim('stranger', 'bow'));
          c.n('Rowan pushes back the hood. Their arm is wrapped in a dirty bandage.', E.emote('stranger', 'sweat'));
        } },
        { id: 'shards', label: f.met_messenger ? 'Ask about the shards again' : 'Ask what is happening out there', do: c => {
          c.say('stranger', 'whisper', 'The Dawnlantern - the great light at the top of the world - has shattered into four Ember Shards: Courage, Wisdom, Kindness and Hope. Without them, the Gloam will cover everything.');
          c.say('stranger', 'whisper', 'My map is torn, but I know two places. The Shard of Courage fell into Whisperpine Wilds, near the Grandmother Oak. The Shard of Kindness fell into the sea by Saltmere Port.');
          if (!f.met_messenger) {
            f.met_messenger = 1; f.hint_courage = 1; f.hint_kindness = 1;
            c.say('stranger', 'whisper', 'Take this. And if you want to know where the other two fell, ask Madame Orrin at Wayfarer\'s Crossroads. She sees everything.',
              c.give('Torn Royal Map'), E.discover('wp_glade'), E.discover('sm_docks'), E.discover('gm_crossroads'), E.xp(3));
            c.note('Rowan, the Queen\'s messenger, told us about the four Ember Shards and gave us a torn map.');
          }
        } },
        !f.asked_gloam && { id: 'gloam', label: 'Ask who broke the Dawnlantern', do: c => {
          f.asked_gloam = 1;
          c.say('stranger', 'whisper', 'Someone who calls herself Vesper, the Gloam Warden. She lives in the Obsidian Spire, far to the east, where the Lantern used to shine.');
          c.say('stranger', 'whisper', 'Nobody knows who Vesper was before. The old books at the Chapel of Saint Wren might.', E.emote(c.actor.id, '?'));
        } },
        f.asked_who && !f.rowan_healed && { id: 'heal', label: 'Heal Rowan\'s hurt arm', cls: ['healer', 'paladin', 'witch'], do: c => {
          f.rowan_healed = 1; c.kind();
          c.n(`${c.name} gently unwraps the bandage. A soft light, a little warmth... and the wound is gone.`, E.anim(c.actor.id, 'cast'), E.fx('heal', 'stranger'));
          c.say('stranger', 'whisper', 'That... doesn\'t hurt any more! Thank you, friend. Take this - it\'s all I have.', c.earn(4), E.emote('stranger', 'heart'), E.xp(2));
        } },
        { id: 'back', label: 'Head back downstairs', do: c => { sub(c); c.n(`${c.name} heads back down the creaky stairs.`, c.walk('rug')); } },
      ];
      if (!f.torvald_passed) return [
        !f.knows_secret ? { id: 'mabel', label: 'Ask Mabel about Torvald', kw: /mabel|innkeeper|bartender/, do: c => {
          f.knows_secret = 1;
          c.n(`${c.name} leans on the bar.`, c.walk('bar'), E.face('mabel', c.actor.id));
          c.say('mabel', 'gruff', 'Torvald? Big softie, really. Between you and me... he\'s scared of the dark. Always has been. Show him a bit of light, or promise to keep him safe, and he\'ll move.', E.emote('mabel', 'idea'));
          c.note('Mabel told us Torvald is secretly afraid of the dark.');
        } } : { id: 'promise', label: 'Promise Torvald you will keep him safe from the dark', do: c => {
          c.n(`${c.name} walks right up to the giant and looks him in the eye.`, c.walk('torvald'), E.face('torvald', c.actor.id));
          c.me('Torvald, we know the dark is scary. It\'s scary for us too. But we\'ll be right there with you.');
          c.roll('charm', 7, 'to win Torvald\'s trust', 'promise');
        } },
        { id: 'ale', label: 'Buy Torvald a mug of ale (1 gold)', kw: /drink|ale|mug|buy/, do: c => {
          const coin = c.gold() > 0;
          c.n(coin ? `${c.name} slides a coin to Mabel, who fills an enormous mug, and carries it carefully over to Torvald.` : `${c.name} has no coins, but Mabel winks and pours one anyway.`, c.walk('bar'), coin ? c.pay(1) : null, c.walk('torvald'));
          c.say('torvald', 'booming', 'For Torvald? Hmm. HMMMM. Why are you being nice to Torvald?', E.face('torvald', c.actor.id), E.emote('torvald', '?'));
          c.roll('charm', f.knows_secret ? 7 : 9, 'to win Torvald over with a friendly drink', 'ale');
        } },
        c.has('Lantern') && f.knows_secret && { id: 'lantern', label: 'Light your lantern and give it to Torvald', do: c => {
          c.n(`${c.name} lights a little lantern and holds it out. The warm glow falls across Torvald's face.`, c.walk('torvald'), E.fx('sparkle', 'torvald'));
          c.roll(['spirit', 'charm'], 7, 'to show Torvald the dark isn\'t so scary', 'light');
        } },
        { id: 'magic', label: 'Make a magic light to chase away the shadows', cls: ['mage', 'healer', 'paladin'], do: c => {
          c.n(`${c.name} raises a hand. A ball of soft golden light blooms and floats toward Torvald.`, c.walk('torvald'), E.anim(c.actor.id, 'cast'), E.fx('holy', c.actor.id));
          c.roll(['mind', 'spirit'], f.knows_secret ? 7 : 11, 'to show Torvald the dark isn\'t so scary', 'light');
        } },
        { id: 'arm', label: 'Challenge Torvald to an arm-wrestle', kw: /fight|arm|wrestle|punch|challenge/, do: c => {
          c.n(`${c.name} slams an elbow on the nearest table. The whole tavern goes quiet. Torvald cracks his knuckles and grins.`, c.walk('table_mid'), E.move('torvald', 'table_mid'), E.emote('mabel', 'sweat'));
          c.say('torvald', 'booming', 'HA! Tiny hero wants to wrestle Torvald? Come then!', E.anim('torvald', 'celebrate'));
          c.roll('might', 11, 'to beat the mighty Torvald at arm-wrestling', 'arm');
        } },
        { id: 'sneak', label: 'Sneak out through the kitchen', kw: /sneak|kitchen|back door|hide/, do: c => {
          c.n(`${c.name} tiptoes along the wall, keeping to the shadows under the balcony...`, c.walk('corner'));
          c.roll('agility', 11, 'to sneak past Torvald without him noticing', 'sneak');
        } },
        { id: 'wait', label: 'Sit by the fire and wait', kw: /wait|sit|rest|nap/, do: c => {
          f.waits = (f.waits || 0) + 1;
          c.n(`${c.name} sits by the fire and waits. Torvald yawns. A big, long, rumbling yawn.`, c.walk('table_fire'), E.emote('torvald', 'zzz'));
          if (f.waits >= 2) {
            f.torvald_passed = 'asleep';
            c.n('Torvald slides slowly down the door frame... and starts to snore. The way out is clear - if you step over him VERY carefully.', E.anim('torvald', 'sleep'), E.xp(2));
            c.note('Torvald fell asleep in front of the door. We could finally leave.');
          } else c.say('mabel', 'gruff', 'He\'ll nod off eventually. He always does.');
        } },
        { id: 'stranger', label: 'Talk to the hooded stranger on the balcony', kw: /stranger|hood|balcony|upstairs/, do: c => {
          sub(c, 'stranger');
          c.n(`${c.name} climbs the creaky stairs. The hooded stranger looks up from a torn map, and slides it out of sight.`, c.walk('balcony'), E.face('stranger', c.actor.id));
          c.say('stranger', 'whisper', 'You have brave eyes. Sit. We don\'t have much time.');
        } },
      ];
      // ---- Torvald has moved
      return [
        { id: 'leave', label: 'Leave the tavern for Lantern Square', kw: /leave|out|door|square/, do: c => c.go('hh_square', 'The party pushes open the heavy door and steps out into the misty night.') },
        !f.met_messenger && { id: 'stranger', label: 'Talk to the hooded stranger on the balcony', kw: /stranger|hood|balcony/, do: c => {
          sub(c, 'stranger');
          c.n(`${c.name} climbs the creaky stairs to the balcony.`, c.walk('balcony'), E.face('stranger', c.actor.id));
          c.say('stranger', 'whisper', 'You got past the big fellow. Good. Then you might be exactly who I am looking for.');
        } },
        f.torvald_friend && !f.got_horn && { id: 'horn', label: 'Ask Torvald to come on the adventure', do: c => {
          f.got_horn = 1;
          c.n(`${c.name} sits down next to Torvald.`, c.walk('table_fire'));
          c.say('torvald', 'gruff', 'Torvald... is not brave enough yet. Not for the BIG dark. But take this horn. If ever you need Torvald, blow it, and Torvald will come. Even into the dark. Torvald promises.', c.give('Torvald\'s Horn'));
          c.note('Torvald gave us his horn. If we blow it in our darkest hour, he will come.');
        } },
        f.torvald_passed === 'asleep' && !f.blanket && { id: 'blanket', label: 'Put a blanket over sleeping Torvald', do: c => {
          f.blanket = 1; f.torvald_friend = 1; c.kind();
          c.n(`${c.name} tucks a quilt around the snoring giant. Torvald smiles in his sleep and mumbles "thank you, mama".`, c.walk('torvald'), E.emote('torvald', 'heart'));
          c.say('mabel', 'gruff', 'Aww. You know, when he wakes up, I\'ll tell him who did that.');
          c.add(E.rename('torvald', 'Torvald (friend)'));
        } },
        !f.bard_song && { id: 'bard', label: 'Ask the bard for a song about the old days', do: c => {
          f.bard_song = 1; f.lore_keeper = 1;
          c.n(`${c.name} tosses Fennick a smile. He strums a slow, sad tune.`, c.walk('stage'), E.fx('music', 'bard'));
          c.say('bard', 'cheerful', 'Oh, high in the tower the Lantern Keeper stayed, a hundred long winters, and never once strayed. She waited for letters, she waited for friends... but nobody climbed up, and so the song ends.');
          c.n('The tavern goes quiet for a moment. It\'s a sad little song.', E.emote(c.actor.id, 'sad'));
        } },
        !f.biscuit && { id: 'cat', label: 'Pet Biscuit the cat', kw: /cat|biscuit|pet/, do: c => {
          f.biscuit = 1;
          c.n(`${c.name} gently pets Biscuit. The cat purrs like a tiny engine. Somehow, everyone feels a little cozier.`, c.walk('biscuit'), E.emote('biscuit', 'heart'), c.refill('party', 2));
        } },
        { id: 'soup', label: 'Order a bowl of Mabel\'s hot soup (1 gold)', kw: /soup|food|eat/, do: c => {
          c.n(`Mabel plonks down a steaming bowl of mushroom soup. ${c.name} slurps it all up.`, c.walk('bar'), c.gold() ? c.pay(1) : null, c.mend(c.actor.id, 4), E.emote(c.actor.id, 'heart'));
        } },
      ];
    },
    rolls: {
      ale(c) {
        if (c.win) {
          c.say('torvald', 'booming', c.crit ? 'HA HA! Torvald LIKES you! From now on, Torvald is your FRIEND!' : 'Hmph. You are nice. Nicer than the shadows. Fine. Go, go - but be careful out there.', E.emote('torvald', c.crit ? 'heart' : '...'), E.move('torvald', 'table_fire'));
          this.rolls.pass(c, c.crit);
        } else if (c.part) {
          c.n('Torvald drinks the whole mug in one go... BUUURP... and stays exactly where he is.', E.anim('torvald', 'nod'));
          c.say('torvald', 'booming', 'Torvald thanks you. But Torvald is still not moving. The dark is out there!', E.emote('torvald', 'sweat'));
        } else {
          c.n(c.fumble ? `${c.name} trips on the rug and the ale goes flying - right over Torvald's helmet. SPLOOSH!` : 'Torvald drinks it, wipes his beard, and crosses his huge arms.', c.fumble ? E.fx('water', 'torvald') : null, E.emote('torvald', 'anger'));
          c.say('torvald', 'booming', 'Nice try, little hero. Nobody leaves!');
        }
      },
      light(c) {
        if (c.win || c.part) {
          c.n('Torvald stares into the light. Slowly, his huge shoulders relax.', E.emote('torvald', 'idea'));
          c.say('torvald', 'gruff', 'It is... warm. Like the sun. Maybe the dark isn\'t so big when you have a light like that. You may pass. And Torvald thanks you, friend.', E.move('torvald', 'table_fire'));
          this.rolls.pass(c, true);
        } else {
          c.n(c.fumble ? 'The light goes FZZT and turns into a little cloud of purple smoke. Torvald screams and hides behind a chair!' : 'The light flickers and fades. Torvald shivers.', E.fx('fizzle', c.actor.id), E.emote('torvald', 'sweat'));
          c.say('torvald', 'booming', 'See?! Even the light is scared! Nobody leaves!');
        }
      },
      promise(c) {
        if (c.win || c.part) {
          c.n('Torvald\'s lip wobbles. A single huge tear rolls into his beard.', E.emote('torvald', 'sad'));
          c.say('torvald', 'gruff', 'Nobody ever said they would keep Torvald safe before. Torvald usually keeps OTHER people safe. Friends, then. Go. And come back to see Torvald.', E.emote('torvald', 'heart'), E.move('torvald', 'table_fire'));
          c.kind();
          this.rolls.pass(c, true);
        } else {
          c.say('torvald', 'booming', 'That is what the LAST hero said, and then he ran away from a moth! Torvald is not moving.', E.emote('torvald', 'anger'));
        }
      },
      arm(c) {
        c.n('Hands lock. Faces go red. The table creaks. Mabel covers her eyes.', E.anim(c.actor.id, 'tremble'), E.anim('torvald', 'tremble'), E.shake(2));
        if (c.win) {
          c.n(`With a mighty heave, ${c.name} slams Torvald's hand to the table! THUD! The whole tavern cheers!`, E.anim(c.actor.id, 'celebrate'), E.shake(4), E.emote('bard', 'star'));
          c.say('torvald', 'booming', c.crit ? 'NOBODY has ever beaten Torvald! You are the strongest little hero in the world! Torvald will be your friend forever!' : 'You beat Torvald! Fair is fair. The door is yours.', E.emote('torvald', c.crit ? 'heart' : 'laugh'));
          this.rolls.pass(c, c.crit);
        } else if (c.part) {
          c.n('It\'s a TIE! Neither of you can move an inch. Finally, Torvald bursts out laughing.', E.emote('torvald', 'laugh'));
          c.say('torvald', 'booming', 'Ha! Strong arms! Strong heart! Torvald likes you. Go on, then - but your arm will be sore tomorrow.', c.hurt(c.actor.id, 1), E.move('torvald', 'table_fire'));
          this.rolls.pass(c, false);
        } else {
          c.n(c.fumble ? `${c.name} is flipped right over the table and lands in the bard's lap. TWANG!` : `Torvald gently pushes ${c.name}'s hand down. Thump. He didn't even try very hard.`, c.hurt(c.actor.id, 1), E.emote('torvald', 'laugh'));
          c.say('torvald', 'booming', 'Good try! Come back when you have eaten more porridge.', E.move('torvald', 'door'));
        }
      },
      sneak(c) {
        if (c.win || c.part) {
          c.n(`${c.name} slips into the kitchen. Mabel is there, stirring a pot. She looks up... and winks.`, c.walk('behind_bar'), E.emote('mabel', 'idea'));
          c.say('mabel', 'gruff', 'Back door\'s open, dearie. Bring your friends this way when you\'re ready - Torvald never checks the kitchen.');
          c.f.torvald_passed = 'kitchen';
          c.add(E.xp(2));
          if (c.part) c.n('...though on the way past, you DID knock over a whole tray of spoons. Torvald squints suspiciously at the kitchen.', E.emote('torvald', '?'));
          c.note('We found a way out through the kitchen.');
        } else {
          c.n(`${c.name} steps right on Biscuit's tail. "MRRROWWW!" Torvald spins around!`, E.emote('biscuit', 'anger'), E.emote('torvald', '!'));
          c.say('torvald', 'booming', 'AHA! A sneaky one!', E.move('torvald', c.actor.id), E.anim('torvald', 'attack', c.actor.id));
          c.n(`Torvald scoops ${c.name} up like a kitten and plonks ${c.him} back on a chair.`, c.walk('table_mid'), c.fumble ? c.hurt(c.actor.id, 1) : null);
        }
      },
      pass(c, friend) {
        c.f.torvald_passed = 'yes';
        if (friend) { c.f.torvald_friend = 1; c.add(E.rename('torvald', 'Torvald (friend)'), E.fx('confetti', 'torvald')); }
        c.n('The way out is clear!', E.anim(c.actor.id, 'celebrate'), E.xp(3));
        c.note(`${c.name} got Torvald to step aside${friend ? ' - and made a friend for life' : ''}.`);
      },
    },
  },

  // =================================================================== LANTERN SQUARE
  hh_square: {
    mood: c => (c.s.time === 'night' ? 'mystery' : 'calm'),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'Lantern Square. Strings of paper lanterns hang over the cobbles, but most have gone dark, and the purple mist swirls around the wishing fountain.' : 'Lantern Square. The fountain gurgles and the market stalls creak in the breeze.',
        E.spawn('fruit', 'merchant', 'Fruit Seller', 'fruit_stall'), E.spawn('baker', 'villager_man', 'Baker Dumpling', 'bakery_stall'),
        !f.tilly_done ? E.spawn('tilly', 'child', 'Tilly', 'fountain') : null,
        !f.pip_met ? E.spawn('pip', 'pip', 'Goblin', 'fruit_stall') : null);
      if (!f.pip_met) {
        c.n('A small green goblin in a patched coat is stuffing apples into his pockets. He hasn\'t noticed you yet.', E.anim('pip', 'tremble'));
        c.say('fruit', 'gruff', 'Hey! HEY! Thief! Somebody stop that goblin!', E.emote('fruit', 'anger'), E.emote('pip', '!'));
      } else if (!f.tilly_done) c.n('Little Tilly is still sitting by the fountain, sniffling.', E.emote('tilly', 'sad'));
    },
    goal(c) { if (!c.f.pip_met) return 'Stop the goblin thief!'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'pip') return [
        !f.pip_why && { id: 'why', label: 'Ask the goblin why he is stealing', do: c => {
          f.pip_why = 1;
          c.say('pip', 'squeaky', 'Pip Thistlewick is not STEALING. Pip is... borrowing. Forever.', E.emote('pip', 'sweat'));
          c.say('pip', 'squeaky', 'And anyway! The Gloam Warden promised Pip a real home - with a door and a bed - if Pip finds the shiny shards first. So Pip needs snacks for the journey.');
          c.n('For a moment, he looks very small, and very hungry.', E.emote('pip', 'sad'));
        } },
        { id: 'pay', label: 'Pay for Pip\'s apples yourself (1 gold)', do: c => {
          f.pip_score = (f.pip_score || 0) + 1; c.kind();
          c.n(`${c.name} hands the fruit seller a coin. Pip blinks.`, c.walk('fruit'), c.gold() ? c.pay(1) : null, E.emote('pip', '?'));
          c.say('pip', 'squeaky', 'Why... why would you do that? Nobody ever gives Pip anything. Pip doesn\'t understand you. Hmph!', E.emote('pip', 'heart'));
          this.pipLeaves(c, 'Pip shoves an apple into his mouth, gives you a funny look, and scurries off down the sewer grate.');
        } },
        { id: 'return', label: 'Make Pip give the apples back', do: c => {
          c.n('Grumbling, Pip turns out his pockets. Apples, a spoon, a button, and a very surprised beetle tumble out.', E.anim('pip', 'bow'));
          c.say('fruit', 'cheerful', 'Thank you, heroes! Here - take a couple for yourselves.', c.give('Crisp Apple'), E.emote('fruit', 'heart'));
          this.pipLeaves(c, 'Pip sticks out his tongue. "You\'ll never find the shards before Pip!" And he dives down the sewer grate.');
        } },
        { id: 'go', label: 'Let him go', do: c => this.pipLeaves(c, 'Pip grins, bows deeply, and drops down the sewer grate with a splash. "See you at the shards, slowpokes!"') },
      ];
      if (f._sub === 'board') return [
        { id: 'r1', label: 'Read: HELP WANTED at Tumbleweed Farm', do: c => { c.n('"Help wanted! My scarecrows keep walking around at night. Please come. Bring a pitchfork. - Farmer Hollis, Goldmeadow Vale."', E.discover('gm_farm')); } },
        { id: 'r2', label: 'Read: THE LIGHTHOUSE HAS GONE DARK', do: c => { f.hint_kindness = 1; c.n('"Gull\'s Rest Lighthouse has gone DARK! No ships can come home to Saltmere until it is lit again! - Barnaby, Harbour Master (VERY worried)."', E.discover('sm_lighthouse')); } },
        { id: 'r3', label: 'Read: WANTED - a goblin thief', do: c => { c.n('"WANTED: a small green goblin who steals apples, pies, socks and spoons. Answers to the name Pip. Reward: one free pie."', E.emote(c.actor.id, 'laugh')); } },
        { id: 'done', label: 'Step away from the notice board', do: c => { sub(c); c.n('There\'s a lot going on in the world.'); } },
      ];
      return [
        !f.pip_met && { id: 'chase', label: 'Stop the goblin thief!', kw: /stop|catch|chase|grab|goblin|thief/, do: c => {
          c.n(`${c.name} dashes toward the goblin! He squeaks, drops two apples, and runs!`, c.walk('pip', c.actor.id, true), E.move('pip', 'garden', true));
          c.roll('agility', 9, 'to catch the slippery goblin', 'chase');
        } },
        !f.pip_met && { id: 'talkpip', label: 'Call out to the goblin kindly', kw: /talk|call|hello|kind/, do: c => {
          f.pip_met = 1; sub(c, 'pip');
          c.me('Hey there! We\'re not going to hurt you. Are you hungry?', c.walk('fruit_stall'));
          c.n('The goblin freezes, one apple halfway into his pocket.', E.face('pip', c.actor.id), E.emote('pip', '!'));
          c.say('pip', 'squeaky', '...Hungry? Pip is ALWAYS hungry. What\'s it to you, big-feet?');
        } },
        !f.tilly_quest && !f.tilly_done && { id: 'tilly', label: 'Ask the little girl why she is crying', kw: /girl|child|tilly|cry/, do: c => {
          f.tilly_quest = 1;
          c.n(`${c.name} kneels down beside the little girl at the fountain.`, c.walk('fountain'), E.face('tilly', c.actor.id));
          c.say('tilly', 'young', 'My kitten Button ran away when the mist came. I saw her go down the sewer grate! And there are RATS down there. Big ones. With crowns.', E.emote('tilly', 'sad'));
          c.note('Tilly\'s kitten, Button, ran down into the Underhollow sewers.');
          c.goal('Find Tilly\'s kitten, Button, in the Underhollow.');
        } },
        c.has('Button the Kitten') && { id: 'button', label: 'Give Button back to Tilly', do: c => {
          f.tilly_done = 1; c.kind();
          c.n(`${c.name} opens ${c.his} pack. A fluffy grey head pops out. "Mew!"`, c.walk('tilly'), c.take('Button the Kitten'), E.fx('hearts', 'tilly'));
          c.say('tilly', 'young', 'BUTTON! You found her! Thank you thank you THANK YOU! Here - this is my luckiest marble. It\'s for you.', c.give('Lucky Marble'), E.anim('tilly', 'jump'), E.xp(4));
          c.note('We brought Button the kitten home to Tilly.');
        } },
        { id: 'board', label: 'Read the village notice board', kw: /notice|board|read/, do: c => { sub(c, 'board'); c.n(`${c.name} studies the notice board. Three notices flap in the breeze.`, c.walk('notice_board')); } },
        !f.wished && { id: 'wish', label: 'Toss a coin in the wishing fountain', kw: /wish|coin|fountain/, do: c => {
          if (!c.gold()) return c.n(`${c.name} pats every pocket. Not a single coin! Maybe later.`);
          f.wished = 1;
          c.n(`${c.name} closes ${c.his} eyes, makes a wish, and flips a coin into the fountain. Plink! The water glows gold for just a moment.`, c.walk('fountain'), c.pay(1), E.fx('sparkle', 'fountain'));
          c.n('Everyone feels a tiny bit luckier. (Inspired: +1 on rolls.)', E.status('party', 'Inspired'));
        } },
        { id: 'bakery', label: 'Buy honey buns from the bakery (1 gold)', kw: /bun|bake|bread|eat/, do: c => {
          c.n('Baker Dumpling hands over a bag of warm honey buns. Everyone has one. Sticky fingers all round!', c.walk('bakery_stall'), c.gold() ? c.pay(1) : null, c.mend('party', 3));
        } },
        { id: 'sewer', label: 'Climb down the sewer grate', kw: /sewer|grate|down/, do: c => c.go('hh_sewers', 'The party heaves up the heavy iron grate and climbs down the slippery ladder into the dark...') },
      ];
    },
    rolls: {
      chase(c) {
        c.f.pip_met = 1;
        if (c.win || c.part) {
          c.n(`${c.name} grabs the goblin by the back of his coat just before he reaches the grate! His little legs keep running in the air.`, c.walk('pip', c.actor.id, true), E.anim('pip', 'tremble'));
          c.say('pip', 'squeaky', 'Put Pip down! Pip Thistlewick has RIGHTS!');
          sub(c, 'pip');
          if (c.part) c.n('...Although he did manage to stuff one more apple in his mouth.', E.emote('pip', 'laugh'));
        } else {
          c.n(c.fumble ? `${c.name} slips on a dropped apple and slides all the way into the fountain. SPLASH!` : 'The goblin is too quick! He zigzags between the stalls and leaps down the sewer grate.', c.fumble ? E.fx('water', c.actor.id) : null, E.move('pip', 'sewer_grate', true));
          c.say('pip', 'squeaky', 'Pip Thistlewick is too fast for big-feet! The shards will be MINE!', E.despawn('pip', 'smoke'));
          c.f.pip_fled = 1;
          c.note('A goblin called Pip Thistlewick is racing us to the shards.');
        }
      },
    },
    pipLeaves(c, text) {
      c.f.pip_met = 1; delete c.f._sub;
      c.n(text, E.move('pip', 'sewer_grate', true), E.despawn('pip', 'smoke'));
      c.note('We met Pip Thistlewick, a goblin who is also hunting the Ember Shards.');
    },
  },

  // =================================================================== CHAPEL OF SAINT WREN
  hh_chapel: {
    mood: 'calm',
    safe: true,
    restLabel: 'Rest on Sister Maple\'s healing cots',
    enter(c, { first }) {
      c.n(first ? 'The Chapel of Saint Wren. Candlelight dances over stained-glass birds, and it smells of beeswax and lavender.' : 'The chapel is quiet and warm. Sister Maple waves from her herb table.',
        E.spawn('maple', 'priestess', 'Sister Maple', 'herb_table'));
      if (first) c.say('maple', 'cheerful', 'Welcome, welcome, little ducklings! Anybody hurt? Anybody hungry? Anybody need a hug? I do all three.', E.emote('maple', 'heart'));
    },
    wake(c) {
      c.n('Warm blankets. The smell of lavender. A soft voice humming...', E.spawn('maple', 'priestess', 'Sister Maple', 'brazier'), c.mend('party', 99), E.time('dawn'));
      for (const h of c.heroes) for (const s of h.status) c.add(E.unstatus(h.id, s));
      c.say('maple', 'cheerful', 'There you are, my ducklings! A kind farmer found you and brought you here in his cart. You were all snoring like little bears.', E.emote('maple', 'heart'));
      c.say('maple', 'cheerful', 'Now. Everybody eat some porridge, and THEN you can go and be brave again.');
      c.note('We were beaten - but we woke up safe in the Chapel of Saint Wren.');
    },
    choices(c) {
      const f = c.f;
      return [
        !f.blessed && { id: 'bless', label: 'Ask Sister Maple for a blessing', kw: /bless|pray/, do: c => {
          f.blessed = 1;
          c.n('Sister Maple dips a finger in the glowing font and touches each hero\'s forehead. It tingles!', E.move('maple', 'font'), E.fx('holy', 'party'), E.status('party', 'Blessed'));
          c.say('maple', 'cheerful', 'Saint Wren keep you. (Blessed: +1 on every roll until you\'re knocked out.)');
        } },
        !f.lore_vesper && { id: 'book', label: 'Read the Book of Saint Wren', kw: /book|read|lectern/, do: c => {
          f.lore_vesper = 1;
          c.n(`${c.name} carefully opens the huge old book on the lectern.`, c.walk('lectern'));
          c.n('"The Dawnlantern was tended by its Keeper, high in the tower, alone. The last Keeper\'s name was Vesper. Vesper wrote letters to the world below every single day... but the world grew busy, and stopped writing back."', E.emote(c.actor.id, 'sad'));
          c.n('"In the hundredth winter, the letters stopped. And the Lantern began to dim."');
          c.note('The Book of Saint Wren says Vesper was the lonely Keeper of the Dawnlantern.');
        } },
        !f.candle && { id: 'candle', label: 'Light a prayer candle for someone you miss', kw: /candle/, do: c => {
          f.candle = 1; c.kind();
          c.n(`${c.name} lights a little red candle. For a moment, the flame turns golden, and everyone feels warm all the way through.`, c.walk('candles'), E.fx('sparkle', 'candles'), c.refill('party', 3));
        } },
        f.wendel_quest && !f.wendel_sorry && { id: 'wendel', label: 'Whisper Sir Wendel\'s apology at the old mossy stones', kw: /wendel|apolog|sorry|stones/, do: c => {
          f.wendel_sorry = 1; c.kind();
          c.n(`${c.name} kneels by the old mossy stones in the churchyard and whispers: "Sir Gareth, your brother Wendel says he is sorry about the chess game. He always was."`, c.walk('old_stones'));
          c.n('A warm breeze stirs the grass. For a moment, a faint golden shape seems to smile and nod. Then it\'s gone. (Go and tell Sir Wendel at the Hum Stones!)', E.fx('sparkle', 'old_stones'), E.discover('gm_stones'));
        } },
        !c.has('Blessed Water') && { id: 'water', label: 'Fill a bottle with blessed water', kw: /water|font|bottle/, do: c => {
          c.n('The water in the font glows like moonlight.', c.walk('font'));
          c.say('maple', 'cheerful', 'Take some, dear! Shadows can\'t abide it. Splash it on anything that\'s gone a bit... Gloamy.', c.give('Blessed Water'));
        } },
        !f.herbs && { id: 'herbs', label: 'Help Sister Maple in the herb garden', kw: /herb|garden|help/, do: c => {
          c.n(`${c.name} kneels in the herb garden. The bees buzz lazily. Which leaves are the healing ones?`, c.walk('herb_garden'));
          c.roll('mind', 7, 'to pick the right healing herbs', 'herbs');
        } },
        { id: 'down', label: 'Take the trapdoor down to the Underhollow', kw: /trapdoor|sewer|down/, do: c => c.go('hh_sewers', 'The party lifts the old trapdoor. Narrow stone stairs spiral down into dripping darkness.') },
      ];
    },
    rolls: {
      herbs(c) {
        c.f.herbs = 1;
        if (c.win) c.n(`${c.name} picks a perfect basket of silverleaf and sleepwort. Sister Maple brews them right away.`, c.give('Healing Potion'), c.crit ? c.give('Healing Potion') : null, E.fx('brew', 'herb_table'), E.xp(2));
        else c.n(`${c.name} picks a big handful of... sneezeweed. AH-CHOO! Sister Maple laughs and still finds enough good leaves for one potion.`, E.emote(c.actor.id, 'sweat'), c.give('Healing Potion'));
      },
    },
  },

  // =================================================================== THE UNDERHOLLOW
  hh_sewers: {
    mood: 'spooky',
    links: c => [
      { to: 'hh_chapel', label: 'Climb the stairs up to the chapel', text: 'The party climbs the narrow stairs up into the chapel.' },
      c.f.tunnel_known && { to: 'sm_grotto', label: 'Follow the deep tunnel to the sea', text: 'The tunnel goes on and on... until the air smells of salt, and you hear waves.' },
    ].filter(Boolean),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Underhollow. Water drips, echoes bounce, and the brick tunnels glow with patches of blue mushrooms. Somewhere, something squeaks.' : 'The Underhollow drips and echoes, as always.',
        !f.rats_done ? [E.spawn('ratking', 'giant_rat', 'King Squeakbeard', 'hoard'), E.spawn('rat1', 'rat', 'Rat Guard', 'bridge'), E.spawn('rat2', 'rat', 'Rat Guard', 'rubble')] : null,
        !f.button_found ? E.spawn('button', 'cat', 'Button the kitten', 'hoard') : null);
      if (!f.rats_done && first) {
        c.n('On a throne made from a teacup sits an ENORMOUS rat wearing a bottle-cap crown. And curled up on his junk pile is a tiny grey kitten.', E.emote('ratking', 'anger'), E.emote('button', '...'));
        c.say('ratking', 'squeaky', 'Who dares enter the court of KING SQUEAKBEARD?! Bow, big ones! Bow!', E.anim('ratking', 'celebrate'));
      }
    },
    goal(c) { if (c.f.tilly_quest && !c.f.button_found) return 'Rescue Button the kitten from the Rat King.'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'rat') return [
        c.gold() >= 2 && { id: 'coins', label: 'Offer the Rat King two shiny coins', do: c => {
          c.n(`${c.name} holds up two gold coins. They glint in the mushroom light. The Rat King's eyes go wide.`, c.pay(2), E.emote('ratking', 'star'));
          this.ratDeal(c);
        } },
        c.has('Shiny Button') && { id: 'button', label: 'Offer the Rat King the Shiny Button', do: c => {
          c.n('The Rat King gasps. "A BUTTON. A shiny one! With FOUR holes!"', c.take('Shiny Button'), E.emote('ratking', 'heart'));
          this.ratDeal(c);
        } },
        { id: 'joke', label: 'Tell the Rat King a joke', kw: /joke|funny|laugh/, do: c => {
          c.me('What do you call a rat who loves cheese AND singing? ...A squeak-a-dee-cheese! No wait - a MOUSE-ician!');
          c.roll('charm', 9, 'to make the Rat King laugh', 'joke');
        } },
        { id: 'grab', label: 'Grab the kitten and run', kw: /grab|run|snatch|kitten/, do: c => {
          c.n(`${c.name} lunges for the kitten!`, c.walk('button', c.actor.id, true));
          c.roll('agility', 9, 'to snatch Button before the rats react', 'grab');
        } },
        { id: 'fight', label: 'Fight the Rat King!', kw: /fight|attack/, do: c => {
          delete f._sub;
          c.say('ratking', 'squeaky', 'GUARDS! Seize the big ones!', E.anim('ratking', 'attack'));
          this.ratFight(c);
        } },
      ];
      return [
        !f.rats_done && { id: 'rat', label: 'Talk to the Rat King', kw: /rat|king|talk|bow/, do: c => {
          sub(c, 'rat');
          c.n(`${c.name} bows low. The Rat King sniffs, very pleased.`, c.walk('far_walk'), E.anim(c.actor.id, 'bow'));
          c.say('ratking', 'squeaky', 'Better. Much better. Now: everything shiny in the Underhollow belongs to ME. Including that fluffy squeaker. Unless... you have something shinier?', E.emote('ratking', 'idea'));
        } },
        !f.rats_done && { id: 'fight', label: 'Charge at the rats!', kw: /fight|attack|charge/, do: c => { c.say('ratking', 'squeaky', 'To arms, my royal ratlings!', E.anim('ratking', 'attack')); this.ratFight(c); } },
        !f.hideout && { id: 'hideout', label: 'Search the little hideout', kw: /hideout|search|bedroll/, do: c => {
          f.hideout = 1;
          c.n(`${c.name} peeks into a cozy nook: a tiny bedroll, an apple core, and a bundle of letters tied with string.`, c.walk('hideout'));
          c.n('Every letter starts the same way: "Dear Mum and Dad. Pip is being very brave. Pip will find a home for us soon." None of them were ever sent.', E.emote(c.actor.id, 'sad'));
          f.pip_letters = 1;
          c.note('We found Pip\'s secret hideout. He writes letters to his family that he never sends.');
        } },
        f.hideout && !f.pip_gift && c.has('Crisp Apple') && { id: 'gift', label: 'Leave an apple on Pip\'s bedroll', do: c => {
          f.pip_gift = 1; f.pip_score = (f.pip_score || 0) + 1; c.kind();
          c.n(`${c.name} leaves a shiny red apple on the little bedroll, with a note: "From a friend."`, c.walk('hideout'), c.take('Crisp Apple'), E.fx('hearts', 'hideout'));
        } },
        !f.iron_door && { id: 'door', label: 'Open the rusty iron door', kw: /door|lock|iron/, do: c => {
          if (c.has('Rusty Iron Key')) { c.n('The Rat King\'s rusty key fits! CLUNK.', c.walk('iron_door'), E.sound('door_open')); return this.rolls.door.call(this, Object.assign(c, { win: true })); }
          const rogue = c.ofClass('rogue');
          if (rogue) { c.actor = rogue; c.n(`${rogue.name} pulls out a set of lockpicks and gets to work. Click... click...`, c.walk('iron_door')); return c.roll('agility', 7, 'to pick the old padlock', 'door'); }
          c.n(`${c.name} grabs the padlock and pulls with all ${c.his} might.`, c.walk('iron_door'));
          c.roll('might', 11, 'to break the rusty padlock', 'door');
        } },
        !f.tunnel_known && { id: 'tunnel', label: 'Follow the purple glow into the deep tunnel', kw: /tunnel|glow|deep|purple/, do: c => {
          f.tunnel_known = 1;
          c.n('The deep tunnel is cold, and the purple glow pulses like a heartbeat. Far, far away, you can hear... waves? Seagulls?', c.walk('deep_tunnel'), E.discover('sm_grotto'));
          c.n('This tunnel must lead all the way to the sea! (You can follow it any time - choose "Go somewhere else".)');
        } },
        { id: 'up', label: 'Climb the ladder up to Lantern Square', kw: /ladder|up|square/, do: c => c.go('hh_square', 'The party climbs up the iron ladder and pushes out through the sewer grate.') },
      ];
    },
    rolls: {
      joke(c) {
        if (c.win || c.part) {
          c.n('Silence... then the Rat King snorts. Then giggles. Then laughs so hard his crown falls off.', E.emote('ratking', 'laugh'), E.anim('ratking', 'spin'));
          this.ratDeal(c);
        } else {
          c.say('ratking', 'squeaky', 'That. Was. TERRIBLE. Guards!', E.emote('ratking', 'anger'));
          delete c.f._sub; this.ratFight(c);
        }
      },
      grab(c) {
        if (c.win || c.part) {
          c.f.button_found = 1;
          c.n(`${c.name} scoops up the kitten and tucks her safely into ${c.his} pack! "Mew!"`, E.despawn('button'), c.give('Button the Kitten'), E.xp(2));
          if (c.part) { delete c.f._sub; c.say('ratking', 'squeaky', 'THIEF! Get them!'); this.ratFight(c); }
          else { c.n('By the time the Rat King notices, the kitten is gone. He sulks on his teacup.', E.emote('ratking', 'sad')); c.f.rats_done = 1; delete c.f._sub; }
        } else {
          c.n('The rats squeal and pile on top of the kitten to guard her!', E.move('rat1', 'hoard'), E.move('rat2', 'hoard'));
          delete c.f._sub; this.ratFight(c);
        }
      },
      door(c) {
        if (c.win || c.part) {
          c.f.iron_door = 1;
          c.n('The door creaks open. Inside is a dusty old storeroom from the days of the Lamplighters - and on a shelf, a lamp with a glowing yellow stone inside.', E.sound('creak'), E.fx('sparkle', 'iron_door'));
          c.n('A Sunstone Lamp! It never goes out. Shadows hate it. There\'s also a little pouch of old coins.', c.give('Sunstone Lamp'), c.earn(5), E.xp(3));
        } else c.n('The padlock doesn\'t budge. Ow. That was a lot of rust.', c.hurt(c.actor.id, 1), E.emote(c.actor.id, 'sweat'));
      },
      ratsWon(c) {
        c.f.rats_done = 1; c.f.button_found = 1;
        c.n('The rats squeak "We surrender! We surrender!" and scurry into the walls. The Rat King drops his crown and runs.', E.despawn('ratking', 'smoke'), E.despawn('rat1', 'smoke'), E.despawn('rat2', 'smoke'));
        c.n('The little kitten hops right into your arms. And under the junk pile: a rusty iron key.', E.despawn('button'), c.give('Button the Kitten'), c.give('Rusty Iron Key'));
      },
      ratsCalmed(c) {
        c.f.rats_done = 1; c.f.button_found = 1;
        c.n('The rats look at each other... and lower their tiny spears. Cheese, it turns out, solves most problems.', E.fx('hearts', 'ratking'));
        this.ratDeal(c);
      },
    },
    ratDeal(c) {
      const f = c.f;
      f.rats_done = 1; f.button_found = 1; delete f._sub;
      c.say('ratking', 'squeaky', 'A fair trade! Take the fluffy squeaker. And this rusty old key - it doesn\'t even fit my crown.', E.despawn('button'), c.give('Button the Kitten'), c.give('Rusty Iron Key'), E.xp(3));
      c.n('Button purrs in your pack.');
    },
    ratFight(c) {
      c.fight({ id: 'rats', foes: [{ id: 'ratking', name: 'Rat King', hp: 6 }, { id: 'rat1', name: 'rat guard', hp: 3 }, { id: 'rat2', name: 'rat guard', hp: 3 }],
        target: 9, hit: [1, 2], verb: 'nibbles', win: 'ratsWon', talked: 'ratsCalmed', xp: 4,
        talk: { label: 'Offer the rats some cheese from your pack', stat: 'charm', target: 9, reason: 'to make peace with the rats' } });
      c.n('The rats charge, squeaking a battle song! (Pick what to do!)', E.emote('rat1', 'anger'), E.emote('rat2', 'anger'));
    },
  },
};
