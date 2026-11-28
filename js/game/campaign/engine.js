// Lanternfall - the Storybook campaign: a fully written adventure that needs no internet and no Claude.
// It plays exactly like the Claude Dungeon Master (same reply format, same stage directions), but every
// scene is hand-written: each place offers a handful of choices, choices lead to dice rolls, rolls branch
// on how well you did, and story flags remember what you did for the rest of the campaign.
//
// Story files (one per region) export scenes keyed by location id:
//   { mood, safe, reach(c) -> true | 'why not', enter(c, {first}), wake(c), goal(c), choices(c) -> [...], rolls: { key(c) } }
// A choice is { id, label, do(c), cls?: ['mage', ...], kw?: /regex/ }. Falsy entries are skipped.

import { LOCATIONS, REGION_BY_ID, ROADS, WILD_BY_REGION, placesOf } from '../../data/world.js';
import { CLASSES, pronounsOf } from '../rules.js';
import { E, R0, ev, any } from './kit.js';
import HEARTHOLLOW from './hearthollow.js';
import WHISPERPINE from './whisperpine.js';
import GOLDMEADOW from './goldmeadow.js';
import SALTMERE from './saltmere.js';
import SUNSCAR from './sunscar.js';
import FROSTFANG from './frostfang.js';
import BRIGHTSPIRE from './brightspire.js';
import GLOAMREACH from './gloamreach.js';

export const SCENES = { ...HEARTHOLLOW, ...WHISPERPINE, ...GOLDMEADOW, ...SALTMERE, ...SUNSCAR, ...FROSTFANG, ...BRIGHTSPIRE, ...GLOAMREACH };

// ---------------------------------------------------------------- on the road
/** Who jumps out at you on the road into each region. */
const ROAD_FOES = {
  hearthollow: { foes: [['bandit', 'Hedge Bandit', 5], ['bandit', 'Hedge Bandit', 5]], hit: [1, 2], verb: 'swings a cudgel at', jump: 'Two masked bandits leap out of the hedge! "Your gold or your goodies!"', talk: ['Offer to share your supper with them', 'charm', 9] },
  whisperpine: { foes: [['gloam_hound', 'Gloam Hound', 5], ['gloam_hound', 'Gloam Hound', 5]], hit: [1, 2], verb: 'snaps at', jump: 'Purple eyes glow between the pines. Two gloam hounds slink onto the trail, growling!', talk: ['Calm the hounds with a soft, gentle voice', 'spirit', 9] },
  goldmeadow: { foes: [['boar', 'Grumpy Boar', 8]], hit: [2, 3], verb: 'charges into', jump: 'The haystack EXPLODES! A huge, grumpy boar with Gloam-purple tusks comes charging out!', talk: ['Roll it some apples and back away slowly', 'charm', 9] },
  saltmere: { foes: [['crab', 'Snappy Crab', 4], ['crab', 'Snappy Crab', 4], ['crab', 'Snappy Crab', 4]], hit: [1, 2], verb: 'pinches', jump: 'Click-click-CLACK! Three big crabs scuttle up out of the sand, claws snapping!', talk: ['Shoo them back to the sea with a song', 'charm', 9] },
  sunscar: { foes: [['goblin', 'Sand Goblin', 5], ['goblin', 'Sand Goblin', 5]], hit: [1, 2], verb: 'jabs a spear at', jump: 'Two sand goblins burst out of a dune, spears waving! "SHINIES! Give us the shinies!"', talk: ['Offer them a drink of water', 'charm', 9] },
  frostfang: { foes: [['wolf', 'Snow Wolf', 6], ['wolf', 'Snow Wolf', 6]], hit: [1, 3], verb: 'bites', jump: 'A howl! Two hungry snow wolves pad out from behind the boulders, teeth bared.', talk: ['Toss them some food and stand very tall', 'spirit', 9] },
  brightspire: { foes: [['shade', 'Gloam Shade', 5], ['shade', 'Gloam Shade', 5]], hit: [1, 2], verb: 'chills', jump: 'The lamp posts flicker out. Two Gloam shades peel off the shadows and drift toward you!', talk: ['Shine a light and speak kindly to them', 'spirit', 11] },
  gloamreach: { foes: [['moth_knight', 'Moth Knight', 7], ['moth_knight', 'Moth Knight', 7]], hit: [2, 3], verb: 'slashes a dusty wing at', jump: 'Dusty wings beat overhead. Two moth knights land on the road, swords raised!', talk: ['Remind them of the light they used to love', 'charm', 11] },
};
const AMBUSH_CHANCE = 0.5;

/** A scene for a region's "on the road" stretch: maybe an ambush, a search, then on to where you were going. */
function roadScene(region) {
  const id = WILD_BY_REGION[region];
  const R = ROAD_FOES[region];
  const dest = c => (c.f._dest && LOCATIONS[c.f._dest] ? LOCATIONS[c.f._dest] : null);
  const clear = c => { const b = c.f._roadFoes || []; delete c.f._roadFoes; return b.map(x => E.despawn(x, 'smoke')); };
  const onward = c => {
    const to = dest(c);
    if (!to) return c.n('The road stretches away in both directions. Where to next? (Pick "Go somewhere else...")');
    delete c.f._dest;
    c.go(to.id, `The party dusts itself off and carries on down the road to ${to.name}.`);
  };
  return {
    mood: c => (c.f._battle ? 'battle' : 'calm'),
    enter(c) {
      const L = LOCATIONS[id], to = dest(c);
      c.n(`${L.name}. ${to ? `You are on your way to ${to.name}.` : 'Open country, between one place and the next.'}`);
      if (!c.f._ambush) return c.n(any(['The road is quiet... for now.', 'Birds sing. The wind blows. Nothing jumps out at you. This time.', 'A peaceful stretch of road. Your feet are getting sore, though.']));
      delete c.f._ambush;
      const foes = R.foes.map(([kind, name, hp], i) => ({ id: `road_${i + 1}`, kind, name, hp, at: i ? 'landmark' : 'road_out' }));
      c.f._roadFoes = foes.map(x => x.id);
      c.n(R.jump, E.shake(2), E.sound('growl'), ...c.up().map(h => E.emote(h.id, '!')));
      c.fight({ id: 'road', foes, target: 9, hit: R.hit, verb: R.verb, win: 'won', talked: 'talked', fled: 'fled', xp: 5,
        talk: { label: R.talk[0], stat: R.talk[1], target: R.talk[2], reason: 'to end the fight without hurting anyone' } });
      c.n('Fight, talk, protect each other, or run - and watch your HP!');
    },
    goal(c) { const to = dest(c); return c.f._battle ? 'Survive the ambush on the road!' : to ? `Carry on to ${to.name}` : 'Choose where to go next'; },
    choices(c) {
      const f = c.f, to = dest(c);
      return [
        to && { id: 'on', label: `Keep going to ${to.name}`, kw: /keep|go|on|continue|walk/, do: onward },
        !f['searched_' + id] && { id: 'search', label: 'Search along the roadside', kw: /search|look|find/, do: c => {
          f['searched_' + id] = 1;
          c.n(`${c.name} pokes about in the grass and stones by the road...`, c.walk('side_a'));
          c.roll('mind', 9, 'to find anything useful by the road', 'search');
        } },
      ];
    },
    look(c) { const L = LOCATIONS[id]; c.n(`${L.name}. ${L.blurb}`); },
    rolls: {
      won(c) {
        c.n('The last of them gives up and scrambles away. Phew! The road is clear.', ...clear(c), ...c.up().map(h => E.anim(h.id, 'celebrate')), c.earn(3));
        if (Math.random() < 0.4) c.n('One of them dropped something in a hurry: a little red bottle!', c.give('Healing Potion'));
      },
      talked(c) { c.n('They look at each other... and back away, grumbling but peaceful. Nobody else needs to get hurt today.', ...clear(c)); },
      fled(c) {
        c.add(...clear(c));
        const to = dest(c);
        if (to) { delete c.f._dest; c.go(to.id, `The party runs and runs, all the way to ${to.name}!`); return; }
        c.n('The party runs until the danger is far behind.');
      },
      search(c) {
        if (c.win) c.n(c.crit ? 'Under a flat stone: a tiny bundle with TWO healing potions in it!' : 'Tucked in a hollow: a little red healing potion!', c.give('Healing Potion'), c.crit ? c.give('Healing Potion') : null, E.emote(c.actor.id, 'star'));
        else if (c.part) c.n('Just a few dropped coins. Better than nothing!', c.earn(2));
        else c.n(`OW! ${c.name} grabs a handful of stinging nettles.`, c.hurt(c.actor.id, 1), E.emote(c.actor.id, 'sweat'));
      },
    },
  };
}
for (const r of Object.keys(ROAD_FOES)) if (WILD_BY_REGION[r]) SCENES[WILD_BY_REGION[r]] = roadScene(r);

/** Where you arrive when you take the road into a region. */
const ENTRY = { hearthollow: 'hh_square', whisperpine: 'wp_glade', goldmeadow: 'gm_crossroads', saltmere: 'sm_docks', sunscar: 'ss_bazaar', frostfang: 'ff_pass', brightspire: 'bs_courtyard', gloamreach: 'gr_wastes' };
/** Where a knocked-out party wakes up, by the region they fell in (rotates on repeat defeats). */
const WAKE = {
  hearthollow: ['hh_chapel', 'wp_cottage'], whisperpine: ['wp_cottage', 'hh_chapel'], goldmeadow: ['hh_chapel', 'wp_cottage'],
  saltmere: ['sm_grotto', 'hh_chapel'], sunscar: ['bs_dungeon', 'hh_chapel'], frostfang: ['ff_hold', 'wp_cottage'],
  brightspire: ['bs_dungeon', 'ff_hold'], gloamreach: ['hh_chapel', 'wp_cottage'],
};
const REGION_INTRO = {
  hearthollow: 'Hearthollow: crooked thatched roofs, paper lanterns and the smell of baking bread. Home.',
  whisperpine: 'Whisperpine Wilds. The pines here are older than any kingdom, and they whisper to each other when they think nobody is listening.',
  goldmeadow: 'Goldmeadow Vale. Golden hills roll away in every direction, dotted with windmills, haystacks and very curious sheep.',
  saltmere: 'Saltmere Port. Gulls scream, ropes creak, and the whole town smells of salt, tar and fried fish.',
  sunscar: 'The Sunscar Expanse. The sun is enormous here, the sand glitters like gold dust, and the air shimmers with heat.',
  frostfang: 'Frostfang Peaks. Snow squeaks under your boots and every breath puffs out like dragon smoke.',
  brightspire: 'Brightspire, the royal city. Silver towers, fluttering banners... but the great lantern at the top of the castle has gone dark.',
  gloamreach: 'The Gloamreach. All the colour drains out of the world. No birds. No wind. Only the soft purple hush of the Gloam.',
};
const HERO_VOICE = { human: 'cheerful', elf: 'young', orc: 'gruff', dwarf: 'gruff', banshee: 'whisper' };
const ATTACK = {   // [what they do, effect, ranged?]
  knight:  { basic: ['swings their sword', 'slash'], big: ['uses Mighty Swing', 'impact'] },
  mage:    { basic: ['flings a sparkling magic missile', 'sparkle', true], big: ['hurls a Firebolt', 'fire', true] },
  healer:  { basic: ['bonks with their staff', 'impact'], big: ['shines a dazzling Calming Light', 'holy', true] },
  witch:   { basic: ['zaps with a wicked little Hex', 'shadow', true], big: ['throws a fizzing potion bomb', 'brew', true] },
  paladin: { basic: ['strikes with their blade', 'slash'], big: ['brings down a Holy Strike', 'holy'] },
  rogue:   { basic: ['darts in with a quick dagger', 'slash'], big: ['leaps out of a puff of smoke', 'smoke'] },
  archer:  { basic: ['looses an arrow', 'arrow', true], big: ['fires a Trick Shot', 'arrow', true] },
};
/** Extra damage on every enemy hit, and on every bump and tumble outside fights: the adventure should sting. */
const FOE_BONUS = 1, MISHAP_BONUS = 1;
const MISS_LINES = ['snaps and snarls, but holds back', 'circles warily, looking for an opening', 'swipes - and misses by a whisker', 'hesitates, unsure what to do'];
const TIMES = ['dawn', 'day', 'dusk', 'night'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lc = s => String(s || '').toLowerCase();

// =============================================================== one turn's worth of story
export class Ctx {
  constructor(dm, state, kind, text) {
    this.dm = dm; this.s = state; this.f = state.flags; this.turnKind = kind; this.text = String(text || '');
    this.loc = state.location;
    this.beats = []; this.goalText = ''; this.journal = ''; this.mood = ''; this.rollReq = null; this.traveling = false;
    this.pend = { items: [], lost: [], gold: 0 };
    this.hp = new Map(state.heroes.map(h => [h.id, h.down ? 0 : h.hp]));
    this.en = new Map(state.heroes.map(h => [h.id, h.energy]));
    const cur = state.heroes[state.current] || state.heroes[0];
    this.actor = this.isUp(cur) ? cur : (this.up()[0] || cur);
  }
  // ---- who's who
  get hero() { return this.actor; }
  get name() { return this.actor.name; }
  /** he/she, him/her, his/her, himself/herself for the acting hero. */
  get he() { return pronounsOf(this.actor).he; }
  get him() { return pronounsOf(this.actor).him; }
  get his() { return pronounsOf(this.actor).his; }
  get self() { return pronounsOf(this.actor).self; }
  get heroes() { return this.s.heroes; }
  get scene() { return SCENES[this.loc]; }
  isUp(h) { return (this.hp.get(h.id) ?? 1) > 0; }
  up() { return this.s.heroes.filter(h => this.isUp(h)); }
  downed() { return this.s.heroes.filter(h => !this.isUp(h)); }
  hurtOnes() { return this.s.heroes.filter(h => this.hp.get(h.id) < h.maxHp); }
  /** Another standing hero (for banter), or null when playing solo. */
  other() { return this.up().find(h => h !== this.actor) || null; }
  ofClass(...cls) { return this.up().find(h => cls.includes(h.cls)) || null; }
  partyNames() { const n = this.s.heroes.map(h => h.name); return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n.at(-1); }
  solo() { return this.s.heroes.length === 1; }
  // ---- story beats
  n(text, ...events) { this.beats.push({ speaker: 'narrator', voice: 'narrator', text, events: events.flat().filter(Boolean) }); return this; }
  say(who, voice, text, ...events) { this.beats.push({ speaker: who, voice, text, events: events.flat().filter(Boolean) }); return this; }
  /** The acting hero speaks. */
  me(text, ...events) { return this.say(this.actor.id, HERO_VOICE[this.actor.race] || 'cheerful', text, ...events); }
  heroSay(h, text, ...events) { return this.say(h.id, HERO_VOICE[h.race] || 'cheerful', text, ...events); }
  /** Add stage directions to the last beat. */
  add(...events) { const b = this.beats.at(-1); if (b) b.events.push(...events.flat().filter(Boolean)); else this.n('...', ...events); return this; }
  goal(text) { this.goalText = text; return this; }
  note(text) { this.journal = text; return this; }
  // ---- things that change the heroes (return events, and remember them for this turn's choices)
  has(item) {
    const it = lc(item);
    if (this.pend.items.some(x => lc(x) === it)) return true;
    const owned = this.s.heroes.filter(h => h.items.some(x => lc(x) === it)).length;
    return owned > this.pend.lost.filter(x => lc(x) === it).length;
  }
  give(item, who = this.actor.id) { this.pend.items.push(item); return ev('item_add', { who, text: item }); }
  take(item) {
    this.pend.lost.push(item);
    const owner = this.s.heroes.find(h => h.items.some(x => lc(x) === lc(item))) || this.actor;
    return ev('item_remove', { who: owner.id, text: item });
  }
  gold() { return this.s.heroes.reduce((t, h) => t + (h.gold || 0), 0) + this.pend.gold; }
  pay(n) { this.pend.gold -= n; return ev('gold', { who: this.actor.id, amount: -n }); }
  earn(n, who = 'party') { this.pend.gold += n; return ev('gold', { who, amount: n }); }
  hurt(who, n) {
    if (!this.f._battle && n > 0) n += MISHAP_BONUS;     // traps, falls and fumbles hurt a bit more (fights add their own bonus)
    const list = who === 'party' ? this.up() : this.s.heroes.filter(h => h.id === who);
    for (const h of list) this.hp.set(h.id, Math.max(0, this.hp.get(h.id) - n));
    return ev('damage', { who, amount: n });
  }
  mend(who, n) {
    const list = who === 'party' ? this.s.heroes : this.s.heroes.filter(h => h.id === who);
    const wasDown = list.some(h => !this.isUp(h));
    for (const h of list) this.hp.set(h.id, Math.min(h.maxHp, this.hp.get(h.id) + n));
    return ev(wasDown ? 'revive' : 'heal', { who, amount: n });
  }
  energyOf(h) { return this.en.get(h.id); }
  spend(h, n) { this.en.set(h.id, Math.max(0, this.en.get(h.id) - n)); return ev('energy', { who: h.id, amount: -n }); }
  refill(who, n) {
    for (const h of who === 'party' ? this.s.heroes : this.s.heroes.filter(x => x.id === who)) this.en.set(h.id, Math.min(h.maxEnergy, this.en.get(h.id) + n));
    return ev('energy', { who, amount: n });
  }
  shard(name) { this.f['shard_' + name.toLowerCase()] = 1; return [ev('shard', { kind: name }), E.fanfare()]; }
  shards() { return ['courage', 'wisdom', 'kindness', 'hope'].filter(k => this.f['shard_' + k]).length; }
  /** Count a kind deed - kindness changes how the finale can go. */
  kind(n = 1) { this.f.kindness = (this.f.kindness || 0) + n; }
  /** Move the acting hero (or anyone) to a place on the stage. */
  walk(at, who = this.actor.id, run = false) { return E.move(who, at, run); }
  // ---- dice
  /** Ask the acting hero to roll. stat may be a list - the hero uses their best. key names a handler in the scene's rolls. */
  roll(stat, target, reason, key, data = null) {
    const h = this.actor;
    const st = Array.isArray(stat) ? stat.reduce((a, b) => ((h.stats[b] ?? 0) > (h.stats[a] ?? 0) ? b : a)) : stat;
    target = [13, 11, 9, 7].find(t => t <= target) || 7;      // snap to Easy 7 · Normal 9 · Hard 11 · Legendary 13
    this.rollReq = { needed: true, player: h.id, stat: st, target, reason, power: '' };
    this.f._roll = { loc: this.loc, key, data, actor: h.id };
    return this;
  }
  // ---- travel & fights
  go(loc, text) { return this.dm.go(this, loc, text); }
  fight(def) { return this.dm.fight(this, def); }
}

// =============================================================== the storyteller
export class ScriptedDM {
  constructor() { this.scripted = true; }

  async turn(state, stageInfo, kind, text, { onBeat = () => {} } = {}) {
    const reply = this.step(state, kind, text);
    for (let i = 0; i < reply.beats.length; i++) { await sleep(60); onBeat(reply.beats[i], i); }
    return reply;
  }

  /** One whole turn, instantly (the tests use this directly). */
  step(state, kind, text) {
    const c = new Ctx(this, state, kind, text);
    try { this.run(c); } catch (e) {
      console.error('storybook error', e);
      this.lastError = e;
      c.n('Hmm, two pages of the storybook got stuck together for a moment. Let\'s try something else!');
    }
    return this.wrap(c);
  }

  run(c) {
    const t = c.text;
    if (c.turnKind === 'system') {
      if (/START OF THE CAMPAIGN/i.test(t)) return this.arrive(c, 'hh_tavern', true);
      if (/PARTY DEFEATED/i.test(t)) return this.defeat(c);
      const m = t.match(/has arrived at .*?\[(\w+)\]/);
      if (m) return this.arrive(c, m[1]);
      return c.n('The story continues...');
    }
    if (c.turnKind === 'roll') return this.rolled(c);
    const tm = t.match(/^We set off to travel to (.+?)\.?$/i);
    if (tm) return this.mapTravel(c, tm[1]);
    const ch = this.match(c, t);
    if (ch) return this.choose(c, ch);
    if (/^(look|look around|where are we|describe)/i.test(t)) return this.look(c);
    c.n(`${c.name} thinks about that... but this storybook doesn't have a page for it. Pick one of the choices below - or type something close to one of them!`, E.emote(c.actor.id, '?'));
  }

  // ---------------------------------------------------------------- choices
  choicesFor(c) {
    const f = c.f;
    if (f._battle) return this.battleChoices(c);
    if (f._menu === 'travel') return this.travelChoices(c);
    const sc = c.scene;
    const list = [];
    for (const ch of (sc?.choices?.(c) || []).filter(Boolean)) {
      if (ch.cls) {
        const who = c.s.heroes.find(x => ch.cls.includes(x.cls) && c.isUp(x));
        if (!who) continue;
        list.push({ ...ch, label: `${ch.label} (${who.name})`, actorId: who.id });
      } else list.push(ch);
    }
    if (c.downed().length) list.push({ id: '_help', label: 'Help a knocked-out friend back up', do: c => this.helpUp(c) });
    const safe = typeof sc?.safe === 'function' ? sc.safe(c) : sc?.safe;
    if (safe && (c.hurtOnes().length || c.s.heroes.some(h => c.energyOf(h) < h.maxEnergy))) list.push({ id: '_rest', label: sc.restLabel || 'Rest here and get your strength back', do: c => { this.rest(c); c.add(E.unstatus('party', 'Tired')); } });
    if (!f._sub && !sc?.noLeave?.(c)) list.push({ id: '_go', label: 'Go somewhere else...', do: c => { c.f._menu = 'travel'; c.n('Where to next? Pick a path - or open the Map (M) to see the whole realm.'); } });
    return list;
  }

  match(c, text) {
    const list = this.choicesFor(c);
    const t = lc(text).trim();
    let ch = list.find(x => lc(x.label) === t);
    if (!ch && /^[1-9]$/.test(t)) ch = list[+t - 1];
    if (ch) return ch;
    const STOP = new Set(['the', 'and', 'with', 'for', 'you', 'your', 'our', 'into', 'from', 'about', 'that', 'this', 'some', 'them', 'his', 'her', 'its', 'try', 'use', 'ask', 'here', 'back', 'want', 'lets', 'let', 'going', 'very']);
    const words = s => (lc(s).match(/[a-z']{3,}/g) || []).filter(w => !STOP.has(w));
    const said = words(t);
    let best = null, bestScore = 0;
    for (const x of list) {
      let score = x.kw && x.kw.test(t) ? 3 : 0;
      const lw = words(x.label);
      for (const w of said) if (lw.some(l => l === w || (w.length >= 4 && l.length >= 4 && (l.startsWith(w.slice(0, 4)) || w.startsWith(l.slice(0, 4)))))) score++;
      if (score > bestScore) { best = x; bestScore = score; }
    }
    return bestScore >= 1 ? best : null;
  }

  choose(c, ch) {
    if (ch.actorId) c.actor = c.s.heroes.find(h => h.id === ch.actorId) || c.actor;
    else if (!c.isUp(c.actor) && c.up().length && ch.id !== '_help') c.actor = c.up()[0];
    ch.do(c);
  }

  // ---------------------------------------------------------------- the end of every turn
  wrap(c) {
    const s = c.s, f = c.f, sc = c.scene;
    const reply = { beats: c.beats, roll: c.rollReq || { ...R0 }, next_player: c.actor.id, suggestions: [], objective: '', journal: c.journal, mode: f._battle ? 'battle' : 'explore', mood: 'calm' };
    if (!c.beats.length) c.n('...');
    if (!c.rollReq && !c.traveling) {
      reply.suggestions = this.choicesFor(c).map(x => x.label);
      const up = c.up();
      if (up.length) { const i = up.indexOf(c.actor); reply.next_player = up[(i + 1) % up.length].id; }
    }
    if (!c.rollReq && !c.traveling) delete f._roll;
    const mood = typeof sc?.mood === 'function' ? sc.mood(c) : sc?.mood;
    reply.mood = f._battle ? 'battle' : (c.mood || mood || 'calm');
    reply.objective = c.goalText || sc?.goal?.(c) || this.mainGoal(c);
    return reply;
  }

  mainGoal(c) {
    const f = c.f, n = c.shards();
    if (f.ending) return 'The Dawnlantern burns again! Wander the realm and visit your friends.';
    if (n === 4) return f.queen_blessing ? 'Carry the four Ember Shards to the Obsidian Spire in the Gloamreach!' : 'You have all four shards! Visit Queen Amberlyn in Brightspire before the final journey.';
    const known = [['courage', 'Courage: Whisperpine Wilds'], ['wisdom', 'Wisdom: the Sunscar desert'], ['kindness', 'Kindness: Saltmere Port'], ['hope', 'Hope: Frostfang Peaks']]
      .filter(([k]) => !f['shard_' + k] && f['hint_' + k]).map(x => x[1]);
    const unknown = 4 - n - known.length;
    return `Find the Ember Shards (${n}/4)` + (known.length ? ' - ' + known.join(' · ') : '') + (unknown > 0 ? (known.length ? ' · ' : ' - ') + 'ask around for the rest' : '');
  }

  // ---------------------------------------------------------------- places
  reach(c, loc) { const sc = SCENES[loc]; return sc?.reach ? sc.reach(c) : true; }

  /**
   * A long trip into another region. Half the time the party gets ambushed on that region's road
   * first (and the road scene sends them on afterwards); otherwise they arrive straight away.
   */
  journey(c, loc, text) {
    const L = LOCATIONS[loc], wild = L && WILD_BY_REGION[L.region];
    if (!wild || L.wild || LOCATIONS[c.loc]?.region === L.region || Math.random() >= AMBUSH_CHANCE) return this.go(c, loc, text);
    c.f._dest = loc; c.f._ambush = 1;
    return this.go(c, wild, `${text} But the road is long, and not everything on it is friendly...`);
  }

  go(c, loc, text) {
    const L = LOCATIONS[loc];
    if (!L) return c;
    if (LOCATIONS[c.loc]?.region !== L.region) c.f._advance = 1;
    c.f._prev = c.loc;
    if (!L.wild) delete c.f._dest;                       // only the road scenes care where you were headed
    delete c.f._menu; delete c.f._sub;
    c.n(text || `The party sets off for ${L.name}.`, ev('travel', { at: loc }));
    c.traveling = true;
    return c;
  }

  arrive(c, loc, start = false) {
    const f = c.f;
    c.loc = loc;
    delete f._menu; delete f._sub; delete f._battle; delete f._roll;
    const L = LOCATIONS[loc], sc = SCENES[loc];
    const first = !f['seen_' + loc];
    f['seen_' + loc] = 1;
    if (f._advance) {   // a day's journey on the road
      delete f._advance;
      const t = TIMES[(TIMES.indexOf(c.s.time) + 1) % 4];
      c.n(REGION_INTRO[L.region] && !f['region_' + L.region] ? REGION_INTRO[L.region] : `After a long walk, the party reaches ${L.name}.`, E.time(t));
    } else if (!start && !f['region_' + L.region] && REGION_INTRO[L.region]) c.n(REGION_INTRO[L.region]);
    f['region_' + L.region] = 1;
    if (f._wake) {
      delete f._wake;
      if (sc?.wake) return sc.wake(c);
      c.n('Slowly, everyone opens their eyes. Sore, a bit dizzy... but safe.', c.mend('party', 5));
    }
    sc?.enter?.(c, { first, start });
    if (!sc) c.n(`${L.name}. ${L.blurb}`);
  }

  look(c) {
    const sc = c.scene, L = LOCATIONS[c.loc];
    if (sc?.look) return sc.look(c);
    c.n(`${L.name}. ${L.blurb}`);
  }

  mapTravel(c, name) {
    const loc = Object.values(LOCATIONS).find(L => lc(L.name) === lc(name) || lc(L.name).includes(lc(name)));
    if (!loc) return c.n('The party looks at the map... but can\'t find that place.');
    if (loc.id === c.loc) return c.n('You\'re already here!');
    if (c.f._battle) return c.n('Not now - there\'s a fight going on! (Choose "Run away!" to escape first.)');
    const r = this.reach(c, loc.id);
    if (r !== true) return c.n(r);
    const far = LOCATIONS[c.loc].region !== loc.region;
    (far ? this.journey.bind(this) : this.go.bind(this))(c, loc.id, far ? `The party packs up and sets off on the long road to ${loc.name}.` : `The party heads over to ${loc.name}.`);
  }

  travelChoices(c) {
    const here = LOCATIONS[c.loc], region = here.region;
    const list = [];
    for (const L of placesOf(region)) {
      if (L.id === c.loc || this.reach(c, L.id) !== true) continue;
      list.push({ id: 't_' + L.id, label: `Walk to ${L.name}`, do: c => this.go(c, L.id, `The party walks over to ${L.name}.`) });
    }
    for (const x of c.scene?.links?.(c) || []) list.push({ id: 't_' + x.to, label: x.label, do: c => this.go(c, x.to, x.text) });
    for (const [a, b] of ROADS) {
      const other = a === region ? b : b === region ? a : null;
      if (!other) continue;
      const to = ENTRY[other], r = this.reach(c, to), R = REGION_BY_ID[other];
      list.push({ id: 't_' + to, label: `Take the road to ${R.name}`, do: c => (r === true ? this.journey(c, to, `The party sets off down the long road to ${R.name}.`) : c.n(r)) });
    }
    list.push({ id: 't_stay', label: 'Stay here', do: c => { delete c.f._menu; c.n('On second thought, there\'s more to do here.'); c.scene?.look?.(c); } });
    return list;
  }

  // ---------------------------------------------------------------- resting & helping
  helpUp(c) {
    const h = c.downed()[0];
    if (!h) return c.n('Everyone is already on their feet.');
    const helper = c.up()[0] || c.actor;
    c.actor = helper;
    c.n(`${helper.name} kneels beside ${h.name}, gives ${pronounsOf(h).him} a gentle shake and a sip of water. ${h.name} blinks, groans, and sits up!`, c.walk(h.id, helper.id), c.mend(h.id, 3));
    if (c.f._battle) this.foeTurn(c, 0.5);
  }

  rest(c) {
    const sc = c.scene;
    if (sc?.rest) return sc.rest(c);
    for (const h of c.s.heroes) { h.luckUsed = false; h.unstoppableUsed = false; }
    c.n('The party sits down, eats a little, and rests until everyone feels much better.', c.mend('party', 30), c.refill('party', 30), E.unstatus('party', 'Tired'));
  }

  // ---------------------------------------------------------------- rolls
  rolled(c) {
    const r = c.f._roll;
    delete c.f._roll;
    const o = (c.text.match(/outcome[:= ]+([a-z_]+)/i) || [])[1] || 'failure';
    c.o = o; c.crit = o === 'critical_success'; c.fumble = o === 'critical_failure';
    c.win = o === 'success' || c.crit; c.part = o === 'partial_success'; c.lose = o === 'failure' || c.fumble;
    if (!r) return c.n('The dice clatter across the table... (the storybook lost its place - pick a choice to carry on).');
    c.actor = c.s.heroes.find(h => h.id === r.actor) || c.actor;
    c.data = r.data;
    if (r.key.startsWith('_b:')) return this.battleRoll(c, r.key.slice(3));
    if (!this.callScene(c, r.loc, r.key)) c.n('The dice settle... (missing story page: ' + r.key + ')');
  }

  /** Run a scene's roll handler (with the scene as `this`). Returns false if there is none. */
  callScene(c, loc, key) {
    const sc = SCENES[loc], fn = key && sc?.rolls?.[key];
    if (!fn) return false;
    fn.call(sc, c);
    return true;
  }

  // ---------------------------------------------------------------- defeat
  defeat(c) {
    const region = LOCATIONS[c.loc]?.region || 'hearthollow';
    const opts = WAKE[region];
    let to = opts[Math.max(0, (c.s.defeats || 1) - 1) % opts.length];
    if (to === c.loc) to = opts.find(x => x !== c.loc) || 'hh_chapel';
    delete c.f._battle; delete c.f._sub; delete c.f._menu;
    c.f._wake = 1;
    c.f.defeats = (c.f.defeats || 0) + 1;
    c.n('Everything goes soft and fuzzy... the last thing anyone hears is the sound of their own heartbeat, slow and steady.', E.sound('heartbeat'));
    const lost = Math.min(c.gold(), Math.max(2, Math.floor(c.gold() / 2)));      // being beaten costs something
    if (lost > 0) c.add(c.pay(lost));
    c.add(E.status('party', 'Tired'));
    this.go(c, to, 'Darkness... and then, after a long while, a little light.');
  }

  // ================================================================ battles
  /**
   * Start a fight. def = { id, foes: [{ id, kind, name, hp, at, proper? }], target, hit: [lo, hi], verb,
   *   talk: { label, stat, target, reason }, flee: true, win: 'rollKey', talked: 'rollKey', fled: 'rollKey', xp }
   */
  fight(c, def) {
    const foes = def.foes.map(x => ({ id: x.id, name: x.name, hp: x.hp, proper: !!x.proper }));
    c.f._battle = {
      id: def.id, loc: c.loc, foes, target: def.target || 9, hit: def.hit || [1, 2], verb: def.verb || 'attacks',
      talk: def.talk || null, flee: def.flee !== false, win: def.win || '', talked: def.talked || '', fled: def.fled || '', xp: def.xp ?? 4, guard: null,
    };
    for (const x of def.foes) {
      if (x.at) c.add(E.spawn(x.id, x.kind, x.name, x.at, x.hp));
      else c.add(ev('npc_update', { who: x.id, text: x.name, amount: x.hp }));
    }
    c.mood = 'battle';
    return c;
  }

  battleChoices(c) {
    const b = c.f._battle, list = [];
    list.push({ id: 'b_attack', label: 'Attack!', kw: /attack|hit|fight|strike|swing|shoot|stab|bonk|zap/, do: c => this.attack(c, false) });
    if (c.up().some(h => c.energyOf(h) >= 2)) list.push({ id: 'b_power', label: 'Use a special power (2 energy)', kw: /power|spell|magic|special|fireball|firebolt/, do: c => this.attack(c, true) });
    if (c.hurtOnes().some(h => c.isUp(h)) && this.healer(c)) list.push({ id: 'b_heal', label: 'Heal someone who is hurt', kw: /heal|potion|mend|cure/, do: c => this.heal(c) });
    if (c.downed().length) list.push({ id: '_help', label: 'Help a knocked-out friend back up', do: c => this.helpUp(c) });
    list.push({ id: 'b_guard', label: 'Protect the party', kw: /protect|defend|shield|guard|block/, do: c => this.guard(c) });
    if (b.talk) list.push({ id: 'b_talk', label: b.talk.label, kw: /talk|calm|friend|stop|peace|please|sorry|pet|feed|sing/, do: c => this.talk(c) });
    if (b.flee) list.push({ id: 'b_flee', label: 'Run away!', kw: /run|flee|escape|retreat/, do: c => { c.n(`${c.name} shouts "RUN!"`, E.emote(c.actor.id, 'sweat')); c.roll('agility', 9, 'to get the whole party away safely', '_b:flee'); } });
    return list;
  }
  foeName(x, cap = false) { return x.proper ? x.name : (cap ? 'The ' : 'the ') + x.name; }
  liveFoes(c) { return c.f._battle?.foes.filter(x => x.hp > 0) || []; }

  attack(c, big) {
    const h = c.actor, A = ATTACK[h.cls] || ATTACK.knight;
    const foe = this.liveFoes(c)[0];
    if (!foe) return this.victory(c);
    if (big && c.energyOf(h) < 2) { c.n(`${h.name} is too tired for a special power - a normal attack will have to do!`, E.emote(h.id, 'sweat')); big = false; }
    const [what0, , ranged] = big ? A.big : A.basic;
    const what = what0.replace(/\btheir\b/g, pronounsOf(h).his);
    c.n(`${h.name} ${what} at ${this.foeName(foe)}!`, ranged ? E.face(h.id, foe.id) : c.walk(foe.id, h.id, true), big ? c.spend(h, 2) : null, E.anim(h.id, big ? 'cast' : 'attack', foe.id));
    c.roll(CLASSES[h.cls].primary, c.f._battle.target, `to hit ${this.foeName(foe)}`, '_b:attack', { foe: foe.id, big });
  }

  healer(c) {
    const h = c.up().find(x => ['healer', 'paladin', 'witch'].includes(x.cls) && c.energyOf(x) >= 1);
    if (h) return { hero: h };
    if (c.has('Healing Potion')) return { potion: true };
    return null;
  }
  heal(c) {
    const how = this.healer(c);
    const who = c.hurtOnes().filter(h => c.isUp(h)).sort((a, b) => c.hp.get(a.id) / a.maxHp - c.hp.get(b.id) / b.maxHp)[0];
    if (!how || !who) return c.n('Nobody needs healing right now!');
    if (how.hero) {
      const h = how.hero; c.actor = h;
      const words = { healer: 'lays a glowing hand on', paladin: 'presses a warm golden light into', witch: 'pours a bubbling green potion down the throat of' }[h.cls];
      c.n(`${h.name} ${words} ${who.id === h.id ? pronounsOf(h).his + ' own wounds' : who.name}.`, E.anim(h.id, 'cast'), E.fx('heal', who.id), c.spend(h, 1), c.mend(who.id, 4));
    } else c.n(`${who.name} gulps down a Healing Potion. It tastes like strawberries and thunder!`, c.take('Healing Potion'), E.fx('heal', who.id), c.mend(who.id, 5));
    this.foeTurn(c, 0.5);
  }
  guard(c) {
    const h = c.actor;
    c.f._battle.guard = h.id;
    c.n(`${h.name} plants ${pronounsOf(h).his} feet and raises ${pronounsOf(h).his} guard, ready to protect everyone.`, E.fx('shield', h.id), E.anim(h.id, 'nod'));
    this.foeTurn(c, 0.8);
  }
  talk(c) {
    const b = c.f._battle, t = b.talk;
    c.n(`${c.name} lowers ${c.his} weapon and steps forward...`, E.emote(c.actor.id, 'heart'));
    c.roll(t.stat, t.target, t.reason, '_b:talk');
  }

  battleRoll(c, key) {
    const b = c.f._battle;
    if (!b) return c.n('The dust settles.');
    const h = c.actor, A = ATTACK[h.cls] || ATTACK.knight;
    if (key === 'attack') {
      const foe = b.foes.find(x => x.id === c.data.foe && x.hp > 0) || this.liveFoes(c)[0];
      if (!foe) return this.victory(c);
      const [, fx, ranged] = c.data.big ? A.big : A.basic;
      if (c.win || c.part) {
        let dmg = (c.data.big ? 4 : 2) + (c.crit ? 2 : 0) - (c.part ? 1 : 0);
        const lines = c.crit ? [`A PERFECT hit! ${this.foeName(foe, true)} goes flying!`] : c.part ? [`A glancing blow - ${this.foeName(foe)} staggers, but snaps back.`] : [`Hit! ${this.foeName(foe, true)} yelps and stumbles back.`, `Right on target! ${this.foeName(foe, true)} wobbles.`];
        foe.hp = Math.max(0, foe.hp - dmg);
        c.n(any(lines), ranged ? E.fx(fx, foe.id, h.id) : E.fx(fx, foe.id), ev('damage', { who: foe.id, amount: dmg }), c.crit ? E.shake(3) : null);
        if (foe.hp <= 0) c.n(`${this.foeName(foe, true)} ${any(['flops over in a heap', 'tumbles down and stays down', 'gives up the fight'])}!`);
        if (!this.liveFoes(c).length) return this.victory(c);
        this.foeTurn(c, c.part ? 1 : 0.35);
      } else {
        c.n(c.fumble ? `${h.name} trips over ${pronounsOf(h).his} own feet and lands with a CRASH!` : `${this.foeName(foe, true)} dodges out of the way!`, c.fumble ? E.anim(h.id, 'hurt') : E.anim(foe.id, 'jump'), c.fumble ? E.emote(foe.id, 'laugh') : null);
        this.foeTurn(c, 1);
      }
    } else if (key === 'talk') {
      if (c.win) {
        delete c.f._battle;
        c.add(E.xp(b.xp + 1));
        if (!this.callScene(c, b.loc, b.talked)) c.n('The fight just... stops. Sometimes kind words are the strongest magic of all.');
      } else if (c.part) {
        b.talk.target = Math.max(7, b.talk.target - 2);
        c.n('They hesitate... ears flattening, weapons lowering a little. Almost! Maybe one more try.', ...this.liveFoes(c).map(x => E.emote(x.id, '?')));
        this.foeTurn(c, 0.3);
      } else {
        c.n('It doesn\'t work - they\'re not ready to listen yet.', ...this.liveFoes(c).map(x => E.emote(x.id, 'anger')));
        this.foeTurn(c, 1);
      }
    } else if (key === 'flee') {
      if (c.win || c.part) {
        delete c.f._battle;
        if (c.part) c.n('Everyone runs for it! Someone loses a few coins in the scramble.', c.gold() > 0 ? c.pay(Math.min(2, c.gold())) : null);
        if (this.callScene(c, b.loc, b.fled)) return;
        const back = c.f._prev && c.f._prev !== c.loc ? c.f._prev : ENTRY[LOCATIONS[c.loc].region];
        if (back && back !== c.loc) this.go(c, back, 'The party runs and runs until the danger is far behind them.');
        else { for (const x of this.liveFoes(c)) c.add(E.despawn(x.id, 'smoke')); c.n('The party hides until the danger passes. Phew!'); }
      } else {
        c.n('There\'s no way out - they\'re cut off!', E.emote(h.id, 'sweat'));
        this.foeTurn(c, 1);
      }
    }
  }

  /**
   * The enemies fight back. Every enemy still standing gets a swing (two at most per round), so a
   * fight with several foes is properly dangerous. chance: how likely each swing is (higher after a
   * miss). Hits do the fight's damage range plus FOE_BONUS. A hero on guard blocks one swing.
   */
  foeTurn(c, chance) {
    const b = c.f._battle;
    if (!b) return;
    const live = this.liveFoes(c);
    if (!live.length) return;
    const swingers = live.length > 2 ? [...live].sort(() => Math.random() - 0.5).slice(0, 2) : live;
    const p = Math.min(1, chance + 0.25);
    for (const foe of swingers) {
      if (Math.random() > p) { c.n(`${this.foeName(foe, true)} ${any(MISS_LINES)}.`, E.emote(foe.id, 'anger')); continue; }
      const up = c.up();
      if (!up.length) return;
      const target = any(up);
      const g = b.guard && c.s.heroes.find(h => h.id === b.guard && c.isUp(h));
      if (g) {
        b.guard = null;
        c.n(`${this.foeName(foe, true)} lunges at ${target.id === g.id ? g.name : target.name} - but ${g.name} blocks it with a mighty CLANG!`, E.anim(foe.id, 'attack', g.id), E.fx('shield', g.id), E.sound('click'));
        continue;
      }
      const [lo, hi] = b.hit;
      const dmg = lo + ((Math.random() * (hi - lo + 1)) | 0) + FOE_BONUS;
      c.n(`${this.foeName(foe, true)} ${b.verb} ${target.name}! (${dmg} damage)`, E.anim(foe.id, 'attack', target.id), c.hurt(target.id, dmg));
      const left = c.hp.get(target.id);
      if (!c.isUp(target)) {
        if (!c.up().length) { c.n('Oh no... the whole party is down!'); return; }
        c.n(`${target.name} is knocked out! A friend can help ${pronounsOf(target).him} back up.`);
      } else if (left <= Math.ceil(target.maxHp / 3)) c.n(`${target.name} is badly hurt (${left} HP left)! A potion, a healing power or a shield might be a good idea...`, E.emote(target.id, 'sweat'));
    }
    b.guard = null;
  }

  victory(c) {
    const b = c.f._battle;
    delete c.f._battle;
    c.add(E.xp(b.xp));
    if (!this.callScene(c, b.loc, b.win)) c.n('Victory! The party catches its breath.', ...c.up().map(h => E.anim(h.id, 'celebrate')));
  }
}
