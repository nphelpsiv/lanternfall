// Lanternfall - the rules: stats, classes, races, powers, levelling and the two-dice roll.
//
// Every check is: roll two real six-sided dice + the hero's stat modifier, against a target.
//   Easy 7 · Normal 9 · Hard 11 · Legendary 13
//   total >= target          -> success
//   target-2 <= total < tgt  -> partial success ("yes, but...")
//   lower                    -> failure (something interesting still happens)
//   double 1s               -> always a failure (a funny/dramatic mishap)
//   double 6s               -> always a critical success (something extra awesome)

export const STATS = ['might', 'agility', 'mind', 'spirit', 'charm'];
export const STAT_INFO = {
  might:   { label: 'Might',   icon: '💪', desc: 'Strength, smashing, lifting, hitting hard' },
  agility: { label: 'Agility', icon: '🏹', desc: 'Speed, sneaking, aiming, dodging, balance' },
  mind:    { label: 'Mind',    icon: '📖', desc: 'Magic, knowledge, puzzles, noticing clues' },
  spirit:  { label: 'Spirit',  icon: '✨', desc: 'Courage, healing, willpower, sensing magic' },
  charm:   { label: 'Charm',   icon: '🎭', desc: 'Talking, persuading, tricking, making friends' },
};

export const DIFFICULTY = { easy: 7, normal: 9, hard: 11, legendary: 13 };
export const DIFF_NAME = { 7: 'Easy', 9: 'Normal', 11: 'Hard', 13: 'Legendary' };

export const CLASSES = {
  knight: {
    label: 'Knight', tagline: 'A brave shield for the whole party.',
    stats: { might: 2, agility: 0, mind: 0, spirit: 1, charm: 0 }, hp: 14, energy: 4, primary: 'might',
    powers: ['Shield Wall', 'Mighty Swing'],
    learn: { 2: 'Rallying Cry', 3: 'Unbreakable', 4: 'Whirlwind Strike', 5: 'Dragon-Heart Charge' },
  },
  mage: {
    label: 'Mage', tagline: 'Bends fire, frost and starlight to their will.',
    stats: { might: -1, agility: 0, mind: 3, spirit: 1, charm: 0 }, hp: 8, energy: 8, primary: 'mind',
    powers: ['Firebolt', 'Glimmer'],
    learn: { 2: 'Frost Shard', 3: 'Floating Feather', 4: 'Lightning Lash', 5: 'Starfall' },
  },
  healer: {
    label: 'Healer', tagline: 'Mends wounds and calms troubled hearts.',
    stats: { might: 0, agility: 0, mind: 1, spirit: 3, charm: 1 }, hp: 10, energy: 8, primary: 'spirit',
    powers: ['Mending Touch', 'Calming Light'],
    learn: { 2: 'Shield of Petals', 3: 'Cleanse', 4: 'Wave of Renewal', 5: 'Second Dawn' },
  },
  witch: {
    label: 'Witch', tagline: 'Hexes, potions and a little bit of mischief.',
    stats: { might: 0, agility: 0, mind: 2, spirit: 1, charm: 1 }, hp: 9, energy: 8, primary: 'mind',
    powers: ['Hex', 'Brew Potion'],
    learn: { 2: 'Toad Tongue', 3: 'Crow Familiar', 4: 'Shadow Step', 5: 'Moon Cauldron' },
  },
  paladin: {
    label: 'Paladin', tagline: 'Holy warrior of courage and light.',
    stats: { might: 1, agility: 0, mind: 0, spirit: 2, charm: 1 }, hp: 12, energy: 6, primary: 'spirit',
    powers: ['Holy Strike', 'Lay on Hands'],
    learn: { 2: 'Aura of Courage', 3: 'Banish Shadow', 4: 'Sunburst', 5: 'Wings of Dawn' },
  },
  rogue: {
    label: 'Rogue', tagline: 'Sneaky, quick, and full of clever tricks.',
    stats: { might: 0, agility: 3, mind: 1, spirit: 0, charm: 1 }, hp: 10, energy: 6, primary: 'agility',
    powers: ['Sneak', 'Pick Lock'],
    learn: { 2: 'Smoke Bomb', 3: 'Sneak Attack', 4: 'Grappling Hook', 5: 'Vanishing Act' },
  },
  archer: {
    label: 'Archer', tagline: 'Never misses... well, almost never.',
    stats: { might: 0, agility: 2, mind: 1, spirit: 1, charm: 0 }, hp: 10, energy: 6, primary: 'agility',
    powers: ['Trick Shot', 'Eagle Eye'],
    learn: { 2: 'Pinning Arrow', 3: 'Rain of Arrows', 4: 'Whistling Arrow', 5: 'Comet Shot' },
  },
};

export const RACES = {
  human:   { label: 'Human',   tagline: 'Lucky, brave and adaptable.', stats: { charm: 1 }, hp: 0, energy: 0, traits: ['Lucky Break'] },
  elf:     { label: 'Elf',     tagline: 'Graceful, sharp-eyed and old as the forests.', stats: { agility: 1, mind: 1, might: -1 }, hp: -1, energy: 1, traits: ['Keen Senses'] },
  orc:     { label: 'Orc',     tagline: 'Big, strong, and fiercely loyal.', stats: { might: 2, charm: -1 }, hp: 2, energy: 0, traits: ['Unstoppable'] },
  dwarf:   { label: 'Dwarf',   tagline: 'Tough as stone, stubborn as a mule.', stats: { might: 1, spirit: 1, agility: -1 }, hp: 3, energy: 0, traits: ['Stonecunning'] },
  banshee: { label: 'Banshee', tagline: 'A friendly spirit with an eerie wail.', stats: { spirit: 1, mind: 1, might: -1 }, hp: -1, energy: 2, traits: ['Ghostly Wail', 'Float'] },
};

/** Every power and trait: cost in energy (0 = free/passive), the stat it uses, and what it does. */
export const POWERS = {
  // knight
  'Shield Wall': { cost: 1, stat: 'might', desc: 'Raise your shield to protect yourself or an ally from the next hit.' },
  'Mighty Swing': { cost: 1, stat: 'might', desc: 'A huge two-handed swing that can knock foes over.' },
  'Rallying Cry': { cost: 2, stat: 'charm', desc: 'A heroic shout: every ally gets +1 on their next roll.' },
  'Unbreakable': { cost: 2, stat: 'might', desc: 'Shrug off a blow that would have knocked you down.' },
  'Whirlwind Strike': { cost: 3, stat: 'might', desc: 'Spin and strike every enemy around you.' },
  'Dragon-Heart Charge': { cost: 4, stat: 'might', desc: 'An unstoppable charge that bowls through anything.' },
  // mage
  'Firebolt': { cost: 1, stat: 'mind', desc: 'Hurl a bolt of fire. Lights things up, too.' },
  'Glimmer': { cost: 0, stat: 'mind', desc: 'Make a floating ball of light, or small harmless magic tricks.' },
  'Frost Shard': { cost: 2, stat: 'mind', desc: 'Freeze a foe, a door, or a puddle solid.' },
  'Floating Feather': { cost: 2, stat: 'mind', desc: 'Make someone or something float gently.' },
  'Lightning Lash': { cost: 3, stat: 'mind', desc: 'A crackling whip of lightning that leaps between foes.' },
  'Starfall': { cost: 4, stat: 'mind', desc: 'Call down a shower of falling stars.' },
  // healer
  'Mending Touch': { cost: 1, stat: 'spirit', desc: 'Heal an ally (4 HP), or wake someone who is knocked out.' },
  'Calming Light': { cost: 1, stat: 'spirit', desc: 'Soothe an angry, scared or wild creature.' },
  'Shield of Petals': { cost: 2, stat: 'spirit', desc: 'A swirl of petals blocks the next attack on an ally.' },
  'Cleanse': { cost: 2, stat: 'spirit', desc: 'Remove a curse, poison or the touch of the Gloam.' },
  'Wave of Renewal': { cost: 3, stat: 'spirit', desc: 'Heal the whole party (3 HP each).' },
  'Second Dawn': { cost: 4, stat: 'spirit', desc: 'Bring a fallen ally back to their feet with full health.' },
  // witch
  'Hex': { cost: 1, stat: 'mind', desc: 'A wicked curse: the target gets -2 on their next action, or something silly happens to them.' },
  'Brew Potion': { cost: 1, stat: 'mind', desc: 'Brew a potion from things you find (heal, sleep, glow, shrink...).' },
  'Toad Tongue': { cost: 2, stat: 'charm', desc: 'Talk with animals (and the occasional toad).' },
  'Crow Familiar': { cost: 2, stat: 'mind', desc: 'Summon a clever crow that scouts, fetches and steals.' },
  'Shadow Step': { cost: 3, stat: 'agility', desc: 'Melt into one shadow and step out of another.' },
  'Moon Cauldron': { cost: 4, stat: 'mind', desc: 'A giant bubbling cauldron of very unpredictable magic.' },
  // paladin
  'Holy Strike': { cost: 1, stat: 'might', desc: 'A glowing strike, extra strong against shadow creatures.' },
  'Lay on Hands': { cost: 1, stat: 'spirit', desc: 'Heal an ally (3 HP) with a warm golden light.' },
  'Aura of Courage': { cost: 2, stat: 'spirit', desc: 'Nobody near you can be frightened.' },
  'Banish Shadow': { cost: 3, stat: 'spirit', desc: 'Drive back Gloam creatures and dark magic.' },
  'Sunburst': { cost: 3, stat: 'spirit', desc: 'An explosion of sunlight that dazzles every foe.' },
  'Wings of Dawn': { cost: 4, stat: 'spirit', desc: 'Grow wings of light and fly for a short while.' },
  // rogue
  'Sneak': { cost: 0, stat: 'agility', desc: 'Move silently and hide in shadows.' },
  'Pick Lock': { cost: 0, stat: 'agility', desc: 'Open locks, chests and tricky mechanisms.' },
  'Smoke Bomb': { cost: 2, stat: 'agility', desc: 'Poof! Vanish in a cloud of smoke.' },
  'Sneak Attack': { cost: 2, stat: 'agility', desc: 'Strike an unaware foe for double effect.' },
  'Grappling Hook': { cost: 2, stat: 'agility', desc: 'Swing, climb or yank something from afar.' },
  'Vanishing Act': { cost: 4, stat: 'agility', desc: 'Turn the whole party invisible for a moment.' },
  // archer
  'Trick Shot': { cost: 1, stat: 'agility', desc: 'Hit something tricky: a rope, a bell, a lever, an apple on a head.' },
  'Eagle Eye': { cost: 0, stat: 'mind', desc: 'Spot things far away or hidden.' },
  'Pinning Arrow': { cost: 2, stat: 'agility', desc: 'Pin a foe in place by their clothes or cloak.' },
  'Rain of Arrows': { cost: 3, stat: 'agility', desc: 'Fire a volley at many foes at once.' },
  'Whistling Arrow': { cost: 2, stat: 'agility', desc: 'A screeching arrow that scares and distracts.' },
  'Comet Shot': { cost: 4, stat: 'agility', desc: 'A blazing arrow that streaks like a comet.' },
  // racial traits
  'Lucky Break': { cost: 0, stat: 'charm', desc: 'Once per rest, re-roll both dice.', trait: true },
  'Keen Senses': { cost: 0, stat: 'mind', desc: 'Elves notice hidden things and see well in the dark (+1 to noticing).', trait: true },
  'Unstoppable': { cost: 0, stat: 'might', desc: 'Once per rest, stay standing at 1 HP instead of falling.', trait: true },
  'Stonecunning': { cost: 0, stat: 'mind', desc: 'Dwarves understand stone, tunnels, traps and treasure (+1 there).', trait: true },
  'Ghostly Wail': { cost: 2, stat: 'spirit', desc: 'An eerie wail that frightens enemies away.', trait: false },
  'Float': { cost: 0, stat: 'spirit', desc: 'Banshees float over pits, water and traps.', trait: true },
};

export const XP_LEVELS = [0, 10, 25, 45, 70, 100];   // xp needed for level 1..6
export const MAX_LEVEL = 6;

export const HAIR_STYLES = ['short', 'long', 'bun', 'spiky', 'pony', 'bald'];
export const GENDERS = { m: { label: 'He', pronouns: 'he/him' }, f: { label: 'She', pronouns: 'she/her' } };
/** he/she, his/her... for a hero (or anyone with gender 'm' / 'f'). */
export const PRONOUNS = { m: { he: 'he', him: 'him', his: 'his', self: 'himself' }, f: { he: 'she', him: 'her', his: 'her', self: 'herself' } };
export const pronounsOf = who => PRONOUNS[who?.gender] || PRONOUNS.m;

/** Build a brand new level-1 hero. */
export function makeHero({ id, name, race, cls, hair = 'brown', hairStyle = 'short', color = '#eea43c', gender = '' }) {
  const c = CLASSES[cls], r = RACES[race];
  const stats = {};
  for (const s of STATS) stats[s] = (c.stats[s] || 0) + (r.stats[s] || 0);
  const maxHp = c.hp + r.hp, maxEnergy = c.energy + r.energy;
  return {
    id, name, race, cls, hair, hairStyle, color, gender,   // gender: 'm' he, 'f' she (picks the voice + pronouns)
    level: 1, xp: 0,
    hp: maxHp, maxHp, energy: maxEnergy, maxEnergy,
    stats,
    powers: [...c.powers, ...r.traits],
    items: starterItems(cls),
    status: [],
    luckUsed: false, unstoppableUsed: false,
    down: false,
  };
}

function starterItems(cls) {
  const common = ['Traveller\'s Pack', 'Lantern', 'Healing Potion'];
  const byClass = {
    knight: ['Trusty Sword', 'Oak Shield'], mage: ['Star-Oak Staff', 'Spellbook'], healer: ['Leafwood Staff', 'Healing Herbs'],
    witch: ['Crooked Wand', 'Tiny Cauldron'], paladin: ['Sun Hammer', 'Holy Symbol'], rogue: ['Twin Daggers', 'Lockpicks'],
    archer: ['Ash Longbow', 'Quiver of Arrows'],
  };
  return [...(byClass[cls] || []), ...common];
}

/** Level the hero up as far as their XP allows. Returns a list of messages describing what changed. */
export function applyLevelUps(hero) {
  const msgs = [];
  while (hero.level < MAX_LEVEL && hero.xp >= XP_LEVELS[hero.level]) {
    hero.level += 1;
    hero.maxHp += 2; hero.hp = hero.maxHp;
    hero.maxEnergy += 1; hero.energy = hero.maxEnergy;
    const c = CLASSES[hero.cls];
    // raise the class's primary stat on even levels, otherwise the hero's lowest stat
    const stat = hero.level % 2 === 0 ? c.primary : STATS.reduce((a, b) => (hero.stats[b] < hero.stats[a] ? b : a));
    hero.stats[stat] += 1;
    const p = c.learn[hero.level];
    if (p && !hero.powers.includes(p)) hero.powers.push(p);
    msgs.push(`${hero.name} reached level ${hero.level}! +2 HP, +1 energy, +1 ${STAT_INFO[stat].label}${p ? `, learned ${p}` : ''}.`);
  }
  return msgs;
}

/** Resolve a two-dice roll. */
export function resolveRoll(d1, d2, mod, target) {
  const total = d1 + d2 + mod;
  let outcome;
  if (d1 === 1 && d2 === 1) outcome = 'critical_failure';
  else if (d1 === 6 && d2 === 6) outcome = 'critical_success';
  else if (total >= target) outcome = 'success';
  else if (total >= target - 2) outcome = 'partial_success';
  else outcome = 'failure';
  return { d1, d2, mod, total, target, outcome };
}

export const OUTCOME_LABEL = {
  critical_success: 'CRITICAL SUCCESS!', success: 'Success!', partial_success: 'Partial success', failure: 'Failure', critical_failure: 'Critical failure!',
};

/** Probability (0..1) of at least a partial success, for showing odds to players. */
export function chanceOf(mod, target, partial = false) {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    const r = resolveRoll(a, b, mod, target).outcome;
    if (r === 'success' || r === 'critical_success' || (partial && r === 'partial_success')) n++;
  }
  return n / 36;
}

export function statMod(hero, stat) {
  let m = hero.stats[stat] ?? 0;
  for (const s of hero.status || []) {
    if (/blessed|inspired|rallied|courage/i.test(s)) m += 1;
    if (/hexed|cursed|frightened|dizzy|tired/i.test(s)) m -= 1;
  }
  return m;
}

const NOTICING = /notic|spot|search|see\b|seeing|look|find|hidden|hear|listen|watch|track|sense|clue|peek|scout/i;
const STONEWORK = /stone|rock|tunnel|cave|cavern|mine|trap|treasure|dig|wall|crystal|forge|ore|metal|underground/i;

/** Find one of the hero's own powers by (loose) name, e.g. "sneak" -> "Sneak". */
export function heroPower(hero, name) {
  if (!name) return null;
  const n = String(name).toLowerCase().trim();
  return hero.powers.find(p => p.toLowerCase() === n) || hero.powers.find(p => n.includes(p.toLowerCase()) || p.toLowerCase().includes(n)) || null;
}

/**
 * Everything that changes a roll, piece by piece, so players can see WHY their chances are what they are.
 * Returns { parts: [{ label, value, why }], mod } - mod is the total added to the two dice.
 *   - the stat itself, split into class, race and levels gained
 *   - +1 for using one of the hero's own powers
 *   - +1 for racial knacks that fit (Keen Senses for noticing things, Stonecunning for stone, caves and traps)
 *   - +1 / -1 for statuses (blessed, inspired... / hexed, frightened...)
 */
export function rollParts(hero, stat, { power = '', reason = '' } = {}) {
  const parts = [];
  const c = CLASSES[hero.cls], r = RACES[hero.race];
  const fromClass = c?.stats[stat] || 0, fromRace = r?.stats[stat] || 0;
  const fromLevels = (hero.stats[stat] ?? 0) - fromClass - fromRace;
  const info = STAT_INFO[stat];
  if (fromClass) parts.push({ label: c.label, value: fromClass, why: `${c.label}s are ${fromClass > 0 ? 'good' : 'not great'} at ${info.label}` });
  if (fromRace) parts.push({ label: r.label, value: fromRace, why: `${r.label}s are ${fromRace > 0 ? 'good' : 'not great'} at ${info.label}` });
  if (fromLevels) parts.push({ label: 'Levels', value: fromLevels, why: 'grown stronger on the adventure' });
  const p = heroPower(hero, power);
  if (p) parts.push({ label: p, value: 1, why: 'using one of their powers' });
  const text = `${reason} ${power}`;
  if (hero.powers.includes('Keen Senses') && NOTICING.test(text)) parts.push({ label: 'Keen Senses', value: 1, why: 'elf eyes and ears' });
  if (hero.powers.includes('Stonecunning') && STONEWORK.test(text)) parts.push({ label: 'Stonecunning', value: 1, why: 'dwarves know stone' });
  for (const s of hero.status || []) {
    if (/blessed|inspired|rallied|courage/i.test(s)) parts.push({ label: s, value: 1, why: 'a helpful status' });
    if (/hexed|cursed|frightened|dizzy|tired/i.test(s)) parts.push({ label: s, value: -1, why: 'a troublesome status' });
  }
  return { parts, mod: parts.reduce((a, b) => a + b.value, 0) };
}
