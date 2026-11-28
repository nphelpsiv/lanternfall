// Saltmere Port - Smuggler's Grotto. A sea cave hollowed out of the cliffs: a glowing turquoise lagoon
// that opens to the moonlit sea through a great arch, a smugglers' sloop moored at a plank jetty,
// heaps of glinting treasure and chests on the sand, a map table, a cheeky skull flag, stalagmites,
// the dark tunnel the raft drifts in by from the Underhollow, a rope ladder up to a crack in the
// ceiling - and, on a rock pedestal, the Shard of Kindness glowing pink.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { table, barrel, crate, chest, sack, darken, frac } from '../props.js';
import { waterArea, rock } from '../forest.js';
import { archOpening, ladderOn, smallLantern, bedroll } from '../underground.js';
import { LAGOON, pier, boat, cliff, ropeCoil, lobsterPots, gull } from '../coast.js';
import { caveWall, stalagmite, crystals, treasurePile, flagPole, shardPedestal } from '../cave.js';

const OX = 480, OY = 96, TOP = 112, ZW = -10;
const LAG = [[8.6, 0], [8.0, 2.5], [6.8, 4.5], [6.6, 7.0], [7.6, 9.4], [10.0, 10.6], [12.8, 10.2], [14.6, 8.4], [15.0, 5.6], [14.2, 3.0], [13.4, 0]];
const LAG_POLY = [...LAG, [13.4, -3], [8.6, -3]];
function inPoly(x, y, P) {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, yi] = P[i], [xj, yj] = P[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
const isLagoon = (x, y) => inPoly(x, y, LAG_POLY);
const POOLS = [[4.2, 16.4, 1.1, 0.8], [7.4, 19.2, 0.9, 0.7], [12.6, 17.4, 0.7, 0.55]];
const isPool = (x, y) => POOLS.some(([cx, cy, rx, ry]) => Math.hypot((x - cx) / rx, (y - cy) / ry) + (fbm(x * 2, y * 2, 31) - 0.5) * 0.4 < 1);
const PIER = [6.2, 3.0, 7.6, 8.0];
const onPier = (x, y) => x > PIER[0] && x < PIER[2] && y > PIER[1] && y < PIER[3];

function sand(wx, wy) {
  if (isLagoon(wx, wy) || isPool(wx, wy)) return null;
  const n = fbm(wx * 0.9, wy * 0.9, 21), h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), 4);
  if (h < 0.012) return C.white;                                                          // shells
  if (h < 0.02) return C.pink2;
  if (fbm(wx * 0.5, wy * 0.5, 23) > 0.74) return h < 0.5 ? C.stone4 : C.stone3;           // rock showing through
  if (Math.abs(frac(wx * 0.9 + wy * 1.6 + fbm(wx * 0.4, wy * 0.4, 25) * 2) - 0.5) < 0.04) return C.sand1;   // ripples
  return n > 0.55 ? C.sand3 : C.sand2;
}

export const GROTTO = {
  id: 'sm_grotto',
  name: "Smuggler's Grotto",
  origin: [OX, OY],
  ambient: [[0.38, 0.38, 0.48]],
  vignette: 0.6,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (x < 0.7 || y < 0.7 || sx < 30 || sx > 930 || sy > 525) return false;
    return onPier(x, y) || !isLagoon(x, y);
  },
  focus: [10, 8],
  start: 'beach',
  arrive: 'tunnel',
  pois: {
    beach:        { x: 6.0, y: 12.0, label: 'the middle of the sandy beach' },
    lagoon:       { x: 11.0, y: 11.4, label: 'the edge of the glowing lagoon' },
    jetty:        { x: 6.9, y: 7.4, label: 'the end of the plank jetty' },
    sloop:        { x: 7.6, y: 5.0, label: 'alongside the smugglers\' sloop, the Salty Dog' },
    sea_mouth:    { x: 14.8, y: 1.6, label: 'the rocks beside the great sea arch (the open sea beyond)' },
    treasure:     { x: 4.4, y: 11.0, label: 'the heaps of glinting treasure' },
    chests:       { x: 2.8, y: 14.0, label: 'the locked sea-chests' },
    map_table:    { x: 3.6, y: 8.4, label: "the smugglers' map table" },
    flag:         { x: 5.2, y: 2.8, label: 'the flag pole with its grinning skull flag' },
    shard:        { x: 16.2, y: 13.4, label: 'the rock pedestal where the Shard of Kindness glows' },
    camp:         { x: 18.0, y: 6.4, label: "the smugglers' bedrolls and lantern" },
    ladder:       { x: 1.0, y: 16.8, label: 'the rope ladder up to a crack in the ceiling' },
    tunnel:       { x: 1.2, y: 5.2, label: 'the mouth of the dark tunnel from the Underhollow' },
  },
  exits: [
    'out through the sea arch by boat, around the cliffs to Barnacle Docks (sm_docks) or the lighthouse jetty (sm_lighthouse)',
    'up the rope ladder through the crack to the clifftop by the lighthouse (sm_lighthouse)',
    'back up the dark tunnel by raft to the Underhollow beneath Hearthollow (hh_sewers)',
  ],
  fx: [
    { type: 'drips', area: [1, 1, 20, 18], rate: 4, zmax: 110 },
    { type: 'bubbles', at: [11.0, 7.6, ZW], rate: 3, cols: ['teal4', 'blue6', 'white'] },
    { type: 'sparkles', area: [15.6, 12.8, 16.8, 14.0], rate: 4, zmax: 80, cols: ['pink2', 'white', 'purp4'] },
    { type: 'motes', area: [7, 1, 15, 10], rate: 1.5, cols: ['teal4', 'blue6', 'ghost3'] },
    { type: 'dust', area: [1, 1, 20, 18], n: 18, zmax: 80, col: 'sand3' },
  ],

  build(B, iso) {
    B.zone = 0;
    // ---------------- lagoon, sand, banks ----------------
    waterArea(B, isLagoon, 6, -4, 16, 12, { z: ZW, flow: [0, -0.08], cols: LAGOON, glow: true });
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: sand }, -2e5));
    cliff(B, LAG, 0, ZW, -1.95e5, 11, { low: isLagoon });
    B.light(11, 4, 10, 260, [0.25, 0.85, 0.8], 0.1);                                 // the lagoon's glow
    B.light(11, 0.6, 40, 200, [0.4, 0.5, 0.85], 0);                                  // moonlight through the arch

    // ---------------- cave walls ----------------
    const wallX = caveWall(TOP, 3), wallY = caveWall(TOP, 7);
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => wallX(u, z) }, -1.5e5);
      iso.box(0, -0.5, ZW, 30, 0.5, TOP + 30 - ZW, { top: () => null, left: (u, z) => (u > 8.6 && u < 13.4 && z < 0 ? null : wallY(u + 0.37, z)) }, -1.5e5);
    });
    // the sea arch: night sky, stars, a sliver of moon and the open sea
    archOpening(B, 'y', 8.6, 13.4, ZW, 70, {
      ring: 0.25,
      fill: (u, z, nu, nz) => {
        if (z < 6) return (Math.floor(u * 10) + Math.floor(z / 2)) % 7 === 0 ? C.blue3 : z < -2 ? C.blue1 : C.blue2;     // sea
        const h = hash2(Math.floor(u * 24), Math.floor(z / 1.5), 5);
        if (Math.hypot(u - 12.2, (z - 50) / 18) < 0.55 && Math.hypot(u - 12.4, (z - 52) / 18) > 0.5) return C.white;   // crescent moon
        if (h < 0.02) return C.white; if (h < 0.035) return C.blue5;
        return z < 14 ? C.blue2 : nz > 0.8 ? C.blue0 : C.blue1;
      },
    });
    // the tunnel the raft comes down, from the Underhollow
    archOpening(B, 'x', 4.0, 6.4, 0, 48, { fill: (u, z, nu, nz) => (Math.hypot(nu, nz - 0.2) < 0.5 && hash2(Math.floor(u * 20), Math.floor(z / 2), 3) < 0.15 ? C.shadow : C.void) });
    ladderOn(B, 'x', 16.4, 17.2, 0, TOP + 10);
    // crack of night sky at the top of the ladder
    B.add(-1e5 + 4, () => { B.r.d = -1e9; iso.wallQuad('x', 0.012, 16.5, 17.1, TOP - 14, TOP + 10, (sx, sy) => (hash2(sx, sy, 4) < 0.08 ? C.white : C.blue1)); });

    // ---------------- jetty + sloop ----------------
    pier(B, ...PIER, 0, ZW);
    boat(B, 10.6, 2.0, 4.6, { W: 1.6, fb: 15, zw: ZW, hull: ['red1', 'ink', 'gold2'], mast: 110, sail: 'furled', sailCols: ['stone4', 'stone3'], flag: 'ink', lantern: true, seed: 5 });
    boat(B, 13.3, 3.8, 2.0, { W: 0.8, fb: 8, zw: ZW, hull: ['wood3', 'wood1', 'teal3'], seed: 7 });
    ropeCoil(B, 6.0, 8.4); barrel(B, 5.4, 3.6); barrel(B, 5.8, 4.2, 0, 0.9);
    flagPole(B, 5.0, 2.4, 78, 'skull', ['ink', 'white']);
    smallLantern(B, 7.4, 8.3, 0, [1.1, 0.75, 0.4]);

    // ---------------- the smugglers' hoard ----------------
    treasurePile(B, 4.2, 11.0, 1.2, 1); treasurePile(B, 2.4, 12.4, 0.8, 2); treasurePile(B, 6.0, 13.6, 0.7, 3);
    chest(B, 1.6, 13.8); chest(B, 3.4, 14.4); chest(B, 1.2, 10.2);
    table(B, 2.6, 7.6, 1.3, 0.8, [{ type: 'map', x: 3.1, y: 7.9 }, { type: 'candle', x: 3.6, y: 8.0 }, { type: 'coins', x: 2.8, y: 8.2 }, { type: 'bottle', x: 3.7, y: 7.7 }]);
    crate(B, 1.0, 6.6); crate(B, 1.1, 7.4, 0, 0.6); barrel(B, 0.9, 8.4); sack(B, 1.6, 9.2, 'sand2');
    lobsterPots(B, 8.6, 13.6, 2);

    // ---------------- right side: camp, shard ----------------
    bedroll(B, 17.2, 4.6, 'red2'); bedroll(B, 18.6, 6.0, 'blue2');
    smallLantern(B, 18.4, 4.2, 0, [1.1, 0.75, 0.4]);
    crate(B, 19.4, 3.2); barrel(B, 16.6, 2.2);
    shardPedestal(B, 16.4, 13.6, 'pink2', [0.9, 0.42, 0.62]);
    crystals(B, 17.6, 14.6, 4, 3, ['pink1', 'pink2', 'white'], [0.9, 0.4, 0.7], 0.8);
    crystals(B, 15.2, 14.8, 3, 5, ['pink1', 'pink2', 'white'], [0.9, 0.4, 0.7], 0.6);

    // ---------------- stalagmites, rocks, the odd gull who got in ----------------
    for (const [x, y, h, s] of [[16.0, 1.4, 44, 1], [19.6, 1.8, 36, 2], [20.8, 8.8, 40, 3], [14.8, 0.8, 26, 4], [1.6, 2.2, 38, 5], [3.2, 1.2, 30, 6], [12.4, 15.6, 22, 7], [20.4, 12.6, 30, 8]]) stalagmite(B, x, y, h, s);
    rock(B, 18.8, 10.4, 0.9, 3); rock(B, 8.6, 16.0, 0.8, 5); rock(B, 14.6, 11.8, 0.6, 9, false);
    gull(B, 16.0, 1.4, 44, 3);

    // ---------------- the front of the beach: tide pools, a beached boat, more rock ----------------
    waterArea(B, isPool, 2, 14, 15, 22, { z: 0, cols: LAGOON, glow: true, key: -3.07e5 });
    boat(B, 9.6, 16.6, 2.2, { W: 0.85, fb: 9, zw: 0, hull: ['teal2', 'teal1', 'white'], beached: true, seed: 9 });
    for (const [x, y, s, sd] of [[2.6, 18.2, 1.0, 11], [6.8, 20.6, 0.9, 13], [13.6, 19.4, 1.1, 15], [11.4, 21.4, 0.8, 17], [18.4, 16.6, 1.0, 19]]) rock(B, x, y, s, sd, sd % 2 === 1);
    crystals(B, 6.0, 17.8, 4, 9, ['teal3', 'teal4', 'blue6'], [0.3, 0.8, 0.8], 0.8);
    stalagmite(B, 15.4, 18.2, 26, 9); stalagmite(B, 4.4, 21.0, 20, 10);
    smallLantern(B, 11.2, 18.6, 0, [1.1, 0.75, 0.4]);
  },
};
