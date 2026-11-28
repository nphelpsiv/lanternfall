// Whisperpine Wilds - Mossheart Glade. A moonlit clearing ringed by ancient pines: a glowing rune-stone
// on a mossy mound, a fairy ring of red mushrooms, a babbling brook that widens into a lily pool, a
// plank bridge on the path to the Grandmother Oak, a hollow log, a stump with a carved face, berry
// bushes, and three paths (south to Hearthollow, north-east to the Oak, west to the bog).

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { pine, bush } from '../exterior.js';
import { oak, signpost } from '../village.js';
import {
  polyDist, forestFloor, pathDirt, waterArea, lilyPads, fern, tallGrass, reeds, mushroomRing, berryBush,
  log, stump, rock, runeStone, boardwalk,
} from '../forest.js';

const OX = 480, OY = 100;
const CX = 8, CY = 8.4, CLEAR = 5.4;
const brook = polyDist([[17, -6], [14, -1], [13.4, 3], [15, 6.5], [14.2, 11], [15.6, 16], [14.5, 24], [15, 30]]);
const PATHS = [
  polyDist([[-3, 23], [3, 14.5], [6.4, 10.6], [8, 9.6]]),                  // south to Hearthollow
  polyDist([[9.2, 7.2], [11.5, 3.6], [13.2, 1.5], [15.6, 1.2], [17.5, -3], [20, -8]]),   // north-east to the Oak
  polyDist([[6.8, 7.6], [3, 5.8], [-1, 5.4], [-7, 4]]),                    // west to the bog
];
const pathD = (x, y) => Math.min(PATHS[0](x, y), PATHS[1](x, y), PATHS[2](x, y));
const isWater = (x, y) => brook(x, y) < 0.62 + (fbm(x * 0.8, y * 0.8, 4) - 0.5) * 0.35 || Math.hypot((x - 15.4) / 1.25, (y - 6.9) / 1.0) < 1.6;
const onBridge = (x, y) => x > 12.4 && x < 15.3 && y > 0.95 && y < 1.95;
const forest = forestFloor(0.35, 3), meadow = forestFloor(0.95, 5);

function groundAt(wx, wy) {
  if (isWater(wx, wy)) return null;
  const pd = pathD(wx, wy) + (fbm(wx, wy, 6) - 0.5) * 0.35;
  if (pd < 0.55) return pathDirt(wx, wy);
  const cd = Math.hypot(wx - CX, wy - CY);
  const md = Math.hypot((wx - CX) / 1.6, (wy - CY) / 1.4);
  if (md < 1) return hash2(Math.floor(wx * 14), Math.floor(wy * 14), 2) < 0.5 ? C.moss : C.grass3;      // the rune mound
  if (cd < CLEAR + (fbm(wx * 0.5, wy * 0.5, 7) - 0.5) * 2) {
    const f = hash2(Math.floor(wx * 12), Math.floor(wy * 12), 9);
    if (f < 0.012) return C.gold3;                                                                      // golden starflowers
    if (f < 0.018) return C.white;
    return meadow(wx, wy);
  }
  if (brook(wx, wy) < 0.95 && !isWater(wx, wy)) return hash2(Math.floor(wx * 10), Math.floor(wy * 10), 3) < 0.4 ? C.stone2 : C.wood1;   // muddy bank
  return forest(wx, wy);
}

export const GLADE = {
  id: 'wp_glade',
  name: 'Mossheart Glade',
  origin: [OX, OY],
  ambient: [[0.42, 0.44, 0.62]],
  vignette: 0.7,
  size: [16, 16],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => (onBridge(x, y) ? 2 : 0),
  nav: { x0: -12, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 60 || sy > 525) return false;
    return onBridge(x, y) || !isWater(x, y);
  },
  focus: [CX, CY],
  start: 'center',
  arrive: 'path_south',
  pois: {
    center:     { x: 7.6, y: 11.6, label: 'the middle of the glade' },
    rune_stone: { x: 9.0, y: 9.6, label: 'the glowing rune-stone on its mossy mound' },
    fairy_ring: { x: 11.4, y: 11.0, label: 'the fairy ring of red mushrooms' },
    pool:       { x: 13.4, y: 7.8, label: 'the edge of the lily pool' },
    brook:      { x: 13.0, y: 11.8, label: 'the bank of the babbling brook' },
    bridge:     { x: 13.9, y: 1.45, label: 'the plank bridge over the brook' },
    hollow_log: { x: 5.7, y: 12.4, label: 'the end of a big hollow log (something could hide inside)' },
    stump:      { x: 10.8, y: 14.4, label: 'an old stump with a face carved into it' },
    berries:    { x: 5.4, y: 4.4, label: 'a bush heavy with moonberries' },
    signpost:   { x: 7.0, y: 10.4, label: 'the crooked old signpost' },
    path_south: { x: 2.2, y: 16.0, label: 'the path south (back to Hearthollow)' },
    path_oak:   { x: 16.6, y: -1.4, label: 'the path north-east (to the Grandmother Oak)' },
    path_bog:   { x: -0.8, y: 5.4, label: "the boggy path west (to Old Nettle's Cottage)" },
  },
  exits: [
    'south along the path back to Hearthollow (hh_square)',
    'north-east over the plank bridge to the Grandmother Oak (wp_oak)',
    "west along the boggy path to Old Nettle's Cottage (wp_cottage)",
  ],
  fx: [
    { type: 'fireflies', area: [3, 4, 13, 14], n: 26, col: 'grass6' },
    { type: 'fireflies', area: [-4, -2, 20, 22], n: 14, col: 'fire4' },
    { type: 'sparkles', area: [7, 7.4, 9, 9.4], rate: 3, zmax: 70, cols: ['teal4', 'blue6', 'white'] },
    { type: 'motes', area: [10.4, 10, 12.6, 12], rate: 1.5, cols: ['gold3', 'pink2', 'white'] },
    { type: 'leaves', area: [-4, -4, 22, 22], rate: 1.2, cols: ['grass4', 'grass3', 'gold2', 'wood4'] },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, isWater, 8, -10, 22, 32, { flow: [-0.15, 0.6], cols: { deep: 'blue1', mid: 'teal2', hi: 'teal3', glint: 'blue5', shore: 'stone3' } });
    B.add(-3e5, () => iso.box(-16, -16, -4, 50, 50, 4, { top: groundAt }, -3e5));

    // ---------------- the glade ----------------
    B.light(CX, CY + 1, 90, 280, [0.32, 0.38, 0.6], 0);                                 // moonlight on the clearing
    runeStone(B, CX, CY, 52);
    mushroomRing(B, 11.5, 11.1, 1.15, 13, 4);
    stump(B, 10.2, 13.6, 0.5, 9, true);
    log(B, 1.8, 11.6, 3.4, 'x', 0.4, true);
    berryBush(B, 4.6, 4.2, 1.2, 'blue4', 2); berryBush(B, 3.4, 9.0, 0.9, 'red3', 5);
    rock(B, 11.9, 5.0, 1.0, 2); rock(B, 3.6, 14.6, 0.8, 7); rock(B, 12.2, 15.4, 0.7, 9);
    signpost(B, 6.5, 9.9, [{ dir: 'l', z: 34 }, { dir: 'r', z: 28 }]);
    for (const [x, y, s] of [[5.0, 7.2, 1], [10.5, 6.2, 0.8], [3.2, 12.9, 1], [9.0, 14.6, 0.9], [12.6, 9.0, 0.8], [6.2, 14.4, 0.7]]) tallGrass(B, x, y, 3, Math.round(x * 7 + y));
    for (const [x, y, s] of [[2.6, 7.6, 1.1], [12.9, 13.8, 1], [4.4, 2.2, 1], [1.4, 9.6, 0.9], [10.4, 3.4, 0.9], [7.4, 15.4, 1]]) fern(B, x, y, s, Math.round(x * 5 + y));

    // ---------------- brook, pool, bridge ----------------
    lilyPads(B, 15.3, 6.9, 7, 0.9, 3);
    reeds(B, 16.6, 5.6, 9, 2); reeds(B, 13.5, 4.4, 6, 5); reeds(B, 13.4, 13.6, 7, 8);
    boardwalk(B, 12.4, 0.95, 15.3, 1.95, 2.5);
    log(B, 14.0, 17.4, 2.6, 'x', 0.3);                                                 // a fallen trunk across the brook downstream
    rock(B, 16.4, 9.2, 0.6, 11); rock(B, 13.0, 2.8, 0.5, 13, false);

    // ---------------- the old wood all around ----------------
    const taken = [];
    for (let gy = -14; gy < 32; gy += 1.7) for (let gx = -14; gx < 32; gx += 1.7) {
      const x = gx + (hash2(gx, gy, 1) - 0.5) * 1.4, y = gy + (hash2(gx, gy, 2) - 0.5) * 1.4;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < -60 || sx > 1020 || sy < -20 || sy > 640) continue;
      if (Math.hypot(x - CX, y - CY) < CLEAR + 1.2 || pathD(x, y) < 1.5 || brook(x, y) < 1.3 || Math.hypot(x - 15.4, y - 6.9) < 2.6) continue;
      const front = x + y > 23;
      if (front && Math.abs(x - y) < 10) continue;                                        // keep the view open at the front
      if (hash2(gx, gy, 3) > 0.62) continue;
      const h = front ? 64 + hash2(gx, gy, 4) * 20 : 78 + hash2(gx, gy, 4) * 46;
      if (hash2(gx, gy, 6) < 0.12 && !front) oak(B, x, y, h * 0.75, Math.floor(hash2(gx, gy, 5) * 9));
      else pine(B, x, y, h, Math.floor(hash2(gx, gy, 5) * 20));
      taken.push([x, y]);
    }
    for (let i = 0; i < 40; i++) {
      const x = -6 + hash2(i, 1, 44) * 28, y = -6 + hash2(i, 2, 44) * 28;
      if (Math.hypot(x - CX, y - CY) < CLEAR - 0.5 || pathD(x, y) < 1 || brook(x, y) < 1.1 || taken.some(([a, b]) => Math.hypot(a - x, b - y) < 0.9)) continue;
      if (i % 3 === 0) bush(B, x, y, 0.8 + hash2(i, 3, 44) * 0.5); else fern(B, x, y, 0.8 + hash2(i, 3, 44) * 0.5, i);
    }
  },
};
