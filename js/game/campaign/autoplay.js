// Lanternfall - automated play-through of the Storybook campaign (index.html?test=story).
// Plays thousands of turns with no animations: picks choices (preferring ones it hasn't tried), rolls
// random dice, follows travel and defeat exactly like the play screen does, and checks every stage
// direction against the real maps, characters, effects and sounds. Results go to the console as
// "AT| ..." lines. Options: &seeds=6 &turns=2500 &party=3 &show=1 (then opens the game for a look).

import { ScriptedDM, SCENES } from './engine.js';
import { newGame, applyEvent, allDown } from '../state.js';
import { MAPS } from '../../pixel/maps/index.js';
import { NPC_PRESETS } from '../npcs.js';
import { resolveSfx } from '../../audio/sfx.js';
import { LOCATIONS } from '../../data/world.js';

const ANIMS = 'attack cast hurt faint sleep revive celebrate jump nod tremble spin bow wave'.split(' ');
const EMOTES = '! ? heart ... zzz anger note sweat star idea laugh sad'.split(' ');
const EFFECTS = 'fire ice lightning heal holy shadow smoke sparkle shield explosion impact slash arrow leaves water music coins levelup teleport confetti wind rock poison sleep hearts brew fizzle'.split(' ');
const WEATHER = 'clear rain storm snow fog mist gloam sandstorm ash'.split(' ');
const TYPES = 'move spawn despawn face anim effect emote damage heal energy revive item_add item_remove gold xp learn_power status_add status_remove npc_update flag travel time weather discover shard shake flash sound fanfare'.split(' ');
const PARTIES = [
  { name: 'Bram', race: 'human', cls: 'knight' }, { name: 'Lyra', race: 'elf', cls: 'mage' },
  { name: 'Grub', race: 'orc', cls: 'rogue' }, { name: 'Wisp', race: 'banshee', cls: 'healer' },
  { name: 'Odo', race: 'dwarf', cls: 'paladin' }, { name: 'Fern', race: 'elf', cls: 'archer' }, { name: 'Moss', race: 'human', cls: 'witch' },
];
const OUTCOMES = ['critical_success', 'success', 'success', 'success', 'partial_success', 'partial_success', 'failure', 'failure', 'critical_failure'];

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Play one campaign. Returns a summary and the problems found. */
export function playthrough(seed, maxTurns = 2500, partySize = 3, { start = null, defeat = false } = {}) {
  const realRandom = Math.random;
  const rand = rng(seed);
  Math.random = rand;
  const problems = new Map();
  const bad = (what, where) => { const k = what + ' @ ' + where; problems.set(k, (problems.get(k) || 0) + 1); };
  const party = Array.from({ length: partySize }, (_, i) => ({ ...PARTIES[(seed + i * 2) % PARTIES.length], hair: 'brown', hairStyle: 'short', color: '#eea43c' }));
  const state = Object.assign(newGame(party), { campaign: 'scripted' });
  const dm = new ScriptedDM();
  const tried = new Map();
  const visitedLocs = new Set(['hh_tavern']);
  let ents = new Set(state.heroes.map(h => h.id));
  let req = ['system', 'START OF THE CAMPAIGN. The heroes are: ...'];
  if (start) { applyEvent(state, { type: 'travel', at: start }); state.started = true; state.flags['seen_' + start] = 1; }
  if (defeat) { for (const h of state.heroes) { h.hp = 0; h.down = true; } state.defeats = 1; req = ['system', 'PARTY DEFEATED - every hero has been knocked out.']; }
  let turns = 0, rolls = 0, fights = 0, defeats = 0, lastShards = 0;
  const shardTurns = [];
  try {
    for (; turns < maxTurns; turns++) {
      const where = state.location;
      const reply = dm.step(state, req[0], req[1]);
      if (dm.lastError) { bad('CRASH ' + dm.lastError.message, where + ' after "' + req[1].slice(0, 60) + '"'); dm.lastError = null; }
      // ---- check + apply every stage direction, just like the play screen
      let travelTo = null;
      const pois = MAPS[where]?.pois || {};
      const okAt = at => !at || pois[at] || ents.has(at) || at === 'party';
      for (const b of reply.beats) {
        if (!b.text || typeof b.text !== 'string') bad('empty beat text', where);
        if (b.speaker !== 'narrator' && !ents.has(b.speaker)) bad(`speaker "${b.speaker}" is not on stage`, where);
        for (const ev of b.events) {
          if (!TYPES.includes(ev.type)) { bad('unknown event ' + ev.type, where); continue; }
          if (travelTo && ev.type !== 'travel') bad(`event ${ev.type} after travel`, where);
          switch (ev.type) {
            case 'move': if (!ents.has(ev.who)) bad(`move: "${ev.who}" not on stage`, where); if (!okAt(ev.at)) bad(`move: bad place "${ev.at}"`, where); break;
            case 'spawn': if (!NPC_PRESETS[ev.kind]) bad(`spawn: unknown kind "${ev.kind}"`, where); if (!okAt(ev.at)) bad(`spawn: bad place "${ev.at}" for ${ev.who}`, where); ents.add(ev.who); applyEvent(state, ev); break;
            case 'despawn': if (!ents.has(ev.who)) bad(`despawn: "${ev.who}" not on stage`, where); if (ev.kind && !EFFECTS.includes(ev.kind)) bad(`despawn fx "${ev.kind}"`, where); ents.delete(ev.who); applyEvent(state, ev); break;
            case 'face': if (!ents.has(ev.who)) bad(`face: "${ev.who}" not on stage`, where); if (!okAt(ev.at)) bad(`face: bad target "${ev.at}"`, where); break;
            case 'anim': if (!ANIMS.includes(ev.kind)) bad(`anim "${ev.kind}"`, where); if (!ents.has(ev.who)) bad(`anim: "${ev.who}" not on stage`, where); if (ev.at && !okAt(ev.at)) bad(`anim target "${ev.at}"`, where); break;
            case 'effect': if (!EFFECTS.includes(ev.kind)) bad(`effect "${ev.kind}"`, where); if (!okAt(ev.at || ev.who)) bad(`effect target "${ev.at}"`, where); if (ev.who && !ents.has(ev.who)) bad(`effect source "${ev.who}"`, where); break;
            case 'emote': if (!EMOTES.includes(ev.kind)) bad(`emote "${ev.kind}"`, where); if (!ents.has(ev.who)) bad(`emote: "${ev.who}" not on stage`, where); break;
            case 'sound': if (!resolveSfx(ev.kind)) bad(`sound "${ev.kind}"`, where); break;
            case 'weather': if (!WEATHER.includes(ev.kind)) bad(`weather "${ev.kind}"`, where); applyEvent(state, ev); break;
            case 'discover': if (!LOCATIONS[ev.at]) bad(`discover "${ev.at}"`, where); applyEvent(state, ev); break;
            case 'travel': if (!LOCATIONS[ev.at]) bad(`travel "${ev.at}"`, where); travelTo = ev.at; break;
            case 'npc_update': if (!state.npcs[ev.who]) bad(`npc_update: "${ev.who}" unknown`, where); applyEvent(state, ev); break;
            case 'damage': case 'heal': case 'revive': if (ev.who !== 'party' && !ents.has(ev.who)) bad(`${ev.type}: "${ev.who}" not on stage`, where); applyEvent(state, ev); break;
            default: applyEvent(state, ev);
          }
        }
      }
      // ---- end of turn, like Play.finishTurn
      state.turn++;
      if (reply.objective) state.objective = reply.objective;
      if (reply.journal) state.journal.push(reply.journal);
      state.suggestions = reply.suggestions || [];
      const nx = state.heroes.findIndex(h => h.id === reply.next_player);
      if (nx >= 0) state.current = nx;
      if (state.shards.length > lastShards) { lastShards = state.shards.length; shardTurns.push(`${state.shards.at(-1)}@${turns}`); }
      if (state.flags.celebrated) break;
      if (travelTo) {
        applyEvent(state, { type: 'travel', at: travelTo });
        visitedLocs.add(travelTo);
        ents = new Set(state.heroes.map(h => h.id));
        req = ['system', `The party has arrived at ${LOCATIONS[travelTo].name} [${travelTo}]. Describe the new place.`];
      } else if (allDown(state)) {
        state.defeats++; defeats++;
        req = ['system', 'PARTY DEFEATED - every hero has been knocked out.'];
      } else if (reply.roll.needed) {
        rolls++;
        if (!state.heroes.find(h => h.id === reply.roll.player)) bad('roll for unknown hero', where);
        if (![7, 9, 11, 13].includes(reply.roll.target)) bad('odd roll target ' + reply.roll.target, where);
        if (!/^to /.test(reply.roll.reason)) bad('roll reason should start with "to": ' + reply.roll.reason, where);
        req = ['roll', `X rolled. outcome=${OUTCOMES[(rand() * OUTCOMES.length) | 0]}. Narrate what happens.`];
      } else {
        const list = state.suggestions;
        if (!list.length) { bad('no choices offered', where); req = ['action', 'Go somewhere else...']; continue; }
        if (new Set(list).size !== list.length) bad('duplicate choice labels', where);
        if (list.length > 9) bad(`too many choices (${list.length})`, where);
        if (state.flags._battle) fights++;
        // explorer: try the least-tried choice here; leaving and staying are less interesting
        const cost = l => (tried.get(state.location + '|' + l) || 0) * 10 + (/^Go somewhere|^Stay here/.test(l) ? 15 : 0) + (/^Walk to|^Take the road/.test(l) ? (visitedLocs.has(Object.values(LOCATIONS).find(L => l.endsWith(L.name))?.id) ? 6 : -4) : 0) + rand() * 4;
        const pick = list.slice().sort((a, b) => cost(a) - cost(b))[0];
        tried.set(state.location + '|' + pick, (tried.get(state.location + '|' + pick) || 0) + 1);
        req = ['action', pick];
      }
    }
  } finally { Math.random = realRandom; }
  const unseen = Object.keys(SCENES).filter(id => !visitedLocs.has(id));
  return {
    seed, party: party.map(p => p.cls).join('+'), turns, rolls, fights, defeats,
    shards: shardTurns.join(' '), ending: state.flags.ending || '-', celebrated: !!state.flags.celebrated,
    kindness: state.flags.kindness || 0, pip: state.flags.pip_friend ? 'friend' : (state.flags.pip_score || 0),
    levels: state.heroes.map(h => h.level).join('/'), unseen: unseen.join(',') || 'none', problems, at: state.location, objective: state.objective, woke: state.heroes.every(h => !h.down),
  };
}

export async function autoplay(app, params) {
  const log = s => console.log('AT| ' + s);
  const seeds = +(params.get('seeds') || 6), turns = +(params.get('turns') || 2500), size = +(params.get('party') || 3);
  const all = new Map();
  for (let s = 1; s <= seeds; s++) {
    const r = playthrough(s * 7919, turns, ((s - 1) % 4) + 1 || size);
    log(`seed ${r.seed} [${r.party}] turns=${r.turns} rolls=${r.rolls} fightTurns=${r.fights} defeats=${r.defeats} shards=${r.shards || 'none'} ending=${r.ending} celebrated=${r.celebrated} kindness=${r.kindness} pip=${r.pip} levels=${r.levels} unvisited=${r.unseen}${r.celebrated ? '' : ` STUCK at ${r.at}: ${r.objective}`}`);
    for (const [k, n] of r.problems) all.set(k, (all.get(k) || 0) + n);
    await new Promise(res => setTimeout(res, 0));
  }
  // every place the party can be beaten: the wake-up scene must play cleanly and revive everyone
  const wakes = [];
  for (const loc of Object.keys(SCENES)) {
    const r = playthrough(101, 3, 2, { start: loc, defeat: true });
    wakes.push(`${loc}->${r.at}${r.woke ? '' : ' (STILL DOWN)'}`);
    for (const [k, n] of r.problems) all.set('wake: ' + k, (all.get('wake: ' + k) || 0) + n);
  }
  log('WAKE: ' + wakes.join(' '));
  log(`PROBLEMS: ${all.size}`);
  for (const [k, n] of [...all].sort((a, b) => b[1] - a[1]).slice(0, 60)) log(`  x${n} ${k}`);
  log('DONE');
}
