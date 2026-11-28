// Lanternfall - Frostfang Peaks: Ironhearth Hold. The great hall of the mountain dwarves, carved out of
// living rock: a roaring forge feeding a channel of molten iron, anvils, a long feasting table under a
// cartwheel chandelier, a steaming hot spring, the Thane's stone throne beneath clan banners, a mine
// cart heaped with ore, and the great iron-banded gate guarded by two towering dwarf-king statues.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { table, bench, barrel, crate, sack, chest, frac, darken } from '../props.js';
import { waterArea, rock } from '../forest.js';
import { cliff } from '../coast.js';
import { sandRug } from '../desert.js';
import { brazier } from '../dunes.js';
import { torch, smallLantern } from '../underground.js';
import { dwarfWall, dwarfFloor, anvil, dwarfStatue, wheelChandelier, stoneThrone, wallBanner, railsX, mineCart, greatGate, forgeHearth } from '../dwarf.js';

const OX = 480, OY = 96, TOP = 140;
const FORGE = [3.6, 7.6];                                                // along the x=0 wall
const CH_Y = [5.25, 5.95];                                               // the molten channel, running out of the forge along +x
const inChannel = (x, y) => (x > 0.8 && x < 9.6 && y > CH_Y[0] && y < CH_Y[1]) || Math.hypot((x - 10.3) / 1.0, (y - 5.6) / 0.8) < 1;
const SPRING = [16.4, 9.0, 2.6, 1.9];
const isSpring = (x, y) => Math.hypot((x - SPRING[0]) / SPRING[2], (y - SPRING[1]) / SPRING[3]) + (fbm(x * 1.4, y * 1.4, 7) - 0.5) * 0.25 < 1;
const SPRING_EDGE = (() => { const pts = []; for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2; let R = 1; for (let i = 0; i < 20 && isSpring(SPRING[0] + Math.cos(a) * SPRING[2] * R, SPRING[1] + Math.sin(a) * SPRING[3] * R); i++) R += 0.02; for (let i = 0; i < 40 && !isSpring(SPRING[0] + Math.cos(a) * SPRING[2] * R, SPRING[1] + Math.sin(a) * SPRING[3] * R); i++) R -= 0.02; pts.push([SPRING[0] + Math.cos(a) * SPRING[2] * R, SPRING[1] + Math.sin(a) * SPRING[3] * R]); } return pts; })();
const stoneFloor = dwarfFloor(3);

function floorAt(wx, wy) {
  if (inChannel(wx, wy) || isSpring(wx, wy)) return null;
  // stone curb along the channel
  if ((wx > 0.6 && wx < 9.8 && wy > CH_Y[0] - 0.2 && wy < CH_Y[1] + 0.2) || Math.hypot((wx - 10.3) / 1.2, (wy - 5.6) / 1.0) < 1) return frac(wx * 2) < 0.08 ? C.stone1 : C.stone4;
  // smooth pale rock round the hot spring
  if (Math.hypot((wx - SPRING[0]) / (SPRING[2] + 0.7), (wy - SPRING[1]) / (SPRING[3] + 0.6)) < 1) return hash2(Math.floor(wx * 7), Math.floor(wy * 7), 3) < 0.3 ? C.stone4 : (fbm(wx * 2, wy * 2, 9) > 0.55 ? C.teal2 : C.stone3);
  return stoneFloor(wx, wy);
}

export const HOLD = {
  id: 'ff_hold',
  name: 'Ironhearth Hold',
  origin: [OX, OY],
  ambient: [[0.4, 0.36, 0.42]],
  vignette: 0.6,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.8 && y > 0.8 && sx > 30 && sx < 930 && sy < 525 && !inChannel(x, y) && !isSpring(x, y);
  },
  focus: [10, 10],
  start: 'hall',
  arrive: 'gate',
  pois: {
    gate:        { x: 11.4, y: 2.0, label: 'inside the great gate (out to the Howling Pass)' },
    forge:       { x: 2.6, y: 8.6, label: 'the great forge (hot enough to make your eyebrows curl)' },
    anvils:      { x: 4.4, y: 7.6, label: 'the anvils beside the forge' },
    channel:     { x: 6.0, y: 6.8, label: 'the edge of the channel of molten iron (do NOT touch)' },
    table:       { x: 6.8, y: 12.8, label: 'the long feasting table under the cartwheel chandelier' },
    spring:      { x: 14.2, y: 11.4, label: 'the steaming hot spring' },
    throne:      { x: 2.2, y: 16.0, label: 'before the Thane\'s stone throne' },
    statues:     { x: 11.4, y: 3.6, label: 'between the two great dwarf-king statues' },
    mine_cart:   { x: 15.6, y: 16.6, label: 'the mine cart heaped with ore (a tunnel leads deeper into the mine)' },
    ale:         { x: 19.0, y: 4.6, label: 'the ale barrels and the tapped keg' },
    hall:        { x: 10.8, y: 10.8, label: 'the middle of the great hall' },
  },
  exits: [
    'out through the great gate to the Howling Pass (ff_pass)',
    'down the mine tunnel on the cart rails, deep under the mountain to the Crystal Caverns (ff_caverns)',
  ],
  fx: [
    { type: 'embers', at: [1.6, 5.6, 20], rate: 6, cols: ['fire3', 'fire2', 'fire4'] },
    { type: 'smoke', at: [16.4, 9.0, 0], rate: 3, cols: ['ghost2', 'ghost3', 'ghost1'] },
    { type: 'smoke', at: [15.2, 8.2, 0], rate: 2, cols: ['ghost2', 'ghost3'] },
    { type: 'dust', area: [1, 1, 22, 22], n: 18, zmax: 100, col: 'fire3' },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, inChannel, 0.5, 4.5, 11.6, 6.6, { z: 0, flow: [0.25, 0], cols: { deep: 'red2', mid: 'red3', hi: 'red4', glint: 'fire3', shore: 'red1' }, glow: true });
    waterArea(B, isSpring, 13, 6.5, 19.5, 11.5, { z: -8, key: -3.07e5, cols: { deep: 'teal2', mid: 'teal3', hi: 'teal4', glint: 'ghost3', shore: 'ghost1' } });
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: floorAt }, -2e5));
    cliff(B, SPRING_EDGE, 0, -8, -1.95e5, 5, { low: isSpring, lip: 'stone4' });
    for (let x = 2.5; x < 10; x += 3.5) B.light(x, 5.6, 4, 70, [0.9, 0.35, 0.12], 0.2);
    B.light(10.3, 5.6, 6, 80, [1.0, 0.4, 0.15], 0.2);
    B.light(16.4, 9.0, 4, 140, [0.45, 0.85, 0.85], 0.05);

    // ---------------- walls, forge, gate ----------------
    const wall = dwarfWall(TOP, 3);
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => darken(wall(u + 0.4, z), 0.88) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP + 30, { top: () => null, left: (u, z) => wall(u, z) }, -1.5e5);
    });
    forgeHearth(B, FORGE[0], FORGE[1], 46, TOP + 10, wall);
    greatGate(B, 'y', 9.6, 13.2, 84);
    dwarfStatue(B, 8.2, 1.3, 122, 1); dwarfStatue(B, 14.6, 1.3, 122, 2);
    wallBanner(B, 'x', 11.0, 104, ['red2', 'gold2', 'red1'], 'anvil');
    wallBanner(B, 'x', 17.4, 104, ['blue2', 'gold2', 'blue1'], 'mountain');
    wallBanner(B, 'y', 4.4, 104, ['blue2', 'gold2', 'blue1'], 'mountain');
    wallBanner(B, 'y', 18.6, 104, ['red2', 'gold2', 'red1'], 'anvil');
    for (const u of [9.4, 13.4]) torch(B, 'x', u, 54);
    for (const u of [16.6, 21.0]) torch(B, 'y', u, 54);

    // ---------------- the forge floor ----------------
    anvil(B, 3.6, 8.8); anvil(B, 5.4, 8.2);
    barrel(B, 1.2, 9.6); crate(B, 1.4, 2.6); crate(B, 2.2, 2.0, 0, 0.6);
    for (const [x, y] of [[6.6, 3.4], [7.6, 4.2]]) rock(B, x, y, 0.5, Math.round(x * 5), false);         // ore waiting for the fire

    // ---------------- feasting table + chandelier ----------------
    table(B, 4.2, 12.2, 5.4, 1.2, [{ type: 'mug', x: 4.8, y: 12.5 }, { type: 'plate', x: 5.6, y: 12.9 }, { type: 'bread', x: 6.6, y: 12.4 }, { type: 'mug', x: 7.4, y: 13.0 }, { type: 'candle', x: 8.0, y: 12.6 }, { type: 'plate', x: 8.8, y: 12.8 }, { type: 'mug', x: 9.2, y: 12.4 }]);
    bench(B, 4.2, 11.4, 5.4, 0.4); bench(B, 4.2, 13.7, 5.4, 0.4);
    wheelChandelier(B, 6.9, 12.8, 40, 1.0, 10);

    // ---------------- the Thane's throne ----------------
    sandRug(B, 1.0, 14.4, 4.4, 17.6, ['red2', 'gold2', 'red3', 'blue2']);
    stoneThrone(B, 1.2, 16.0);
    brazier(B, 1.4, 13.6, 22); brazier(B, 1.4, 18.4, 22);
    chest(B, 1.2, 20.4);

    // ---------------- the hot spring ----------------
    for (const [x, y, s] of [[13.4, 7.4, 0.6], [19.0, 10.4, 0.7], [18.6, 7.0, 0.5], [14.0, 11.6, 0.45]]) rock(B, x, y, s, Math.round(x * 3 + y), true);
    bench(B, 15.0, 12.2, 2.2, 0.4);

    // ---------------- the mine: rails, cart, ore ----------------
    railsX(B, 8.0, 26, 17.6);
    mineCart(B, 15.0, 17.6);
    for (const [x, y] of [[11.4, 19.0], [19.6, 19.2]]) rock(B, x, y, 0.6, Math.round(x * 7), false);
    smallLantern(B, 12.6, 16.4, 0, [1.1, 0.8, 0.4]);
    sack(B, 18.0, 16.2, 'sand2'); crate(B, 19.0, 16.0);

    // ---------------- ale ----------------
    barrel(B, 18.6, 2.0); barrel(B, 19.6, 2.2); barrel(B, 20.6, 2.0); barrel(B, 19.2, 2.1, 22, 0.95); barrel(B, 20.2, 2.1, 22, 0.95);
    barrel(B, 18.4, 4.2, 0, 1.2);
  },
};
