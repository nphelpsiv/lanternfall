// Sunscar Expanse - Mirage Bazaar. A night market round an oasis: a palm-ringed pool, mud-brick houses
// with white domes, silk canopies over rugs piled with pots, lamps and spices, camels chewing by the
// caravan posts, lantern strings across the square, and roads into the deep desert.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { lanternString } from '../village.js';
import { barrel, crate, sack, post } from '../props.js';
import { waterArea, rock } from '../forest.js';
import { campfire, tent } from '../fields.js';
import { desertSand, dune, palm, adobe, silkCanopy, sandRug, spiceSacks, claypots, camel } from '../desert.js';

const OX = 480, OY = 100;
const POOL = [5.6, 5.2, 2.7, 2.0];
const inPool = (x, y) => Math.hypot((x - POOL[0]) / POOL[2], (y - POOL[1]) / POOL[3]) + (fbm(x * 1.2, y * 1.2, 4) - 0.5) * 0.18 < 1;
const sand = desertSand(3);

function groundAt(wx, wy) {
  if (inPool(wx, wy)) return null;
  const pr = Math.hypot((wx - POOL[0]) / POOL[2], (wy - POOL[1]) / POOL[3]);
  if (pr < 1.18) return hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.5 ? C.stone4 : C.stone3;          // stone rim
  if (pr < 1.7) return hash2(Math.floor(wx * 12), Math.floor(wy * 12), 3) < 0.35 ? C.grass3 : (fbm(wx, wy, 5) > 0.5 ? C.grass4 : C.grass2);   // oasis grass
  const sq = Math.hypot(wx - 11.2, wy - 11.2);
  if (sq < 4.2 && hash2(Math.floor(wx * 2), Math.floor(wy * 2), 6) < 0.55) {                                  // worn flagstones of the square
    const f = (Math.floor(wx * 2) + Math.floor(wy * 2)) & 1;
    if ((wx * 2) % 1 < 0.08 || (wy * 2) % 1 < 0.08) return C.sand1;
    return f ? C.sand2 : C.sand3;
  }
  return sand(wx, wy);
}

export const BAZAAR = {
  id: 'ss_bazaar',
  name: 'Mirage Bazaar',
  origin: [OX, OY],
  ambient: [[0.46, 0.42, 0.6]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -14, y0: -14, x1: 32, y1: 32 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 110 && sy < 525 && !inPool(x, y);
  },
  focus: [10, 10],
  start: 'square',
  arrive: 'road_west',
  pois: {
    square:       { x: 11.4, y: 11.4, label: 'the middle of the market square' },
    oasis:        { x: 8.6, y: 7.0, label: 'the edge of the oasis pool' },
    lamp_stall:   { x: 15.6, y: 8.6, label: 'the lamp-seller\'s stall, glittering with brass lamps' },
    spice_stall:  { x: 7.2, y: 14.4, label: 'the spice stall (it smells amazing and makes you sneeze)' },
    rug_stall:    { x: 13.6, y: 15.6, label: 'the carpet merchant (some of the rugs look like they could fly)' },
    pottery:      { x: 16.6, y: 13.0, label: 'the potter\'s rug of pots and jars' },
    camels:       { x: 18.6, y: 4.4, label: 'the camels at the caravan posts' },
    tea_house:    { x: 1.2, y: 11.4, label: 'the door of the domed tea-house' },
    palace:       { x: 11.6, y: 1.6, label: 'the steps of the merchant prince\'s domed house' },
    camp:         { x: 11.0, y: 19.0, label: "a travellers' campfire with rugs, a little tent and a sleepy camel" },
    road_west:    { x: -1.6, y: 16.0, label: 'the road west (back to Goldmeadow Vale)' },
    road_dunes:   { x: 21.6, y: 12.6, label: 'the road east into the Singing Dunes' },
  },
  exits: [
    "the long road west back to Wayfarer's Crossroads in Goldmeadow Vale (gm_crossroads)",
    'east into the Singing Dunes (ss_dunes)',
    'the dark caravan trail north-east toward the Gloamreach (gr_wastes) - few merchants dare it',
    "into the tea-house or the merchant prince's house (still this location - narrate the inside)",
  ],
  fx: [
    { type: 'fireflies', area: [2, 2, 10, 9], n: 12, col: 'grass6' },
    { type: 'motes', area: [6, 6, 18, 18], rate: 1.2, cols: ['gold3', 'fire3', 'sand3'] },
    { type: 'smoke', at: [1.6, 13.6, 70], rate: 1.2, cols: ['stone4', 'stone3'] },
    { type: 'dust', area: [-4, -4, 24, 24], n: 22, zmax: 60, col: 'sand3' },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, inPool, 2, 2, 9, 8.5, { flow: [0, 0], cols: { deep: 'blue2', mid: 'teal2', hi: 'teal3', glint: 'blue6', shore: 'teal4' } });
    B.add(-3e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: groundAt }, -3e5));
    B.light(5.6, 5.2, 60, 200, [0.35, 0.45, 0.75], 0);                                   // moon on the water

    // ---------------- the oasis ----------------
    for (const [x, y, h, s] of [[2.6, 3.4, 88, 1], [8.8, 2.8, 96, 2], [3.4, 7.8, 78, 3], [9.2, 6.8, 84, 4], [1.6, 5.8, 70, 5], [6.2, 1.6, 92, 6], [10.4, 4.4, 74, 7]]) palm(B, x, y, h, s);
    for (const [x, y] of [[4.6, 7.6], [7.6, 3.0], [2.8, 4.6]]) rock(B, x, y, 0.5, Math.round(x * 3), false);

    // ---------------- houses ----------------
    adobe(B, 9.6, -3.8, 4.6, 4.0, 50, { dome: [11.9, -1.8, 1.2], domeCols: ['white', 'ghost3', 'ghost2'], door: { face: 'left', u0: 11.3, u1: 12.3 }, doorLit: true,
      windows: [{ face: 'left', u0: 10.2, u1: 10.6, z0: 26, z1: 36, lit: true }, { face: 'left', u0: 13.0, u1: 13.4, z0: 26, z1: 36, lit: true }, { face: 'right', u0: -2.6, u1: -2.2, z0: 26, z1: 36, lit: false }] });
    adobe(B, -2.6, 9.6, 3.6, 4.4, 42, { dome: [-0.8, 11.8, 0.95], domeCols: ['teal4', 'teal3', 'teal2'], door: { face: 'right', u0: 10.9, u1: 11.9 }, doorLit: true,
      windows: [{ face: 'right', u0: 12.6, u1: 13.0, z0: 22, z1: 30, lit: true }, { face: 'left', u0: -1.8, u1: -1.4, z0: 22, z1: 30, lit: false }] });
    adobe(B, 15.2, -2.0, 3.0, 3.0, 36, { door: { face: 'left', u0: 16.2, u1: 17.0 }, windows: [{ face: 'right', u0: -1.4, u1: -1.0, z0: 20, z1: 28, lit: true }] });
    adobe(B, -3.0, 1.4, 3.2, 3.4, 38, { windows: [{ face: 'right', u0: 2.4, u1: 2.8, z0: 20, z1: 28, lit: true }] });
    adobe(B, -2.4, 16.4, 3.0, 3.2, 34, { dome: [-0.9, 18.0, 0.8], windows: [{ face: 'right', u0: 17.2, u1: 17.6, z0: 18, z1: 26, lit: true }] });

    // ---------------- market stalls ----------------
    // lamps
    silkCanopy(B, 14.6, 6.4, 2.2, 1.6, 40, ['purp3', 'gold2']);
    sandRug(B, 14.7, 6.5, 16.7, 7.9, ['purp2', 'gold2', 'purp3', 'red2']);
    B.add(15.6 + 7.2 + 0.1, () => {
      const r = B.r; r.d = 22.9; r.em = 1;
      for (let i = 0; i < 6; i++) { const [sx, sy] = iso.p(14.9 + (i % 3) * 0.6, 6.8 + Math.floor(i / 3) * 0.6, 0); r.ellipse(sx, sy - 3, 5, 2.5, i % 2 ? C.gold3 : C.gold2); r.rect(sx + 4, sy - 5, 3, 1, C.gold2); r.pset(sx - 5, sy - 4, C.fire4); }
      r.em = 0;
    });
    for (let i = 0; i < 4; i++) B.light(14.9 + i * 0.5, 7.1, 8, 40, [1.1, 0.75, 0.3], 0.3);
    // spices
    silkCanopy(B, 6.0, 12.4, 2.2, 1.6, 38, ['red3', 'gold2']);
    sandRug(B, 6.1, 12.5, 8.1, 13.9, ['red2', 'gold2', 'red3', 'blue2']);
    spiceSacks(B, 6.4, 12.7, ['red4', 'gold2', 'fire1', 'grass4']);
    claypots(B, 7.8, 13.6, 2, 3);
    // carpets
    silkCanopy(B, 12.6, 14.6, 2.4, 1.6, 40, ['blue3', 'cream']);
    sandRug(B, 12.7, 14.7, 14.9, 16.1, ['blue2', 'red3', 'blue3', 'gold2']);
    for (let k = 0; k < 4; k++) {                                                                  // rolled carpets leaning on a rack
      const key = 13.0 + k * 0.4 + 14.9;
      B.add(key, () => { const cols = [['red3', 'gold2'], ['blue3', 'cream'], ['teal3', 'red2'], ['purp3', 'gold3']][k]; iso.box(13.0 + k * 0.4, 14.8, 0, 0.26, 0.26, 32 - k * 3, { top: C[cols[1]], left: (u, z) => (Math.floor(z / 4) & 1 ? C[cols[0]] : C[cols[1]]), right: (u, z) => C[cols[0]] }, key); });
    }
    // pots
    sandRug(B, 16.0, 11.8, 17.8, 13.4, ['rust', 'cream', 'red2', 'wood3']);
    claypots(B, 16.5, 12.3, 3, 5); claypots(B, 17.3, 12.9, 3, 8);
    // lantern strings over the square
    post(B, 8.6, 8.6, 56, 0.14); post(B, 14.2, 14.0, 56, 0.14); post(B, 14.6, 8.4, 54, 0.14); post(B, 8.4, 14.6, 54, 0.14);
    lanternString(B, [[8.67, 8.67, 56], [14.27, 14.07, 56]], 0.7, 2);
    lanternString(B, [[14.67, 8.47, 54], [8.47, 14.67, 54]], 0.7, 2);

    // ---------------- caravan posts + camels ----------------
    post(B, 17.4, 3.0, 22, 0.16); post(B, 20.0, 5.4, 22, 0.16);
    camel(B, 18.6, 3.6, -1, 1, false, 'red3');
    camel(B, 20.6, 6.6, -1, 2, true, 'blue3');
    camel(B, 17.0, 5.6, 1, 3, false, 'purp3');
    sack(B, 19.4, 2.4, 'sand2'); sack(B, 19.9, 2.9, 'cream'); crate(B, 21.4, 4.0); barrel(B, 16.4, 2.2);


    // ---------------- travellers' camp by the west road + cargo by the east road ----------------
    campfire(B, 10.4, 18.2);
    tent(B, 7.6, 18.6, 1.6, 2.0, 26, ['red2', 'red3', 'red1']);
    sandRug(B, 11.2, 17.4, 12.4, 18.4, ['blue2', 'gold2', 'blue3', 'red2']);
    sandRug(B, 9.6, 19.2, 10.8, 20.2, ['purp2', 'gold2', 'purp3', 'red2']);
    camel(B, 12.6, 20.0, 1, 4, true, 'gold2');
    sack(B, 8.9, 17.4, 'sand2'); sack(B, 9.3, 17.0, 'cream'); barrel(B, 6.6, 17.2);
    crate(B, 19.6, 12.0); crate(B, 19.6, 12.0, 14, 0.55); barrel(B, 20.4, 12.8); sack(B, 19.0, 13.4, 'sand2');
    // ---------------- the desert all around ----------------
    for (const [x, y, h, s] of [[-5.6, 6.4, 74, 11], [-6.6, 13.4, 64, 12], [19.4, -2.6, 80, 13], [22.6, 9.2, 70, 14], [6.4, 20.6, 66, 15]]) palm(B, x, y, h, s);
    for (let i = 0; i < 20; i++) {
      const x = -6 + hash2(i, 1, 71) * 30, y = -6 + hash2(i, 2, 71) * 30;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 20 || sx > 940 || sy < 60 || sy > 530) continue;
      if (Math.hypot(x - 11.2, y - 11.2) < 6 || Math.hypot(x - POOL[0], y - POOL[1]) < 4.4) continue;
      if (i % 2) rock(B, x, y, 0.5 + hash2(i, 3, 71) * 0.4, i, false);
      else claypots(B, x, y, 1, i);
    }
  },
};
