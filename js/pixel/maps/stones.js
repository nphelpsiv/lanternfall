// Goldmeadow Vale - The Hum Stones. A ring of rune-carved standing stones on a heather hilltop. The runes
// pulse in a wave that travels round the ring, rings of light roll out from the spiral altar, the fae
// court's toadstool thrones glow, a grassy barrow waits behind a great stone gate, and a wishing
// hawthorn flutters with ribbons. Tracks lead west down to the farm and south to the Crossroads.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { pine, bush } from '../exterior.js';
import { polyDist, pathDirt, tallGrass, rock, bareTree, fern } from '../forest.js';
import { meadowGround, trilithon } from '../fields.js';
import { standingStone, fallenStone, altarStone, humRipples, toadstool, barrow, stoneWall, ribbons } from '../megaliths.js';

const OX = 480, OY = 100;
const RC = [9, 8.6], RING = 5.2;
const BARROW = [-1.5, 3.4];
const TREE = [15.6, 3.2];
const PATHS = [
  polyDist([[6.4, 10.6], [2, 12.4], [-4, 13.4], [-14, 15]]),       // west, down to the farm
  polyDist([[11.4, 11.2], [13.8, 14.8], [16.4, 19], [19, 25]]),    // south to the Crossroads
  polyDist([[5.6, 6.6], [2.4, 6.6], [BARROW[0], BARROW[1] + 2.7]]),  // up to the barrow door
];
const pathD = (x, y) => Math.min(...PATHS.map(f => f(x, y)));
const heath = meadowGround(7, ['purp4', 'purp3', 'pink2', 'white', 'gold3']);

function groundAt(wx, wy) {
  const pd = pathD(wx, wy) + (fbm(wx, wy, 6) - 0.5) * 0.3;
  if (pd < 0.5) return pathDirt(wx, wy);
  const rd = Math.hypot(wx - RC[0], wy - RC[1]);
  if (rd < RING + 0.9) {                                                         // close-cropped turf inside the ring
    if (Math.abs(rd - RING) < 0.35 && hash2(Math.floor(wx * 10), Math.floor(wy * 10), 3) < 0.5) return C.stone2;   // worn circle
    const n = fbm(wx * 0.8, wy * 0.8, 2);
    if (hash2(Math.floor(wx * 14), Math.floor(wy * 14), 5) < 0.01) return C.white;
    return n > 0.55 ? C.grass4 : n > 0.4 ? C.grass3 : C.grass2;
  }
  // heather thickens and darkens as the hill falls away
  const edge = Math.hypot(wx - RC[0], wy - RC[1]) / 13;
  if (edge > 1 && hash2(Math.floor(wx * 8), Math.floor(wy * 8), 9) < Math.min(0.7, (edge - 1) * 2)) return C.grass1;
  return heath(wx, wy);
}

export const STONES = {
  id: 'gm_stones',
  name: 'The Hum Stones',
  origin: [OX, OY],
  ambient: [[0.5, 0.52, 0.72]],
  vignette: 0.5,
  size: [18, 18],
  time: 'night',
  weather: 'mist',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -14, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 80 && sy < 525;
  },
  focus: RC,
  start: 'center',
  arrive: 'path_farm',
  pois: {
    center:      { x: 9.6, y: 10.4, label: 'inside the ring of stones' },
    altar:       { x: 9.8, y: 9.8, label: 'the spiral altar stone at the heart of the ring' },
    thrones:     { x: 8.2, y: 8.0, label: 'the three toadstool thrones of the fae court' },
    gate:        { x: 5.6, y: 6.0, label: 'the great stone gateway at the back of the ring' },
    barrow:      { x: -1.2, y: 6.6, label: 'the dark doorway into the grassy barrow' },
    tree:        { x: 15.0, y: 4.6, label: 'the wishing hawthorn, tied with ribbons' },
    fallen:      { x: 13.4, y: 13.6, label: 'a fallen standing stone, half sunk in the turf' },
    tall_stone:  { x: 13.4, y: 7.8, label: 'the tallest stone, humming loudest' },
    wall:        { x: 17.6, y: 10.8, label: 'the old drystone wall' },
    path_farm:   { x: -1.4, y: 13.0, label: 'the track west (down to Tumbleweed Windmill Farm)' },
    path_cross:  { x: 15.6, y: 18.0, label: "the track south (to Wayfarer's Crossroads)" },
  },
  exits: [
    'the track west down the hill to Tumbleweed Windmill Farm (gm_farm)',
    "the track south to Wayfarer's Crossroads (gm_crossroads)",
    'into the barrow through its stone doorway (still this location - narrate the inside)',
  ],
  fx: [
    { type: 'sparkles', area: [7.6, 7.6, 10.6, 10.6], rate: 3, zmax: 90, cols: ['teal4', 'blue6', 'white'] },
    { type: 'motes', area: [4, 4, 14, 13], rate: 2.5, cols: ['pink2', 'gold3', 'teal4', 'white'] },
    { type: 'fireflies', area: [-4, -2, 22, 20], n: 20, col: 'grass6' },
    { type: 'leaves', area: [-4, -4, 22, 22], rate: 0.5, cols: ['purp4', 'pink2', 'white'] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3e5, () => iso.box(-20, -20, -4, 60, 60, 4, { top: groundAt }, -3e5));
    B.light(RC[0], RC[1], 110, 420, [0.34, 0.4, 0.66], 0);                         // moonlight over the hilltop

    // ---------------- the ring ----------------
    const angles = [5, 30, 75, 102, 160, 190, 262, 292, 330];
    angles.forEach((deg, i) => {
      const a = deg * Math.PI / 180;
      const x = RC[0] + Math.cos(a) * RING - 0.35, y = RC[1] + Math.sin(a) * RING - 0.22;
      const h = deg === 330 ? 70 : 42 + hash2(i, 1, 4) * 18;
      standingStone(B, x, y, h, i + 1, a * 1.0);
    });
    trilithon(B, RC[0] - 3.68 - 1.4, RC[1] - 3.68 - 0.25, 1.6, 64);
    fallenStone(B, 12.6, 12.6, 1.7, 'x', 5);
    fallenStone(B, 2.6, 9.6, 1.4, 'y', 8);
    altarStone(B, RC[0] - 0.7, RC[1] - 0.45, 1.4, 0.9);
    humRipples(B, RC[0], RC[1], RING + 0.6, 3.4);
    for (const [deg, cap, h] of [[200, 'red3', 24], [240, 'purp3', 30], [280, 'red3', 24]]) {
      const a = deg * Math.PI / 180;
      toadstool(B, RC[0] + Math.cos(a) * 2.4, RC[1] + Math.sin(a) * 2.4, h, cap, deg);
    }

    // ---------------- barrow, wishing tree, walls ----------------
    barrow(B, BARROW[0], BARROW[1], 3.0, 2.4, 36);
    bareTree(B, TREE[0], TREE[1], 74, 6, ['wood1', 'wood2', 'wood0']);
    ribbons(B, TREE[0], TREE[1], [[-22, -74, 12], [16, -86, 10], [-6, -98, 9], [28, -70, 12], [-30, -88, 10], [6, -78, 12], [34, -92, 9], [-14, -60, 11], [22, -104, 8], [-38, -72, 9], [0, -112, 8]]);
    stoneWall(B, 'x', 15.6, 21, 9.6, 10);
    stoneWall(B, 'y', 9.6, 13, 21, 10);
    stoneWall(B, 'y', -3, 2, -4.8, 9);
    rock(B, 12.6, 1.6, 1.0, 4); rock(B, 0.6, 9.6, 0.8, 7); rock(B, 6.6, 15.8, 0.9, 9); rock(B, 18.6, 7.0, 0.7, 2);

    // ---------------- heather, gorse and the odd tree on the slopes ----------------
    for (let i = 0; i < 60; i++) {
      const x = -8 + hash2(i, 1, 21) * 32, y = -8 + hash2(i, 2, 21) * 30;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 10 || sx > 950 || sy < 30 || sy > 530) continue;
      if (Math.hypot(x - RC[0], y - RC[1]) < RING + 1.4 || pathD(x, y) < 1 || Math.hypot((x - BARROW[0]) / 3.6, (y - BARROW[1]) / 3) < 1 || Math.hypot(x - TREE[0], y - TREE[1]) < 1.2) continue;
      if (x > 15 && x < 21.6 && y > 9 && y < 13.4) continue;
      const k = i % 4;
      if (k === 0) bush(B, x, y, 0.7 + hash2(i, 3, 21) * 0.4, ['grass1', 'grass2', 'purp2', 'purp3']);
      else if (k === 1) tallGrass(B, x, y, 3, i, ['gold2', 'grass4', 'sand2', 'grass3']);
      else if (k === 2) fern(B, x, y, 0.8, i);
      else bush(B, x, y, 0.6, ['grass1', 'grass2', 'gold1', 'gold2']);               // gorse
    }
    for (const [x, y, h, s] of [[-7, 2, 80, 3], [-3, -5, 90, 7], [21, -4, 84, 11], [24, 3, 76, 5], [-10, 9, 70, 9]]) pine(B, x, y, h, s);

  },
};
