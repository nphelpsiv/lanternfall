// Lanternfall - Sunscar Expanse: Tomb of the Sand King. A torchlit burial hall under the dunes: painted
// walls, fat sandstone columns, sand pouring down the entrance stair and trickling from cracks above,
// a floor of sun-and-moon tiles that is clearly some kind of riddle, the King's golden sarcophagus on
// its dais, jackal guardians, heaps of treasure, a round stone door sealing the treasury - and in the
// alcove behind the dais, the Shard of Wisdom, glowing gold.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { platform, darken, frac, crate, sack } from '../props.js';
import { archOpening, torch, smallLantern, lightShaft } from '../underground.js';
import { rock } from '../forest.js';
import { treasurePile, shardPedestal } from '../cave.js';
import { tombWall, sandColumn, sarcophagus, scarabs, claypots, jackalStatue } from '../desert.js';
import { duneField, brazier, sandTrickle } from '../dunes.js';

const OX = 480, OY = 96, TOP = 112;
const DAIS = [7.2, 6.4, 12.4, 11.6];                                    // x0 y0 x1 y1
const RIDDLE = [12.8, 1.6, 17.6, 6.0];
const STAIR = [14.2, 17.4];                                             // entrance stair in the y=0 wall
const spill = (x, y) => Math.max(0, 16 * (1 - Math.hypot((x - 15.8) / 2.2, (y - 0.6) / 1.5)));   // sand pouring in

function floorAt(wx, wy) {
  // the riddle floor: sun and moon tiles
  if (wx > RIDDLE[0] && wx < RIDDLE[2] && wy > RIDDLE[1] && wy < RIDDLE[3]) {
    const tx = Math.floor((wx - RIDDLE[0]) / 0.8), ty = Math.floor((wy - RIDDLE[1]) / 0.8);
    const fu = frac((wx - RIDDLE[0]) / 0.8), fv = frac((wy - RIDDLE[1]) / 0.8);
    if (fu < 0.07 || fv < 0.07) return C.wood2;
    const sun = hash2(tx, ty, 12) < 0.5, d = Math.hypot(fu - 0.53, fv - 0.53);
    if (sun) { if (d < 0.18) return C.gold3; if (d < 0.32 && frac(Math.atan2(fv - 0.53, fu - 0.53) / Math.PI * 4) < 0.4) return C.gold2; return C.sand1; }
    if (d < 0.26 && Math.hypot(fu - 0.62, fv - 0.46) > 0.2) return C.blue5;
    return C.blue2;
  }
  // a gold-inlaid path ringing the dais
  if (wx > DAIS[0] - 0.7 && wx < DAIS[2] + 0.7 && wy > DAIS[1] - 0.7 && wy < DAIS[3] + 0.7 && !(wx > DAIS[0] - 0.45 && wx < DAIS[2] + 0.45 && wy > DAIS[1] - 0.45 && wy < DAIS[3] + 0.45)) return frac((wx + wy) * 2) < 0.5 ? C.gold1 : C.wood3;
  // drifted sand
  const sd = fbm(wx * 0.5, wy * 0.5, 41) + (spill(wx, wy) > 0 ? 0.4 : 0) - (wx + wy) * 0.004;
  if (sd > 0.66) return frac(wx * 1.2 + wy * 2.3 + fbm(wx, wy, 42) * 2) < 0.1 ? C.wood4 : (hash2(Math.floor(wx * 12), Math.floor(wy * 12), 1) < 0.4 ? C.wood5 : C.gold2);
  // big sandstone flags
  const gx = wx / 1.2, gy = wy / 1.2 + (Math.floor(wx / 1.2) & 1) * 0.5;
  if (frac(gx) < 0.05 || frac(gy) < 0.05) return C.wood2;
  const n = hash2(Math.floor(gx), Math.floor(gy), 3);
  let c = n < 0.35 ? C.sand1 : n < 0.75 ? C.wood4 : C.wood5;
  if (fbm(wx * 2, wy * 2, 44) > 0.7) c = darken(c, 0.85);
  if (hash2(Math.floor(wx * 10), Math.floor(wy * 10), 5) < 0.02) c = C.wood2;
  return c;
}

export const TOMB = {
  id: 'ss_tomb',
  name: 'Tomb of the Sand King',
  origin: [OX, OY],
  ambient: [[0.36, 0.33, 0.44]],
  vignette: 0.65,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: (x, y) => (x > DAIS[0] && x < DAIS[2] && y > DAIS[1] && y < DAIS[3] ? (x > DAIS[0] + 0.6 && x < DAIS[2] - 0.6 && y > DAIS[1] + 0.6 && y < DAIS[3] - 0.6 ? 12 : 6) : 0),
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.7 && y > 0.7 && sx > 30 && sx < 930 && sy < 525;
  },
  focus: [10, 10],
  start: 'hall',
  arrive: 'stair',
  pois: {
    stair:        { x: 15.8, y: 2.2, label: 'the foot of the sand-choked entrance stair' },
    riddle:       { x: 15.2, y: 4.0, label: 'the floor of sun and moon tiles (some of them wobble...)' },
    hall:         { x: 12.6, y: 13.6, label: 'the middle of the great hall' },
    dais:         { x: 9.8, y: 12.2, label: 'the steps of the King\'s dais' },
    sarcophagus:  { x: 9.8, y: 9.0, label: 'beside the Sand King\'s golden sarcophagus' },
    shard:        { x: 4.6, y: 4.6, label: 'the alcove where the Shard of Wisdom glows' },
    guardians:    { x: 5.6, y: 6.8, label: 'between the two jackal-headed guardian statues' },
    treasury:     { x: 1.6, y: 14.6, label: 'the round stone door sealing the treasury' },
    treasure:     { x: 4.4, y: 11.2, label: 'the heaps of the King\'s treasure' },
    explorer:     { x: 17.2, y: 16.4, label: 'an old explorer\'s abandoned camp (a lantern still burns)' },
    trickle:      { x: 13.0, y: 18.6, label: 'where sand trickles from a crack in the ceiling' },
  },
  exits: [
    'up the entrance stair, out into the Singing Dunes (ss_dunes)',
    'through the treasury door if it can be opened (still this location - narrate the inside)',
  ],
  fx: [
    { type: 'dust', area: [1, 1, 22, 22], n: 26, zmax: 100, col: 'sand3' },
    { type: 'motes', area: [3, 3, 6, 6], rate: 2.5, cols: ['gold3', 'gold2', 'white'] },
    { type: 'sparkles', area: [3.8, 3.8, 5.4, 5.4], rate: 4, zmax: 90, cols: ['gold3', 'white', 'fire4'] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: floorAt }, -2e5));

    // ---------------- walls ----------------
    const wall = tombWall(TOP + 20);
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => darken(wall(u + 0.3, z), 0.85) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP + 30, { top: () => null, left: (u, z) => wall(u, z) }, -1.5e5);
    });
    // entrance stair climbing up toward a slice of moonlit sky, sand pouring down it
    archOpening(B, 'y', STAIR[0], STAIR[1], 0, 70, {
      ring: 0.3,
      fill: (u, z, nu, nz) => {
        if (nz > 0.78) return hash2(Math.floor(u * 22), Math.floor(z), 4) < 0.04 ? C.white : C.blue2;
        const step = Math.floor(z / 7), tread = frac(z / 7) < 0.3;
        const sandy = Math.abs(nu + 0.15 * Math.sin(z * 0.2)) < 0.55 - nz * 0.25;
        if (sandy) return tread ? C.gold2 : C.wood5;
        const lit = step / 8;
        return tread ? (lit > 0.6 ? C.stone3 : C.sand1) : (lit > 0.6 ? C.stone2 : C.wood3);
      },
    });
    duneField(B, spill, floorAt, { key: -1e5 + 5, seed: 9, vMax: 22, vMin: -2 });
    // the treasury: a doorway sealed by a great round stone carved with a sun
    B.add(-1e5 + 4, () => {
      const r = B.r; r.d = -1e9;
      const U0 = 12.2, U1 = 15.0, UC = 13.5;
      iso.wallQuad('x', 0.012, U0 - 0.4, U1 + 0.4, 0, 52, (sx, sy) => {
        const u = 0.012 - (sx + 0.5 - OX) / 24, z = (OY + (0.012 + u) * 12 - sy - 0.5) / 1.5;
        if (u < U0 - 0.4 || u > U1 + 0.4 || z < 0 || z > 52) return null;
        const du = (u - UC) / 1.15, dz = (z - 24) / 24, d = Math.hypot(du, dz);
        if (d < 1) {
          if (d > 0.9) return C.wood3;
          if (d < 0.22) return d < 0.15 ? C.gold3 : C.gold2;
          const ray = frac(Math.atan2(dz, du) / Math.PI * 6);
          if (d > 0.3 && d < 0.75 && ray < 0.18) return C.gold1;
          return du < -0.2 ? C.sand2 : du < 0.4 ? C.sand1 : C.wood4;
        }
        if (u > U0 && u < U1 && z < 46) return C.ink;
        return frac(z / 5) < 0.18 ? C.wood2 : C.wood4;
      });
    });
    for (const u of [4.4, 9.8]) torch(B, 'x', u, 50);
    for (const u of [5.2, 11.0, 19.6]) torch(B, 'y', u, 50);

    // ---------------- the alcove of the Shard ----------------
    B.add(-1.4e5, () => {                                                               // a raised step and a gold sun-disc behind it on the wall corner
      B.r.d = -1.4e5;
      iso.box(2.2, 2.2, 0, 4.2, 4.2, 4, { top: (wx, wy) => (Math.hypot(wx - 4.3, wy - 4.3) < 1.3 ? C.gold1 : C.sand1), left: C.wood4, right: C.wood3 }, -1.4e5);
    });
    shardPedestal(B, 4.3, 4.3, 'gold3', [1.25, 1.0, 0.45], ['sand2', 'sand1', 'wood4']);
    // a great painted sun on the corner walls above the Shard
    B.add(-1e5 + 4, () => {
      B.r.d = -1e9;
      for (const plane of ['x', 'y']) iso.wallQuad(plane, 0.012, 0, 1.8, 20, 66, (sx, sy) => {
        const u = plane === 'y' ? (sx + 0.5 - OX) / 24 + 0.012 : 0.012 - (sx + 0.5 - OX) / 24;
        const z = (OY + (0.012 + u) * 12 - sy - 0.5) / 1.5;
        const du = u / 1.5, dz = (z - 43) / 21, d = Math.hypot(du, dz);
        if (d > 1) return null;
        if (d < 0.42) return d < 0.36 ? (du + dz < -0.2 ? C.gold3 : C.gold2) : C.gold1;
        return frac(Math.atan2(dz, du) / Math.PI * 8) < 0.35 && d < 0.95 ? (plane === 'y' ? C.gold2 : C.gold1) : null;
      });
    });
    jackalStatue(B, 2.0, 6.8, 112, 1, 3);
    jackalStatue(B, 6.8, 2.0, 112, -1, 4);

    // ---------------- the King's dais ----------------
    platform(B, DAIS[0], DAIS[1], DAIS[2], DAIS[3], 6, C.sand1, (u, z) => (frac(u * 2) < 0.06 ? C.wood2 : C.wood4));
    platform(B, DAIS[0] + 0.6, DAIS[1] + 0.6, DAIS[2] - 0.6, DAIS[3] - 0.6, 12, (wx, wy) => (frac(wx * 1.5) < 0.06 || frac(wy * 1.5) < 0.06 ? C.wood3 : C.sand2), (u, z) => (z > 10 ? C.gold2 : C.wood4), 6);
    sarcophagus(B, 9.0, 7.4, 1.7, 3.4, 12);
    lightShaft(B, 8.7, 7.9, 2.3, TOP + 40, ['ghost1', 'ghost2', 'gold3']);
    B.light(9.8, 9.1, 26, 150, [0.7, 0.75, 1.05], 0.03);
    for (const [x, y] of [[DAIS[0] + 0.3, DAIS[1] + 0.3], [DAIS[2] - 0.3, DAIS[1] + 0.3], [DAIS[0] + 0.3, DAIS[3] - 0.3], [DAIS[2] - 0.3, DAIS[3] - 0.3]]) claypots(B, x, y, 1, Math.round(x * y));
    brazier(B, 6.4, 12.6, 24); brazier(B, 13.2, 5.6, 24);

    // ---------------- columns ----------------
    for (const [x, y] of [[3.0, 9.6], [9.6, 3.0], [16.4, 9.4], [9.4, 16.4]]) sandColumn(B, x, y, TOP + 20, false, 0.62);

    // ---------------- treasure ----------------
    treasurePile(B, 4.4, 11.4, 1.1, 4); treasurePile(B, 5.8, 13.6, 0.7, 5); treasurePile(B, 12.6, 3.6, 0.6, 6);
    claypots(B, 1.4, 11.6, 3, 9); claypots(B, 11.4, 1.4, 3, 11);
    scarabs(B, 13.0, 13.0, 4, 1.4, 2); scarabs(B, 6.4, 17.8, 3, 1.0, 5);

    // ---------------- falling sand, rubble, the explorer's camp ----------------
    sandTrickle(B, 13.0, 18.6, TOP + 10, 1); sandTrickle(B, 18.8, 11.2, TOP + 10, 2);
    for (const [x, y, s] of [[20.4, 13.6, 0.8], [11.0, 20.6, 0.7], [19.4, 19.4, 0.6], [2.2, 20.4, 0.9]]) rock(B, x, y, s, Math.round(x * 3), false);
    crate(B, 18.2, 17.2); sack(B, 17.0, 17.8, 'sand2'); smallLantern(B, 17.8, 16.0, 0, [1.1, 0.75, 0.4]);
  },
};
