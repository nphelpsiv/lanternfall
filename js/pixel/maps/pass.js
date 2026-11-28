// Lanternfall - Frostfang Peaks: The Howling Pass. A high, wind-scoured saddle between jagged peaks. A
// chasm splits it, its depths lost in mist, crossed by one sagging rope bridge. On the near side: a crag
// with a cave mouth (and very large footprints leading out of it), a frosted waystone shrine, snowy
// pines and a broken sled. Across the bridge the road runs on toward Brightspire.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { crate, barrel, sack } from '../props.js';
import { cliff } from '../coast.js';
import { runeStone } from '../forest.js';
import { signpost } from '../village.js';
import { duneField, duneRidge } from '../dunes.js';
import { snowGround, mountainColor, snowPine, snowRock, caveMouth, ropeBridge, chasmMist } from '../frost.js';

const OX = 480, OY = 100;
const snow = snowGround(4);
// the chasm: between xL(y) and xR(y)
const xL = y => 9.3 + 0.7 * Math.sin(y * 0.45) + 0.3 * Math.sin(y * 1.3 + 1);
const xR = y => xL(y) + 3.0 + 0.5 * Math.sin(y * 0.7 + 2);
const inChasm = (x, y) => x > xL(y) && x < xR(y);
const BR = { y: 8.0, x0: xL(8.0) - 0.5, x1: xR(8.0) + 0.5 };
const onBridge = (x, y) => x > BR.x0 && x < BR.x1 && Math.abs(y - BR.y) < 0.42;

// the peaks behind: jagged ridges
const tri = v => 1 - 2 * Math.abs(frac1(v) - 0.5);
function frac1(v) { return v - Math.floor(v); }
const P1 = duneRidge(u => 9.0 + 0.012 * u * u + 1.2 * Math.sin(u * 0.4), u => 70 + 60 * Math.pow(tri(u * 0.09 + 0.3), 2) + 20 * tri(u * 0.31), 3.6, 1.8);
const P2 = duneRidge(u => 3.0 + 0.01 * u * u + 1.4 * Math.sin(u * 0.33 + 2), u => 110 + 70 * Math.pow(tri(u * 0.07 + 0.7), 2) + 24 * tri(u * 0.27 + 0.2), 4.2, 2.0);
const CRAG = [2.2, 8.8, 2.6, 2.0, 100];
function peaksH(x, y) {
  let h = Math.max(P1(x, y), P2(x, y));
  const q = ((x - CRAG[0]) / CRAG[2]) ** 2 + ((y - CRAG[1]) / CRAG[3]) ** 2;                         // the crag
  if (q < 1) h = Math.max(h, CRAG[4] * Math.pow(1 - q, 0.55));
  if (h > 0) h += (fbm(x * 0.8, y * 0.8, 6) - 0.5) * 22 * Math.min(1, h / 40);
  return h;
}

const PRINTS = [];
for (let k = 0; k < 9; k++) { const t = k / 8; PRINTS.push([3.6 + t * 4.6 + (k & 1 ? 0.18 : -0.18), 11.0 - t * 2.6 + (k & 1 ? 0.25 : -0.25)]); }
function groundAt(wx, wy) {
  if (inChasm(wx, wy)) return null;
  for (const [px, py] of PRINTS) {                                                          // very big footprints...
    const d = Math.hypot((wx - px) / 0.22, (wy - py) / 0.32);
    if (d < 1) return d > 0.7 ? C.ghost1 : C.ghost2;
    for (let t = -1; t <= 1; t++) if (Math.hypot(wx - px - 0.22, wy - py - t * 0.13) < 0.06) return C.ghost1;
  }
  const road = Math.abs(wy - 8.0 - Math.sin(wx * 0.3) * 0.6) < 0.9 && (wx < xL(wy) || wx > xR(wy));
  if (road && hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.45) return hash2(Math.floor(wx * 5), Math.floor(wy * 5), 3) < 0.15 ? C.ghost1 : C.ghost2;
  // the bank lip: a rim of rock right at the chasm's edge
  if (wx > xR(wy) && wx < xR(wy) + 0.15) return C.stone3;
  return snow(wx, wy);
}

export const PASS = {
  id: 'ff_pass',
  name: 'The Howling Pass',
  origin: [OX, OY],
  ambient: [[0.56, 0.62, 0.86]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  weather: 'snow',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => (onBridge(x, y) ? -6 * Math.sin(Math.PI * (x - BR.x0) / (BR.x1 - BR.x0)) : 0),
  nav: { x0: -14, y0: -14, x1: 32, y1: 32 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 150 || sy > 525) return false;
    if (onBridge(x, y)) return true;
    return !inChasm(x - 0.2, y) && !inChasm(x + 0.25, y) && peaksH(x, y) < 10;
  },
  focus: [10, 10],
  start: 'bridge_west',
  arrive: 'road_west',
  pois: {
    road_west:   { x: 1.6, y: 13.6, label: 'the road down toward Ironhearth Hold and the forests' },
    bridge_west: { x: BR.x0 - 0.6, y: 8.0, label: 'the near end of the rope bridge' },
    bridge_mid:  { x: (BR.x0 + BR.x1) / 2, y: 8.0, label: 'the middle of the swaying rope bridge (do not look down)' },
    bridge_east: { x: BR.x1 + 0.6, y: 8.0, label: 'the far end of the rope bridge' },
    cave:        { x: 4.4, y: 11.4, label: 'the mouth of a dark cave in the crag (huge footprints lead out of it)' },
    shrine:      { x: 6.4, y: 15.6, label: 'the frosty waystone shrine with its little blue flame' },
    sled:        { x: 14.6, y: 14.4, label: 'a broken sled, half-buried in snow' },
    road_east:   { x: 18.6, y: 7.2, label: 'the road east, on toward Brightspire' },
    edge:        { x: 8.4, y: 13.2, label: 'the edge of the chasm (mist curls up from far below)' },
  },
  exits: [
    'west, down the mountain road to Ironhearth Hold (ff_hold) - and further, the Whisperpine Wilds (wp_glade)',
    'across the bridge and east along the high road to Brightspire (bs_courtyard)',
    'into the yeti cave (still this location - narrate the inside, it is snug and smells of fish)',
  ],
  fx: [
    { type: 'dust', area: [-4, -4, 26, 26], n: 26, zmax: 90, col: 'white' },
    { type: 'sparkles', area: [6.0, 15.2, 6.8, 16.0], rate: 2, zmax: 50, cols: ['blue6', 'white'] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3.1e5, () => iso.box(-20, -20, -160, 64, 64, 0, { top: () => C.blue0 }, -3.1e5));
    B.add(-3e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: groundAt }, -3e5));
    const edge = []; for (let y = -8; y <= 30; y += 0.25) edge.push([xL(y), y]);
    cliff(B, edge, 0, -150, -2.5e5, 8, { low: inChasm, lip: 'white' });
    duneField(B, peaksH, groundAt, { seed: 3, color: mountainColor(5), vMin: -24 });
    // redraw the near bank over the far cliff face so the chasm reads as a gap
    B.add(-2.45e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: (wx, wy) => (wx >= xR(wy) && peaksH(wx, wy) < 0.5 ? groundAt(wx, wy) : null) }, -2.45e5));
    chasmMist(B, -2.5e5);
    B.light(9, 4, 140, 900, [0.5, 0.6, 0.95], 0);                                       // moonlight on the snowfields

    ropeBridge(B, BR.x0, BR.x1, BR.y, 0.9, 6);

    // ---------------- the near side: crag + cave, shrine, pines ----------------
    caveMouth(B, 3.75, 10.45, 46, 54, 4);
    runeStone(B, 6.4, 15.0, 40, ['blue4', 'blue6', 'blue5'], [0.45, 0.65, 1.3]);
    for (const [x, y, h, s] of [[-1.6, 15.8, 84, 1], [0.4, 18.6, 70, 2], [-3.4, 9.8, 90, 3], [6.6, 5.2, 76, 4], [4.6, 20.4, 66, 5]]) snowPine(B, x, y, h, s);
    for (const [x, y, s, sd] of [[7.4, 11.6, 0.8, 1], [2.0, 15.4, 0.6, 2], [7.8, 18.6, 1.0, 3]]) snowRock(B, x, y, s, sd);
    signpost(B, 7.6, 9.4, [{ dir: 'r', z: 34 }, { dir: 'l', z: 27 }]);

    // ---------------- the far side: sled, pines, the road on ----------------
    crate(B, 14.2, 13.8); crate(B, 14.9, 14.6, 0, 0.6); barrel(B, 15.4, 13.6); sack(B, 13.8, 14.8, 'ghost2');
    for (const [x, y, h, s] of [[16.4, 3.6, 86, 6], [19.6, 10.8, 74, 7], [15.2, 17.6, 80, 8], [20.8, 14.6, 64, 9]]) snowPine(B, x, y, h, s);
    for (const [x, y, s, sd] of [[17.2, 6.0, 0.9, 4], [12.8, 11.4, 0.7, 5], [18.2, 16.4, 0.8, 6]]) snowRock(B, x, y, s, sd);
  },
};
