// Storybook campaign - Whisperpine Wilds: the Gloam-touched wolves of Mossheart Glade, the Grandmother
// Oak and her test of courage (Shard of Courage), and Old Nettle the bog witch.

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

export default {
  // =================================================================== MOSSHEART GLADE
  wp_glade: {
    mood: c => (c.f.wolves_done ? 'wonder' : 'tense'),
    noLeave: c => !c.f.wolves_done,
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'Mossheart Glade. Fireflies drift over a golden clearing. A rune-stone glows softly on its mossy mound, and a brook babbles past a ring of red mushrooms.' : 'Mossheart Glade. The brook babbles, and the fireflies blink hello.',
        f.wolf_friend ? [E.spawn('wolf1', 'wolf', 'Friendly Wolf', 'stump'), E.anim('wolf1', 'sleep')] : null);
      if (!f.wolves_done) {
        c.n('Then the fireflies go out, all at once. Two wolves pad out of the trees, and their eyes glow PURPLE. The Gloam has got into them.',
          E.spawn('wolf1', 'wolf', 'Gloam Wolf', 'hollow_log'), E.spawn('wolf2', 'wolf', 'Gloam Wolf', 'brook'), E.emote('wolf1', 'anger'), E.emote('wolf2', 'anger'), E.sound('growl'));
        c.goal('Deal with the Gloam-touched wolves.');
      }
    },
    choices(c) {
      const f = c.f;
      if (!f.wolves_done) return [
        { id: 'fight', label: 'Fight the wolves!', kw: /fight|attack/, do: c => this.wolfFight(c) },
        { id: 'food', label: 'Share your travel rations with the wolves', kw: /food|ration|feed|share/, do: c => {
          c.n(`${c.name} slowly kneels and holds out a strip of dried sausage. The wolves' noses twitch...`, c.walk('center'), E.emote('wolf1', '?'));
          c.roll('charm', 9, 'to win the wolves over with food', 'food');
        } },
        c.has('Blessed Water') && { id: 'water', label: 'Splash blessed water on the wolves', kw: /water|splash|bless/, do: c => {
          c.n(`${c.name} uncorks the bottle and flicks blessed water over the wolves. The water glows like moonlight...`, c.take('Blessed Water'), E.fx('holy', 'wolf1'), E.fx('holy', 'wolf2'));
          this.rolls.cured.call(this, c);
        } },
        { id: 'light', label: 'Chase the Gloam out of their eyes with holy light', cls: ['paladin', 'healer'], do: c => {
          c.n(`${c.name} raises a glowing hand. Warm light spills across the glade.`, E.anim(c.actor.id, 'cast'), E.fx('holy', c.actor.id));
          c.roll('spirit', 9, 'to drive the Gloam out of the wolves', 'light');
        } },
        { id: 'tree', label: 'Climb a tree and wait for them to leave', kw: /climb|tree|hide|wait/, do: c => {
          c.n('Everyone scrambles up the nearest pine tree!', c.walk('signpost', c.actor.id, true));
          c.roll('agility', 7, 'to climb up fast enough', 'tree');
        } },
      ];
      return [
        !f.rune_read && { id: 'rune', label: 'Read the glowing rune-stone', kw: /rune|stone|read/, do: c => {
          c.n(`${c.name} brushes the moss off the rune-stone. The ancient letters shimmer and wriggle.`, c.walk('rune_stone'));
          c.roll('mind', 9, 'to read the ancient runes', 'rune');
        } },
        !f.fae_glade && { id: 'ring', label: 'Step into the fairy ring', kw: /fairy|ring|mushroom/, do: c => {
          f.fae_glade = 1;
          c.n(`${c.name} steps into the ring of red mushrooms. POP! A tiny fairy with dragonfly wings appears, right on the end of ${c.his} nose.`, c.walk('fairy_ring'), E.spawn('fae', 'fae', 'Thistlewhit', 'fairy_ring'), E.fx('sparkle', 'fae'));
          c.say('fae', 'squeaky', 'A visitor! A big clumpy visitor! Dance with me, clumpy one! If you can keep up, I\'ll give you a present!', E.anim('fae', 'spin'));
          c.roll('agility', 9, 'to keep up with the fairy dance', 'dance');
        } },
        !c.has('Moonberries') && { id: 'berries', label: 'Pick some moonberries', kw: /berr/, do: c => {
          c.n(`${c.name} fills a hat with plump silver moonberries. They glow faintly. One goes in the mouth... mmm, like blueberries and starlight.`, c.walk('berries'), c.give('Moonberries'), c.mend(c.actor.id, 1));
        } },
        !f.log && { id: 'log', label: 'Peek inside the hollow log', kw: /log|peek|hollow/, do: c => {
          f.log = 1;
          c.n(`${c.name} peers into the hollow log. It's a magpie's treasure stash! Among the junk: a big shiny button and a couple of coins.`, c.walk('hollow_log'), c.give('Shiny Button'), c.earn(2));
        } },
        f.wolf_friend && !f.wolf_pet && { id: 'pet', label: 'Give the friendly wolf a scratch behind the ears', do: c => {
          f.wolf_pet = 1;
          c.n('The wolf rolls over for a belly rub, legs kicking. Who\'s a good wolf? This is a good wolf.', c.walk('wolf1'), E.emote('wolf1', 'heart'), E.anim('wolf1', 'spin'));
        } },
      ];
    },
    wolfFight(c) {
      c.fight({ id: 'wolves', foes: [{ id: 'wolf1', name: 'Gloam Wolf', hp: 4 }, { id: 'wolf2', name: 'Gloam Wolf', hp: 4 }],
        target: 9, hit: [1, 2], verb: 'snaps at', win: 'won', talked: 'cured', xp: 4,
        talk: { label: 'Speak softly to the wolves', stat: 'spirit', target: 9, reason: 'to calm the frightened wolves' } });
      c.n('The wolves growl and spread out. Here they come!', E.sound('howl'));
    },
    rolls: {
      food(c) {
        if (c.win || c.part) {
          c.n('The bigger wolf sniffs, then gobbles the sausage. Its tail gives a tiny wag. Then a bigger one.', E.emote('wolf1', 'heart'));
          this.rolls.cured.call(this, c);
        } else {
          c.n('The wolf snaps up the sausage AND tries to take a finger with it! They\'re too far gone to listen.', E.anim('wolf1', 'attack', c.actor.id), c.hurt(c.actor.id, 1));
          this.wolfFight(c);
        }
      },
      light(c) {
        if (c.win || c.part) this.rolls.cured.call(this, c);
        else { c.n('The light flickers. The wolves flinch... and snarl even louder.', E.emote('wolf2', 'anger')); this.wolfFight(c); }
      },
      tree(c) {
        c.f.wolves_done = 1;
        if (c.win || c.part) {
          c.n('From up in the branches, you watch the wolves sniff, circle... and finally slink away into the dark trees. Phew.', E.despawn('wolf1'), E.despawn('wolf2'));
          c.n('Everyone climbs down, very carefully.', E.xp(2));
        } else {
          c.f.wolves_done = 0;
          c.n(`A branch snaps! ${c.name} tumbles down right in front of the wolves. Oof!`, c.hurt(c.actor.id, 1), E.anim(c.actor.id, 'hurt'));
          this.wolfFight(c);
        }
      },
      cured(c) {
        const f = c.f;
        f.wolves_done = 1; f.wolf_friend = 1; c.kind();
        c.n('The purple drains out of the wolves\' eyes like ink washing away in rain. They blink... sneeze... and their eyes are warm and brown again.', E.fx('sparkle', 'wolf1'), E.fx('sparkle', 'wolf2'), E.emote('wolf1', 'heart'));
        c.n('The smaller wolf licks your hand. The bigger one lies down by the stump and decides it lives here now.', E.despawn('wolf2'), E.move('wolf1', 'stump'), E.xp(4));
        c.note('We freed two wolves from the Gloam in Mossheart Glade.');
      },
      won(c) {
        c.f.wolves_done = 1;
        c.n('The wolves yelp and shake their heads - and the purple glow flickers out of their eyes. Confused, they slink away into the forest.', E.despawn('wolf1'), E.despawn('wolf2'));
        c.note('We drove off the Gloam wolves in Mossheart Glade.');
      },
      rune(c) {
        if (c.win || c.part) {
          c.f.rune_read = 1;
          c.n('The letters stop wriggling and line up:', E.fx('sparkle', 'rune_stone'));
          c.n('"Courage is not having no fear. Courage is being scared... and doing it anyway. Together."', E.emote(c.actor.id, 'idea'), E.xp(2));
          c.note('The rune-stone said: courage is being scared and doing it anyway - together.');
        } else c.n(`The runes swim and swirl until ${c.name} goes cross-eyed. Maybe try again later.`, E.emote(c.actor.id, 'sweat'));
      },
      dance(c) {
        if (c.win || c.part) {
          c.n(`${c.name} twirls, hops and spins - and the fairy laughs like little bells!`, E.anim(c.actor.id, 'spin'), E.fx('sparkle', c.actor.id));
          c.say('fae', 'squeaky', 'Not bad for a clumpy one! Here - a Fae Acorn. Plant it where you need to cross something, and it will grow you a bridge!', c.give('Fae Acorn'), E.xp(2));
        } else {
          c.n(`${c.name} trips over a mushroom. The fairy giggles so hard she falls over too - and sprinkles a little "present" anyway.`, E.anim(c.actor.id, 'hurt'), E.fx('sparkle', c.actor.id));
          c.n(`${c.name}'s hair is now bright, glittery pink. It'll wear off. Probably.`, E.status(c.actor.id, 'Glitter-haired'));
        }
        c.n('POP! The fairy vanishes.', E.despawn('fae', 'sparkle'));
      },
    },
  },

  // =================================================================== THE GRANDMOTHER OAK
  wp_oak: {
    mood: c => (c.f.shard_courage ? 'wonder' : c.f.oak_awake ? 'mystery' : 'sad'),
    enter(c, { first }) {
      const f = c.f;
      if (!f.oak_awake) {
        c.n(first ? 'The Grandmother Oak. A tree as big as a castle, with a round door between her roots and a great wooden face high on her trunk. But her eyes are closed, her leaves are grey... and purple Gloam vines are strangling her roots.' : 'The Grandmother Oak still sleeps, wrapped in Gloam vines.', E.emote(c.actor.id, 'sad'));
        if (first) c.n('Somewhere high above, an owl hoots sadly. "She\'s been asleep since the Lantern broke," it seems to say.');
        return;
      }
      c.n('The Grandmother Oak rustles happily as you arrive. Her great wooden eyes crinkle.', E.spawn('oak', 'wisp', 'Grandmother Oak', 'face'));
      c.say('oak', 'old', f.shard_courage ? 'Welcome back, brave little saplings.' : 'There you are, little ones. Are you ready for the test?');
    },
    goal(c) {
      if (!c.f.oak_awake) return 'Wake the Grandmother Oak from the Gloam.';
      if (!c.f.shard_courage) return 'Pass the Grandmother Oak\'s test of courage.';
    },
    choices(c) {
      const f = c.f;
      const climb = !f.telescope && { id: 'climb', label: 'Climb up to the balcony and look through the telescope', kw: /climb|balcony|telescope|stairs/, do: c => {
        c.n(`${c.name} climbs the wooden stairs that wind up the trunk. Up, up, up...`, c.walk('stairs'));
        c.roll('agility', 7, 'to climb all the way up', 'climb');
      } };
      if (!f.oak_awake) return [
        { id: 'cut', label: 'Cut away the Gloam vines', kw: /cut|chop|slash|vine/, do: c => {
          c.n(`${c.name} grabs a thick purple vine and starts hacking. The vine squirms!`, c.walk('roots'), E.anim(c.actor.id, 'attack', 'roots'));
          c.roll('might', 11, 'to tear away the Gloam vines', 'cut');
        } },
        { id: 'burn', label: 'Burn the vines with magic fire', cls: ['mage'], do: c => {
          c.n(`${c.name} aims carefully - only at the vines, not the tree!`, c.walk('roots'), E.anim(c.actor.id, 'cast'));
          c.roll('mind', 9, 'to burn away the vines without hurting the tree', 'burn');
        } },
        c.has('Root-Mend Tonic') && { id: 'tonic', label: 'Pour the Root-Mend Tonic on her roots', kw: /tonic|pour/, do: c => {
          f.oak_gift = 1;
          c.n(`${c.name} pours Old Nettle's tonic over the roots. It fizzes and smells like spring rain. The vines shrivel and fall away like old string!`, c.walk('roots'), c.take('Root-Mend Tonic'), E.fx('brew', 'roots'), E.fx('leaves', 'roots'));
          this.wake(c);
        } },
        c.has('Blessed Water') && { id: 'water', label: 'Splash blessed water on the vines', kw: /water|bless|splash/, do: c => {
          c.n('The blessed water hisses on the vines. They shrivel and drop away.', c.walk('roots'), c.take('Blessed Water'), E.fx('holy', 'roots'));
          this.wake(c);
        } },
        f.wolf_friend && { id: 'howl', label: 'Ask your wolf friends to howl her awake', kw: /wolf|wolves|howl/, do: c => {
          c.n(`${c.name} gives a long whistle. Two wolves come bounding through the trees - and together they HOWL. AWOOOOOO!`, E.spawn('wolf1', 'wolf', 'Friendly Wolf', 'path_glade'), E.move('wolf1', 'center', true), E.sound('howl'), E.emote('wolf1', 'note'));
          c.n('The whole forest shivers. The Gloam vines loosen and slither away like startled snakes.');
          this.wake(c);
        } },
        { id: 'sing', label: 'Sing her a wake-up song', kw: /sing|song|music/, do: c => {
          c.n(`${c.name} takes a deep breath and sings the loudest, most cheerful wake-up song ${c.he} knows.`, c.walk('face'), E.fx('music', c.actor.id));
          c.roll(['charm', 'spirit'], 11, 'to sing the old tree awake', 'sing');
        } },
        climb,
      ];
      if (!f.shard_courage) return [
        !f.oak_test && { id: 'ask', label: 'Ask the Grandmother Oak about the Shard of Courage', kw: /ask|shard|talk/, do: c => {
          f.oak_test = 1;
          c.say('oak', 'old', 'Ahhh. The little red-gold ember fell into my heart-hollow, behind the round door. I have kept it safe.');
          c.say('oak', 'old', 'But the Gloam left something in there with it. A Shade of Fear. It looks like whatever frightens you most. Only courage can walk past it.', E.emote(c.actor.id, 'sweat'));
          c.say('oak', 'old', 'Be brave, little saplings. And remember - you do not have to be brave alone.');
        } },
        { id: 'door', label: 'Walk through the round door together', kw: /door|walk|go in|enter|together/, do: c => {
          c.n('Everyone holds hands and steps through the round door. Inside, the tree glows warm and red... and then a cold shadow unfolds from the wall. It grows taller. And taller.', c.walk('door'), E.spawn('shade', 'shade', 'Shade of Fear', 'center'), E.emote('shade', 'anger'), E.sound('heartbeat'));
          c.n('It whispers in a voice that sounds like every bad dream you\'ve ever had: "Turn back. You are too small."');
          const t = Math.max(7, 11 - (f.rune_read ? 2 : 0) - (c.heroes.length > 1 ? 1 : 0) - (f.torvald_friend ? 1 : 0));
          c.roll('spirit', t, 'to stand up to the Shade of Fear', 'test');
        } },
        { id: 'fightshade', label: 'Charge in and fight the shade', kw: /fight|attack|charge/, do: c => {
          c.n('With a battle cry, the party bursts through the round door. A cold shadow rises to meet you!', c.walk('door', c.actor.id, true), E.spawn('shade', 'shade', 'Shade of Fear', 'center'));
          this.shadeFight(c);
        } },
        climb,
      ];
      return [
        !f.swing && { id: 'swing', label: 'Swing on the old rope swing', kw: /swing/, do: c => {
          f.swing = 1;
          c.n(`${c.name} grabs the rope swing and soars out over the clearing, WHEEEE! Everyone takes a turn. Even the owl looks jealous.`, c.walk('swing'), E.anim(c.actor.id, 'jump'), E.emote(c.actor.id, 'star'), c.refill('party', 3));
        } },
        !f.spring && { id: 'spring', label: 'Drink from the wishing spring', kw: /spring|drink|wish/, do: c => {
          f.spring = 1;
          c.n('The water from the spring between the roots tastes like the first sunny day of spring. Every bruise and scrape fades away.', c.walk('spring'), E.fx('heal', 'party'), c.mend('party', 99));
        } },
        { id: 'advice', label: 'Ask the Grandmother Oak for advice', kw: /advice|ask|talk/, do: c => {
          const left = ['wisdom', 'kindness', 'hope'].filter(k => !f['shard_' + k]);
          if (!f.oak_vesper) {
            f.oak_vesper = 1; f.lore_vesper = 1;
            c.say('oak', 'old', 'Shall I tell you a secret? Long ago, a child used to climb up my branches every single day, to read books and look at the stars. That child grew up to be the Keeper of the Dawnlantern.');
            c.say('oak', 'old', 'Her name was Vesper. She was never cruel. Only... terribly lonely. Remember that, when you meet her.', E.emote(c.actor.id, 'sad'));
          } else if (left.includes('hope')) { f.hint_hope = 1; c.say('oak', 'old', 'The Shard of Hope fell far to the north, where the snow never melts. The dwarves of Ironhearth Hold will know more.'); }
          else if (left.includes('wisdom')) { f.hint_wisdom = 1; c.say('oak', 'old', 'The Shard of Wisdom fell into the burning sands of the south. A very old king keeps it now.'); }
          else c.say('oak', 'old', 'Be kind to each other, little saplings. That is the only advice an old tree ever needs to give.');
        } },
      ];
    },
    wake(c) {
      c.f.oak_awake = 1;
      c.n('The ground rumbles. Leaves turn from grey to green, one by one, all the way up. And high above, two enormous wooden eyes slowly open.', E.shake(3), E.fx('leaves', 'face'), E.spawn('oak', 'wisp', 'Grandmother Oak', 'face'));
      c.say('oak', 'old', 'Ahhhhhh. What a long, cold dream. Thank you, little saplings. Thank you.', E.xp(4));
      c.note('We woke the Grandmother Oak from the Gloam.');
    },
    shadeFight(c) {
      c.fight({ id: 'shade', foes: [{ id: 'shade', name: 'Shade of Fear', hp: 8 }], target: 9, hit: [1, 2], verb: 'whispers terrible things at', win: 'shadeWon', talked: 'shadeWon', xp: 4,
        talk: { label: 'Tell the shade you are scared too - and keep going', stat: 'spirit', target: 9, reason: 'to be brave even though you are scared' } });
    },
    rolls: {
      climb(c) {
        if (c.win || c.part) {
          c.f.telescope = 1; c.f.hint_hope = 1; c.f.hint_wisdom = 1;
          c.n('From the branch balcony you can see the whole realm! Through the old brass telescope: far to the north, snowy peaks glitter with a pale blue light. Far to the south, a desert sparkles gold.', c.walk('telescope'), E.discover('ff_hold'), E.discover('ss_bazaar'));
          c.n('"Two of the shards must be there," you realise. "One in the snow. One in the sand."', E.emote(c.actor.id, 'idea'), E.xp(2));
        } else c.n(`Halfway up, a step creaks and ${c.name} slides all the way back down on ${c.his} bottom. Bump-bump-bump-bump.`, c.hurt(c.actor.id, 1), c.walk('center'));
      },
      cut(c) {
        if (c.win) { c.n('With a mighty heave, the biggest vine snaps! The rest wither and fall away.', E.fx('slash', 'roots')); this.wake(c); }
        else if (c.part) { c.n('Snap! The vine breaks - but it whips back and smacks you on the way. Ow!', c.hurt(c.actor.id, 1)); this.wake(c); }
        else c.n('The vine squirms out of your hands and lashes at you! The Gloam vines are tough.', E.fx('shadow', c.actor.id), c.hurt(c.actor.id, 2));
      },
      burn(c) {
        if (c.win || c.part) { c.n('Little flames dance along the vines and nowhere else. The Gloam burns away with a sound like a sigh.', E.fx('fire', 'roots')); this.wake(c); }
        else c.n('FWOOSH - too much! A few leaves get singed. The tree groans in her sleep. Maybe try something gentler.', E.fx('fire', 'roots'), E.fx('smoke', 'roots'));
      },
      sing(c) {
        if (c.win || c.part) { c.n('The song rings through the forest. Birds join in. Then squirrels. Then, very slowly, a deep creaking hum from inside the tree.', E.fx('music', c.actor.id), E.emote(c.actor.id, 'note')); this.wake(c); }
        else c.n('The song wobbles off-key. The owl covers its ears with its wings. The tree sleeps on.', E.emote(c.actor.id, 'sweat'));
      },
      test(c) {
        if (c.win || c.part) {
          c.n(`${c.name} is shaking - everyone is - but ${c.he} takes one step forward. Then another. "We're scared," ${c.he} says. "We're going anyway."`, E.anim(c.actor.id, 'tremble'), c.walk('shade'));
          c.n('The shade wobbles. It shrinks. And shrinks. Until it\'s just a tiny scared shadow the size of a mouse, which squeaks and scurries away.', c.part ? c.hurt('party', 1) : null);
          this.rolls.shadeWon.call(this, c);
        } else {
          c.n('The shade roars and grows until it fills the whole room! Its cold fingers reach for you!', E.anim('shade', 'attack', c.actor.id), E.shake(3));
          this.shadeFight(c);
        }
      },
      shadeWon(c) {
        const f = c.f;
        c.n('Behind where the shade stood, something glows red-gold, warm as a hearth. The Shard of Courage!', E.despawn('shade', 'smoke'), E.fx('holy', 'center'));
        c.n(`${c.name} picks it up. It feels like a hug from the inside.`, c.walk('center'), ...c.shard('Courage'), E.xp(10));
        c.say('oak', 'old', 'Well done, brave ones. The shard has chosen you.' + (f.oak_gift ? ' And for your kindness to my roots - take this, too. An acorn from my very top branch.' : ''), f.oak_gift ? c.give('Heart-Acorn') : null);
        c.note('We passed the test of courage and found the Shard of Courage!');
      },
    },
  },

  // =================================================================== OLD NETTLE'S COTTAGE
  wp_cottage: {
    mood: 'mystery',
    safe: true,
    restLabel: 'Nap in Old Nettle\'s squeaky hammock',
    enter(c, { first }) {
      c.n(first ? 'A crooked little hut stands on great scaly chicken legs in the middle of a misty bog. A green lantern swings on a pole. A cauldron bubbles in the yard and smells like... cabbage and lightning.' : 'Old Nettle\'s hut shuffles its chicken feet as you arrive. The cauldron bubbles.',
        E.spawn('nettle', 'witch_npc', 'Old Nettle', 'cauldron'), E.spawn('pepper', 'crow', 'Pepper the crow', 'lantern'));
      c.say('nettle', 'old', first ? 'Visitors! Pfah. Wipe your feet. Not on my hut, it\'s ticklish.' : 'Back again? Don\'t touch the cauldron.', E.emote('nettle', '...'));
    },
    wake(c) {
      c.n('Something smells like cabbage. Something is poking you with a broom.', E.spawn('nettle', 'witch_npc', 'Old Nettle', 'yard'), E.spawn('pepper', 'crow', 'Pepper the crow', 'lantern'), c.mend('party', 99));
      for (const h of c.heroes) for (const s of h.status) c.add(E.unstatus(h.id, s));
      c.say('nettle', 'old', 'Up! Up! I found you lot face-down in my bog, snoring. Pepper wanted to keep you as pets.', E.emote('pepper', 'laugh'));
      c.say('nettle', 'old', 'I\'ve fixed your bruises with my special soup. Payment: one sock each. Don\'t argue. I\'m knitting a sock-blanket.', E.emote('nettle', 'idea'));
      c.note('We were beaten, but Old Nettle found us in her bog and fixed us up. She took our socks.');
    },
    choices(c) {
      const f = c.f;
      return [
        f.seen_wp_oak && !f.oak_awake && !f.tonic_quest && !c.has('Root-Mend Tonic') && { id: 'oak', label: 'Ask Nettle how to help the Grandmother Oak', kw: /oak|tree|help|tonic/, do: c => {
          f.tonic_quest = 1;
          c.say('nettle', 'old', 'Gloam vines, eh? Nasty. I can brew a Root-Mend Tonic. I need moonberries from the glade, and a bog pearl from my bog. Fetch them, and I\'ll brew it.', E.anim('nettle', 'nod'));
          c.goal('Bring Old Nettle moonberries and a bog pearl.');
        } },
        f.tonic_quest && !c.has('Root-Mend Tonic') && !f.tonic_made && c.has('Moonberries') && c.has('Bog Pearl') && { id: 'brew', label: 'Give Nettle the moonberries and the bog pearl', do: c => {
          f.tonic_made = 1; f.nettle_friend = 1;
          c.n('Nettle drops everything into the cauldron. BLOOP. It turns gold, then green, then sparkly. She ladles it into a bottle.', c.walk('cauldron'), c.take('Moonberries'), c.take('Bog Pearl'), E.fx('brew', 'cauldron'), E.anim('nettle', 'cast'));
          c.say('nettle', 'old', 'Root-Mend Tonic. Pour it on her roots. And tell the old tree Nettle says hello. Hmph.', c.give('Root-Mend Tonic'), E.xp(3));
        } },
        !c.has('Bog Pearl') && !f.tonic_made && { id: 'bog', label: 'Fish something shiny out of the bog', kw: /bog|fish|pearl|shiny/, do: c => {
          c.n(`${c.name} kneels at the edge of the murky bog. Down there, something glimmers...`, c.walk('bog_edge'));
          c.roll('agility', 9, 'to grab the glimmering thing without falling in', 'bog');
        } },
        { id: 'stir', label: 'Help stir the bubbling cauldron', kw: /stir|cauldron|brew|potion/, do: c => {
          c.n(`Nettle hands ${c.name} a spoon as long as a broom. "Clockwise. NEVER widdershins."`, c.walk('cauldron'), E.fx('brew', 'cauldron'));
          c.roll('mind', 9, 'to stir the potion just right', 'stir');
        } },
        !f.pepper && { id: 'crow', label: 'Make friends with Pepper the crow', kw: /crow|pepper|bird/, do: c => {
          c.n(`${c.name} holds out a hand and makes ${c.his} best friendly crow noise. "Caw?"`, c.walk('lantern'), E.face('pepper', c.actor.id));
          c.roll('charm', c.actor.cls === 'witch' ? 7 : 9, 'to win over a very suspicious crow', 'crow');
        } },
        !f.lore_nettle && { id: 'vesper', label: 'Ask Nettle about the Gloam Warden', kw: /vesper|gloam|warden/, do: c => {
          f.lore_nettle = 1; f.lore_vesper = 1;
          c.say('nettle', 'old', 'Vesper? I knew Vesper. Wrote me letters for years from that tower. Then I got busy with my potions and... forgot to write back.', E.emote('nettle', 'sad'));
          c.say('nettle', 'old', 'Lonely folk do foolish things. Here. If you\'re going to that Spire, take this. Lavender. Those moth-knights can\'t stand the smell.', c.give('Lavender Pouch'));
          c.note('Old Nettle knew Vesper once. She gave us a lavender pouch for the moth-knights.');
        } },
        !f.pumpkin && { id: 'pumpkin', label: 'Carry a giant pumpkin up to Nettle\'s porch', kw: /pumpkin|carry/, do: c => {
          c.n(`${c.name} wraps ${c.his} arms around a pumpkin the size of a sheep. "Hhhhnnnnggg..."`, c.walk('pumpkins'));
          c.roll('might', 9, 'to lift the giant pumpkin', 'pumpkin');
        } },
      ];
    },
    rolls: {
      bog(c) {
        if (c.win || c.part) {
          c.n(`${c.name} plunges an arm into the cold mud and pulls out... a pearl as big as a gobstopper, glowing pale green!`, c.give('Bog Pearl'), E.fx('sparkle', c.actor.id));
          if (c.part) c.n('...and also a very angry frog, which was sitting on it.', E.emote(c.actor.id, 'sweat'));
        } else c.n(`SPLOOSH! ${c.name} slips right into the bog and comes out covered in green slime, holding an old boot.`, E.fx('water', c.actor.id), c.hurt(c.actor.id, 1), E.emote('nettle', 'laugh'));
      },
      stir(c) {
        if (c.win) {
          c.n('The potion turns a perfect ruby red and smells like strawberries. Nettle actually smiles. Almost.', E.fx('brew', 'cauldron'), c.give('Healing Potion'), c.crit ? c.give('Healing Potion') : null);
          c.say('nettle', 'old', 'Not bad. Keep it. You\'ll need it, the way you lot fall over.');
          c.f.nettle_friend = 1;
        } else if (c.part) c.n('The potion turns a slightly worrying shade of orange. Nettle sniffs it. "...Fine. Probably." She bottles it anyway.', c.give('Healing Potion'));
        else {
          c.n(c.fumble ? 'Widdershins! The cauldron goes BOOM and everyone\'s face turns bright green!' : 'The potion fizzes, pops, and puffs a cloud of green smoke right into your face.', E.fx('explosion', 'cauldron'), E.fx('smoke', c.actor.id));
          c.add(E.status(c.fumble ? 'party' : c.actor.id, 'Green-faced'));
        }
      },
      crow(c) {
        c.f.pepper = 1;
        if (c.win || c.part) {
          c.n('Pepper tilts her head, hops onto your shoulder, and nibbles your ear. That means "friend" in crow.', E.move('pepper', c.actor.id), E.emote('pepper', 'heart'));
          if (!c.has('Shiny Button')) c.n('Pepper drops something shiny into your hand. A button! Crows love giving presents.', c.give('Shiny Button'));
          else c.n('Pepper drops two shiny coins into your hand. Crow presents!', c.earn(2));
        } else c.n('Pepper caws rudely, snatches a coin right out of your pocket, and flies back to her pole.', c.gold() ? c.pay(1) : null, E.emote('pepper', 'laugh'));
      },
      pumpkin(c) {
        c.f.pumpkin = 1;
        if (c.win || c.part) {
          c.f.nettle_friend = 1;
          c.n(`${c.name} staggers up the porch stairs and plonks the pumpkin down. THUMP. The whole hut wobbles on its chicken legs.`, c.walk('porch'), E.shake(2));
          c.say('nettle', 'old', 'My prize pumpkin! Ohh, that\'ll make a pie. Here - for your trouble.', c.give('Healing Potion'), E.emote('nettle', 'heart'), E.xp(2));
        } else c.n('The pumpkin rolls back down the yard - with you underneath it. SQUISH. Nettle makes pumpkin soup out of the pieces anyway.', c.hurt(c.actor.id, 1), E.emote('nettle', 'laugh'), c.mend('party', 2));
      },
    },
  },
};
