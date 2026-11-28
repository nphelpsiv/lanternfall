// Lanternfall - the saved game: heroes, where the party is, who's on stage, story flags, journal,
// and the recent conversation with the Dungeon Master. applyEvent() changes the numbers; the
// play screen turns the returned notes into things you see (floating numbers, level-ups...).

import { makeHero, applyLevelUps, POWERS } from './rules.js';
import { LOCATIONS } from '../data/world.js';

export const SAVE_VERSION = 1;
export const HISTORY_TURNS = 8;   // how many recent exchanges the DM sees word for word

export function newGame(heroSpecs) {
  const heroes = heroSpecs.map((h, i) => {
    const hero = makeHero({ ...h, id: `h${i + 1}` });
    hero.gold = 5;
    return hero;
  });
  return {
    version: SAVE_VERSION,
    created: Date.now(),
    heroes,
    current: 0,
    location: 'hh_tavern',
    time: 'night',
    weather: 'clear',
    discovered: ['hh_square', 'hh_tavern', 'hh_chapel'],
    trail: [],         // every place the party has been, in order (drawn on the map)
    marks: [],         // map notes: [{ at, kind, text, done }] - where a shard, item, person or danger is
    flags: {},
    journal: [],
    objective: '',
    summary: '',
    shards: [],
    npcs: {},          // id -> { id, kind, name, hp, maxHp, down }
    positions: {},     // id -> [x, y] on the current stage (restored on load)
    history: [],       // [{ role, content }]
    turn: 0,
    defeats: 0,
    started: false,
    mode: 'explore',
    mood: 'cozy',
    suggestions: [],
    pendingRoll: null,
    lastBeats: [],
  };
}

/** Kinds of note the map can show (each has its own icon). */
export const MARK_KINDS = ['shard', 'item', 'person', 'danger', 'clue', 'quest'];

/** Older saves have no trail / map notes yet: start them from where the party is now. */
export function trackTrail(state) {
  if (!Array.isArray(state.trail)) state.trail = [];
  if (!state.trail.length && state.location) state.trail.push(state.location);
  if (!Array.isArray(state.marks)) state.marks = [];
  return state;
}

/** Tick off map notes at a place once their thing has been found there. */
function settleMarks(state, at, match) {
  for (const m of state.marks || []) if (!m.done && m.at === at && match(m)) m.done = true;
}

export function heroById(state, id) {
  if (!id) return null;
  const s = String(id).toLowerCase();
  return state.heroes.find(h => h.id === id || h.name.toLowerCase() === s) || null;
}
/** Heroes an event refers to ("party"/"all" = everyone). */
export function heroesFor(state, who) {
  if (!who) return [];
  const w = String(who).toLowerCase();
  if (w === 'party' || w === 'all' || w === 'everyone' || w === 'heroes') return state.heroes;
  const h = heroById(state, who);
  return h ? [h] : [];
}

/**
 * Apply one DM event to the state. Returns notes for the presentation layer:
 *  { float: [id, text, colour] } { levelup: hero, msgs } { down: id } { up: id } { npcDown: id } { toast: text }
 */
export function applyEvent(state, ev) {
  const notes = [];
  const n = Math.round(ev.amount || 0);
  const heroes = heroesFor(state, ev.who);
  const npc = state.npcs[ev.who];
  switch (ev.type) {
    case 'spawn': {
      if (!ev.who) break;
      state.npcs[ev.who] = { id: ev.who, kind: ev.kind || 'villager_man', name: ev.text || ev.who, hp: n > 0 ? n : 0, maxHp: n > 0 ? n : 0, down: false };
      break;
    }
    case 'despawn': delete state.npcs[ev.who]; delete state.positions[ev.who]; break;
    case 'npc_update': if (npc && ev.text) npc.name = ev.text; if (npc && n > 0) { npc.hp = n; npc.maxHp = Math.max(npc.maxHp, n); } break;
    case 'damage': {
      const amt = Math.max(1, Math.abs(n) || 1);
      for (const h of heroes) {
        if (h.down) continue;
        let hp = h.hp - amt;
        if (hp <= 0 && h.powers.includes('Unstoppable') && !h.unstoppableUsed) { hp = 1; h.unstoppableUsed = true; notes.push({ toast: `${h.name} is Unstoppable! Stays standing with 1 HP.` }); }
        h.hp = Math.max(0, hp);
        notes.push({ float: [h.id, `-${amt}`, '#ff7a5c'], hurt: h.id });
        if (h.hp === 0) { h.down = true; notes.push({ down: h.id }); }
      }
      if (npc) {
        notes.push({ float: [npc.id, `-${amt}`, '#ff7a5c'], hurt: npc.id });
        if (npc.maxHp) { npc.hp = Math.max(0, npc.hp - amt); if (npc.hp === 0 && !npc.down) { npc.down = true; notes.push({ npcDown: npc.id }); } }
      }
      break;
    }
    case 'heal': case 'revive': {
      const amt = Math.max(1, Math.abs(n) || (ev.type === 'revive' ? 3 : 2));
      for (const h of heroes) {
        const was = h.down;   // any heal also wakes a knocked-out hero
        h.hp = Math.min(h.maxHp, (h.down ? 0 : h.hp) + amt);
        if (h.hp > 0) h.down = false;
        notes.push({ float: [h.id, `+${amt}`, '#9be37a'] });
        if (was && !h.down) notes.push({ up: h.id });
      }
      if (npc) {
        if (npc.maxHp) npc.hp = Math.min(npc.maxHp, npc.hp + amt);
        if (npc.down) { npc.down = false; notes.push({ up: npc.id }); }
        notes.push({ float: [npc.id, `+${amt}`, '#9be37a'] });
      }
      break;
    }
    case 'energy':
      for (const h of heroes) {
        const before = h.energy;
        h.energy = Math.max(0, Math.min(h.maxEnergy, h.energy + n));
        const d = h.energy - before;
        if (d > 0) notes.push({ float: [h.id, `+${d} ✦`, '#89b3db'] });
      }
      break;
    case 'item_add':
      for (const h of heroes.slice(0, 1)) if (ev.text) { h.items.push(ev.text); notes.push({ toast: `${h.name} got: ${ev.text}`, float: [h.id, ev.text, '#f2d46c'] }); }
      if (ev.text) { const it = String(ev.text).toLowerCase(); settleMarks(state, state.location, m => m.kind === 'item' && (m.text.toLowerCase().includes(it) || it.includes(m.text.toLowerCase()))); }
      break;
    case 'item_remove':
      for (const h of heroes) {
        const i = h.items.findIndex(it => it.toLowerCase() === String(ev.text).toLowerCase()) ;
        const j = i >= 0 ? i : h.items.findIndex(it => it.toLowerCase().includes(String(ev.text).toLowerCase()));
        if (j >= 0) { h.items.splice(j, 1); notes.push({ toast: `${h.name} lost: ${ev.text}` }); break; }
      }
      break;
    case 'gold': {
      const list = heroes.length ? heroes : [];
      if (!list.length) break;
      if (list.length > 1 && n > 0) {   // share among the party
        const each = Math.ceil(n / list.length);
        for (const h of list) h.gold = (h.gold || 0) + each;
        notes.push({ toast: `The party found ${n} gold!` });
      } else if (n < 0) {               // pay: take from whoever can afford it
        let left = -n;
        for (const h of [list[0], ...state.heroes]) { const t = Math.min(left, h.gold || 0); h.gold -= t; left -= t; if (!left) break; }
        notes.push({ float: [list[0].id, `${n} gold`, '#f2d46c'] });
      } else { list[0].gold = (list[0].gold || 0) + n; notes.push({ float: [list[0].id, `+${n} gold`, '#f2d46c'] }); }
      break;
    }
    case 'xp': {
      for (const h of heroes) {
        h.xp += Math.max(0, n);
        notes.push({ float: [h.id, `+${n} XP`, '#f2d46c'] });
        const msgs = applyLevelUps(h);
        if (msgs.length) notes.push({ levelup: h, msgs });
      }
      break;
    }
    case 'learn_power':
      for (const h of heroes) if (ev.text && !h.powers.includes(ev.text)) {
        h.powers.push(ev.text);
        if (!POWERS[ev.text]) POWERS[ev.text] = { cost: 1, stat: 'spirit', desc: 'A power learned on the adventure.' };
        notes.push({ toast: `${h.name} learned ${ev.text}!` });
      }
      break;
    case 'status_add':
      for (const h of heroes) if (ev.text && !h.status.includes(ev.text)) h.status.push(ev.text);
      break;
    case 'status_remove':
      for (const h of heroes) h.status = h.status.filter(s => s.toLowerCase() !== String(ev.text).toLowerCase());
      break;
    case 'flag': if (ev.kind) state.flags[ev.kind] = ev.text || 'yes'; break;
    case 'discover':
      if (LOCATIONS[ev.at] && !state.discovered.includes(ev.at)) { state.discovered.push(ev.at); notes.push({ toast: `New place on your map: ${LOCATIONS[ev.at].name}` }); }
      break;
    case 'travel':
      if (LOCATIONS[ev.at]) {
        trackTrail(state);
        if (state.trail.at(-1) !== ev.at) state.trail.push(ev.at);
        if (state.trail.length > 200) state.trail.splice(0, state.trail.length - 200);
        state.location = ev.at;
        if (!state.discovered.includes(ev.at)) state.discovered.push(ev.at);
        state.npcs = {}; state.positions = {};
        state.weather = 'clear';                                    // each place starts with its own default weather
      }
      break;
    case 'mark': {   // a note on the map: at = location id, kind = shard|item|person|danger|clue|quest, text = label; amount -1 = done
      trackTrail(state);
      const at = LOCATIONS[ev.at] ? ev.at : state.location, text = String(ev.text || '').trim().slice(0, 60);
      const kind = MARK_KINDS.includes(ev.kind) ? ev.kind : 'clue';
      if (n < 0) { settleMarks(state, at, m => !text || m.kind === kind || m.text.toLowerCase().includes(text.toLowerCase())); break; }
      if (!text || state.marks.some(m => m.at === at && m.text.toLowerCase() === text.toLowerCase())) break;
      state.marks.push({ at, kind, text, done: false });
      if (!state.discovered.includes(at)) state.discovered.push(at);
      notes.push({ toast: `📍 On your map: ${text} (${LOCATIONS[at]?.name || at})` });
      break;
    }
    case 'time': if (['dawn', 'day', 'dusk', 'night'].includes(ev.kind)) state.time = ev.kind; break;
    case 'weather': state.weather = ev.kind || 'clear'; break;
    case 'shard': {
      const name = (ev.kind || ev.text || '').replace(/ember|shard|of|the/gi, '').trim();
      const nice = name ? name[0].toUpperCase() + name.slice(1).toLowerCase() : 'Mystery';
      if (!state.shards.includes(nice)) { state.shards.push(nice); notes.push({ shard: nice, toast: `The Ember Shard of ${nice}!` }); }
      trackTrail(state);
      for (const m of state.marks) if (m.kind === 'shard' && m.text.toLowerCase().includes(nice.toLowerCase())) m.done = true;
      settleMarks(state, state.location, m => m.kind === 'shard');
      if (!state.marks.some(m => m.at === state.location && m.kind === 'shard' && m.done)) state.marks.push({ at: state.location, kind: 'shard', text: `Shard of ${nice} (found!)`, done: true });
      break;
    }
  }
  return notes;
}

export function allDown(state) { return state.heroes.length > 0 && state.heroes.every(h => h.down); }

/** Remember an exchange with the DM, keeping only the last HISTORY_TURNS. */
export function pushHistory(state, userText, assistantText) {
  state.history.push({ role: 'user', content: userText }, { role: 'assistant', content: assistantText });
  const max = HISTORY_TURNS * 2;
  if (state.history.length > max) state.history.splice(0, state.history.length - max);
}

/** Copy for saving (strip anything that can't be serialized). */
export function serialize(state, label = '') {
  return JSON.stringify({ ...state, savedAt: Date.now(), label });
}
export function deserialize(text) {
  const s = JSON.parse(text);
  if (!s || !Array.isArray(s.heroes)) throw new Error('Not a Lanternfall save');
  trackTrail(s);
  return s;
}
