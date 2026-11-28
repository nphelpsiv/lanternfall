// Hearthollow - The Underhollow. Dripping brick sewers under the village: a rushing channel out of a
// big culvert, a little arched bridge, a sluice gate with a brass wheel, the ladder up to Lantern
// Square's grate (moonlight falling through), Pip's secret hideout, the Rat King's junk hoard, a rusty
// locked door, glowing mushrooms, a raft tied at the bank, stairs up to the chapel, and the deep
// tunnel where a faint purple glow (the Gloam?) breathes cold air.

import { C } from '../palette.js';
import { hash2 } from '../raster.js';
import { barrel, crate, sack, post, floorShadow, frac } from '../props.js';
import { brazier } from '../chapel.js';
import {
  brickWall, sewerFloor, waterChannel, archOpening, pilaster, torch, ladderOn, lightShaft, pipeOutflow, wallPipe,
  ironDoor, mushrooms, rubble, junkHeap, sluiceGate, valveWheel, bedroll, smallLantern,
} from '../underground.js';

const OX = 480, OY = 110, TOP = 90;
const CY0 = 7.0, CY1 = 9.6, DEPTH = 12;          // the water channel (runs along x)
const BR0 = 12.2, BR1 = 13.8;                    // the bridge

export const SEWERS = {
  id: 'hh_sewers',
  name: 'The Underhollow',
  origin: [OX, OY],
  ambient: [[0.27, 0.31, 0.4]],
  vignette: 0.95,
  size: [24, 22],
  time: 'night',
  exterior: [],                                    // underground: no sky, no weather, no time of day
  nav: { x0: 0, y0: 0, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 24 || sx > 936 || sy < 40 || sy > 526) return false;
    if (x < 0.35 || y < 0.35) return false;
    if (y > CY0 - 0.2 && y < CY1 + 0.2) return x > BR0 + 0.15 && x < BR1 - 0.15;   // only the bridge crosses the water
    return true;
  },
  zoneAt: () => 0,
  heightAt: () => 0,
  focus: [12, 8],
  start: 'center',
  arrive: 'ladder',

  pois: {
    center:        { x: 11.0, y: 12.4, label: 'the wide walkway on the near side of the channel' },
    ladder:        { x: 6.2, y: 1.3, label: 'the foot of the iron ladder (up to the sewer grate in Lantern Square)' },
    moonlight:     { x: 6.5, y: 3.2, label: 'the pool of moonlight under the grate' },
    bridge:        { x: 13.0, y: 8.3, label: 'the little stone bridge over the water' },
    far_walk:      { x: 17.0, y: 4.6, label: 'the far walkway beyond the water' },
    hideout:       { x: 10.6, y: 4.2, label: "a secret little hideout someone's been sleeping in (bedroll, lantern, a stash of apples)" },
    deep_tunnel:   { x: 15.0, y: 1.2, label: 'the mouth of the deep tunnel (a faint purple glow and cold air come from it)' },
    rubble:        { x: 20.2, y: 4.8, label: 'a heap of fallen bricks where the ceiling caved in' },
    culvert:       { x: 1.2, y: 10.4, label: 'where the water rushes out of the big culvert' },
    iron_door:     { x: 1.0, y: 12.6, label: 'a rusty iron door with a big old padlock' },
    hoard:         { x: 5.4, y: 16.2, label: "the Rat King's hoard (a junk pile of shiny forgotten things, with a teacup throne)" },
    raft:          { x: 7.0, y: 10.3, label: 'a little wooden raft tied at the edge of the water' },
    sluice:        { x: 19.6, y: 11.0, label: 'the big brass wheel that opens the sluice gate' },
    mushrooms:     { x: 11.0, y: 18.4, label: 'a patch of glowing mushrooms' },
    chapel_stairs: { x: 1.1, y: 19.0, label: 'the narrow stone stairs up to the Chapel of Saint Wren' },
  },
  exits: [
    'up the iron ladder to the sewer grate in Lantern Square (hh_square)',
    'up the narrow stairs to the Chapel of Saint Wren (hh_chapel)',
    "on the raft, downstream through the tunnels to the sea caves of Saltmere (sm_grotto, the Smuggler's Grotto)",
    'the deep tunnel (unexplored, leads far away toward the Gloam)',
  ],
  fx: [
    { type: 'drips', area: [0.5, 0.5, 24, 22], rate: 5, zmax: 90 },
    { type: 'dust', area: [0.5, 0.5, 22, 20], n: 26, zmax: 70, col: 'stone4' },
    { type: 'motes', area: [13.4, 0.2, 16.6, 1.4], rate: 1.2, cols: ['purp4', 'purp3', 'purp2'] },
    { type: 'motes', area: [9.5, 17, 12.5, 20], rate: 0.8, cols: ['teal4', 'grass6'] },
    { type: 'bubbles', at: [0.9, 8.2, -10], rate: 8, cols: ['white', 'blue6', 'blue5'] },
    { type: 'fireflies', area: [1, 2, 4, 6], n: 3, col: 'teal4' },
  ],

  build(B, iso) {
    B.zone = 0;
    // ---------------- floor + water ----------------
    waterChannel(B, 0, 30, CY0, CY1, DEPTH, { speed: 1.1 });
    const curb = (wx, wy) => {
      if (wy > CY0 - 0.01 && wy < CY1 + 0.01) return null;                        // the channel
      if ((wy > CY0 - 0.28 && wy < CY0) || (wy > CY1 && wy < CY1 + 0.28)) return frac(wx * 1.6) < 0.08 ? C.stone1 : C.stone4;
      return sewerFloor(wx, wy);
    };
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: curb }, -2e5));

    // ---------------- back walls ----------------
    const wall = brickWall(TOP);
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP, { top: C.void, right: (u, z) => wall(u, z) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP, { top: C.void, left: (u, z) => wall(u + 0.37, z) }, -1.5e5);
      // the channel cuts through the bottom of the x=0 wall
      iso.box(-0.5, CY0, -DEPTH, 0.5, CY1 - CY0, DEPTH, { right: C.void }, -1.5e5);
    });
    // culvert where the water comes in, with a pipe pouring above it
    archOpening(B, 'x', CY0 - 0.2, CY1 + 0.2, -DEPTH, 30, { fill: (u, z, nu, nz) => (nz < 0.42 && hash2(Math.floor(u * 9), Math.floor(z / 3), 2) < 0.25 ? C.teal1 : C.void) });
    pipeOutflow(B, 'x', 8.3, 52, -DEPTH, { rad: 5 });
    // stairs up to the chapel
    archOpening(B, 'x', 17.9, 20.1, 0, 46, { fill: (u, z, nu, nz) => { const st = Math.floor(z / 5); const f = frac(z / 5); const dk = Math.min(1, nz * 1.4); return dk > 0.9 ? C.void : f < 0.3 ? (dk > 0.6 ? C.ink : C.stone1) : dk > 0.6 ? C.stone1 : (st & 1 ? C.stone3 : C.stone2); } });
    B.light(1.2, 19.0, 30, 70, [0.9, 0.62, 0.34], 0.1);                           // candlelight from the chapel above
    // rusty locked door
    ironDoor(B, 'x', 11.9, 13.3, 38);
    // the deep tunnel (faint purple glow)
    archOpening(B, 'y', 13.4, 16.6, 0, 54, { fill: (u, z, nu, nz) => { const d = Math.hypot(nu, nz * 1.2 - 0.25); const h = hash2(Math.floor(u * 24), Math.floor(z / 1.5), 6); return d < 0.55 && h < 0.35 * (1 - d / 0.55) ? (h < 0.08 ? C.purp3 : C.purp1) : d < 0.3 && h < 0.5 ? C.purp0 : C.void; } });
    B.light(15.0, 0.9, 12, 110, [0.55, 0.3, 0.85], 0.2);
    // ladder up to the grate, with moonlight falling beside it
    ladderOn(B, 'y', 5.8, 6.6, 0, TOP + 40);
    lightShaft(B, 6.0, 2.4, 1.1, 150);
    // pipes along the walls
    wallPipe(B, 'y', 0, 13.2, 64, 4);
    wallPipe(B, 'y', 16.8, 30, 64, 4);
    wallPipe(B, 'x', 0.6, 6.6, 70, 3);
    // pilasters + torches
    for (const u of [3.6, 10.2, 18.6, 23.4]) pilaster(B, 'y', u, TOP, wall);
    for (const u of [4.2, 15.4, 22.5]) pilaster(B, 'x', u, TOP, wall);
    for (const [pl, u] of [['y', 10.2], ['y', 18.6], ['x', 4.2], ['x', 15.4], ['y', 23.4]]) torch(B, pl, u, 40, 0.47, u + 0.3);

    // ---------------- the bridge ----------------
    const deck = (wx, wy) => (frac(wy * 2.2) < 0.1 ? C.stone1 : hash2(Math.floor(wy * 2.2), Math.floor(wx * 2), 4) < 0.5 ? C.stone3 : C.stone4);
    const archFace = (u, z) => {   // the +x face: an arch so the water shows through
      const du = Math.abs(u - (CY0 + CY1) / 2) / ((CY1 - CY0) / 2 - 0.15), dz = (z + DEPTH) / (DEPTH - 3);
      if (du * du + dz * dz < 1) return null;
      return frac(z / 4) < 0.2 ? C.stone1 : hash2(Math.floor(u * 3), Math.floor(z / 4), 5) < 0.5 ? C.stone3 : C.stone2;
    };
    for (let y = CY0 - 0.3; y < CY1 + 0.29; y += 1) {
      const d = Math.min(1, CY1 + 0.3 - y), key = BR0 + 0.8 + y + d / 2;
      B.add(key, () => {
        iso.box(BR0, y, -DEPTH, BR1 - BR0, d, DEPTH, { top: deck, right: archFace, left: C.stone2 }, key);
        iso.box(BR0 - 0.15, y, 0, 0.18, d, 9, { top: C.stone4, left: C.stone3, right: C.stone2 }, key - 0.6, { edge: C.stone5 });
        iso.box(BR1 - 0.03, y, 0, 0.18, d, 9, { top: C.stone4, left: C.stone3, right: C.stone2 }, key + 0.3, { edge: C.stone5 });
      });
    }

    // ---------------- sluice gate + wheel ----------------
    sluiceGate(B, 19.0, CY0, CY1, DEPTH, 34);
    valveWheel(B, 19.9, 10.4);
    floorShadow(B, 19.6, 10.1, 0.6, 0.6);

    // ---------------- raft tied at the near bank ----------------
    B.add(5.9 + 8.9, () => {
      const key = 14.8;
      iso.box(5.6, 8.4, -DEPTH, 2.2, 1.0, 2.5, { top: (wx, wy) => (frac(wx * 3.2) < 0.14 ? C.wood1 : C.wood3), left: C.wood2, right: C.wood1 }, key, { edge: C.wood4 });
      iso.box(5.8, 8.5, -DEPTH + 2.5, 0.15, 0.8, 1.5, { top: C.wood2, left: C.wood1, right: C.wood1 }, key);
      iso.box(7.4, 8.5, -DEPTH + 2.5, 0.15, 0.8, 1.5, { top: C.wood2, left: C.wood1, right: C.wood1 }, key);
      const [ax, ay] = iso.p(7.6, 9.3, -DEPTH + 3), [bx, by] = iso.p(7.6, 9.95, 10);
      B.r.d = key; B.r.line(ax, ay, bx, by, C.sand2);
      const [px, py] = iso.p(5.0, 8.9, -DEPTH + 3);   // a long punting pole lying across it
      const [qx, qy] = iso.p(7.6, 8.7, -DEPTH + 3); B.r.line(px, py, qx, qy, C.wood4);
    });
    post(B, 7.5, 9.85, 14);

    // ---------------- far side: Pip's hideout, the rubble ----------------
    bedroll(B, 9.2, 3.2, 'red2');
    crate(B, 11.2, 2.6, 0, 0.7); smallLantern(B, 11.55, 2.95, 11.2);
    for (let i = 0; i < 7; i++) {                                                   // a little stash of apples
      const ax = 10.2 + hash2(i, 1, 4) * 0.5, ay = 2.2 + hash2(i, 2, 4) * 0.4;
      B.add(ax + ay, () => { const [sx, sy] = iso.p(ax, ay, 0); B.r.d = ax + ay; B.r.rect(sx - 1, sy - 3, 3, 3, i & 1 ? C.red3 : C.red4); B.r.pset(sx, sy - 4, C.grass3); });
    }
    sack(B, 8.6, 1.6, 'sand2'); barrel(B, 3.0, 1.2); crate(B, 1.0, 1.0, 0, 0.7); crate(B, 1.1, 1.05, 11, 0.5);
    rubble(B, 21.4, 2.8, 1.3, 2); rubble(B, 22.8, 4.6, 0.8, 5);
    mushrooms(B, 1.6, 5.6, 7, 3);
    mushrooms(B, 17.0, 1.2, 5, 9, ['purp4', 'purp3', 'pink2'], [0.6, 0.35, 0.9]);

    // ---------------- near side: the hoard, glowing mushrooms, odds and ends ----------------
    junkHeap(B, 4.8, 15.0, 1.25, 3);
    barrel(B, 2.4, 16.8, 0, 0.9); crate(B, 6.9, 13.6, 0, 0.6); sack(B, 3.2, 13.6, 'stone4');
    mushrooms(B, 11.0, 19.4, 9, 5);
    mushrooms(B, 23.2, 12.6, 6, 7, ['grass6', 'teal4', 'grass5'], [0.45, 0.9, 0.4]);
    mushrooms(B, 1.0, 14.6, 4, 11);
    barrel(B, 16.6, 16.2); barrel(B, 17.3, 16.6, 0, 0.9); crate(B, 16.3, 17.2, 0, 0.6);
    smallLantern(B, 16.6, 16.2, 15.5);
    brazier(B, 13.6, 14.2);
    B.light(12, 10.6, 8, 120, [0.3, 0.55, 0.6], 0.06);                            // glow off the water
    B.light(22, 10.6, 8, 120, [0.3, 0.55, 0.6], 0.06);
    rubble(B, 25, 17, 1.2, 8);
    for (const [x, y, w, d] of [[4.0, 14.0, 2.2, 2.2], [9.1, 3.1, 1.4, 0.7]]) floorShadow(B, x, y, w, d, 0.7);
  },
};
