// Lanternfall - Sunscar Expanse: The Singing Dunes. A bowl of great moonlit dunes that hum when the
// wind combs their crests. Half-swallowed by them: the colossal stone face of a forgotten queen, an
// avenue of broken columns, a fallen needle, the ribs of some ancient sand-wyrm, bronze wind-chimes
// left by pilgrims - and, at the foot of the tallest dune, the buried gate of the Sand King's tomb.

import { C } from '../palette.js';
import { hash2, fbm } from '../raster.js';
import { rock, bareTree } from '../forest.js';
import { crate, barrel, sack } from '../props.js';
import { desertSand, colossusHead, sandColumn, obelisk, claypots } from '../desert.js';
import { duneField, duneRidge, brazier, tombGate, ribcage, tumbleweeds, sandStreamers, windChimes } from '../dunes.js';

const OX = 480, OY = 100;
const sand = desertSand(9);

// the amphitheatre: three ridges, each crest a wandering line that curls toward the camera at the sides
const c1 = u => 8.6 + 0.016 * u * u + 1.4 * Math.sin(u * 0.29 + 1) + 0.8 * Math.sin(u * 0.67 + 2), a1 = u => 50 + 12 * Math.sin(u * 0.21 + 0.4);
const c2 = u => 3.4 + 0.012 * u * u + 1.6 * Math.sin(u * 0.33 + 4) + 0.9 * Math.sin(u * 0.81), a2 = u => 66 + 14 * Math.sin(u * 0.17 + 2);
const R1 = duneRidge(c1, a1, u => 4.6 + 1.2 * Math.sin(u * 0.37 + 3), 1.4);
const R2 = duneRidge(c2, a2, 4.2, 1.5);
const R3 = duneRidge(u => -2.2 + 0.01 * u * u + 1.8 * Math.sin(u * 0.25 + 2.5), u => 84 + 10 * Math.sin(u * 0.23 + 1), 4.6, 1.6);
const HUMPS = [[1.6, 25.4, 1.7, 14], [22.6, 15.4, 1.6, 12], [-1.2, 15.6, 1.8, 18]];
function duneH(x, y) {
  let h = Math.max(R1(x, y), R2(x, y), R3(x, y));
  for (const [hx, hy, R, A] of HUMPS) { const q = ((x - hx) ** 2 + (y - hy) ** 2) / (R * R); if (q < 1) h = Math.max(h, A * (1 - q) * (1 - q)); }
  return h;
}

const AVE = [11.4, 14.1];                                       // the avenue of columns runs from the gate along +y
function groundAt(wx, wy) {
  if (wx > AVE[0] - 0.6 && wx < AVE[1] + 0.6 && wy > 3.0 && wy < 12.5) {                                 // buried paving
    const bury = fbm(wx * 0.6, wy * 0.6, 4) + (wy - 3) * 0.04;
    if (bury < 0.62) {
      const f = (Math.floor(wx * 1.4) + Math.floor(wy * 1.4)) & 1;
      if ((wx * 1.4) % 1 < 0.07 || (wy * 1.4) % 1 < 0.07) return C.wood4;
      return f ? C.sand2 : (hash2(Math.floor(wx * 1.4), Math.floor(wy * 1.4), 2) < 0.5 ? C.gold2 : C.sand2);
    }
  }
  return sand(wx, wy);
}

export const DUNES = {
  id: 'ss_dunes',
  name: 'The Singing Dunes',
  origin: [OX, OY],
  ambient: [[0.5, 0.47, 0.66]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => duneH(x, y),
  nav: { x0: -14, y0: -14, x1: 32, y1: 32 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 150 && sy < 525 && duneH(x, y) < 10;
  },
  focus: [12, 12],
  start: 'avenue',
  arrive: 'trail_west',
  pois: {
    trail_west:  { x: 7.0, y: 21.4, label: 'the caravan trail back west to the Mirage Bazaar' },
    avenue:      { x: 12.8, y: 10.6, label: 'the avenue of broken columns' },
    tomb_gate:   { x: 12.8, y: 5.0, label: 'the buried gate of the Sand King\'s tomb (stairs lead down into darkness)' },
    colossus:    { x: 6.8, y: 14.2, label: 'the colossal stone face of the Sleeping Queen, half-swallowed by sand' },
    needle:      { x: 4.6, y: 19.8, label: 'the standing needle (an obelisk covered in carvings)' },
    fallen:      { x: 20.4, y: 9.6, label: 'the fallen needle lying in the sand' },
    bones:       { x: 15.4, y: 15.8, label: 'the great bleached bones of an ancient sand-wyrm' },
    chimes:      { x: 9.0, y: 20.4, label: 'the pilgrims\' wind-chimes (they sing when the wind blows)' },
    wreck:       { x: 20.6, y: 20.6, label: 'a half-buried merchant wagon, lost in some old storm' },
    dune_foot:   { x: 17.4, y: 5.6, label: 'the foot of the great dune (the sand hums beneath your boots)' },
  },
  exits: [
    'the caravan trail west, back to the Mirage Bazaar (ss_bazaar)',
    "down the stairs of the buried gate into the Tomb of the Sand King (ss_tomb)",
    'far to the north-east, the dark trail into the Gloamreach (gr_wastes) - only with a guide or a very good map',
  ],
  fx: [
    { type: 'dust', area: [-4, -4, 26, 26], n: 30, zmax: 70, col: 'sand3' },
    { type: 'motes', area: [10, 3, 16, 7], rate: 0.8, cols: ['gold3', 'gold2'] },
    { type: 'sparkles', area: [7.6, 18.6, 10.4, 20], n: 5, col: 'gold3' },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: groundAt }, -3e5));
    duneField(B, duneH, groundAt, { seed: 5 });

    // ---------------- the tomb gate and its avenue ----------------
    tombGate(B, 10.5, 1.3, 4.6, 1.5, 84, [12.3, 13.3]);
    brazier(B, 11.6, 3.7); brazier(B, 14.0, 3.7);
    for (const [i, y] of [5.0, 7.3, 9.6, 11.9].entries()) {
      sandColumn(B, AVE[0], y, 70, i === 1 || i === 3, 0.42);
      sandColumn(B, AVE[1], y + 0.3, 70, i === 2, 0.42);
    }
    for (const [x, y, s] of [[10.2, 8.4, 0.8], [15.4, 11.0, 0.6], [12.6, 13.4, 0.5]]) rock(B, x, y, s, Math.round(x * 7), false);   // tumbled drums

    // ---------------- the Sleeping Queen ----------------
    colossusHead(B, 4.6, 11.4, 1.5, 0.38, 3);
    // ---------------- needles ----------------
    obelisk(B, 2.6, 18.6, 100, false);
    obelisk(B, 19.0, 8.0, 104, true);
    // ---------------- the sand-wyrm's bones ----------------
    ribcage(B, 16.6, 21.0, 14.6, 1.6, 64, true);
    // ---------------- pilgrims' chimes ----------------
    windChimes(B, 8.0, 19.4, 1.9, 64, 7, 2);
    claypots(B, 7.6, 20.3, 2, 4); claypots(B, 10.2, 20.0, 1, 6);
    // ---------------- the lost wagon ----------------
    crate(B, 20.2, 21.2); crate(B, 21.1, 20.4, 0, 0.6); barrel(B, 19.4, 20.4); sack(B, 21.6, 21.6, 'sand2');
    // ---------------- scrub, stones ----------------
    for (const [x, y, h, s] of [[0.6, 22.6, 34, 3], [17.8, 4.0, 30, 5], [6.8, 6.6, 28, 7], [16.0, 23.2, 26, 9]]) bareTree(B, x, y, h, s, ['wood2', 'wood3', 'wood1']);
    for (let i = 0; i < 14; i++) {
      const x = -4 + hash2(i, 1, 81) * 28, y = 6 + hash2(i, 2, 81) * 20;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 20 || sx > 940 || sy > 530 || duneH(x, y) > 2) continue;
      if (Math.abs(x - 12.8) < 3 && y < 14) continue;
      rock(B, x, y, 0.4 + hash2(i, 3, 81) * 0.5, i, false);
    }

    // ---------------- the wind ----------------
    const onCrest = (c, a, u) => [(u + c(u)) / 2, (c(u) - u) / 2, a(u) - 1];
    sandStreamers(B, [onCrest(c1, a1, -13), onCrest(c1, a1, -4), onCrest(c1, a1, 6), onCrest(c1, a1, 15), onCrest(c2, a2, 1), onCrest(c2, a2, 11)], 3);
    tumbleweeds(B, 1.0, 24.0, 22.0, 11.0, 2, 16, 4);
  },
};
