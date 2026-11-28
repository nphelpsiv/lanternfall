// Lanternfall - Brightspire: The Throne of Dawn. The great hall of the royal castle: tall stained-glass
// windows full of moonlight, a rose window over the golden throne on its stepped dais, a long red carpet
// between rows of pillars, suits of armour, the council's map table - and beside the throne, the tall
// golden cradle where the Dawnlantern once burned. It stands empty and dark. The hall feels it.

import { C } from '../palette.js';
import { hash2 } from '../raster.js';
import { platform, table, chair, frac, darken } from '../props.js';
import { chapelFloor, lancet, roseWindow, banner, statue, candelabra } from '../chapel.js';
import { wheelChandelier } from '../dwarf.js';
import { castleWall, royalThrone, lanternCradle } from '../castle.js';

const OX = 480, OY = 96, TOP = 150;
const DAIS = [7.0, 0, 13.0, 3.6];
const CARPET = [8.9, 11.1];

function floorAt(wx, wy) {
  if (wx > CARPET[0] && wx < CARPET[1] && wy > DAIS[3] - 0.2) {                                    // the long red carpet
    if (wx < CARPET[0] + 0.14 || wx > CARPET[1] - 0.14) return C.gold2;
    if (wx < CARPET[0] + 0.24 || wx > CARPET[1] - 0.24) return C.red1;
    return frac(wy * 1.2) < 0.08 && Math.abs(wx - 10) < 0.4 ? C.gold1 : C.red3;
  }
  return chapelFloor(wx, wy);
}

export const THRONE = {
  id: 'bs_throne',
  name: 'The Throne of Dawn',
  origin: [OX, OY],
  ambient: [[0.34, 0.33, 0.46]],
  vignette: 0.6,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: (x, y) => (x > DAIS[0] && x < DAIS[2] && y < DAIS[3] ? (y < 1.2 ? 18 : y < 2.4 ? 12 : 6) : 0),
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.8 && y > 0.8 && sx > 30 && sx < 930 && sy < 525;
  },
  focus: [10, 10],
  start: 'carpet',
  arrive: 'doors',
  pois: {
    doors:       { x: 10.0, y: 22.0, label: 'the great doors at the foot of the hall (out to the courtyard)' },
    carpet:      { x: 10.0, y: 11.0, label: 'halfway up the long red carpet' },
    dais:        { x: 10.0, y: 4.4, label: 'the foot of the dais, before the throne' },
    throne:      { x: 10.0, y: 1.6, label: 'the Throne of Dawn itself' },
    cradle:      { x: 13.4, y: 1.4, label: 'the empty golden cradle where the Dawnlantern burned' },
    war_table:   { x: 3.6, y: 13.6, label: 'the council\'s map table, covered in worried notes' },
    armour:      { x: 1.6, y: 7.6, label: 'the row of old suits of armour along the wall' },
    windows:     { x: 16.2, y: 1.6, label: 'beneath the tall stained-glass windows' },
    gallery:     { x: 17.4, y: 12.4, label: 'the quiet side aisle behind the pillars' },
  },
  exits: [
    'back down the hall and out through the great doors to the castle courtyard (bs_courtyard)',
    'a hidden stair behind a tapestry, down to the Under-Keep (bs_dungeon) - only if someone finds or is shown it',
  ],
  fx: [
    { type: 'motes', area: [2, 2, 20, 20], rate: 2, cols: ['ghost3', 'blue6', 'pink2', 'gold3'] },
    { type: 'dust', area: [1, 1, 22, 22], n: 18, zmax: 120, col: 'ghost3' },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: floorAt }, -2e5));

    // ---------------- walls + glass ----------------
    const wall = castleWall(TOP + 20, 4);
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => darken(wall(u + 0.4, z), 0.9) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP + 30, { top: () => null, left: (u, z) => wall(u, z) }, -1.5e5);
    });
    roseWindow(B, 10, 110, 1.5, ['red3', 'gold2', 'blue4', 'gold3'], 'gold3');
    lancet(B, 'y', 2.6, 4.0, 40, 116, 'blue', 'white');
    lancet(B, 'y', 16.0, 17.4, 40, 116, 'violet', 'gold3', true);
    lancet(B, 'y', 19.8, 21.2, 40, 116, 'teal', 'white', true);
    lancet(B, 'x', 4.0, 5.4, 40, 116, 'red', 'gold3', true);
    lancet(B, 'x', 9.8, 11.2, 40, 116, 'gold', 'white', true);
    lancet(B, 'x', 15.6, 17.0, 40, 116, 'blue', 'gold3', true);
    banner(B, 'y', 6.2, 120, ['blue2', 'blue3', 'gold2'], 56); banner(B, 'y', 13.8, 120, ['blue2', 'blue3', 'gold2'], 56);
    banner(B, 'x', 7.6, 120, ['red2', 'red3', 'gold2'], 56); banner(B, 'x', 13.4, 120, ['red2', 'red3', 'gold2'], 56);
    // moonlight through the coloured glass, pooling on the floor
    B.light(3.3, 2.2, 0, 110, [0.35, 0.5, 0.95], 0.03);
    B.light(16.7, 2.2, 0, 110, [0.62, 0.42, 0.85], 0.03);
    B.light(20.5, 2.2, 0, 110, [0.3, 0.7, 0.65], 0.03);
    B.light(2.2, 4.7, 0, 110, [0.85, 0.38, 0.32], 0.03);
    B.light(2.2, 10.5, 0, 110, [0.85, 0.7, 0.35], 0.03);
    B.light(2.2, 16.3, 0, 110, [0.35, 0.5, 0.95], 0.03);
    B.light(10, 2.6, 60, 150, [0.5, 0.36, 0.4], 0.03);

    // ---------------- the dais, the throne, the empty cradle ----------------
    platform(B, DAIS[0], DAIS[1], DAIS[2], DAIS[3], 6, C.stone4, (u, z) => (z > 4.5 ? C.gold1 : C.stone3));
    platform(B, DAIS[0] + 0.6, DAIS[1], DAIS[2] - 0.6, DAIS[3] - 1.2, 12, C.stone4, (u, z) => (z > 10.5 ? C.gold1 : C.stone3), 6);
    platform(B, DAIS[0] + 1.2, DAIS[1], DAIS[2] - 1.2, DAIS[3] - 2.4, 18, (wx, wy) => (Math.abs(wx - 10) < 1.0 ? C.red3 : C.stone4), (u, z) => (z > 16.5 ? C.gold1 : C.stone3), 6);
    royalThrone(B, 10.0, 0.75, 18);
    lanternCradle(B, 12.6, 0.8, 18, false);
    candelabra(B, 7.4, 4.2); candelabra(B, 12.6, 4.2);
    candelabra(B, 8.0, 0.8, 18);

    // ---------------- pillars along the carpet ----------------
    for (const [x, y] of [[6.6, 5.0], [6.6, 9.4], [6.6, 13.8]]) {
      const k = x + y;
      B.block(x - 0.5, y - 0.5, 1.0, 1.0);
      B.add(k, () => {
        iso.box(x - 0.6, y - 0.6, 0, 1.2, 1.2, 8, { top: C.stone5, left: C.stone4, right: C.stone3 }, k, { edge: C.stone6 });
        iso.box(x - 0.45, y - 0.45, 8, 0.9, 0.9, TOP + 40, { top: () => null, left: (u, z) => (frac(u * 4.5) < 0.12 ? C.stone4 : z > 60 && z < 66 ? C.gold1 : C.stone3), right: (u, z) => (frac(u * 4.5) < 0.12 ? C.stone1 : z > 60 && z < 66 ? C.gold1 : C.stone2) }, k);
      });
    }
    wheelChandelier(B, 10.0, 7.6, 70, 1.1, 10);
    wheelChandelier(B, 10.0, 15.4, 74, 1.1, 10);

    // ---------------- suits of armour, the war table ----------------
    for (const y of [6.4, 9.0, 11.6]) statue(B, 0.9, y, { race: 'human', cls: 'knight' }, { ped: 6, scale: 1.25 });
    for (const x of [16.0, 18.6]) statue(B, x, 0.9, { race: 'human', cls: 'knight' }, { ped: 6, scale: 1.25 });
    table(B, 2.6, 13.0, 2.2, 1.3, [{ type: 'map', x: 3.2, y: 13.4 }, { type: 'candle', x: 4.4, y: 13.2 }, { type: 'book', x: 2.9, y: 14.0 }, { type: 'coins', x: 4.2, y: 14.0 }]);
    chair(B, 3.8, 12.4, 'y'); chair(B, 2.2, 13.8, 'x');
  },
};
