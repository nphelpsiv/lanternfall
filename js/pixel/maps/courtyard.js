// Lanternfall - Brightspire: The Castle Courtyard. Inside the white curtain walls of the royal castle:
// the gatehouse from the city with its half-raised portcullis, the palace doors at the top of a flight
// of steps, a silver fountain round the statue of the first queen, lawns and topiary, the guards'
// training yard, sentry boxes, the royal carriage - and pennants streaming from every tower.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { platform, barrel, crate, frac, darken } from '../props.js';
import { lampPost, streetBench } from '../exterior.js';
import { planter } from '../village.js';
import { statue } from '../chapel.js';
import { hayBale } from '../fields.js';
import { castleWall, curtainWall, roundTower, pennant, portcullisGate, palaceDoors, sentryBox, trainingDummy, archeryTarget, topiary, carriage, courtyardFloor, silverFountain } from '../castle.js';

const OX = 480, OY = 110, H = 92;
const FX = 10.4, FY = 10.4;
const floor = courtyardFloor(5);
const LAWNS = [[2.2, 13.0, 7.0, 19.0], [13.0, 2.4, 19.0, 7.0]];
const onLawn = (x, y) => LAWNS.some(([x0, y0, x1, y1]) => x > x0 && x < x1 && y > y0 && y < y1);

function groundAt(wx, wy) {
  for (const [x0, y0, x1, y1] of LAWNS) {
    if (wx > x0 && wx < x1 && wy > y0 && wy < y1) {
      if (wx < x0 + 0.25 || wx > x1 - 0.25 || wy < y0 + 0.25 || wy > y1 - 0.25) return C.stone5;     // kerb
      const n = fbm(wx * 0.8, wy * 0.8, 3), h = hash2(Math.floor(wx * 12), Math.floor(wy * 12), 4);
      if (h < 0.012) return C.white;                                                         // daisies
      return (Math.floor(wx * 2) + Math.floor(wy * 2)) & 1 ? (n > 0.5 ? C.grass3 : C.grass2) : (n > 0.5 ? C.grass4 : C.grass3);   // striped mowing
    }
  }
  const dr = Math.hypot(wx - FX, wy - FY);
  if (dr < 3.4 && dr > 2.6) return frac(Math.atan2(wy - FY, wx - FX) * 4) < 0.08 ? C.stone3 : C.stone5;       // ring round the fountain
  if ((Math.abs(wy - 9.6) < 1.1 && wx < FX) || (Math.abs(wx - 10.0) < 1.3 && wy < FY)) {                // the processional ways
    if (frac(wx * 1.25) < 0.06 || frac(wy * 1.25) < 0.06) return C.stone2;
    return hash2(Math.floor(wx * 1.25), Math.floor(wy * 1.25), 7) < 0.5 ? C.stone5 : C.stone6;
  }
  return floor(wx, wy);
}

export const COURTYARD = {
  id: 'bs_courtyard',
  name: 'The Castle Courtyard',
  origin: [OX, OY],
  ambient: [[0.5, 0.5, 0.66]],
  vignette: 0.5,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => (x > 7.6 && x < 12.4 && y < 2.4 ? (y < 1.2 ? 14 : 7) : 0),
  nav: { x0: 0, y0: 0, x1: 28, y1: 28 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.5 && y > 0.5 && sx > 30 && sx < 930 && sy < 525;
  },
  focus: [10, 10],
  start: 'fountain',
  arrive: 'gate',
  pois: {
    gate:        { x: 1.6, y: 9.6, label: 'inside the gatehouse (the city of Brightspire beyond)' },
    fountain:    { x: 12.6, y: 12.6, label: 'the silver fountain and the statue of the first queen' },
    steps:       { x: 10.0, y: 3.2, label: 'the foot of the palace steps' },
    palace_door: { x: 10.0, y: 1.0, label: 'the great palace doors (to the Throne of Dawn)' },
    training:    { x: 5.0, y: 21.0, label: 'the guards\' training yard' },
    carriage:    { x: 18.0, y: 10.6, label: 'beside the royal carriage' },
    garden_w:    { x: 4.6, y: 12.2, label: 'the west lawn and its clipped topiary' },
    garden_e:    { x: 12.2, y: 4.6, label: 'the east lawn' },
    sentry:      { x: 7.0, y: 3.4, label: 'the sentry box by the palace steps' },
    cellar:      { x: 20.4, y: 2.6, label: 'a low iron door in the wall (stairs down to the Under-Keep)' },
  },
  exits: [
    'out through the gatehouse into the city and the roads beyond (back toward Goldmeadow Vale or the Frostfang Peaks)',
    'up the steps and through the palace doors to the Throne of Dawn (bs_throne)',
    'down through the low iron door to the Under-Keep dungeons (bs_dungeon)',
    'east along the old road toward the Gloamreach (gr_wastes) - the guards will warn you not to',
  ],
  fx: [
    { type: 'fireflies', area: [2, 13, 7, 19], n: 6, col: 'grass6' },
    { type: 'motes', area: [8, 8, 13, 13], rate: 1, cols: ['ghost3', 'white', 'blue6'] },
    { type: 'leaves', area: [-2, -2, 24, 24], n: 6 },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: groundAt }, -3e5));

    // ---------------- walls, towers, gates ----------------
    curtainWall(B, 'x', -1.4, 30, H);
    curtainWall(B, 'y', 0, 30, H);
    portcullisGate(B, 'x', 8.0, 11.2, 60, 0.5);
    roundTower(B, -0.8, 18.6, 1.7, 112, { roof: ['blue2', 'blue3', 'blue1'], roofH: 58, flag: ['blue3', 'gold3'], seed: 3 });
    roundTower(B, 18.6, -0.8, 1.7, 112, { roof: ['blue2', 'blue3', 'blue1'], roofH: 58, flag: ['red3', 'gold3'], seed: 5 });
    // the palace steps and doors
    platform(B, 7.6, 0, 12.4, 1.2, 14, C.stone5, (u, z) => (frac(z / 7) < 0.15 ? C.stone3 : C.stone4));
    platform(B, 7.6, 1.2, 12.4, 2.4, 7, C.stone5, (u, z) => (frac(z / 7) < 0.2 ? C.stone3 : C.stone4));
    palaceDoors(B, 'y', 8.8, 11.2, 58, 14);
    for (const u of [7.2, 12.8]) pennant(B, u, 0.6, 78, ['blue3', 'gold3']);
    for (const u of [4.4, 15.6]) pennant(B, 0.6, u, 78, ['red3', 'gold3']);
    // a low iron door to the dungeons, in the y wall near the east tower
    B.add(-1e5 + 3, () => { B.r.d = -1e9; iso.wallQuad('y', 0.015, 19.8, 21.0, 0, 30, (sx, sy) => (frac((sx - OX) / 6) < 0.25 ? C.stone1 : (hash2(sx >> 2, sy >> 2, 3) < 0.1 ? C.rust : C.stone2))); });

    // ---------------- the silver fountain and the first queen ----------------
    silverFountain(B, FX, FY, 2.2);
    statue(B, FX, FY, { race: 'human', hair: 'white', hairStyle: 'long', outfit: { main: 'stone4', robe: true, trim: 'stone6', hat: 'circlet', weapon: 'sword', cape: 'stone3' } }, { ped: 20, scale: 2.1, drop: 11 });
    for (const [x, y] of [[6.4, 14.4], [14.4, 6.4]]) lampPost(B, x, y, 52, 130);

    // ---------------- lawns ----------------
    for (const [x, y, s] of [[2.8, 13.6, 'cone'], [6.4, 13.6, 'ball'], [2.8, 18.4, 'ball'], [6.4, 18.4, 'cone'], [13.6, 2.8, 'cone'], [18.4, 2.8, 'ball'], [13.6, 6.4, 'ball'], [18.4, 6.4, 'cone']]) topiary(B, x, y, s, s === 'cone' ? 46 : 30);
    planter(B, 3.6, 15.8, 2.0, 0.6, ['red3', 'gold3', 'white', 'pink2']); planter(B, 15.4, 4.2, 2.0, 0.6, ['blue5', 'white', 'gold3', 'purp4']);
    streetBench(B, 4.4, 12.2, 1.4); streetBench(B, 12.2, 4.4, 1.4);

    // ---------------- the guards' training yard ----------------
    trainingDummy(B, 3.4, 21.6, 1); trainingDummy(B, 5.4, 22.6, 2);
    archeryTarget(B, 9.0, 22.4);
    hayBale(B, 1.6, 22.8, 0, 0.8); hayBale(B, 2.4, 23.8, 0, 0.8);
    barrel(B, 7.2, 21.0); crate(B, 1.4, 20.6);

    // ---------------- the royal carriage + sentries ----------------
    carriage(B, 19.0, 9.6);
    sentryBox(B, 6.6, 2.0, ['blue2', 'cream']); sentryBox(B, 13.4, 2.0, ['blue2', 'cream']);
    hayBale(B, 21.0, 12.4, 0, 0.8); barrel(B, 20.2, 13.6);
  },
};
