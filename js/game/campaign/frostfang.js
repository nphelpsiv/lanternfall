// Storybook campaign - Frostfang Peaks: the Howling Pass (a rope bridge, a stranded dwarf and a hungry
// yeti), Ironhearth Hold (the Thane, the forge, the hot spring) and the Crystal Caverns, where a sad
// frost wyrm guards the Shard of Hope.

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };
const warm = c => c.has('Warm Wool Cloaks') || c.has('Ever-warm Ember Stone') || c.f.yeti_friend;

export default {
  // =================================================================== THE HOWLING PASS
  ff_pass: {
    mood: 'tense',
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Howling Pass. Wind screams between the peaks. A rope bridge sways across a deep chasm, and huge footprints lead into a dark cave.' : 'The Howling Pass. The wind howls, the bridge sways.',
        first ? E.weather('snow') : null, f.yeti_friend ? E.spawn('yeti', 'yeti', 'Snowbert (friend)', 'cave') : null,
        f.bridge_crossed && !f.dorrin_done ? E.spawn('dorrin', 'dwarf_miner', 'Dorrin', 'sled') : null);
      if (first && !warm(c)) {
        c.n('The cold bites straight through your clothes! Brrrr! Teeth chatter. Noses go red. (Warm cloaks would really help up here.)', c.hurt('party', 1), E.status('party', 'Chilly'));
      } else if (first) c.n('Thank goodness for warm things. Everyone snuggles in and keeps going.');
    },
    choices(c) {
      const f = c.f;
      if (f._sub === 'yeti') return [
        c.has('Smoked Fish') && { id: 'fish', label: 'Offer the yeti your smoked fish', kw: /fish|food|offer/, do: c => {
          c.n(`${c.name} holds out the smoked fish. The yeti sniffs... and its whole face lights up.`, c.take('Smoked Fish'), E.emote('yeti', 'heart'));
          this.rolls.yetiFriend.call(this, c);
        } },
        { id: 'sing', label: 'Sing the yeti a lullaby', kw: /sing|lullaby|song/, do: c => {
          c.n(`${c.name} starts to sing, very softly. The huge yeti tilts its head...`, E.fx('music', c.actor.id));
          c.roll(['charm', 'spirit'], 11, 'to calm the yeti with a lullaby', 'yetiSing');
        } },
        { id: 'fight', label: 'Fight the yeti!', kw: /fight|attack/, do: c => { sub(c); this.yetiFight(c); } },
        { id: 'back', label: 'Back away very slowly', kw: /back|away|leave/, do: c => { sub(c); c.n('Everyone tiptoes backwards out of the cave. The yeti watches you go with big, sad eyes.', c.walk('shrine'), E.despawn('yeti')); } },
      ];
      return [
        !f.bridge_crossed && { id: 'bridge', label: 'Cross the swaying rope bridge', kw: /bridge|cross/, do: c => {
          if (c.has('Fae Acorn')) {
            f.bridge_crossed = 1;
            c.n(`${c.name} remembers the fairy's present and plants the Fae Acorn at the edge of the chasm. WHOOSH! Vines burst up and weave themselves into a thick green bridge!`, c.walk('bridge_west'), c.take('Fae Acorn'), E.fx('leaves', 'bridge_mid'), E.fx('sparkle', 'bridge_mid'));
            return this.across(c);
          }
          if (c.actor.race === 'banshee') { f.bridge_crossed = 1; c.n(`${c.name} simply floats across, then ties a safety rope for everyone else. Easy!`, c.walk('bridge_east')); return this.across(c); }
          c.n(`${c.name} steps onto the bridge. It sways. It creaks. Do NOT look down.`, c.walk('bridge_mid'), E.sound('creak'));
          c.roll('agility', 9, 'to cross the swaying rope bridge', 'bridge');
        } },
        f.bridge_crossed && !f.dorrin_done && { id: 'dorrin', label: 'Dig the stranded dwarf out of the snow', kw: /dwarf|dorrin|dig|help/, do: c => {
          c.n(`${c.name} hurries over to the broken sled. A red-bearded dwarf is stuck up to his armpits in a snowdrift.`, c.walk('sled'));
          c.roll('might', 7, 'to dig the dwarf out', 'dorrin');
        } },
        !f.yeti_done && { id: 'cave', label: 'Peek into the cave with the huge footprints', kw: /cave|footprint|peek/, do: c => {
          f.yeti_done = 1; sub(c, 'yeti');
          c.n(`${c.name} peeks into the cave. Two big blue eyes blink back. Then a HUGE white furry shape stands up. And up. And UP.`, c.walk('cave'), E.spawn('yeti', 'yeti', 'Yeti', 'cave'), E.sound('roar'), E.shake(3));
          c.say('yeti', 'booming', 'RRRRROOOOAAARRR!', E.anim('yeti', 'attack'));
          c.n('...and then its tummy rumbles. Very, very loudly. That yeti is HUNGRY.', E.emote('yeti', 'sad'));
        } },
        !f.shrine && { id: 'shrine', label: 'Warm your hands at the frosty shrine', kw: /shrine|warm|flame/, do: c => {
          f.shrine = 1;
          c.n('A little blue flame burns in the waystone shrine. It shouldn\'t be warm - but it is. Everyone warms their hands and feels much better.', c.walk('shrine'), E.fx('holy', 'shrine'), c.mend('party', 3), E.unstatus('party', 'Chilly'));
        } },
      ];
    },
    across(c) {
      c.n('On the far side of the chasm, a broken sled sticks out of a snowdrift - and someone is waving from it! "HELP! Over here!"', E.spawn('dorrin', 'dwarf_miner', 'Dorrin', 'sled'), E.emote('dorrin', '!'), E.xp(2));
    },
    yetiFight(c) {
      c.fight({ id: 'yeti', foes: [{ id: 'yeti', name: 'Yeti', hp: 10 }], target: 9, hit: [1, 3], verb: 'swats', win: 'yetiWon', talked: 'yetiFriend', xp: 5,
        talk: { label: 'Offer the yeti a big hug', stat: 'spirit', target: 9, reason: 'to hug the angry yeti' } });
    },
    rolls: {
      bridge(c) {
        if (c.win || c.part) {
          c.f.bridge_crossed = 1;
          c.n('One careful step at a time... everyone makes it across!', c.walk('bridge_east'), c.part ? c.hurt(c.actor.id, 1) : null);
          if (c.part) c.n('(Somebody\'s boot got stuck between two planks for a terrifying moment. Ow.)');
          this.across(c);
        } else c.n(`A plank snaps! ${c.name} dangles over the chasm by one hand - and gets hauled back to the start by ${c.his} friends. Phew!`, c.hurt(c.actor.id, 2), c.walk('bridge_west'), E.emote(c.actor.id, 'sweat'));
      },
      dorrin(c) {
        const f = c.f;
        f.dorrin_done = 1; c.kind();
        c.n(c.win || c.part ? `${c.name} digs and pulls, and the dwarf pops out of the snow like a cork!` : 'It takes ages and everyone ends up covered in snow, but finally the dwarf pops free!', E.anim('dorrin', 'jump'), c.lose ? c.hurt(c.actor.id, 1) : null);
        c.say('dorrin', 'gruff', 'Thank my beard! I\'m Dorrin of Ironhearth. I\'d have been an icicle by morning. Take this - the Thane\'s own seal. Show it to her and she\'ll know you\'re friends of the Hold.', c.give('Ironhearth Seal'), E.xp(3), E.discover('ff_hold'));
        c.say('dorrin', 'gruff', 'And listen. The frost wyrm in the caverns - she\'s not wicked. She\'s been crying ever since she lost her egg. Nobody\'s brave enough to go and help her.');
        c.n('Dorrin stomps off down the road toward the Hold.', E.despawn('dorrin'));
        c.note('We rescued Dorrin the dwarf. He gave us the Thane\'s seal, and told us the frost wyrm lost her egg.');
      },
      yetiSing(c) {
        if (c.win || c.part) { c.n('The yeti\'s eyes go droopy. It sits down with a WHUMP that shakes the mountain, and sways along to the song.', E.anim('yeti', 'nod')); this.rolls.yetiFriend.call(this, c); }
        else { c.n('The song comes out as a squeak. The yeti covers its ears and ROARS!', E.sound('roar'), E.emote('yeti', 'anger')); sub(c); this.yetiFight(c); }
      },
      yetiFriend(c) {
        const f = c.f;
        f.yeti_friend = 1; sub(c); c.kind();
        c.say('yeti', 'booming', 'Snowbert... is... HAPPY. Snowbert was only grumpy because Snowbert was hungry. Small ones are nice. Small ones are cold! Here.', E.emote('yeti', 'heart'), E.rename('yeti', 'Snowbert (friend)'));
        c.n('Snowbert gives everyone a huge, furry, warm hug. It\'s like being hugged by a cloud that smells of fish.', E.fx('hearts', 'yeti'), E.unstatus('party', 'Chilly'), c.mend('party', 4), E.xp(4));
        c.note('We made friends with Snowbert the yeti.');
      },
      yetiWon(c) {
        c.n('The yeti sits down with a sad "hrrrumph" and shuffles back into its cave, rubbing its head.', E.move('yeti', 'cave'), E.despawn('yeti'));
      },
    },
  },

  // =================================================================== IRONHEARTH HOLD
  ff_hold: {
    mood: 'cozy',
    safe: true,
    restLabel: 'Soak in the steaming hot spring',
    enter(c, { first }) {
      const f = c.f;
      f.hint_hope = 1;
      c.n(first ? 'Ironhearth Hold! A hall carved right into the mountain, glowing with forge-fire. Dwarves bang anvils, sing at a long feasting table, and soak in a steaming hot spring.' : 'Ironhearth Hold rings with hammers and singing.',
        E.spawn('thane', 'dwarf_miner', 'Thane Brunhild', 'throne'), E.spawn('smith', 'dwarf_miner', 'Smith Hamm', 'forge'), E.spawn('dwarf', 'dwarf_miner', 'Dwarf', 'table'),
        f.dorrin_done ? E.spawn('dorrin', 'dwarf_miner', 'Dorrin', 'ale') : null, E.unstatus('party', 'Chilly'));
      if (first) c.say('thane', 'gruff', 'Strangers in Ironhearth! Come in, shut the gate, you\'re letting the cold in. What brings you up the mountain?', E.anim('thane', 'nod'));
    },
    wake(c) {
      c.n('Warm. So warm. You\'re floating in steaming water, and somebody is singing a deep, rumbly dwarf song...', E.spawn('thane', 'dwarf_miner', 'Thane Brunhild', 'spring'), E.spawn('smith', 'dwarf_miner', 'Smith Hamm', 'forge'), E.spawn('dwarf', 'dwarf_miner', 'Dwarf', 'table'), c.mend('party', 99));
      for (const h of c.heroes) for (const s of h.status) c.add(E.unstatus(h.id, s));
      c.say('thane', 'gruff', 'There ye are! Our patrol found ye frozen solid as fish-sticks. A good soak in the hot spring sorts out anything.', E.emote('thane', 'laugh'));
      c.note('We were beaten, but the dwarves of Ironhearth found us and thawed us out in their hot spring.');
    },
    goal(c) { if (!c.f.mine_open && !c.f.shard_hope) return 'Convince the Thane to open the mine to the Crystal Caverns.'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'thane') return [
        c.has('Ironhearth Seal') && { id: 'seal', label: 'Show the Thane her seal from Dorrin', kw: /seal|dorrin|show/, do: c => {
          c.n(`${c.name} holds up the seal. The Thane's eyes go wide.`, E.emote('thane', '!'));
          c.say('thane', 'gruff', 'Dorrin\'s seal! You saved my cousin? Then you\'re family. Open the mine!');
          this.open(c);
        } },
        c.shards() > 0 && { id: 'shard', label: 'Show the Thane an Ember Shard', kw: /shard|show|ember/, do: c => {
          c.n(`${c.name} opens ${c.his} hand. An Ember Shard glows warm and bright. Every dwarf in the hall goes silent.`, E.fx('holy', c.actor.id));
          c.say('thane', 'gruff', 'By my beard. You\'re the ones putting the Lantern back together. Well, then. Who am I to stand in your way?');
          this.open(c);
        } },
        { id: 'arm', label: 'Challenge the Thane to an arm-wrestle', kw: /arm|wrestle|challenge/, do: c => {
          c.n(`${c.name} slams an elbow on the feasting table. The dwarves roar with delight. The Thane rolls up her sleeves.`, c.walk('table'), E.move('thane', 'table'));
          c.roll('might', 11, 'to beat the Thane at arm-wrestling', 'arm');
        } },
        { id: 'song', label: 'Sing the dwarves a rousing song', kw: /sing|song/, do: c => {
          c.n(`${c.name} jumps up on a bench and starts to sing. The dwarves bang their mugs in time.`, c.walk('table'), E.fx('music', c.actor.id));
          c.roll('charm', 9, 'to sing a song good enough for dwarves', 'song');
        } },
        { id: 'back', label: 'Let the Thane get back to her feast', do: c => { sub(c); c.say('thane', 'gruff', 'Come back when you\'ve proven yourselves, then.'); } },
      ];
      return [
        !f.mine_open && { id: 'thane', label: 'Ask the Thane to open the mine', kw: /thane|mine|open|ask/, do: c => {
          sub(c, 'thane');
          c.n(`${c.name} walks up to the stone throne.`, c.walk('throne'));
          c.say('thane', 'gruff', 'The mine? No. Not since the frost wyrm woke up down there. I\'ll not open it for strangers. Prove you\'re friends of the Hold first.', E.emote('thane', '...'));
        } },
        !f.forge && { id: 'forge', label: 'Help at the great forge', kw: /forge|smith|anvil|help/, do: c => {
          c.n(`Smith Hamm hands ${c.name} a hammer nearly as big as ${c.he} is. "Hit it when it glows!"`, c.walk('anvils'), E.fx('fire', 'forge'));
          c.roll('might', 9, 'to hammer the hot iron just right', 'forge');
        } },
        { id: 'feast', label: 'Join the dwarves at the feasting table', kw: /feast|eat|table|food/, do: c => {
          c.n('The dwarves squash up to make room. Roast potatoes, mushroom pie, and a fizzy ginger drink that makes your ears pop!', c.walk('table'), c.mend('party', 4));
          c.say('dwarf', 'gruff', f.shard_hope ? 'To the heroes who helped the frost wyrm! HUZZAH!' : 'They say the frost wyrm cries in her sleep. Lost something precious, she did. Poor thing.', E.emote('dwarf', f.shard_hope ? 'star' : 'sad'));
        } },
        f.mine_open && !f.shard_hope && { id: 'cart', label: 'Ride the mine cart down to the Crystal Caverns', kw: /cart|mine|ride|cavern/, do: c => c.go('ff_caverns', 'Everyone piles into the mine cart. The Thane gives it a shove. Down, down, DOWN it rattles through the dark - WHEEEEEE!') },
      ];
    },
    open(c) {
      c.f.mine_open = 1; sub(c);
      c.n('The dwarves heave on a great chain. CLANK. CLANK. The iron gate over the mine tunnel rises.', E.sound('door_open'), E.shake(2), E.discover('ff_caverns'), E.xp(3));
      c.say('thane', 'gruff', 'Hop in the mine cart. It goes straight down to the Crystal Caverns. And be gentle with the wyrm, eh? She\'s not a bad sort.');
      c.note('The Thane of Ironhearth opened the mine to the Crystal Caverns.');
    },
    rolls: {
      arm(c) {
        if (c.win) { c.n(`THUD! ${c.name} wins! The hall goes silent... then erupts in cheers. The Thane laughs so hard her beard braids shake.`, E.shake(3), E.anim(c.actor.id, 'celebrate')); c.say('thane', 'gruff', 'Nobody\'s beaten me in forty years! Open the mine!'); this.open(c); }
        else if (c.part) { c.n('A draw! The table cracks clean in half. The dwarves cheer for both of you.', E.shake(3)); c.say('thane', 'gruff', 'Ha! You\'ve got stone in your bones. That\'ll do.'); this.open(c); }
        else c.n(`The Thane gently lowers ${c.name}'s hand to the table. "Good effort, wee one." The dwarves clap kindly.`, c.hurt(c.actor.id, 1));
      },
      song(c) {
        if (c.win || c.part) { c.n('By the last verse, every dwarf in the hall is singing along. Even the Thane is wiping a tear.', E.fx('music', 'table'), E.emote('thane', 'heart')); c.say('thane', 'gruff', 'That... that was my grandmother\'s favourite song. Alright. Open the mine!'); this.open(c); }
        else c.n('The song is... loud. Very loud. The dwarves politely cover their ears.', E.emote('thane', 'sweat'));
      },
      forge(c) {
        c.f.forge = 1;
        if (c.win || c.part) {
          c.n('CLANG! CLANG! CLANG! Sparks fly, and the iron takes shape. Smith Hamm nods, very impressed.', E.fx('fire', 'anvils'), E.sound('click'));
          c.say('smith', 'gruff', 'Good arm! Here - an Ever-warm Ember Stone. Keep it in your pocket and you\'ll never be cold again.', c.give('Ever-warm Ember Stone'), E.unstatus('party', 'Chilly'), E.xp(2));
        } else c.n(`${c.name} misses the iron and hits the anvil. BOOOONNNNG. Everybody's ears ring for an hour.`, E.shake(2), E.emote(c.actor.id, 'sweat'));
      },
    },
  },

  // =================================================================== THE CRYSTAL CAVERNS
  ff_caverns: {
    mood: c => (c.f.shard_hope ? 'wonder' : 'mystery'),
    reach: c => (c.f.mine_open ? true : 'The mine down to the Crystal Caverns is barred shut. Only the Thane of Ironhearth Hold can open it.'),
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'The Crystal Caverns. Huge blue crystals glow and hum like glass harps. A frozen waterfall hangs in mid-air. And curled around a pale blue light in the middle of the cave sleeps a frost wyrm, her breath puffing little snowflakes.' : 'The Crystal Caverns hum softly.',
        E.spawn('wyrm', 'dragonling', f.wyrm_friend ? 'Glacia the Frost Wyrm (friend)' : 'Frost Wyrm', 'wyrm', 14), f.wyrm_friend ? null : E.anim('wyrm', 'sleep'));
      if (!f.shard_hope && first) c.n('She is crying in her sleep. Little frozen tears go "tink, tink" on the ice.', E.emote('wyrm', 'sad'));
    },
    goal(c) { if (!c.f.shard_hope) return c.has('Wyrm Egg') ? 'Give the frost wyrm back her egg.' : 'Find a way to get the Shard of Hope from the sleeping frost wyrm.'; },
    choices(c) {
      const f = c.f;
      if (f._sub === 'steal') return [
        { id: 'take', label: 'Take the shard anyway', do: c => {
          sub(c); f.wyrm_angry = 1;
          c.n(`${c.name} slides the shard out of her coils. The wyrm's eyes snap open. "MY HOPE! THIEF!" She roars, and the whole cave shakes!`, ...c.shard('Hope'), E.sound('roar'), E.shake(5), E.emote('wyrm', 'anger'));
          c.n('RUN!');
          c.roll('agility', 9, 'to escape the furious wyrm', 'escape');
        } },
        { id: 'leave', label: 'Leave the shard with her', do: c => {
          sub(c); c.kind();
          c.n(`${c.name} tiptoes away. Some things you can't just take. There has to be a better way.`, c.walk('lake_edge'));
        } },
      ];
      if (f.shard_hope) return [
        f.wyrm_friend && !f.wyrm_ride && { id: 'ride', label: 'Slide down the frozen lake on Glacia\'s back', kw: /slide|ride|glacia|wyrm/, do: c => {
          f.wyrm_ride = 1;
          c.n('Glacia lets everyone climb on her back, then slides across the frozen lake like a toboggan. WHEEEEEE! The baby wyrm squeaks with joy.', E.move('wyrm', 'lake'), E.anim('wyrm', 'spin'), E.emote(c.actor.id, 'star'), c.refill('party', 3));
        } },
      ];
      return [
        !f.egg_seen && { id: 'listen', label: 'Listen to the singing crystals', kw: /listen|crystal|sing/, do: c => {
          c.n(`${c.name} puts a hand on a great blue crystal. The humming changes... it sounds like a song, telling a story.`, c.walk('crystals'), E.fx('sparkle', 'crystals'));
          c.roll('spirit', 7, 'to understand the crystals\' song', 'listen');
        } },
        !f.camp && { id: 'camp', label: 'Search the abandoned miners\' camp', kw: /camp|search|miner/, do: c => {
          f.camp = 1; f.egg_seen = 1;
          c.n(`${c.name} finds a note pinned to a tent: "Found a giant blue EGG on the ice. Too scared to touch it. The wyrm has been crying ever since. We ran away. Sorry. - The Miners"`, c.walk('camp'), E.emote(c.actor.id, '!'));
          c.n('Out in the middle of the lake, on the dark thin ice, something round and blue is glowing.', E.fx('sparkle', 'thin_ice'));
        } },
        f.egg_seen && !c.has('Wyrm Egg') && { id: 'egg', label: 'Fetch the egg from the thin ice', kw: /egg|fetch|ice|thin/, do: c => {
          if (c.actor.race === 'banshee') { c.n(`${c.name} floats out over the thin ice and gently scoops up the egg. Not a single crack!`, c.walk('thin_ice'), c.give('Wyrm Egg'), c.walk('lake_edge')); return; }
          c.n(`${c.name} steps out onto the frozen lake. Creeeak... creeeak...`, c.walk('lake'), E.sound('creak'));
          c.roll(['agility', 'mind'], 9, 'to reach the egg without breaking the ice', 'egg');
        } },
        c.has('Wyrm Egg') && { id: 'give', label: 'Wake the wyrm gently and give back her egg', kw: /give|wake|egg|return/, do: c => {
          c.n(`${c.name} walks up to the sleeping wyrm and strokes her frosty nose. Her eyes flutter open... and then she sees the egg.`, c.walk('wyrm'), E.emote('wyrm', '!'));
          this.reunite(c);
        } },
        { id: 'sneak', label: 'Tiptoe past the wyrm and take the shard', kw: /sneak|tiptoe|take|steal/, do: c => {
          c.n(`${c.name} creeps toward the sleeping wyrm. Closer... closer...`, c.walk('shard'));
          c.roll('agility', 11, 'to sneak up to the shard without waking her', 'sneak');
        } },
        { id: 'fight', label: 'Fight the frost wyrm', kw: /fight|attack/, do: c => {
          c.n('The wyrm wakes with a roar and rears up, wings spread wide!', E.anim('wyrm', 'attack'), E.sound('roar'), E.shake(4));
          this.wyrmFight(c);
        } },
      ];
    },
    wyrmFight(c) {
      c.fight({ id: 'wyrm', foes: [{ id: 'wyrm', name: 'Frost Wyrm', hp: 14 }], target: 9, hit: [1, 3], verb: 'breathes frost at', win: 'wyrmWon', talked: 'wyrmTalked', xp: 6,
        talk: c.has('Wyrm Egg') ? { label: 'Hold up her egg', stat: 'charm', target: 7, reason: 'to show the wyrm you brought her egg' } : { label: 'Tell her you mean no harm', stat: 'spirit', target: 11, reason: 'to calm the frightened wyrm' } });
    },
    reunite(c) {
      const f = c.f;
      f.wyrm_friend = 1; c.kind(2);
      c.n('She gasps - a sound like wind chimes - and curls her whole long body around the egg. And then... crack. Crack-crack. A tiny wyrm, no bigger than a kitten, pokes its head out and sneezes a snowflake.', c.take('Wyrm Egg'), E.fx('hearts', 'wyrm'), E.emote('wyrm', 'heart'), E.rename('wyrm', 'Glacia the Frost Wyrm (friend)'));
      c.say('wyrm', 'whisper', 'My baby. You brought back my baby. I held on to that little blue light because it was all the hope I had left. But I don\'t need it now. Take it, kind ones. Hope is meant to be passed along.', E.anim('wyrm', 'bow'));
      c.n('She uncurls, and there it is: the Shard of Hope, pale blue and cool as a spring morning.', c.walk('shard'), ...c.shard('Hope'), E.xp(10));
      c.note('We gave the frost wyrm back her egg. She gave us the Shard of Hope!');
    },
    rolls: {
      listen(c) {
        if (c.win || c.part) {
          c.f.egg_seen = 1;
          c.n('The crystals sing of a mother wyrm and her egg... and an egg that rolled away across the ice, and got stuck out on the thin, dark middle of the lake.', E.fx('sparkle', 'thin_ice'), E.emote(c.actor.id, 'idea'));
          c.n('There! Out on the ice, something round and blue is glowing.', E.xp(2));
        } else c.n('The crystals hum so loudly that your teeth tingle. Too much! Everyone has to step back.', E.status(c.actor.id, 'Dizzy'));
      },
      egg(c) {
        if (c.win || c.part) {
          c.n(`${c.name} slides the last few steps on ${c.his} tummy, scoops up the egg - it's warm! - and scoots back to the shore.`, c.walk('thin_ice'), c.give('Wyrm Egg'), c.walk('lake_edge'));
          if (c.part) c.n(`Just as ${c.he} reaches the edge - CRACK! - one leg goes into the freezing water. BRRRR!`, c.hurt(c.actor.id, 1));
        } else c.n(`CRACK! The ice breaks and ${c.name} goes SPLOOSH into freezing water! Friends haul ${c.him} out, shivering. The egg is still out there.`, E.fx('water', c.actor.id), c.hurt(c.actor.id, 2), c.walk('lake_edge'));
      },
      sneak(c) {
        if (c.win || c.part) {
          sub(c, 'steal');
          c.n(`${c.name} reaches the shard. But up close, you can see the wyrm is hugging it like a teddy bear, tears freezing on her cheeks. She whispers in her sleep: "my baby... my baby..."`, E.emote('wyrm', 'sad'), E.emote(c.actor.id, 'sad'));
        } else {
          c.n(`${c.name} steps on a crystal. PING! The wyrm's eyes snap open!`, E.emote('wyrm', '!'), E.sound('roar'));
          this.wyrmFight(c);
        }
      },
      escape(c) {
        if (c.win || c.part) c.go('ff_hold', 'Everyone leaps into the mine cart and pumps the handle like crazy - up, up, UP the tunnel, with frost blasting at their heels! They burst out into Ironhearth Hold, panting.');
        else { c.n('A blast of frost catches everyone! But somehow, half-frozen, you scramble into the mine cart and escape.', c.hurt('party', 2)); c.go('ff_hold', 'The mine cart rattles all the way back up to Ironhearth Hold.'); }
        c.note('We took the Shard of Hope from the frost wyrm. She was not happy about it.');
      },
      wyrmWon(c) {
        c.n('The wyrm sinks down and curls up, wings over her face, sobbing. The Shard of Hope rolls out of her coils and across the ice.', E.anim('wyrm', 'sleep'), E.emote('wyrm', 'sad'));
        c.n(`${c.name} picks it up. It's cold. You won... but it doesn't feel like winning.`, c.walk('shard'), ...c.shard('Hope'));
        c.note('We beat the frost wyrm and took the Shard of Hope. She was crying.');
      },
      wyrmTalked(c) {
        if (c.has('Wyrm Egg')) return this.reunite(c);
        c.f.egg_seen = 1;
        c.n('The wyrm stops. Her great icy eyes fill with tears.', E.emote('wyrm', 'sad'));
        c.say('wyrm', 'whisper', 'You... don\'t want to hurt me? Then help me. My egg. It rolled out onto the thin ice, and I am too heavy to reach it. Please.', E.fx('sparkle', 'thin_ice'));
      },
    },
  },
};
