// Lanternfall - NPC and monster presets the Dungeon Master can place in a scene.
// The DM refers to them by `kind`; each preset is either a humanoid sprite spec or a creature.

export const NPC_PRESETS = {
  // ---- townsfolk ----
  innkeeper:      { label: 'innkeeper', spec: { race: 'dwarf', noBeard: true, hair: 'red', hairStyle: 'bun', outfit: { main: 'wood3', light: 'wood4', shade: 'wood2', apron: 'cream', legs: 'wood2', belt: 'wood1', weapon: 'mug' } } },
  villager_man:   { label: 'villager', spec: { race: 'human', hair: 'brown', outfit: { main: 'teal2', light: 'teal3', shade: 'teal1', legs: 'wood2' } } },
  villager_woman: { label: 'villager', spec: { race: 'human', hair: 'blond', hairStyle: 'long', outfit: { main: 'red2', light: 'red3', shade: 'red1', robe: true, trim: 'cream' } } },
  child:          { label: 'child', spec: { race: 'human', hair: 'ginger', hairStyle: 'spiky', legLen: 4, torsoLen: 6, outfit: { main: 'blue3', light: 'blue4', shade: 'blue2', legs: 'wood3' } } },
  elder:          { label: 'elder', spec: { race: 'human', hair: 'white', beard: 'white', outfit: { main: 'stone3', light: 'stone4', shade: 'stone2', robe: true, trim: 'stone5', weapon: 'staff', orb: 'wood4' } } },
  merchant:       { label: 'merchant', spec: { race: 'human', hair: 'black', outfit: { main: 'purp3', light: 'purp4', shade: 'purp2', legs: 'wood2', hat: 'bandana', bandana: 'gold2', belt: 'gold1' } } },
  bard:           { label: 'bard', spec: { race: 'human', hair: 'ginger', hairStyle: 'spiky', outfit: { main: 'red3', light: 'red4', shade: 'red2', hat: 'cap', hatCol: ['gold2', 'gold1', 'gold3'], feather: 'blue4', weapon: 'lute' } } },
  farmer:         { label: 'farmer', spec: { race: 'human', hair: 'brown', beard: 'brown', outfit: { main: 'sand2', light: 'sand3', shade: 'sand1', legs: 'blue2', hat: 'cap', hatCol: ['sand3', 'sand1', 'cream'] } } },
  priestess:      { label: 'priestess', spec: { race: 'elf', hair: 'silver', hairStyle: 'long', outfit: { main: 'white', light: 'white', shade: 'stone5', robe: true, trim: 'gold2', hat: 'circlet' } } },
  noble:          { label: 'noble', spec: { race: 'human', hair: 'blond', hairStyle: 'pony', outfit: { main: 'blue2', light: 'blue3', shade: 'blue1', legs: 'stone5', belt: 'gold2', cape: 'red2' } } },
  queen:          { label: 'queen', spec: { race: 'human', hair: 'black', hairStyle: 'long', outfit: { main: 'cream', light: 'white', shade: 'sand2', robe: true, trim: 'gold2', hat: 'crown', cape: 'blue2' } } },
  guard:          { label: 'guard', spec: { race: 'human', hair: 'brown', outfit: { main: 'stone4', light: 'stone5', shade: 'stone2', armor: true, legs: 'stone2', tabard: 'blue3', hat: 'helm', weapon: 'sword' } } },
  sailor:         { label: 'sailor', spec: { race: 'human', hair: 'black', beard: 'black', outfit: { main: 'white', light: 'white', shade: 'stone5', legs: 'blue2', hat: 'bandana', bandana: 'red3' } } },
  pirate:         { label: 'pirate', spec: { race: 'orc', hair: 'black', outfit: { main: 'red2', light: 'red3', shade: 'red1', legs: 'stone1', hat: 'bandana', bandana: 'stone1', weapon: 'sword', belt: 'gold2' } } },
  dwarf_miner:    { label: 'dwarf miner', spec: { race: 'dwarf', hair: 'brown', outfit: { main: 'wood3', light: 'wood4', shade: 'wood2', legs: 'stone2', hat: 'helm', weapon: 'hammer' } } },
  hooded_stranger:{ label: 'hooded stranger', spec: { race: 'human', outfit: { main: 'stone1', light: 'stone2', shade: 'stone0', hat: 'hood', hatCol: ['stone1', 'stone0', 'stone2'], legs: 'stone0' } } },
  witch_npc:      { label: 'witch', spec: { race: 'human', hair: 'grey', hairStyle: 'long', cls: 'witch' } },
  wizard_npc:     { label: 'wizard', spec: { race: 'elf', hair: 'white', beard: 'white', cls: 'mage' } },
  drunk_warrior:  { label: 'big warrior', spec: { race: 'human', big: true, hair: 'red', beard: 'red', horns: true, outfit: { main: 'wood2', light: 'wood3', shade: 'wood1', legs: 'stone2', boots: 'wood1', belt: 'stone1', hat: 'helm', weapon: 'axe', cape: 'red1' } } },
  knight_npc:     { label: 'knight', spec: { race: 'human', hair: 'brown', cls: 'knight' } },
  // ---- the story's key characters ----
  pip:            { label: 'Pip Thistlewick (goblin rival)', spec: { race: 'goblin', hair: 'green', hairStyle: 'spiky', outfit: { main: 'gold1', light: 'gold2', shade: 'wood3', legs: 'wood2', hat: 'cap', hatCol: ['red3', 'red2', 'red4'], feather: 'gold3', weapon: 'daggers' } } },
  vesper:         { label: 'Vesper, the Gloam Warden', spec: { race: 'shade', big: true, outfit: { main: 'purp1', light: 'purp2', shade: 'purp0', hat: 'hood', hatCol: ['purp1', 'purp0', 'purp2'], weapon: 'staff', orb: 'purp4', cape: 'purp0', robe: true, trim: 'purp4' } }, light: { r: 60, c: [0.55, 0.3, 0.8] } },
  // ---- monsters & folk of the wilds ----
  goblin:         { label: 'goblin', spec: { race: 'goblin', hair: 'black', outfit: { main: 'wood2', light: 'wood3', shade: 'wood1', legs: 'wood1', weapon: 'daggers' } } },
  bandit:         { label: 'bandit', spec: { race: 'human', hair: 'black', outfit: { main: 'wood1', light: 'wood2', shade: 'wood0', legs: 'stone1', hat: 'hood', hatCol: ['red1', 'red0', 'red2'], mask: 'stone1', weapon: 'sword' } } },
  skeleton:       { label: 'skeleton', spec: { race: 'skeleton', hairStyle: 'bald', outfit: { main: 'stone5', light: 'stone6', shade: 'stone4', legs: 'stone5', boots: 'stone4', belt: 'wood1', weapon: 'sword', shield: ['wood2', 'stone3'] } } },
  mummy:          { label: 'mummy', spec: { race: 'skeleton', hairStyle: 'bald', outfit: { main: 'sand3', light: 'cream', shade: 'sand2', legs: 'sand2', boots: 'sand1', belt: 'gold2', hat: 'hood_light' } } },
  yeti:           { label: 'yeti', spec: { race: 'yeti', hairStyle: 'bald', outfit: { main: 'ghost3', light: 'white', shade: 'ghost2', legs: 'ghost2', boots: 'ghost1', belt: 'ghost2' } } },
  moth_knight:    { label: 'moth-winged knight', spec: { race: 'shade', outfit: { main: 'shadow', light: 'dusk', shade: 'ink', armor: true, hat: 'helm', plume: 'purp4', weapon: 'sword', cape: 'purp2' } }, light: { r: 40, c: [0.4, 0.2, 0.6] } },
  shade:          { label: 'shadow', spec: { race: 'shade', hairStyle: 'bald', outfit: { main: 'purp1', light: 'purp2', shade: 'purp0' } }, light: { r: 30, c: [0.4, 0.2, 0.6] } },
  ghost:          { label: 'ghost', spec: { race: 'banshee', hair: 'silver', hairStyle: 'long', outfit: { main: 'ghost2', light: 'ghost3', shade: 'ghost1', robe: true } }, light: { r: 40, c: [0.3, 0.45, 0.6] } },
  fae:            { label: 'fae', spec: { race: 'elf', hair: 'pink', hairStyle: 'long', legLen: 5, torsoLen: 7, outfit: { main: 'grass4', light: 'grass5', shade: 'grass3', robe: true, trim: 'pink2', hat: 'circlet' } }, light: { r: 40, c: [0.6, 0.4, 0.7] } },
  sand_king:      { label: 'the Sand King', spec: { race: 'skeleton', big: true, hairStyle: 'bald', outfit: { main: 'gold2', light: 'gold3', shade: 'gold1', robe: true, trim: 'teal3', hat: 'crown', weapon: 'staff', orb: 'teal4', cape: 'teal2' } }, light: { r: 50, c: [0.6, 0.5, 0.2] } },
  // ---- creatures (non-humanoid) ----
  rat: { label: 'rat', creature: 'rat' }, giant_rat: { label: 'giant rat', creature: 'rat', scale: 2 },
  wolf: { label: 'wolf', creature: 'wolf' }, slime: { label: 'slime', creature: 'slime' }, spider: { label: 'giant spider', creature: 'spider' },
  bat: { label: 'bat', creature: 'bat', fly: 18 }, crow: { label: 'crow', creature: 'crow' }, dog: { label: 'dog', creature: 'dog' },
  crab: { label: 'crab', creature: 'crab' }, scarab: { label: 'scarab', creature: 'scarab' }, wisp: { label: 'wisp', creature: 'wisp', fly: 10, light: { r: 50, c: [0.4, 0.6, 0.9] } },
  gloam_hound: { label: 'gloam hound', creature: 'gloam_hound', light: { r: 30, c: [0.4, 0.2, 0.6] } }, boar: { label: 'boar', creature: 'boar' },
  dragonling: { label: 'dragonling', creature: 'dragonling', light: { r: 40, c: [0.8, 0.4, 0.2] } },
  cat: { label: 'cat', creature: 'cat' },
};

export const NPC_KINDS = Object.keys(NPC_PRESETS);

// ---- voices: who sounds like a man, a woman, or either ----
// Used when the Dungeon Master doesn't say (the Storybook, older saves). 'm' / 'f' / '' (any voice).
const KIND_GENDER = {
  innkeeper: 'f', villager_man: 'm', villager_woman: 'f', elder: 'm', bard: 'm', farmer: 'm', priestess: 'f',
  queen: 'f', guard: 'm', sailor: 'm', dwarf_miner: 'm', witch_npc: 'f', wizard_npc: 'm', drunk_warrior: 'm',
  knight_npc: 'm', pip: 'm', sand_king: 'm', yeti: 'm', fae: 'f',
};
const KNOWN_GENDER = {
  // the story's regulars (by id or first name)
  mabel: 'f', torvald: 'm', amberlyn: 'f', pip: 'm', maple: 'f', marigold: 'f', meg: 'f', bess: 'f', nettle: 'f',
  orrin: 'f', thistle: 'f', tilly: 'f', brunhild: 'f', saffa: 'f', oda: 'f', fishwife: 'f', biscuit: 'm',
  barnaby: 'm', bill: 'm', bob: 'm', brams: 'm', dorrin: 'm', finn: 'm', hollis: 'm', grumbold: 'm', jasper: 'm',
  vesper: 'f', squeakbeard: 'm', wendel: 'm', hamm: 'm', fennick: 'm', dumpling: 'm', zeffi: 'm', pockets: 'm', snowbert: 'm',
};
const FEMALE_WORDS = /\b(queen|lady|madame|madam|sister|grandmother|granny|mother|ma|aunt|auntie|miss|mrs|princess|duchess|dame|girl|woman|wife|witch|maid|nan)\b/i;
const MALE_WORDS = /\b(king|sir|lord|brother|grandfather|grandpa|father|pa|uncle|mister|mr|prince|duke|boy|man|husband|wizard|lad)\b/i;

/** Best guess at whether a character sounds like a man ('m'), a woman ('f'), or either (''). */
export function guessGender(id = '', name = '', kind = '') {
  const words = `${id} ${name}`.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  for (const w of words) if (KNOWN_GENDER[w]) return KNOWN_GENDER[w];
  if (FEMALE_WORDS.test(name)) return 'f';
  if (MALE_WORDS.test(name)) return 'm';
  return KIND_GENDER[kind] || '';
}
