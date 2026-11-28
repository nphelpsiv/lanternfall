// Lanternfall - The Gloamreach: Gate of the Obsidian Spire. The black glass wall of Vesper's Spire
// rises out of the ash, and the only way in is across a narrow stone causeway over a bottomless,
// star-filled abyss. Pale stone knights with great moth wings stand guard at both ends (are they only
// statues?). Purple fire burns cold in tall braziers. The great gates are shut, a silver moth across
// them - and in the middle, a lantern-shaped lock with four empty sockets.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { frac } from '../props.js';
import { bareTree, rock } from '../forest.js';
import { banner } from '../chapel.js';
import { crystals } from '../cave.js';
import { cliff } from '../coast.js';
import { ashGround, lanternRoad, deadLamp, lostLanterns, moths, gloamBrazier, mothKnight, obsidianWall, spireGate, starVoid, abyssFade } from '../gloam.js';

const OX = 480, OY = 84, H = 176;
const yA = x => 7.4 + 0.5 * Math.sin(x * 0.5) + 0.25 * Math.sin(x * 1.3 + 1);     // the far lip of the abyss
const yB = x => yA(x) + 3.3 + 0.4 * Math.sin(x * 0.7 + 2);                         // the near lip
const inAbyss = (x, y) => y > yA(x) && y < yB(x);
const BR = [9.1, 10.9];                                                             // the causeway
const onBridge = (x, y) => x > BR[0] && x < BR[1];
const ash = ashGround(9);
const road = lanternRoad(BR[0], BR[1], 6);
const stars = starVoid(3);

function plazaAt(wx, wy) {
  const dr = Math.hypot(wx - 10, wy - 3.6);
  if (dr > 1.9 && dr < 2.15) return C.stone3;                                          // a silver ring set in the floor
  if (dr < 1.9 && Math.abs(frac(Math.atan2(wy - 3.6, wx - 10) / (Math.PI / 4)) - 0.5) < 0.04) return C.stone2;
  const u = wx * 0.85, v = wy * 0.85, fu = frac(u), fv = frac(v);
  if (fu < 0.05 || fv < 0.05) return C.void;
  const h = hash2(Math.floor(u), Math.floor(v), 4);
  if (fu + fv > 1.55 && fu + fv < 1.62) return C.purp1;                                // a glint on each polished slab
  return h < 0.35 ? C.ink : h < 0.8 ? C.shadow : C.dusk;
}

function groundAt(wx, wy) {
  if (inAbyss(wx, wy)) return null;
  if (wy < yA(wx)) return plazaAt(wx, wy);
  return road(wx, wy) || ash(wx, wy);
}

export const GATE = {
  id: 'gr_gate',
  name: 'Gate of the Obsidian Spire',
  origin: [OX, OY],
  ambient: [[0.44, 0.38, 0.6]],
  vignette: 0.65,
  size: [18, 18],
  time: 'night',
  weather: 'ash',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -4, y0: 0, x1: 28, y1: 28 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy > 525) return false;
    if (x < 0.6 || y < 0.8) return false;
    if (inAbyss(x, y)) return x > BR[0] + 0.15 && x < BR[1] - 0.15;
    return true;
  },
  focus: [10, 10],
  start: 'causeway_end',
  arrive: 'road',
  pois: {
    road:         { x: 10.0, y: 20.0, label: 'the end of the old Lantern Road (back toward the Ashen Hush)' },
    causeway_end: { x: 10.0, y: 13.6, label: 'the near end of the causeway, between two moth-winged knights' },
    causeway:     { x: 10.0, y: 9.4, label: 'halfway across the narrow causeway (the starry abyss below on both sides)' },
    plaza:        { x: 10.0, y: 5.6, label: 'the polished black plaza before the gates' },
    gates:        { x: 10.0, y: 1.2, label: 'the great gates, before the lantern-shaped lock with four empty sockets' },
    brazier_w:    { x: 6.0, y: 3.8, label: 'beside a tall brazier of cold purple fire' },
    obsidian:     { x: 2.6, y: 4.4, label: 'a cluster of humming obsidian spikes against the Spire wall' },
    edge:         { x: 4.6, y: 12.6, label: 'the edge of the abyss (stars far, far below)' },
    lamp:         { x: 14.6, y: 14.6, label: 'a dead lamp post leaning out over the abyss' },
    knights_far:  { x: 12.0, y: 5.4, label: 'the moth-winged knights on the far side' },
  },
  exits: [
    'back down the Lantern Road to the Ashen Hush (gr_wastes)',
    'through the great gates and up the Spire to the Lantern Heart (gr_heart) - only once the gates open (all four Ember Shards in the lock, or a very clever idea)',
  ],
  fx: [
    { type: 'motes', area: [0, 7, 22, 12], rate: 3, cols: ['purp3', 'purp4', 'ghost2', 'white'] },
    { type: 'sparkles', area: [0, 7.5, 22, 11], rate: 3, zmax: 10, cols: ['white', 'purp4', 'ghost2'] },
    { type: 'dust', area: [-2, -2, 24, 24], n: 22, zmax: 100, col: 'stone4' },
  ],

  build(B, iso) {
    B.zone = 0;
    // ---------------- the abyss, the far cliff, the near bank ----------------
    B.add(-3.1e5, () => iso.box(-30, -30, -170, 80, 80, 0, { top: stars }, -3.1e5));
    B.add(-3e5, () => iso.box(-24, -24, -4, 72, 72, 4, { top: groundAt }, -3e5));
    const edge = []; for (let x = -12; x <= 34; x += 0.25) edge.push([x, yA(x)]);
    cliff(B, edge, 0, -160, -2.5e5, 11, { low: inAbyss, lip: 'purp1' });
    B.add(-2.45e5, () => iso.box(-24, -24, -4, 72, 72, 4, { top: (wx, wy) => (wy >= yB(wx) ? groundAt(wx, wy) : null) }, -2.45e5));
    abyssFade(B, -2.5e5, 6, 30);
    // the causeway: a narrow stone span on tall piers, sinking into the dark
    const hidden = (x, y, z) => { const t = -z / 16; return y + t >= yB(x + t) || (z < -0.5 && y < yA(x)); };
    const span = (u, z, x, y) => {
      if (z > -1.5) return frac(u * 2) < 0.1 ? C.stone1 : C.stone3;
      const pier = frac(y * 0.7) < 0.32;
      if (!pier && z < -10 - 26 * Math.sqrt(Math.max(0, 1 - ((frac(y * 0.7) - 0.66) / 0.34) ** 2))) return null;
      return frac(z / 6) < 0.15 ? C.stone1 : hash2(Math.floor(y * 3), Math.floor(z / 6), 2) < 0.5 ? C.stone2 : C.stone3;
    };
    for (let y = Math.floor(yA(10)) - 0.5; y < yB(10) + 0.5; y += 1) {
      const key = BR[1] + y + 0.5;
      B.add(key, () => {
        iso.box(BR[0], y, -150, BR[1] - BR[0], 1, 150, {
          top: (wx, wy) => road(wx, wy) || C.stone3,
          right: (u, z) => (hidden(BR[1], u, z) ? null : span(u, z, BR[1], u)),
          left: (u, z) => (hidden(u, y + 1, z) ? null : z > -1.5 ? C.stone2 : C.stone1),
        }, key);
        // low parapets either side
        for (const px of [BR[0], BR[1] - 0.16]) iso.box(px, y, 0, 0.16, 1, 6, { top: C.stone4, left: C.stone2, right: C.stone2 }, key + 0.1, { edge: C.stone5 });
      });
    }

    // ---------------- the Spire wall + gates ----------------
    const wall = obsidianWall(H + 20, 2);
    B.add(-1.5e5, () => {
      iso.box(0, -0.5, 0, 34, 0.5, H + 30, { top: () => null, left: (u, z) => wall(u, z) }, -1.5e5);
      iso.box(-0.5, -0.5, 0, 0.5, yA(0) + 0.5, H + 30, { top: () => null, right: (u, z) => (u > yA(0) - 0.05 ? null : wall(u + 0.6, z)) }, -1.5e5);
    });
    spireGate(B, 'y', 8.0, 12.0, 118);
    for (const u of [5.6, 14.4]) banner(B, 'y', u, 150, ['purp1', 'purp2', 'ghost2'], 70);
    banner(B, 'x', 3.4, 150, ['purp1', 'purp2', 'ghost2'], 70);
    // tall glowing windows high on the Spire
    for (const [pl, u] of [['y', 3.2], ['y', 17.0], ['y', 21.0], ['x', 1.6]]) {
      B.add(-1e5 + 4, () => {
        B.r.d = -1e9;
        iso.wallQuad(pl, 0.02, u - 0.35, u + 0.35, 120, 160, (sx, sy) => (hash2(sx >> 1, sy >> 2, 3) < 0.25 ? C.purp4 : C.purp3));
      });
      B.light(pl === 'x' ? 0.6 : u, pl === 'x' ? u : 0.6, 140, 110, [0.6, 0.3, 0.9], 0.15);
    }

    // ---------------- the plaza ----------------
    gloamBrazier(B, 6.8, 3.6, 34); gloamBrazier(B, 13.2, 3.6, 34);
    mothKnight(B, 8.2, 6.0, { ped: 10, scale: 1.45 }); mothKnight(B, 11.8, 6.0, { ped: 10, scale: 1.45 });
    crystals(B, 2.0, 3.6, 8, 21, ['ink', 'purp1', 'purp3'], [0.6, 0.3, 0.9], 1.8);
    crystals(B, 17.6, 2.6, 6, 22, ['ink', 'purp1', 'purp2'], [0.5, 0.25, 0.8], 1.5);

    // ---------------- the near bank ----------------
    mothKnight(B, 8.2, 13.8, { ped: 10, scale: 1.45 }); mothKnight(B, 11.8, 13.8, { ped: 10, scale: 1.45 });
    gloamBrazier(B, 6.6, 15.2, 28); gloamBrazier(B, 13.4, 15.2, 28);
    deadLamp(B, 15.0, 13.6, 64, 5, 0.18);
    deadLamp(B, 5.0, 16.8, 60, 8, -0.06);
    for (const [x, y, h, s] of [[2.6, 15.4, 84, 3], [17.8, 18.4, 72, 4], [1.2, 20.6, 64, 6]]) bareTree(B, x, y, h, s, ['stone1', 'stone2', 'stone0'], 5);
    for (const [x, y, s] of [[4.0, 13.8, 0.6], [16.6, 14.2, 0.7], [7.2, 19.4, 0.5]]) rock(B, x, y, s, Math.round(x * 3), false);
    crystals(B, 19.4, 14.0, 5, 23, ['ink', 'purp1', 'purp3'], [0.5, 0.25, 0.8], 1.2);

    // ---------------- lost lanterns drifting over the abyss ----------------
    lostLanterns(B, [
      { x: 3.4, y: 9.6, z: 40 }, { x: 15.6, y: 9.6, z: 60 }, { x: 6.4, y: 9.2, z: 90 }, { x: 19.6, y: 10.4, z: 30 },
      { x: 13.0, y: 8.8, z: 120, s: 0.8 },
    ], 5);
    moths(B, 6.8, 3.6, 50, 0.9, 5, 2); moths(B, 13.2, 15.2, 44, 0.8, 4, 4);
  },
};
