// Lanternfall - Frostfang Peaks: The Crystal Caverns. Deep under the mountain, where the old dwarf mine
// broke into a hollow full of singing crystals: a waterfall frozen mid-tumble, a frozen lake with one
// dark patch of thin ice, icy stalagmites, beams of moonlight through cracks far above - and, curled
// asleep around the Shard of Hope, the great frost wyrm who guards it (snoring).

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { crate, barrel, darken, frac } from '../props.js';
import { waterArea, rock } from '../forest.js';
import { archOpening, lightShaft, smallLantern } from '../underground.js';
import { caveWall, stalagmite, crystals, shardPedestal } from '../cave.js';
import { iceFloor, frozenFall, icicles, frostWyrm } from '../frost.js';

const OX = 480, OY = 96, TOP = 124;
const LAKE = [8.2, 9.2, 4.0, 2.8];
const inLake = (x, y) => Math.hypot((x - LAKE[0]) / LAKE[2], (y - LAKE[1]) / LAKE[3]) + (fbm(x * 0.8, y * 0.8, 5) - 0.5) * 0.3 < 1;
const HOLE = [9.6, 10.4];
const inHole = (x, y) => Math.hypot((x - HOLE[0]) / 0.85, (y - HOLE[1]) / 0.6) + (fbm(x * 3, y * 3, 9) - 0.5) * 0.35 < 1;
const ice = iceFloor(4);

function floorAt(wx, wy) {
  if (inHole(wx, wy)) return null;
  const lk = Math.hypot((wx - LAKE[0]) / LAKE[2], (wy - LAKE[1]) / LAKE[3]) + (fbm(wx * 0.8, wy * 0.8, 5) - 0.5) * 0.3;
  if (lk < 1) {
    const d = Math.hypot(wx - HOLE[0], wy - HOLE[1]);
    if (d < 1.7 && Math.abs(frac(Math.atan2(wy - HOLE[1], wx - HOLE[0]) * 2.2 + d * 0.4) - 0.5) < 0.04) return C.white;   // cracks radiating from the thin ice
    if (lk > 0.93) return hash2(Math.floor(wx * 10), Math.floor(wy * 10), 1) < 0.5 ? C.white : C.ghost3;                   // frosted rim
    const n = fbm(wx * 0.5, wy * 0.5, 4), c = Math.abs(frac(wx * 0.6 + fbm(wx, wy, 6) * 1.5) - 0.5) < 0.012;
    if (c) return C.blue5;
    return n > 0.62 ? C.blue5 : n > 0.4 ? C.blue4 : C.blue3;
  }
  if (Math.hypot((wx - 1.0) / 2.4, (wy - 6.4) / 3.0) + (fbm(wx * 1.5, wy * 1.5, 3) - 0.5) * 0.3 < 1) return fbm(wx, wy, 8) > 0.5 ? C.blue5 : C.blue4;     // the frozen plunge pool
  // rough cave floor, a little frost in the hollows
  const n = fbm(wx * 0.5, wy * 0.5, 11), h = hash2(Math.floor(wx * 10), Math.floor(wy * 10), 2);
  if (n > 0.7) return h < 0.6 ? C.ghost1 : C.ghost2;
  if (h < 0.015) return C.blue5;                                                               // crystal grit
  let c = h < 0.3 ? C.stone2 : n > 0.48 ? C.stone3 : C.stone2;
  if (frac(wx * 0.9 + wy * 1.4 + fbm(wx * 0.5, wy * 0.5, 12) * 2) < 0.05) c = C.stone1;
  return c;
}

export const CAVERNS = {
  id: 'ff_caverns',
  name: 'The Crystal Caverns',
  origin: [OX, OY],
  ambient: [[0.34, 0.4, 0.58]],
  vignette: 0.62,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.8 && y > 0.8 && sx > 30 && sx < 930 && sy < 525 && !inHole(x, y);
  },
  focus: [10, 10],
  start: 'lake_edge',
  arrive: 'tunnel',
  pois: {
    tunnel:      { x: 15.2, y: 1.8, label: 'the old mine tunnel (back up to Ironhearth Hold)' },
    fall:        { x: 2.6, y: 6.4, label: 'the foot of the frozen waterfall' },
    lake_edge:   { x: 12.8, y: 7.6, label: 'the edge of the frozen lake' },
    lake:        { x: 7.0, y: 8.4, label: 'out on the frozen lake (the ice creaks)' },
    thin_ice:    { x: 9.6, y: 10.4, label: 'the dark patch of thin ice in the middle of the lake' },
    crystals:    { x: 3.0, y: 14.0, label: 'the great cluster of singing crystals' },
    wyrm:        { x: 12.2, y: 15.4, label: 'beside the sleeping frost wyrm (very, very quietly)' },
    shard:       { x: 14.4, y: 12.6, label: 'the Shard of Hope, glowing inside the wyrm\'s coils' },
    camp:        { x: 18.6, y: 6.6, label: 'an abandoned dwarf miners\' camp' },
    beam:        { x: 6.0, y: 16.4, label: 'a beam of moonlight falling from a crack far above' },
  },
  exits: [
    'up the old mine tunnel to Ironhearth Hold (ff_hold)',
    'up through the ceiling crack (a long, icy climb) out onto the Howling Pass (ff_pass)',
  ],
  fx: [
    { type: 'sparkles', area: [1, 1, 20, 20], rate: 5, zmax: 110, cols: ['blue6', 'white', 'ghost3', 'purp4'] },
    { type: 'sparkles', area: [13.8, 12.0, 15.0, 13.2], rate: 4, zmax: 90, cols: ['blue6', 'white'] },
    { type: 'motes', area: [2, 2, 20, 20], rate: 1.4, cols: ['blue5', 'ghost3', 'teal4'] },
    { type: 'drips', area: [1, 1, 20, 18], rate: 2, zmax: 110 },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, inHole, 8.4, 9.4, 10.8, 11.4, { flow: [0, 0], cols: { deep: 'blue0', mid: 'blue1', hi: 'blue2', glint: 'blue4', shore: 'ghost2' } });
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: floorAt }, -2e5));
    B.light(8.2, 9.2, 10, 240, [0.4, 0.6, 1.0], 0.05);                                   // the lake glows faintly

    // ---------------- walls: rock veined with crystal ----------------
    const wallX = caveWall(TOP, 5, { wet: false, tint: 'blue5' }), wallY = caveWall(TOP, 9, { wet: false, tint: 'teal4' });
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => wallX(u, z) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP + 30, { top: () => null, left: (u, z) => (u > 14 && u < 16.6 && z < 52 ? null : wallY(u, z)) }, -1.5e5);
    });
    frozenFall(B, 'x', 4.0, 8.8, 0, TOP + 12, 0.06);
    icicles(B, [[0.3, 3.4, 96], [0.3, 9.4, 100], [0.3, 10.6, 92], [0.3, 12.2, 98]], 7);
    archOpening(B, 'y', 14.0, 16.6, 0, 52, { fill: (u, z, nu, nz) => (z < 4 ? (frac(u * 2.4) < 0.3 ? C.wood2 : C.stone1) : Math.abs(nu) > 0.8 ? C.shadow : C.void) });
    smallLantern(B, 13.4, 1.2, 0, [1.1, 0.8, 0.4]);

    // ---------------- crystals ----------------
    crystals(B, 1.6, 1.6, 9, 3, ['blue4', 'blue5', 'blue6'], [0.5, 0.8, 1.4], 2.2);
    crystals(B, 1.8, 14.0, 8, 5, ['purp3', 'purp4', 'pink2'], [0.9, 0.5, 1.2], 1.9);
    crystals(B, 1.4, 16.4, 5, 6, ['blue4', 'blue5', 'blue6'], [0.5, 0.8, 1.3], 1.3);
    crystals(B, 10.6, 1.4, 7, 7, ['teal3', 'teal4', 'ghost3'], [0.4, 1.0, 1.0], 1.6);
    crystals(B, 19.4, 1.6, 6, 8, ['blue4', 'blue5', 'blue6'], [0.5, 0.8, 1.3], 1.5);
    crystals(B, 19.8, 12.6, 6, 9, ['purp3', 'purp4', 'blue6'], [0.8, 0.6, 1.3], 1.4);
    crystals(B, 6.4, 19.6, 5, 10, ['blue4', 'blue5', 'white'], [0.5, 0.8, 1.3], 1.2);
    crystals(B, 13.6, 4.8, 4, 11, ['teal3', 'teal4', 'white'], [0.4, 1.0, 1.0], 0.9);

    // ---------------- stalagmites ----------------
    for (const [x, y, h, s] of [[4.6, 2.2, 54, 1], [7.4, 1.6, 40, 2], [17.2, 3.2, 46, 3], [2.4, 18.6, 60, 4], [20.6, 9.4, 50, 5], [16.8, 18.8, 36, 6], [9.8, 18.2, 30, 7]]) stalagmite(B, x, y, h, s, ['ghost3', 'ghost1', 'blue3']);
    for (const [x, y, s] of [[4.0, 12.4, 0.6], [12.4, 5.8, 0.5], [20.2, 16.2, 0.8]]) rock(B, x, y, s, Math.round(x * 3), false);

    // ---------------- moonbeam through a crack ----------------
    lightShaft(B, 5.2, 15.6, 1.6, TOP + 30, ['ghost1', 'ghost2', 'white']);

    // ---------------- the guardian and the Shard of Hope ----------------
    shardPedestal(B, 14.4, 12.6, 'blue6', [0.6, 0.9, 1.6], ['ghost2', 'ghost1', 'blue3']);
    frostWyrm(B, 14.4, 12.6, 1.9, 1);

    // ---------------- the miners' camp ----------------
    crate(B, 18.6, 5.2); crate(B, 19.3, 5.8, 0, 0.6); barrel(B, 18.2, 7.4);
    smallLantern(B, 17.8, 6.4, 0, [1.1, 0.8, 0.4]);
  },
};
