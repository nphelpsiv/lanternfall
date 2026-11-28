// Lanternfall - the realm of Aldermere: 8 regions, each with 3-4 full-screen locations.
// map: position of the region on the 1920x1080 overworld map.
// Each location's pin is placed relative to its region on the map.

export const REALM_NAME = 'Aldermere';

export const REGIONS = [
  {
    id: 'hearthollow', name: 'Hearthollow', flavor: 'Cozy lantern-lit village',
    biome: 'village', map: { x: 760, y: 560 }, label: [0, -105],
    blurb: 'A crooked little village of thatched roofs and paper lanterns, where the adventure begins.',
    locations: [
      { id: 'hh_square', name: 'Lantern Square', scene: 'village_square', pin: [-40, -46], blurb: 'The village green, strung with festival lanterns around a mossy wishing fountain.' },
      { id: 'hh_tavern', name: 'The Sleeping Griffin', scene: 'tavern', pin: [56, -10], blurb: 'A warm tavern with a crackling hearth, a grumpy dwarf innkeeper and a cat that never wakes up.' },
      { id: 'hh_chapel', name: 'Chapel of Saint Wren', scene: 'chapel', pin: [-62, 26], blurb: 'Candlelit stone chapel with stained-glass birds; Sister Maple heals the hurt here.' },
      { id: 'hh_sewers', name: 'The Underhollow', scene: 'sewers', pin: [20, 44], blurb: 'Dripping brick tunnels below the village, full of echoes, rats and forgotten things.' },
      { id: 'hh_lane', name: 'The Hedgerow Lanes', scene: 'wilds', wild: true, like: 'hh_square', pin: [100, 62], blurb: 'Country lanes between hedgerows and stone walls around the village (out on the road).' },
    ],
  },
  {
    id: 'whisperpine', name: 'Whisperpine Wilds', flavor: 'Ancient evergreen forest',
    biome: 'forest', map: { x: 420, y: 390 }, label: [0, -150],
    blurb: 'Endless dark pines where the trees whisper secrets and fireflies light the paths.',
    locations: [
      { id: 'wp_glade', name: 'Mossheart Glade', scene: 'forest_glade', pin: [-50, 30], blurb: 'A golden clearing with a glowing rune-stone, mushrooms and drifting fireflies.' },
      { id: 'wp_oak', name: 'The Grandmother Oak', scene: 'giant_tree', pin: [40, -40], blurb: 'A tree as big as a castle, old and wise, with a door between her roots.' },
      { id: 'wp_cottage', name: "Old Nettle's Cottage", scene: 'witch_cottage', pin: [70, 40], blurb: 'A crooked witch house on chicken-ish stilts in a misty bog. Bubbling cauldron included.' },
      { id: 'wp_trail', name: 'A Whisperpine Trail', scene: 'wilds', wild: true, like: 'wp_glade', pin: [-10, 75], blurb: 'A winding trail through the whispering pines (out on the road).' },
    ],
  },
  {
    id: 'goldmeadow', name: 'Goldmeadow Vale', flavor: 'Rolling golden fields',
    biome: 'fields', map: { x: 1060, y: 650 }, label: [0, 125],
    blurb: 'Wheat fields, windmills and wild flowers as far as the eye can see - and older things in the hills.',
    locations: [
      { id: 'gm_farm', name: 'Tumbleweed Windmill Farm', scene: 'windmill_farm', pin: [-70, -20], blurb: 'A creaky windmill farm guarded by scarecrows that seem to move when no one looks.' },
      { id: 'gm_stones', name: 'The Hum Stones', scene: 'standing_stones', pin: [50, -55], blurb: 'A ring of humming standing stones where the fae hold midnight court.' },
      { id: 'gm_crossroads', name: "Wayfarer's Crossroads", scene: 'crossroads_camp', pin: [30, 40], blurb: 'A campfire crossroads where caravans, fortune-tellers and travellers meet.' },
      { id: 'gm_road', name: 'The Meadow Road', scene: 'wilds', wild: true, like: 'gm_farm', pin: [140, 10], blurb: 'A dusty road between golden fields and haystacks (out on the road).' },
    ],
  },
  {
    id: 'saltmere', name: 'Saltmere Port', flavor: 'Seaside harbor town',
    biome: 'port', map: { x: 520, y: 845 }, label: [30, 115],
    blurb: 'A salty harbor of gulls, creaking ships, pirates and sea-shanties.',
    locations: [
      { id: 'sm_docks', name: 'Barnacle Docks', scene: 'docks', pin: [10, -40], blurb: 'Busy wooden docks with fishing boats, crates and a very loud harbor master.' },
      { id: 'sm_lighthouse', name: "Gull's Rest Lighthouse", scene: 'lighthouse', pin: [-80, 0], blurb: 'A tall lighthouse on a windy cliff whose great lamp has gone dark.' },
      { id: 'sm_grotto', name: "Smuggler's Grotto", scene: 'sea_cave', pin: [70, 10], blurb: 'A glittering sea cave hideout full of pirate treasure and echoing waves.' },
      { id: 'sm_shore', name: 'The Saltmere Shore', scene: 'wilds', wild: true, like: 'sm_docks', pin: [60, -75], blurb: 'A sandy path along the coast, with waves on one side and dune grass on the other (out on the road).' },
    ],
  },
  {
    id: 'sunscar', name: 'The Sunscar Expanse', flavor: 'Blazing desert of ruins',
    biome: 'desert', map: { x: 1430, y: 820 }, label: [10, 125],
    blurb: 'Red-gold dunes, a mirage market and buried tombs of a forgotten Sand King.',
    locations: [
      { id: 'ss_bazaar', name: 'Mirage Bazaar', scene: 'desert_bazaar', pin: [-80, -30], blurb: 'A colourful oasis market of silk tents, spice, camels and very persuasive merchants.' },
      { id: 'ss_dunes', name: 'The Singing Dunes', scene: 'dunes', pin: [40, -60], blurb: 'Glass-smooth dunes that hum in the wind, half-swallowing giant statues.' },
      { id: 'ss_tomb', name: 'Tomb of the Sand King', scene: 'tomb', pin: [70, 30], blurb: 'A torchlit tomb of riddles, traps, scarabs and one very grumpy, very old king.' },
      { id: 'ss_sands', name: 'The Open Sands', scene: 'wilds', wild: true, like: 'ss_dunes', pin: [-150, -110], blurb: 'Open desert along a half-buried caravan track (out on the road).' },
    ],
  },
  {
    id: 'frostfang', name: 'Frostfang Peaks', flavor: 'Snowy mountain kingdom',
    biome: 'mountains', map: { x: 860, y: 215 }, label: [-10, -95],
    blurb: 'Icy peaks where the dwarves of Ironhearth dig and the yeti sing to the moon.',
    locations: [
      { id: 'ff_hold', name: 'Ironhearth Hold', scene: 'dwarf_hall', pin: [-60, 40], blurb: 'A mighty dwarven hall carved into the mountain, glowing with forges and hot springs.' },
      { id: 'ff_pass', name: 'The Howling Pass', scene: 'snowy_pass', pin: [40, 30], blurb: 'A narrow, windy mountain pass with rope bridges and blizzards.' },
      { id: 'ff_caverns', name: 'The Crystal Caverns', scene: 'crystal_cave', pin: [10, -45], blurb: 'Caves full of singing blue crystals, frozen waterfalls and something that guards them.' },
      { id: 'ff_slopes', name: 'The Snowy Slopes', scene: 'wilds', wild: true, like: 'ff_pass', pin: [-110, 75], blurb: 'A snowy mountain path between pines and boulders (out on the road).' },
    ],
  },
  {
    id: 'brightspire', name: 'Brightspire', flavor: 'The royal castle city',
    biome: 'castle', map: { x: 1250, y: 380 }, label: [0, 75],
    blurb: 'The white-towered royal city, where the Dawnlantern once burned atop the highest spire.',
    locations: [
      { id: 'bs_courtyard', name: 'The Castle Courtyard', scene: 'castle_courtyard', pin: [-70, 40], blurb: 'Banners, guards, a statue of the first queen and a fountain of silver water.' },
      { id: 'bs_throne', name: 'The Throne of Dawn', scene: 'throne_room', pin: [10, -50], blurb: 'A grand hall of stained glass where the Queen holds court - now dim and worried.' },
      { id: 'bs_dungeon', name: 'The Under-Keep', scene: 'dungeon_cells', pin: [75, 30], blurb: 'Damp dungeon cells beneath the castle. Easy to get into. Hard to get out of.' },
      { id: 'bs_road', name: "The Queen's Road", scene: 'wilds', wild: true, like: 'bs_courtyard', pin: [-120, 90], blurb: 'The cobbled royal road leading to and from the castle city (out on the road).' },
    ],
  },
  {
    id: 'gloamreach', name: 'The Gloamreach', flavor: 'Land of creeping shadow',
    biome: 'shadow', map: { x: 1660, y: 330 }, label: [10, 125],
    blurb: 'Where the Gloam began: grey ash, whispering mist and the Obsidian Spire of the villain.',
    locations: [
      { id: 'gr_wastes', name: 'The Ashen Hush', scene: 'ashen_wastes', pin: [-80, 30], blurb: 'A silent grey wasteland of dead trees and floating, lost lanterns.' },
      { id: 'gr_gate', name: 'Gate of the Obsidian Spire', scene: 'spire_gate', pin: [0, -40], blurb: 'Huge black gates guarded by moth-winged knights beneath a purple sky.' },
      { id: 'gr_heart', name: 'The Lantern Heart', scene: 'spire_heart', pin: [70, 10], blurb: 'The top of the Spire: a starry void and the shattered Dawnlantern itself.' },
      { id: 'gr_road', name: 'The Grey Road', scene: 'wilds', wild: true, like: 'gr_wastes', pin: [-150, 60], blurb: 'A grey road through ash and dead trees at the edge of the Gloam (out on the road).' },
    ],
  },
];

// Roads between regions (travel routes on the map)
export const ROADS = [
  ['hearthollow', 'whisperpine'],
  ['hearthollow', 'goldmeadow'],
  ['hearthollow', 'saltmere'],
  ['whisperpine', 'frostfang'],
  ['whisperpine', 'saltmere'],
  ['goldmeadow', 'brightspire'],
  ['goldmeadow', 'sunscar'],
  ['frostfang', 'brightspire'],
  ['brightspire', 'gloamreach'],
  ['sunscar', 'gloamreach'],
];

export const LOCATIONS = Object.fromEntries(
  REGIONS.flatMap(rg => rg.locations.map(l => [l.id, { ...l, region: rg.id }]))
);
export const REGION_BY_ID = Object.fromEntries(REGIONS.map(r => [r.id, r]));

/** The plain "on the road" stretch of each region (used whenever the party is between places). */
export const WILD_BY_REGION = Object.fromEntries(REGIONS.map(r => [r.id, r.locations.find(l => l.wild)?.id]));
/** The named places of a region (everything except its "on the road" stretch). */
export const placesOf = regionId => (REGION_BY_ID[regionId]?.locations || []).filter(l => !l.wild);
