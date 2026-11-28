// Lanternfall - "on the road" scenes: one plain, re-usable outdoor stretch for every region.
// When the story says the party has left a place but hasn't reached the next one yet (walking a
// lane, crossing open sand, camping by the trail, an ambush on the way), the game shows one of
// these instead of leaving everyone standing in the room they just left.
// Every one has the same layout: a road across the middle of the screen (in from the left, out to
// the right), a camp spot in front, a landmark behind, and two spots off to the sides.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { crate, barrel, sack, frac } from '../props.js';
import { pine, bush, fence, cart, lampPost } from '../exterior.js';
import { oak, signpost } from '../village.js';
import { forestFloor, fern, tallGrass, berryBush, log, stump, rock, mushroomRing, bareTree, waterArea } from '../forest.js';
import { meadowGround, wheatPlot, haystack, scarecrow, campfire } from '../fields.js';
import { desertSand, dune, palm, sandColumn, obelisk } from '../desert.js';
import { snowGround, snowPine, snowRock } from '../frost.js';
import { pennant, topiary } from '../castle.js';
import { SEA, gull, lobsterPots } from '../coast.js';
import { ashGround, deadLamp, lostLanterns, moths } from '../gloam.js';
import { crystals } from '../cave.js';

const OX = 480, OY = 64;
/** Signed distance (world units) from the road, which runs across the screen along x + y = 18. */
const roadD = (x, y) => (x + y - 18 + 0.7 * Math.sin((x - y) * 0.27) + 0.3 * Math.sin((x - y) * 0.9 + 1)) / 1.414;
const SPOTS = {
  road_in:  [1.0, 16.6], road: [9.0, 9.0], road_out: [16.8, 1.0],
  camp:     [11.6, 11.8], landmark: [5.4, 5.6], side_a: [6.6, 13.4], side_b: [14.0, 8.8],
};

/** Road surfaces. */
const ROADS = {
  dirt: (wx, wy) => { const n = fbm(wx * 1.4, wy * 1.4, 12), h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), 5); return h < 0.03 ? C.stone3 : n > 0.6 ? C.wood4 : n > 0.4 ? C.wood3 : C.wood2; },
  trail: (wx, wy) => { const h = hash2(Math.floor(wx * 12), Math.floor(wy * 12), 6); return h < 0.04 ? C.grass2 : fbm(wx, wy, 8) > 0.55 ? C.wood3 : C.wood2; },
  sand: (wx, wy) => (hash2(Math.floor(wx * 10), Math.floor(wy * 10), 2) < 0.5 ? C.sand2 : C.sand3),
  snow: (wx, wy) => (hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.45 ? (hash2(Math.floor(wx * 5), Math.floor(wy * 5), 3) < 0.15 ? C.ghost1 : C.ghost2) : C.ghost3),
  cobble: (wx, wy) => {
    const u = (wx - wy) * 1.6, v = (wx + wy) * 1.6 + (Math.floor((wx - wy) * 1.6) & 1) * 0.5;
    if (frac(u) < 0.1 || frac(v) < 0.1) return C.stone2;
    const h = hash2(Math.floor(u), Math.floor(v), 4); return h < 0.3 ? C.stone3 : h < 0.85 ? C.stone4 : C.stone5;
  },
  ash: (wx, wy) => {
    if (fbm(wx * 0.6, wy * 0.6, 5) > 0.62) return null;
    const u = (wx - wy) * 1.5, v = (wx + wy) * 1.5, h = hash2(Math.floor(u), Math.floor(v), 3);
    if (frac(u) < 0.1 || frac(v) < 0.1) return C.stone1;
    return h < 0.3 ? C.stone3 : h < 0.85 ? C.stone4 : C.stone2;
  },
};

/** Spread props over the scene, keeping the road, the named spots and the screen edges clear. */
function scatter(seed, n, pick) {
  const out = [];
  n = Math.round(n * 1.5);
  for (let i = 0; out.length < n && i < n * 12; i++) {
    const x = -4 + hash2(i, 1, seed) * 32, y = -4 + hash2(i, 2, seed) * 32;
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 0 || sx > 960 || sy < 30 || sy > 560) continue;
    if (Math.abs(roadD(x, y)) < 1.7) continue;
    if (Object.values(SPOTS).some(([px, py]) => Math.hypot(x - px, y - py) < 1.7)) continue;
    if (out.some(([ox, oy]) => Math.hypot(x - ox, y - oy) < 1.5)) continue;
    const front = x + y > 25 && x + y < 30;   // just in front of the walking area: keep it low so it doesn't hide anyone
    out.push([x, y, hash2(i, 3, seed), front, i]);
  }
  for (const p of out) pick(...p);
}

function wild(cfg) {
  const ground = cfg.ground, road = ROADS[cfg.road];
  const isWater = cfg.water || (() => false);
  const groundAt = (wx, wy) => {
    if (isWater(wx, wy)) return null;
    const d = Math.abs(roadD(wx, wy)) + (fbm(wx, wy, 6) - 0.5) * 0.3;
    if (d < cfg.width) { const r = road(wx, wy); if (r) return r; }
    if (cfg.edge && d < cfg.width + 0.18) return cfg.edge;
    return ground(wx, wy);
  };
  const def = {
    id: cfg.id,
    name: cfg.name,
    origin: [OX, OY],
    ambient: [[0.5, 0.5, 0.62]],
    vignette: 0.6,
    size: [18, 18],
    time: 'day',
    weather: cfg.weather,
    exterior: [0],
    zoneAt: () => 0,
    heightAt: () => 0,
    nav: { x0: -6, y0: -6, x1: 26, y1: 26 },
    walkable(x, y) {
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      return sx > 40 && sx < 920 && sy > 120 && sy < 520 && !isWater(x, y);
    },
    focus: [9, 9],
    start: 'road',
    arrive: 'road_in',
    generic: true,
    pois: Object.fromEntries(Object.entries(SPOTS).map(([id, [x, y]]) => [id, { x, y, label: cfg.labels[id] }])),
    exits: [
      'back the way you came, along the road to the west (road_in)',
      'on along the road to the east (road_out)',
      'this is a stretch of open country between places: use travel to reach any real location in this region or a neighbouring one',
    ],
    fx: cfg.fx || [],
    build(B, iso) {
      B.zone = 0;
      if (cfg.water) waterArea(B, isWater, -6, -6, 30, 30, { flow: [0.05, 0.1], cols: SEA });
      B.add(-3e5, () => iso.box(-24, -24, -4, 72, 72, 4, { top: groundAt }, -3e5));
      cfg.build(B, iso);
    },
  };
  return def;
}

// ============================================================ the eight regions
const HH = wild({
  id: 'hh_lane', name: 'The Hedgerow Lanes', road: 'dirt', width: 0.85, ground: meadowGround(21), edge: C.grass2,
  labels: {
    road_in: 'where the lane comes in from the west', road: 'the middle of the lane, by the old signpost', road_out: 'where the lane bends away east',
    camp: 'a grassy bank with a ring of stones for a campfire', landmark: 'beneath the big old oak tree', side_a: 'by the stone well and the cart', side_b: 'the stile in the hedge',
  },
  fx: [{ type: 'leaves', area: [-2, -2, 22, 22], rate: 1.2 }, { type: 'birds', area: [-2, -2, 22, 22], rate: 0.2 }],
  build(B) {
    oak(B, 5.0, 4.6, 92, 3); signpost(B, 8.6, 7.4, [{ dir: 'l', z: 34 }, { dir: 'r', z: 27 }]);
    campfire(B, 12.2, 12.6); for (const [x, y] of [[11.0, 12.9], [13.0, 11.6]]) rock(B, x, y, 0.4, Math.round(x * 3), true);
    cart(B, 5.6, 14.2); barrel(B, 8.2, 14.6, 0, 0.8);
    fence(B, 'x', 11.0, 13.6, 2.2, 14); bush(B, 14.6, 7.0, 1.1);
    scatter(11, 26, (x, y, r, front, i) => {
      if (front) return r < 0.5 ? tallGrass(B, x, y, 3, i) : rock(B, x, y, 0.5, i, true);
      if (r < 0.35) oak(B, x, y, 64 + r * 60, i);
      else if (r < 0.6) bush(B, x, y, 0.8 + r);
      else if (r < 0.75) berryBush(B, x, y, 0.9, 'red3', i);
      else tallGrass(B, x, y, 4, i);
    });
  },
});

const WP = wild({
  id: 'wp_trail', name: 'A Whisperpine Trail', road: 'trail', width: 0.7, ground: forestFloor(0.45, 9), edge: C.grass1,
  labels: {
    road_in: 'where the trail comes out of the trees to the west', road: 'the middle of the forest trail', road_out: 'where the trail vanishes between the pines to the east',
    camp: 'a mossy hollow, good for a quick camp', landmark: 'a huge fallen log, hollow inside', side_a: 'a ring of red mushrooms in the ferns', side_b: 'an old stump with a face carved in it',
  },
  fx: [{ type: 'fireflies', area: [0, 0, 18, 18], n: 14 }, { type: 'leaves', area: [-2, -2, 22, 22], rate: 0.8 }],
  build(B) {
    log(B, 3.6, 3.8, 3.2, 'x', 0.45, true); stump(B, 15.0, 8.0, 0.5, 12, true);
    mushroomRing(B, 6.6, 13.6, 0.9, 10, 4);
    for (const [x, y] of [[10.6, 12.6], [12.8, 11.0]]) rock(B, x, y, 0.5, Math.round(x * 3), true);
    scatter(12, 34, (x, y, r, front, i) => {
      if (front) return r < 0.6 ? fern(B, x, y, 0.9, i) : rock(B, x, y, 0.5, i, true);
      if (r < 0.6) pine(B, x, y, 70 + r * 50, i);
      else if (r < 0.8) fern(B, x, y, 1.1, i);
      else berryBush(B, x, y, 0.9, 'blue4', i);
    });
  },
});

const GM = wild({
  id: 'gm_road', name: 'The Meadow Road', road: 'dirt', width: 0.85, ground: meadowGround(33, ['gold3', 'white', 'red4']), edge: C.grass3,
  labels: {
    road_in: 'where the road comes in over the hill to the west', road: 'the middle of the dusty road', road_out: 'where the road runs on east between the fields',
    camp: 'a spot beside a haystack, good for a rest', landmark: 'the edge of a wheat field (a scarecrow watches)', side_a: 'a crooked milestone in the grass', side_b: 'a big round haystack',
  },
  fx: [{ type: 'birds', area: [-2, -2, 22, 22], rate: 0.25 }, { type: 'dust', area: [-2, -2, 22, 22], n: 12, zmax: 60, col: 'gold3' }],
  build(B) {
    wheatPlot(B, 1.0, 1.0, 5.6, 4.0, 14); scarecrow(B, 6.2, 6.4, 2, 'red2');
    haystack(B, 15.0, 10.0, 1.1); haystack(B, 12.4, 13.6, 0.8); campfire(B, 12.4, 12.4);
    signpost(B, 7.2, 12.6, [{ dir: 'r', z: 34 }]);
    wheatPlot(B, 11.5, -3.5, 3.6, 3.4, 14);
    scatter(13, 22, (x, y, r, front, i) => {
      if (front) return tallGrass(B, x, y, 3, i, ['grass4', 'gold2', 'grass3']);
      if (r < 0.2) oak(B, x, y, 60 + r * 50, i);
      else if (r < 0.45) haystack(B, x, y, 0.6 + r * 0.5);
      else if (r < 0.7) bush(B, x, y, 0.8);
      else tallGrass(B, x, y, 4, i, ['grass4', 'gold2', 'grass3']);
    });
  },
});

const seaAt = (x, y) => x + y > 26.5 + 1.2 * Math.sin((x - y) * 0.3) + (fbm(x * 0.5, y * 0.5, 4) - 0.5) * 1.2;
const beach = desertSand(41);
const SM = wild({
  id: 'sm_shore', name: 'The Saltmere Shore', road: 'sand', width: 0.75,
  ground: (x, y) => (x + y > 24.6 ? (hash2(Math.floor(x * 10), Math.floor(y * 10), 7) < 0.5 ? C.sand3 : C.cream) : x + y < 13 ? meadowGround(44)(x, y) : beach(x, y)),
  water: seaAt,
  labels: {
    road_in: 'where the shore path comes in from the west', road: 'the middle of the sandy shore path', road_out: 'where the path follows the coast away east',
    camp: 'the beach, right by the waves', landmark: 'the dune grass up on the bank', side_a: 'a pile of driftwood and old lobster pots', side_b: 'a cluster of barnacled rocks',
  },
  fx: [{ type: 'birds', area: [-2, -2, 22, 22], rate: 0.35 }],
  build(B) {
    log(B, 5.0, 14.2, 2.2, 'x', 0.3, false); lobsterPots(B, 7.6, 14.0, 3);
    for (const [x, y, s] of [[14.0, 9.6, 0.9], [15.0, 10.4, 0.6], [13.2, 10.0, 0.5]]) rock(B, x, y, s, Math.round(x * 5), false);
    crate(B, 11.0, 13.4, 0, 0.6); gull(B, 13.0, 14.0, 60, 2); gull(B, 6.0, 10.0, 80, 5);
    scatter(14, 24, (x, y, r, front, i) => {
      if (seaAt(x, y) || x + y > 25) return;
      if (x + y < 13 && r < 0.4) return pine(B, x, y, 60 + r * 40, i);
      if (r < 0.7) tallGrass(B, x, y, 4, i, ['grass4', 'sand2', 'grass3']);
      else rock(B, x, y, 0.5, i, false);
    });
  },
});

const SS = wild({
  id: 'ss_sands', name: 'The Open Sands', road: 'sand', width: 0.6, ground: desertSand(52), edge: C.sand1,
  labels: {
    road_in: 'where the caravan track comes in from the west', road: 'the middle of the caravan track (half buried in sand)', road_out: 'where the track disappears into the dunes to the east',
    camp: 'the shade of a lonely palm tree', landmark: 'a broken stone column, sticking out of a dune', side_a: 'a big red rock, hot from the sun', side_b: 'a toppled obelisk covered in old carvings',
  },
  fx: [{ type: 'dust', area: [-2, -2, 22, 22], n: 26, zmax: 50, col: 'sand3' }],
  build(B) {
    sandColumn(B, 5.4, 4.6, 80, true); palm(B, 13.8, 11.2, 84, 3, 0.3);
    obelisk(B, 14.0, 8.0, 80, true); rock(B, 6.4, 14.2, 1.1, 7, false);
    dune(B, 2.0, 1.0, 3.2, 2.2, 40, 2); dune(B, 15.0, -2.0, 3.6, 2.4, 46, 5);
    scatter(15, 14, (x, y, r, front, i) => {
      if (front) return r < 0.5 ? rock(B, x, y, 0.4, i, false) : null;
      if (r < 0.4) rock(B, x, y, 0.7 + r, i, false);
      else if (r < 0.55) palm(B, x, y, 70 + r * 30, i, 0.2);
      else rock(B, x, y, 0.6, i, false);
    });
  },
});

const FF = wild({
  id: 'ff_slopes', name: 'The Snowy Slopes', road: 'snow', width: 0.8, ground: snowGround(61), weather: 'snow',
  labels: {
    road_in: 'where the mountain path climbs in from the west', road: 'the middle of the snowy path', road_out: 'where the path winds on up the mountain to the east',
    camp: 'a sheltered spot behind the boulders', landmark: 'a stand of tall snowy pines', side_a: 'a half-buried sled and some crates', side_b: 'a big frosty boulder',
  },
  fx: [{ type: 'dust', area: [-4, -4, 26, 26], n: 24, zmax: 90, col: 'white' }],
  build(B) {
    snowPine(B, 4.8, 4.4, 96, 2); snowPine(B, 6.4, 3.2, 80, 3); snowRock(B, 14.2, 8.6, 1.2, 4);
    for (const [x, y] of [[10.8, 12.6], [12.8, 11.0]]) snowRock(B, x, y, 0.6, Math.round(x * 3));
    crate(B, 6.0, 14.0, 0, 0.6); crate(B, 6.8, 14.6, 0, 0.5); sack(B, 7.6, 13.6, 'ghost2');
    scatter(16, 28, (x, y, r, front, i) => {
      if (front) return snowRock(B, x, y, 0.5, i);
      if (r < 0.65) snowPine(B, x, y, 66 + r * 46, i);
      else snowRock(B, x, y, 0.7 + r * 0.5, i);
    });
  },
});

const BS = wild({
  id: 'bs_road', name: "The Queen's Road", road: 'cobble', width: 0.95, ground: meadowGround(71, ['white', 'gold3', 'blue5']), edge: C.stone2,
  labels: {
    road_in: 'where the cobbled road comes in from the west', road: 'the middle of the Queen\'s Road, by a lamp post', road_out: 'where the road runs on toward the castle',
    camp: 'a grassy verge with a stone bench-rock', landmark: 'a row of royal banners on tall poles', side_a: 'a parked wagon with a broken wheel', side_b: 'a neatly clipped hedge',
  },
  fx: [{ type: 'birds', area: [-2, -2, 22, 22], rate: 0.25 }, { type: 'leaves', area: [-2, -2, 22, 22], rate: 0.6 }],
  build(B) {
    for (const [x, y] of [[4.0, 6.4], [5.8, 4.6], [7.6, 2.8]]) pennant(B, x, y, 80, ['blue3', 'gold3']);
    lampPost(B, 9.4, 7.0, 56, 120); lampPost(B, 3.6, 12.4, 56, 120);
    cart(B, 5.4, 13.6); topiary(B, 15.0, 9.6, 'cone', 44); topiary(B, 15.8, 8.2, 'ball', 30);
    rock(B, 12.4, 12.6, 0.8, 9, true);
    scatter(17, 22, (x, y, r, front, i) => {
      if (front) return r < 0.5 ? tallGrass(B, x, y, 3, i) : null;
      if (r < 0.35) oak(B, x, y, 66 + r * 50, i);
      else if (r < 0.7) bush(B, x, y, 0.9);
      else tallGrass(B, x, y, 4, i);
    });
  },
});

const GR = wild({
  id: 'gr_road', name: 'The Grey Road', road: 'ash', width: 0.85, ground: ashGround(81), weather: 'ash',
  labels: {
    road_in: 'where the grey road comes in from the west', road: 'the middle of the grey road, between dead lamps', road_out: 'where the road fades into the purple mist to the east',
    camp: 'a ring of cold stones (no fire will burn properly here)', landmark: 'a dead tree hung with lost lanterns', side_a: 'a toppled cart, covered in ash', side_b: 'a cluster of black, humming crystals',
  },
  fx: [{ type: 'dust', area: [-2, -2, 24, 24], n: 30, zmax: 90, col: 'stone4' }, { type: 'motes', area: [12, 6, 16, 10], rate: 1.2, cols: ['purp3', 'purp4'] }],
  build(B) {
    bareTree(B, 5.2, 4.8, 120, 3, ['stone1', 'stone2', 'stone0'], 5);
    lostLanterns(B, [{ x: 4.2, y: 6.6, z: 70 }, { x: 6.4, y: 4.0, z: 96 }, { x: 9.0, y: 4.4, z: 120 }, { x: 13.0, y: 12.4, z: 64 }], 3);
    moths(B, 5.4, 5.0, 90, 1.0, 5, 2);
    for (const [y, tilt] of [[3.4, 0], [7.4, 0.12], [11.4, -0.1]]) deadLamp(B, 18 - y - 1.2, y - 1.2, 60, Math.round(y * 3), tilt);
    crystals(B, 15.0, 9.4, 7, 12, ['ink', 'purp1', 'purp3'], [0.6, 0.3, 0.9], 1.4);
    crate(B, 5.6, 13.6, 0, 0.6); barrel(B, 7.4, 14.4, 0, 0.7);
    for (const [x, y] of [[10.8, 12.6], [12.8, 11.0], [11.6, 12.8]]) rock(B, x, y, 0.4, Math.round(x * 7), false);
    scatter(18, 18, (x, y, r, front, i) => {
      if (front) return rock(B, x, y, 0.4, i, false);
      if (r < 0.45) bareTree(B, x, y, 70 + r * 50, i, ['stone1', 'stone2', 'stone0'], 4);
      else rock(B, x, y, 0.6, i, false);
    });
  },
});

export const WILDS = { hh_lane: HH, wp_trail: WP, gm_road: GM, sm_shore: SM, ss_sands: SS, ff_slopes: FF, bs_road: BS, gr_road: GR };
