// Storybook campaign - Saltmere Port: Barnacle Docks (a VERY loud harbour master), Gull's Rest
// Lighthouse (dark since the Gloam came) and the Smuggler's Grotto, where the Shard of Kindness
// will only let a kind hand lift it.

import { E } from '../campaign/kit.js';

const sub = (c, s) => { if (s) c.f._sub = s; else delete c.f._sub; };

export default {
  // =================================================================== BARNACLE DOCKS
  sm_docks: {
    mood: 'calm',
    enter(c, { first }) {
      const f = c.f;
      f.hint_kindness = 1;
      c.n(first ? 'Barnacle Docks. Fishing boats bob at the piers, gulls squabble over fish heads... but nobody is sailing. The fishermen sit on crates with long faces.' : f.lamp_lit ? 'Barnacle Docks are BUSY! Boats come and go, and everybody is singing sea shanties.' : 'Barnacle Docks. The boats still bob, unused.',
        E.spawn('barnaby', 'sailor', 'Harbour Master Barnaby', 'harbour_master'), E.spawn('fisher', 'sailor', 'Fisherman', 'nets'), E.spawn('fishwife', 'merchant', 'Fish Seller', 'fish_market'));
      if (first) c.say('barnaby', 'booming', 'AHOY THERE! WELCOME TO SALTMERE! SORRY ABOUT THE SHOUTING! I CAN\'T DO IT ANY QUIETER!', E.emote('barnaby', '!'), E.shake(1));
    },
    goal(c) { if (!c.f.lamp_lit && !c.f.shard_kindness) return 'Relight Gull\'s Rest Lighthouse so the boats can sail again.'; },
    choices(c) {
      const f = c.f;
      return [
        !f.barnaby && { id: 'ask', label: 'Ask the harbour master what is wrong', kw: /harbou?r|master|barnaby|wrong|ask/, do: c => {
          f.barnaby = 1;
          c.n(`${c.name} walks over to the harbour master, who is wearing a hat shaped like a fish.`, c.walk('harbour_master'));
          c.say('barnaby', 'booming', 'THE LIGHTHOUSE WENT DARK THE NIGHT THE LANTERN BROKE! NO LIGHT MEANS NO BOATS! AND THE SMUGGLERS IN THE SEA CAVES PINCHED ALL THE LAMP OIL!', E.discover('sm_lighthouse'), E.discover('sm_grotto'));
          c.say('barnaby', 'booming', 'AND THEY SAY THE SMUGGLERS FISHED UP SOMETHING THAT GLOWS PINK! FIX THE LIGHT AND I\'LL LEND YOU A BOAT TO GO AND SEE!');
          c.note('The Saltmere lighthouse is dark. The smugglers in the sea caves have something that glows pink.');
        } },
        !f.nets && { id: 'nets', label: 'Help the fishermen haul in their nets', kw: /net|fish|haul|help/, do: c => {
          c.n(`${c.name} grabs a rope. "HEAVE!" The net is SO heavy...`, c.walk('nets'), E.anim(c.actor.id, 'tremble'));
          c.roll('might', 9, 'to haul in the heavy nets', 'nets');
        } },
        { id: 'pie', label: 'Buy a fish pie from the market (1 gold)', kw: /pie|eat|food/, do: c => {
          c.n(`The fish seller hands over a pie with little fish tails sticking out of the crust. ${c.name} eats it bravely. It's... actually delicious!`, c.walk('fish_market'), c.gold() ? c.pay(1) : null, c.mend(c.actor.id, 4));
        } },
        !f.seen_sm_grotto && f.lamp_lit && { id: 'boat', label: 'Borrow a rowboat to the sea caves', kw: /boat|row|cave|grotto/, do: c => {
          c.say('barnaby', 'booming', 'TAKE THE LITTLE BLUE ONE! AND MIND THE ROCKS!', E.anim('barnaby', 'wave'));
          c.go('sm_grotto', 'The party rows out past the sea stacks, into a great dark arch in the cliffs. The sound of waves echoes all around...');
        } },
        !f.seen_sm_grotto && !f.lamp_lit && { id: 'sneak', label: 'Sneak a rowboat out to the sea caves', kw: /sneak|boat|row|steal|borrow/, do: c => {
          c.n(`${c.name} creeps along the east pier toward a little rowboat...`, c.walk('rowboat'));
          c.roll('agility', 11, 'to slip the boat out without the harbour master noticing', 'sneak');
        } },
      ];
    },
    rolls: {
      nets(c) {
        c.f.nets = 1;
        if (c.win || c.part) {
          c.n('With one last HEAVE the net flops onto the dock, full of wriggling silver fish! The fishermen cheer.', E.fx('water', 'nets'), E.anim(c.actor.id, 'celebrate'));
          c.say('fisher', 'gruff', 'Strong arms! Take these - smoked fish, best in the realm. Big hairy creatures up north go wild for it, they say.', c.give('Smoked Fish'), c.earn(2), E.xp(2));
        } else c.n(`The net wins. ${c.name} gets dragged to the edge of the pier and has to let go before going SPLOSH. The fish swim away, laughing (probably).`, c.hurt(c.actor.id, 1), E.emote(c.actor.id, 'sweat'));
      },
      sneak(c) {
        if (c.win || c.part) c.go('sm_grotto', 'Nobody notices! The party rows quietly out past the sea stacks, toward a great dark arch in the cliffs...');
        else {
          c.say('barnaby', 'booming', 'OI! THAT\'S A BOAT! THAT\'S MY BOAT! PUT IT BACK!', E.emote('barnaby', 'anger'), E.move('barnaby', 'rowboat', true));
          c.n(c.fumble ? `${c.name} jumps in so fast the boat flips over. SPLASH! Now everyone is wet AND in trouble.` : 'Caught! You have to scrub the pier as an apology. It takes ages.', c.fumble ? E.fx('water', c.actor.id) : null, E.time('dusk'));
        }
      },
    },
  },

  // =================================================================== GULL'S REST LIGHTHOUSE
  sm_lighthouse: {
    mood: c => (c.f.lamp_lit ? 'calm' : 'sad'),
    safe: c => !!c.f.lamp_lit,
    restLabel: 'Sleep in Marigold\'s spare beds',
    enter(c, { first }) {
      const f = c.f;
      c.n(first ? 'Gull\'s Rest Lighthouse stands at the very edge of a windy cliff. Waves crash far below. At the top, the great lamp is cold and dark.' : f.lamp_lit ? 'The lighthouse beam sweeps out across the sea, round and round. It\'s a lovely sight.' : 'The lighthouse is still dark.',
        E.spawn('marigold', 'elder', 'Marigold the Keeper', 'bench'));
      if (first) c.say('marigold', 'old', 'Visitors? Out here? Oh, my. Come in, come in, mind the wind.', E.anim('marigold', 'wave'));
    },
    goal(c) { if (!c.f.lamp_lit) return 'Relight the great lamp of Gull\'s Rest Lighthouse.'; },
    choices(c) {
      const f = c.f;
      return [
        !f.marigold && { id: 'talk', label: 'Talk to the lighthouse keeper', kw: /keeper|marigold|talk/, do: c => {
          f.marigold = 1; f.finn_message = 1;
          c.say('marigold', 'old', 'The night the Lantern broke, a cold wind came and blew out my lamp. Then those smugglers took all my oil. I can\'t relight it without something to burn.', E.emote('marigold', 'sad'));
          c.say('marigold', 'old', 'And... my grandson Finn is one of them. He ran off to join them when the fishing stopped. If you see him, tell him... tell him his gran isn\'t cross. Tell him to come home.', E.emote(c.actor.id, 'sad'));
          c.note('Marigold\'s grandson Finn is with the smugglers. She wants him to come home.');
        } },
        !f.shed && { id: 'shed', label: 'Search the oil shed', kw: /shed|search|oil/, do: c => {
          f.shed = 1;
          c.n(`${c.name} pokes around the empty oil shed. Muddy boot prints. A broken barrel. And something glinting in the straw: a coin with a grinning skull on it.`, c.walk('oil_shed'), c.give('Smuggler\'s Token'));
          c.say('marigold', 'old', 'That\'s a smugglers\' token. Show one of those and they\'ll know you\'re a friend of the sea. Supposedly.');
        } },
        !f.lamp_lit && c.has('Lantern Oil') && { id: 'oil', label: 'Climb up and fill the great lamp with oil', kw: /oil|fill|lamp|light|climb/, do: c => {
          c.n(`${c.name} climbs the 200 spiral steps (everyone counts) and pours the oil into the great lamp. Now to light the wick...`, c.walk('lighthouse_door'), c.take('Lantern Oil'));
          c.roll('mind', 7, 'to light the great lamp', 'lamp');
        } },
        !f.lamp_lit && c.has('Sunstone Lamp') && { id: 'sunstone', label: 'Give the lighthouse your Sunstone Lamp', kw: /sunstone/, do: c => {
          c.kind();
          c.n(`${c.name} climbs to the top and sets the Sunstone inside the great lens. It flares up brighter than ever - a light that will never go out.`, c.walk('lighthouse_door'), c.take('Sunstone Lamp'), E.flash('#fff6c0'));
          this.light(c);
        } },
        !f.lamp_lit && { id: 'magic', label: 'Light the great lamp with magic fire', cls: ['mage', 'paladin'], do: c => {
          c.n(`${c.name} climbs to the top of the lighthouse and holds both hands up to the great dark lens...`, c.walk('lighthouse_door'), E.anim(c.actor.id, 'cast'));
          c.roll(['mind', 'spirit'], 9, 'to light the great lamp with magic', 'lamp');
        } },
        f.lamp_lit && !f.seen_sm_grotto && { id: 'row', label: 'Row the keeper\'s boat to the sea caves', kw: /boat|row|cave|grotto/, do: c => c.go('sm_grotto', 'Marigold waves from the jetty as the party rows out toward a great dark arch in the cliffs.') },
        !f.bench && { id: 'bench', label: 'Sit on the bench and watch the sea', kw: /bench|sit|watch|sea/, do: c => {
          f.bench = 1;
          c.n('Everyone squeezes onto the old bench. Gulls wheel overhead, the waves go hush... hush... and for a little while, nobody is worried about anything.', c.walk('bench'), c.refill('party', 2));
        } },
      ];
    },
    light(c) {
      c.f.lamp_lit = 1;
      c.n('The great lamp BLAZES! A beam of golden light swings out across the dark sea - and far away, one by one, the lights of little boats turn toward home.', E.flash('#fff6c0'), E.fx('holy', 'lighthouse_door'), E.sound('bell'), E.xp(5));
      c.say('marigold', 'old', 'Oh! Oh, my light! You did it! Take my rowboat at the jetty - it can reach the sea caves. Go and find my Finn.', E.emote('marigold', 'heart'));
      c.note('We relit Gull\'s Rest Lighthouse! The boats can come home.');
    },
    rolls: {
      lamp(c) {
        if (c.win || c.part) this.light(c);
        else c.n('A spark... a flicker... and then the wind howls in and blows it out. Try again!', E.fx('fizzle', 'lighthouse_door'), E.sound('wind'));
      },
    },
  },

  // =================================================================== SMUGGLER'S GROTTO
  sm_grotto: {
    mood: c => (c.f.grotto_peace ? 'cozy' : 'tense'),
    links: () => [{ to: 'hh_sewers', label: 'Take the dark tunnel to the Underhollow', text: 'The party follows the long dark tunnel all the way back under Hearthollow.' }],
    reach: c => (c.f.lamp_lit || c.f.tunnel_known || c.f.seen_sm_grotto ? true : "The Smuggler's Grotto is hidden in the sea caves. You'd need a boat... or another way in."),
    enter(c, { first }) {
      const f = c.f;
      f.tunnel_known = 1;
      c.n(first ? 'The Smuggler\'s Grotto! A huge sea cave glittering with heaps of treasure, a little pirate ship, and a glowing lagoon. And on a rock pedestal, something shines a soft, warm pink.' : 'The Smuggler\'s Grotto. Waves echo, treasure glitters.',
        E.spawn('meg', 'pirate', 'Captain Salty Meg', 'map_table'), E.spawn('bill', 'pirate', 'Barnacle Bill', 'chests'), E.spawn('finn', 'child', 'Finn', 'camp'),
        f.shard_kindness ? null : E.fx('sparkle', 'shard'));
      if (!f.grotto_peace) {
        c.say('meg', 'sly', 'Who goes there?! Landlubbers, in MY grotto? Bill - cutlasses!', E.emote('meg', '!'), E.anim('bill', 'attack'));
        c.n('Two smugglers point wobbly cutlasses at you. A boy hides behind a barrel.', E.emote('finn', 'sweat'));
      } else c.say('meg', 'sly', 'Ahoy, friends! Welcome back to the grotto.', E.anim('meg', 'wave'));
    },
    wake(c) {
      const f = c.f;
      f.grotto_peace = 1;
      c.n('Waves. Seagulls. Someone humming a sea shanty...', E.spawn('meg', 'pirate', 'Captain Salty Meg', 'camp'), E.spawn('bill', 'pirate', 'Barnacle Bill', 'chests'), E.spawn('finn', 'child', 'Finn', 'beach'), c.mend('party', 99));
      c.say('meg', 'sly', 'Ahoy, sleepyheads! We fished ye out of the sea in our nets. Ye were snoring louder than Bill.', E.emote('bill', 'laugh'));
      c.say('meg', 'sly', 'Don\'t look so worried. We\'re smugglers, not monsters. Have some fish soup.');
      c.note('We were knocked out - and the smugglers of Saltmere fished us out of the sea!');
    },
    goal(c) { if (!c.f.shard_kindness) return c.f.grotto_peace ? 'Show some kindness - the Shard of Kindness only lets a kind hand lift it.' : 'Deal with the smugglers.'; },
    choices(c) {
      const f = c.f;
      if (!f.grotto_peace) return [
        c.has('Smuggler\'s Token') && { id: 'token', label: 'Show the smuggler\'s token', kw: /token|coin|show/, do: c => {
          c.n(`${c.name} holds up the skull coin. The smugglers' eyes go wide.`, E.emote('meg', '!'));
          c.say('meg', 'sly', 'A friend of the sea! Well, why didn\'t ye say so? Put those cutlasses away, Bill.', E.anim('bill', 'bow'));
          this.peace(c);
        } },
        { id: 'talk', label: 'Talk to Captain Meg', kw: /talk|meg|captain|parley/, do: c => {
          c.me('We don\'t want to fight! We just want to talk. Please?');
          c.roll('charm', 9, 'to talk the smugglers into listening', 'talk');
        } },
        { id: 'fight', label: 'Fight the smugglers!', kw: /fight|attack/, do: c => this.fightCrew(c) },
        { id: 'sneak', label: 'Sneak over to the glowing pink shard', kw: /sneak|grab|shard/, do: c => {
          c.n(`${c.name} slips behind a heap of treasure and creeps toward the pedestal...`, c.walk('treasure'));
          c.roll('agility', 11, 'to sneak to the shard', 'sneak');
        } },
      ];
      return [
        f.finn_message && !f.finn_done && { id: 'finn', label: 'Give Finn his gran\'s message', kw: /finn|gran|message|boy/, do: c => {
          f.finn_done = 1; c.kind(); f.grotto_kind = 1;
          c.n(`${c.name} kneels down beside the boy.`, c.walk('finn'));
          c.me('Your gran says she isn\'t cross. She says please come home.');
          c.say('finn', 'young', 'She... she\'s not cross? I thought she\'d never forgive me for running away.', E.emote('finn', 'sad'));
          c.n('Finn bursts into tears - happy ones - and gives you the biggest hug.', E.fx('hearts', 'finn'), E.xp(3));
        } },
        f.lamp_lit && !f.told_lamp && { id: 'lamp', label: 'Tell the smugglers the lighthouse is lit again', kw: /lighthouse|lamp|light|tell/, do: c => {
          f.told_lamp = 1; f.grotto_kind = 1; c.kind();
          c.say('meg', 'sly', 'The light\'s back? Then the fish will come back! Then we can be FISHERMEN again! Proper honest ones!', E.anim('meg', 'celebrate'), E.anim('bill', 'celebrate'));
          c.say('bill', 'gruff', 'I never liked smuggling. Too much sneaking. My knees can\'t take it.', E.xp(3));
        } },
        !f.patched && { id: 'patch', label: 'Help patch the hole in the smugglers\' ship', kw: /patch|fix|ship|hole|help/, do: c => {
          c.n(`The Salty Dog has a hole in her side the size of a door. ${c.name} grabs a hammer and some planks.`, c.walk('sloop'));
          c.roll(['might', 'mind'], 9, 'to patch the hole in the ship', 'patch');
        } },
        c.gold() >= 3 && !f.shared && { id: 'share', label: 'Share some of your gold with the crew (3 gold)', kw: /share|gold|give/, do: c => {
          f.shared = 1; f.grotto_kind = 1; c.kind();
          c.n(`${c.name} shares three gold coins with the hungry crew.`, c.pay(3), E.emote('bill', 'heart'));
          c.say('bill', 'gruff', 'Nobody\'s ever given US treasure before. Usually it goes the other way!');
        } },
        !f.shard_kindness && !f.meg_shard && { id: 'ask', label: 'Ask Captain Meg about the pink shard', kw: /shard|pink|ask/, do: c => {
          f.meg_shard = 1;
          c.say('meg', 'sly', 'Fished it up in our nets the night the Lantern broke. Pretty thing. But nobody can lift it! Heavy as a mountain, it is. Bill tried. Bill pulled a muscle.', E.emote('bill', 'sweat'));
          c.say('meg', 'sly', 'Old sea legend says it only lifts for a kind hand.');
        } },
        !f.shard_kindness && { id: 'lift', label: 'Try to lift the Shard of Kindness', kw: /lift|take|shard|pick/, do: c => {
          c.n(`${c.name} wraps both hands around the glowing pink shard...`, c.walk('shard'));
          if (f.grotto_kind || (f.kindness || 0) >= 4) {
            c.n('...and it floats up into their hands as light as a feather! It\'s warm, like a cup of cocoa. The whole cave glows pink.', E.fx('hearts', 'shard'), E.flash('#ffc4dc'), ...c.shard('Kindness'), E.xp(10));
            c.say('meg', 'sly', 'Well, shiver me timbers. It LIKES you. Take it, friends - it never shone that bright for us.', E.emote('meg', 'heart'));
            f.meg_friend = 1;
            c.note('The Shard of Kindness floated into our hands in the Smuggler\'s Grotto!');
          } else {
            c.n('...it won\'t budge. Not even a tiny bit. It\'s as heavy as a mountain.', E.anim(c.actor.id, 'tremble'), E.emote(c.actor.id, 'sweat'));
            c.n('Maybe there\'s something kind you could do here first?');
          }
        } },
        f.shard_kindness && { id: 'sail', label: 'Sail back to the docks on the Salty Dog', kw: /sail|ship|dock|back/, do: c => {
          c.go('sm_docks', 'Captain Meg takes the wheel. "Hoist the sails, ye barnacles!" The Salty Dog sails out of the cave and into the sunshine.');
        } },
      ];
    },
    peace(c) {
      c.f.grotto_peace = 1;
      c.say('meg', 'sly', 'Truth is, we\'re not proper smugglers. We were fishermen, till the lighthouse went dark and the fish fled. A crew\'s got to eat.', E.emote('meg', 'sad'));
      c.note('The smugglers of Saltmere are really out-of-work fishermen.');
    },
    fightCrew(c) {
      c.fight({ id: 'crew', foes: [{ id: 'meg', name: 'Captain Meg', hp: 7, proper: true }, { id: 'bill', name: 'Barnacle Bill', hp: 5, proper: true }], target: 9, hit: [1, 2], verb: 'swipes a cutlass at', win: 'crewWon', talked: 'crewTalked', xp: 4,
        talk: { label: 'Put down your weapons and offer to help them', stat: 'charm', target: 9, reason: 'to stop the fight with kindness' } });
      c.say('meg', 'sly', 'Have at ye!', E.anim('meg', 'attack'));
    },
    rolls: {
      talk(c) {
        if (c.win || c.part) { c.say('meg', 'sly', 'Hmph. Ye\'ve got honest faces. Fine. Talk.', E.anim('meg', 'nod')); this.peace(c); }
        else { c.say('meg', 'sly', 'A likely story! Get \'em, Bill!', E.emote('meg', 'anger')); this.fightCrew(c); }
      },
      sneak(c) {
        if (c.win || c.part) {
          c.n(`${c.name} reaches the pedestal and grabs the shard... but it won't move! It's as heavy as a mountain, and suddenly it flashes bright pink!`, c.walk('shard'), E.flash('#ffc4dc'), E.emote('meg', '!'));
          c.say('meg', 'sly', 'Ha! Ye can\'t pinch it either? Join the club. Bill pulled a muscle trying. Ye might as well sit down and have some soup.', E.emote('meg', 'laugh'));
          this.peace(c);
        } else {
          c.n(`${c.name} slips on a gold coin and slides across the cave on ${c.his} bottom, right into Bill's legs.`, E.anim(c.actor.id, 'hurt'), E.emote('bill', '!'));
          this.fightCrew(c);
        }
      },
      patch(c) {
        c.f.patched = 1;
        if (c.win || c.part) {
          c.f.grotto_kind = 1; c.kind();
          c.n('Bang, bang, BANG! The patch holds. The Salty Dog floats proudly on the lagoon again.', E.sound('knock'), E.anim(c.actor.id, 'celebrate'), E.xp(2));
          c.say('bill', 'gruff', 'She\'s seaworthy! You\'re handy, you are.');
        } else c.n(`${c.name} hits ${c.his} own thumb with the hammer. YOWCH! But Bill finishes the patch, chuckling, and calls it a team effort.`, c.hurt(c.actor.id, 1), E.emote(c.actor.id, 'sweat'), (c.f.grotto_kind = 1, null));
      },
      crewWon(c) {
        c.f.grotto_peace = 1;
        c.n('The smugglers drop their cutlasses and sit down, panting.', E.anim('meg', 'revive'), E.anim('bill', 'revive'));
        c.say('meg', 'sly', 'Alright, alright! Ye win. But ye\'ll never lift that shard. It won\'t budge for anyone with a fighting heart. We\'re only smuggling \'cause the fish fled and the lighthouse went dark, ye know.', E.emote('meg', 'sad'));
      },
      crewTalked(c) {
        c.n('Swords clatter to the sand. Captain Meg stares at you, then laughs.', E.emote('meg', 'laugh'));
        this.peace(c);
      },
    },
  },
};
