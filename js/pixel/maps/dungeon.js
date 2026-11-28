// Lanternfall - Brightspire: The Under-Keep. The castle dungeons, deep under the courtyard: rows of
// barred cells with straw on the floor and chains on the walls, the jailer's table (cards, a candle,
// a ring of keys on a hook just out of reach), a round oubliette covered by a grate, the store room
// where prisoners' belongings are piled (yours too, if you were caught), the stair up to the courtyard,
// and a loose drain grate that leads down into the old sewers. Easy to get into. Hard to get out of.

import { C } from '../palette.js';
import { hash2, fbm } from '../raster.js';
import { barrel, crate, chest, table, stool, sack, floorShadow, frac, darken } from '../props.js';
import { brickWall, archOpening, torch, smallLantern, rubble } from '../underground.js';
import { grate } from '../village.js';
import { brazier } from '../chapel.js';

const OX = 480, OY = 100, TOP = 104, BARS = 3.4, PH = 66;
const CELLS_Y = [[5.4, 9.4], [9.8, 13.8], [14.2, 18.2]];     // along the y=0 wall (bars run along x at y=BARS)
const CELLS_X = [[5.4, 9.4], [9.8, 13.8]];                    // along the x=0 wall (bars run along y at x=BARS)
const OUB = [13.4, 11.2];                                      // the oubliette

const stoneWall = brickWall(TOP + 30, { cols: ['stone2', 'stone3', 'stone2', 'stone1', 'stone3', 'ghost1'] });

function floorAt(wx, wy) {
  const inCellY = wy < BARS && CELLS_Y.some(([a, b]) => wx > a && wx < b);
  const inCellX = wx < BARS && CELLS_X.some(([a, b]) => wy > a && wy < b);
  if (inCellY || inCellX) {                                                    // straw strewn over the cell floors
    const n = fbm(wx * 1.3, wy * 1.3, 21), h = hash2(Math.floor(wx * 18), Math.floor(wy * 9), 4);
    if (n > 0.46 && h < 0.75) return h < 0.2 ? C.sand1 : h < 0.45 ? C.wood3 : C.gold1;
  }
  if (Math.hypot(wx - OUB[0], wy - OUB[1]) < 1.55) return frac(Math.atan2(wy - OUB[1], wx - OUB[0]) * 2.6) < 0.1 ? C.stone1 : C.stone3;
  // big worn flagstones, darker toward the corners, with a damp gutter
  const row = Math.floor(wy * 1.1), off = (row & 1) * 0.45, u = (wx + off) * 1.1, col = Math.floor(u);
  if (u - col < 0.05 || wy * 1.1 - row < 0.07) return C.stone0;
  const n = fbm(wx * 0.4, wy * 0.4, 13), h = hash2(col, row, 6);
  if (n > 0.7 && hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.35) return C.moss;
  return h < 0.3 ? C.stone2 : h < 0.85 ? C.stone3 : C.stone4;
}

/** A run of iron bars. axis 'x' = bars along x at y=fixed. door = [a0, a1] leaves a gap with the door swung open. */
function cellBars(B, axis, a0, a1, fixed, h = 58, door = null, lockAt = null) {
  const { iso, r } = B;
  const P = (a, z) => (axis === 'x' ? iso.p(a, fixed, z) : iso.p(fixed, a, z));
  const step = 0.3;
  for (let a = a0; a <= a1 + 1e-6; a += step) {
    const inDoor = door && a > door[0] + 0.01 && a < door[1] - 0.01;
    if (inDoor) continue;
    const key = a + fixed + 0.02;
    if (!door || a < door[0] || a > door[1]) axis === 'x' ? B.block(a - 0.15, fixed - 0.1, step, 0.2) : B.block(fixed - 0.1, a - 0.15, 0.2, step);
    B.add(key, () => {
      r.d = key;
      const [bx, by] = P(a, 0), [tx, ty] = P(a, h);
      r.line(bx, by, tx, ty, C.stone1); r.line(bx + 1, by, tx + 1, ty, C.stone3);
      r.pset(tx, ty - 1, C.stone2); r.pset(tx + 1, ty - 2, C.stone4);                       // spike tips
      if (a + step <= a1 + 1e-6 && !(door && a + step > door[0] + 0.01 && a < door[1] - 0.01)) {
        for (const z of [4, h * 0.55, h - 2]) {
          const [x0, y0] = P(a, z), [x1, y1] = P(a + step, z);
          r.line(x0, y0, x1, y1, C.stone1); r.line(x0, y0 - 1, x1, y1 - 1, C.stone4);
        }
      }
    });
  }
  if (lockAt != null) {                                                          // a shut door: hinges and a heavy padlock
    const key = lockAt + fixed + 0.05;
    B.add(key, () => {
      r.d = key;
      for (const da of [-0.6, 0.6]) { const [hx, hy] = P(lockAt + da, h * 0.55); r.rect(hx - 1, hy - 2, 3, 5, C.stone1); }
      const [lx, ly] = P(lockAt + 0.55, h * 0.45);
      r.ellipse(lx, ly - 4, 2, 3, (a, b, dx, dy) => (dx * dx + dy * dy > 0.35 ? C.stone4 : null));
      r.rect(lx - 3, ly - 2, 7, 6, C.stone2); r.rect(lx - 2, ly - 1, 5, 4, C.stone3); r.pset(lx, ly + 1, C.ink); r.pset(lx - 2, ly - 1, C.stone5);
    });
  }
  if (door) {                                                                    // the door, swung open toward the room
    const [d0, d1] = door, w = d1 - d0;
    const D = (t, z) => (axis === 'x' ? iso.p(d0, fixed + t, z) : iso.p(fixed + t, d0, z));
    const key = d0 + fixed + w * 0.6;
    axis === 'x' ? B.block(d0 - 0.1, fixed, 0.2, w) : B.block(fixed, d0 - 0.1, w, 0.2);
    B.add(key, () => {
      r.d = key;
      for (let t = 0; t <= w + 1e-6; t += step) { const [bx, by] = D(t, 1), [tx, ty] = D(t, h - 3); r.line(bx, by, tx, ty, C.stone1); r.line(bx + 1, by, tx + 1, ty, C.rust); }
      for (const z of [4, h * 0.55, h - 3]) { const [x0, y0] = D(0, z), [x1, y1] = D(w, z); r.line(x0, y0, x1, y1, C.stone1); r.line(x0, y0 - 1, x1, y1 - 1, C.stone4); }
      const [lx, ly] = D(w - 0.1, h * 0.45); r.rect(lx - 2, ly - 3, 5, 5, C.stone2); r.rect(lx - 1, ly - 2, 3, 3, C.stone4); r.pset(lx, ly - 1, C.ink);
    });
  }
}

/** Stone partition wall between cells, split per tile so depth sorts with what's on either side. */
function partition(B, axis, a0, a1, fixed, h = PH) {
  const { iso } = B;
  const T = 0.42;
  for (let a = a0; a < a1 - 1e-6; a += 1) {
    const d = Math.min(1, a1 - a);
    if (axis === 'y') {                                                          // a wall along y at x=fixed
      const key = fixed + T / 2 + a + d / 2;
      B.block(fixed, a, T, d);
      B.add(key, () => iso.box(fixed, a, 0, T, d, h, { top: C.stone3, left: (u, z) => darken(stoneWall(u, z), 0.85), right: (u, z) => stoneWall(u + 0.3, z) }, key, { edge: C.stone4 }));
    } else {
      const key = a + d / 2 + fixed + T / 2;
      B.block(a, fixed, d, T);
      B.add(key, () => iso.box(a, fixed, 0, d, T, h, { top: C.stone3, left: (u, z) => stoneWall(u, z), right: (u, z) => darken(stoneWall(u + 0.3, z), 0.85) }, key, { edge: C.stone4 }));
    }
  }
}

/** Chains and shackles hanging on a wall. */
function chains(B, plane, u, z = 64, len = 26) {
  const { iso, r } = B;
  B.add(-1e5 + 5, () => {
    r.d = -1e9;
    for (const du of [-0.25, 0.25]) {
      const P = (zz) => (plane === 'x' ? iso.p(0.02, u + du, zz) : iso.p(u + du, 0.02, zz));
      const [ax, ay] = P(z);
      r.rect(ax - 1, ay - 1, 3, 3, C.stone1); r.pset(ax, ay, C.stone4);
      for (let i = 0; i < len; i += 3) { const [cx, cy] = P(z - i - 1); const sw = Math.round(Math.sin(i * 0.3) * 0.6); r.pset(cx + sw, cy, i % 6 ? C.stone3 : C.stone4); r.pset(cx + sw, cy + 1, C.stone1); }
      const [sx, sy] = P(z - len - 2);
      r.ellipse(sx, sy, 3, 2, (a, b, dx, dy) => (dx * dx + dy * dy > 0.45 ? (dy < 0 ? C.stone4 : C.stone2) : null));
    }
  });
}

/** A wooden plank cot on short legs. axis 'x' = long along x. */
function cot(B, x, y, axis = 'x') {
  const w = axis === 'x' ? 1.5 : 0.6, d = axis === 'x' ? 0.6 : 1.5, key = x + y + (w + d) / 2;
  B.block(x, y, w, d);
  B.add(key, () => {
    B.iso.box(x, y, 0, w, d, 8, { top: (wx, wy) => (frac((axis === 'x' ? wy : wx) * 6) < 0.15 ? C.wood1 : C.wood3), left: C.wood2, right: C.wood1 }, key, { edge: C.wood4 });
    B.iso.box(x + (axis === 'x' ? 0.05 : 0.05), y + 0.05, 8, axis === 'x' ? 0.4 : 0.5, axis === 'x' ? 0.5 : 0.4, 3, { top: C.sand2, left: C.sand1, right: C.wood3 }, key + 0.1);
  });
}

/** A wooden bucket. */
function bucket(B, x, y) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.2, y - 0.2, 0.4, 0.4);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    r.ellipse(sx, sy - 1, 6, 3, C.wood1);
    r.rect(sx - 6, sy - 10, 12, 9, C.wood2);
    for (let i = -5; i <= 5; i += 3) r.line(sx + i, sy - 10, sx + i, sy - 1, C.wood1);
    r.hline(sx - 6, sx + 5, sy - 7, C.stone1); r.hline(sx - 6, sx + 5, sy - 3, C.stone1);
    r.ellipse(sx, sy - 10, 6, 3, (a, b, dx, dy) => (dx * dx + dy * dy > 0.55 ? C.wood3 : C.blue0));
    r.line(sx - 6, sy - 10, sx - 2, sy - 16, C.stone2); r.line(sx - 2, sy - 16, sx + 2, sy - 16, C.stone2); r.line(sx + 2, sy - 16, sx + 6, sy - 10, C.stone2);
  });
}

/** A ring of iron keys hanging from a hook on a post, just out of reach of the nearest cell. */
function keyPost(B, x, y, h = 52) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.15, y - 0.15, 0.3, 0.3);
  B.add(key, () => {
    B.iso.box(x - 0.14, y - 0.14, 0, 0.28, 0.28, h, { top: C.wood3, left: C.wood2, right: C.wood1 }, key, { edge: C.wood4 });
    r.d = key + 0.01;
    const [sx, sy] = iso.p(x + 0.14, y + 0.14, h - 10);
    r.hline(sx, sx + 4, sy, C.stone2); r.pset(sx + 4, sy + 1, C.stone2);
  });
  B.anim(key + 0.02, (rr, t) => {
    const [sx, sy] = iso.p(x + 0.14, y + 0.14, h - 10);
    const sw = Math.round(Math.sin(t * 1.3) * 1.2), cx = sx + 4 + sw, cy = sy + 6;
    rr.d = key + 0.02;
    rr.ellipse(cx, cy, 4, 4, (a, b, dx, dy) => (dx * dx + dy * dy > 0.5 ? C.gold2 : null));
    for (const [kx, ky, l] of [[-3, 3, 7], [0, 4, 9], [3, 3, 6]]) {
      rr.line(cx + kx, cy + ky, cx + kx + Math.sign(kx) * 1, cy + ky + l, C.gold1);
      rr.pset(cx + kx + Math.sign(kx), cy + ky + l, C.gold3); rr.pset(cx + kx + Math.sign(kx) + 1, cy + ky + l - 1, C.gold2);
    }
    if (Math.sin(t * 0.9) > 0.85) rr.pset(cx + 1, cy - 3, C.white);
  });
}

/** A rack of practice spears and a shield. */
function weaponRack(B, x, y) {
  const { iso, r } = B;
  const key = x + y + 0.3;
  B.block(x, y, 0.3, 1.4);
  B.add(key, () => {
    B.iso.box(x, y, 0, 0.3, 1.4, 4, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    B.iso.box(x, y, 30, 0.3, 1.4, 3, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    r.d = key + 0.01;
    for (let i = 0; i < 4; i++) {
      const [bx, by] = iso.p(x + 0.15, y + 0.2 + i * 0.33, 3), [tx, ty] = iso.p(x + 0.15, y + 0.2 + i * 0.33, 54);
      r.line(bx, by, tx, ty, C.wood2); r.line(bx + 1, by, tx + 1, ty, C.wood3);
      r.rect(tx - 1, ty - 5, 3, 5, C.stone4); r.pset(tx, ty - 6, C.stone5);
    }
  });
}

/** The oubliette: a round pit in the floor under an iron grate, with something faintly glowing far below. */
function oubliette(B, x, y, R = 1.1) {
  const { iso, r } = B;
  B.block(x - R, y - R, R * 2, R * 2);
  B.add(-1.9e5, () => {
    r.d = -1.9e5;
    iso.box(x - R, y - R, -40, R * 2, R * 2, 40, {
      top: (wx, wy) => {
        const d = Math.hypot(wx - x, wy - y);
        if (d > R) return null;
        if (d > R - 0.12) return C.stone4;
        const bar = frac((wx - x) * 2.6) < 0.18 || frac((wy - y) * 2.6) < 0.18;
        if (bar) return frac((wx - x) * 2.6 + (wy - y) * 2.6) < 0.1 ? C.stone4 : C.stone2;
        return d < 0.3 ? C.blue0 : C.void;
      },
    }, -1.9e5);
  });
  B.anim(-1.89e5, (rr, t) => {
    rr.em = 1;
    for (let k = 0; k < 4; k++) {
      if (Math.sin(t * 0.8 + k * 2.3) < 0.4) continue;
      const a = k * 1.7 + t * 0.1, [sx, sy] = iso.p(x + Math.cos(a) * 0.35, y + Math.sin(a) * 0.35, 0);
      rr.pset(sx, sy, k & 1 ? C.teal3 : C.blue5);
    }
    rr.em = 0;
  });
}

/** Tally marks scratched into a cell wall by someone counting days. */
function tally(B, plane, u, z) {
  const { iso, r } = B;
  B.add(-1e5 + 4, () => {
    r.d = -1e9;
    for (let g = 0; g < 4; g++) for (let i = 0; i < (g === 3 ? 3 : 5); i++) {
      const P = (dz) => (plane === 'x' ? iso.p(0.02, u + g * 0.28 + i * 0.045, z + dz) : iso.p(u + g * 0.28 + i * 0.045, 0.02, z + dz));
      const [ax, ay] = P(0), [bx, by] = P(6);
      if (i === 4) { const [cx, cy] = (plane === 'x' ? iso.p(0.02, u + g * 0.28 - 0.02, z + 1) : iso.p(u + g * 0.28 - 0.02, 0.02, z + 1)); const [dx, dy] = (plane === 'x' ? iso.p(0.02, u + g * 0.28 + 0.2, z + 5) : iso.p(u + g * 0.28 + 0.2, 0.02, z + 5)); r.line(cx, cy, dx, dy, C.stone5); }
      else r.line(ax, ay, bx, by, C.stone5);
    }
  });
}

/** Cobwebs in a top corner of the room. */
function cobweb(B, plane, u, z, s = 1, flip = false) {
  const { iso, r } = B;
  B.add(-1e5 + 5, () => {
    r.d = -1e9;
    const P = (du, dz) => (plane === 'x' ? iso.p(0.02, u + du, z + dz) : iso.p(u + du, 0.02, z + dz));
    const sg = flip ? -1 : 1;
    const [ox, oy] = P(0, 0);
    for (let i = 0; i < 5; i++) { const a = i / 4 * Math.PI / 2; const [ex, ey] = P(sg * Math.cos(a) * 1.1 * s, -Math.sin(a) * 18 * s); r.line(ox, oy, ex, ey, C.ghost1); }
    for (const f of [0.35, 0.65, 0.95]) {
      let prev = null;
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; const [ex, ey] = P(sg * Math.cos(a) * 1.1 * s * f, -Math.sin(a) * 18 * s * f + 1.5 * Math.sin(i / 8 * Math.PI)); if (prev) r.line(prev[0], prev[1], ex, ey, C.ghost1); prev = [ex, ey]; }
    }
  });
}

/** A rat scurrying along the foot of a wall now and then. */
function rat(B, plane, u0, u1, period = 9, seed = 1) {
  const { iso } = B;
  B.anim(-1e5 + 9, (rr, t) => {
    const ph = ((t + seed * 3.1) % period) / period;
    if (ph > 0.35) return;
    const f = ph / 0.35, u = u0 + (u1 - u0) * (seed & 1 ? f : 1 - f);
    const [sx, sy] = plane === 'x' ? iso.p(0.25, u, 0) : iso.p(u, 0.25, 0);
    const dir = (plane === 'x') === !!(seed & 1) ? -1 : 1;
    rr.d = 1e9;
    rr.rect(sx - 3, sy - 3, 6, 3, C.stone1); rr.rect(sx - 2, sy - 4, 4, 1, C.stone2);
    rr.pset(sx + dir * 3, sy - 2, C.stone2); rr.pset(sx + dir * 4, sy - 2, C.pink2);
    rr.pset(sx + dir * 2, sy - 4, C.pink1 || C.pink2);
    rr.line(sx - dir * 3, sy - 1, sx - dir * 7, sy - 1 - (Math.floor(t * 12) & 1), C.pink2);
    if (Math.floor(t * 14) & 1) { rr.pset(sx - 1, sy, C.stone1); rr.pset(sx + 2, sy, C.stone1); }
  });
}

export const DUNGEON = {
  id: 'bs_dungeon',
  name: 'The Under-Keep',
  origin: [OX, OY],
  ambient: [[0.3, 0.31, 0.42]],
  vignette: 0.9,
  size: [18, 18],
  time: 'night',
  exterior: [],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: 0, y0: 0, x1: 26, y1: 26 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return x > 0.6 && y > 0.6 && sx > 30 && sx < 930 && sy < 525 && Math.hypot(x - OUB[0], y - OUB[1]) > 1.2;
  },
  focus: [10, 10],
  start: 'guard_table',
  arrive: 'stairs',
  pois: {
    stairs:      { x: 2.6, y: 1.4, label: 'the foot of the winding stair (up to the castle courtyard)' },
    cell_1:      { x: 7.4, y: 1.8, label: 'inside the first cell (straw, a cot, a bucket)' },
    cell_2:      { x: 11.8, y: 1.8, label: 'inside the middle cell - its barred door hangs open' },
    cell_3:      { x: 16.2, y: 1.8, label: 'inside the far cell, where someone scratched tally marks on the wall' },
    cell_4:      { x: 1.8, y: 7.4, label: 'inside a cell on the west side (chains on the wall)' },
    cell_5:      { x: 1.8, y: 11.8, label: 'inside the last west cell, the one with the loose stone' },
    guard_table: { x: 8.6, y: 9.0, label: 'the jailer\'s table (a half-played card game, a guttering candle)' },
    keys:        { x: 6.0, y: 5.4, label: 'the ring of iron keys hanging on its post' },
    oubliette:   { x: 13.4, y: 13.2, label: 'the grate over the oubliette, a deep round pit' },
    store:       { x: 15.6, y: 17.0, label: 'the store room, piled with prisoners\' confiscated belongings' },
    rack:        { x: 4.2, y: 16.6, label: 'the guards\' weapon rack' },
    drain:       { x: 19.6, y: 9.2, label: 'a big rusty drain grate (loose... it leads down to the old sewers)' },
  },
  exits: [
    'up the winding stair to the castle courtyard (bs_courtyard) - past the guards',
    'down through the loose drain grate into the old sewers, the Underhollow (hh_sewers) - a cramped, smelly crawl',
  ],
  fx: [
    { type: 'drips', area: [1, 1, 20, 20], rate: 3, zmax: TOP },
    { type: 'dust', area: [1, 1, 20, 20], n: 18, zmax: 80, col: 'stone4' },
    { type: 'motes', area: [12.4, 10.2, 14.4, 12.2], rate: 0.6, cols: ['teal3', 'blue5'] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-2e5, () => iso.box(0, 0, -4, 30, 30, 4, { top: floorAt }, -2e5));

    // ---------------- walls ----------------
    B.add(-1.5e5, () => {
      iso.box(-0.5, -0.5, 0, 0.5, 30.5, TOP + 30, { top: () => null, right: (u, z) => darken(stoneWall(u + 0.4, z), 0.88) }, -1.5e5);
      iso.box(0, -0.5, 0, 30, 0.5, TOP + 30, { top: () => null, left: (u, z) => stoneWall(u, z) }, -1.5e5);
    });
    // the winding stair up to the courtyard, in the corner
    archOpening(B, 'y', 1.4, 3.8, 0, 50, { fill: (u, z, nu, nz) => { const st = Math.floor(z / 5), f = frac(z / 5), dk = Math.min(1, nz * 1.3 + Math.abs(nu) * 0.3); return dk > 0.92 ? C.void : f < 0.3 ? (dk > 0.6 ? C.ink : C.stone1) : dk > 0.6 ? C.stone1 : (st & 1 ? C.stone3 : C.stone2); } });
    B.light(2.6, 0.6, 40, 90, [0.55, 0.6, 0.85], 0.04);                           // a little cold moonlight from far up the stair
    for (const [pl, u] of [['y', 4.9], ['y', 13.95], ['x', 4.9], ['x', 13.95], ['x', 18.4]]) torch(B, pl, u, 46, 0.47, u + 0.3);
    torch(B, 'y', 18.6, 46, 0.47, 18.9);

    // ---------------- the cells ----------------
    for (const [a, b] of CELLS_Y) { partition(B, 'y', 0, BARS, a - 0.42); }
    partition(B, 'y', 0, BARS, CELLS_Y[2][1]);
    cellBars(B, 'x', CELLS_Y[0][0], CELLS_Y[0][1], BARS, 58, null, 7.4);
    cellBars(B, 'x', CELLS_Y[1][0], CELLS_Y[1][1], BARS, 58, [11.2, 12.4]);
    cellBars(B, 'x', CELLS_Y[2][0], CELLS_Y[2][1], BARS, 58, null, 16.2);
    for (const [a, b] of CELLS_X) partition(B, 'x', 0, BARS, a - 0.42);
    partition(B, 'x', 0, BARS, CELLS_X[1][1]);
    cellBars(B, 'y', CELLS_X[0][0], CELLS_X[0][1], BARS, 58, null, 7.4);
    cellBars(B, 'y', CELLS_X[1][0], CELLS_X[1][1], BARS, 58, null, 11.8);
    // contents
    cot(B, 5.8, 0.5, 'x'); bucket(B, 8.8, 2.6); chains(B, 'y', 7.6, 66, 24);
    cot(B, 12.2, 0.5, 'x'); chains(B, 'y', 10.8, 66, 28);
    cot(B, 17.4, 0.6, 'y'); bucket(B, 14.8, 2.8); tally(B, 'y', 15.0, 30); cobweb(B, 'y', 18.2, TOP - 6, 1, true);
    cot(B, 0.5, 5.8, 'y'); chains(B, 'x', 7.6, 66, 24); bucket(B, 2.6, 8.8);
    cot(B, 0.5, 12.2, 'y'); chains(B, 'x', 10.6, 66, 28);
    B.add(-1e5 + 4, () => { B.r.d = -1e9; iso.wallQuad('x', 0.015, 12.6, 13.2, 6, 12, (sx, sy) => (hash2(sx >> 1, sy >> 1, 4) < 0.2 ? C.stone4 : C.stone3)); });   // the loose stone
    cobweb(B, 'x', 0.4, TOP - 4, 1.3); cobweb(B, 'y', 0.4, TOP - 4, 1.3, true);

    // ---------------- the jailer's corner ----------------
    table(B, 8.0, 8.4, 1.6, 1.0, [{ type: 'candle', x: 8.3, y: 8.7 }, { type: 'mug', x: 9.2, y: 8.6 }, { type: 'coins', x: 8.8, y: 9.1 }, { type: 'bread', x: 9.3, y: 9.2 }, { type: 'bottle', x: 8.4, y: 9.2 }]);
    // a half-played game of cards on the table
    B.add(8.0 + 8.4 + 1.31, () => {
      B.r.d = 18;
      for (const [cx, cy, c] of [[8.7, 8.7, 'white'], [8.95, 8.75, 'cream'], [8.6, 9.0, 'white']]) {
        const [sx, sy] = iso.p(cx, cy, 16); B.r.rect(sx - 2, sy - 1, 4, 3, C[c]); B.r.pset(sx - 1, sy, C.red3);
      }
    });
    stool(B, 9.9, 9.0); stool(B, 8.6, 10.0);
    keyPost(B, 6.0, 5.0);
    barrel(B, 5.0, 9.4); barrel(B, 5.3, 10.2, 0, 0.9); sack(B, 6.0, 10.6, 'sand2');
    weaponRack(B, 3.6, 15.4);
    smallLantern(B, 10.2, 5.2, 0);

    // ---------------- the oubliette ----------------
    oubliette(B, OUB[0], OUB[1]);

    // ---------------- the store room of confiscated things ----------------
    chest(B, 15.0, 15.6); chest(B, 16.4, 16.0);
    crate(B, 17.8, 14.6); crate(B, 18.3, 15.2, 0, 0.6); crate(B, 17.9, 14.8, 12, 0.5);
    barrel(B, 13.6, 17.6); sack(B, 14.4, 18.4, 'wood3'); sack(B, 17.2, 17.6, 'stone4');
    table(B, 19.6, 12.6, 1.2, 1.4, [{ type: 'book', x: 19.9, y: 13.0 }, { type: 'bottle', x: 20.4, y: 13.6 }, { type: 'map', x: 19.9, y: 13.6 }]);
    brazier(B, 12.6, 16.4);
    floorShadow(B, 14.8, 15.4, 4, 3, 0.7);

    // ---------------- two great pillars holding up the vault, with torches ----------------
    for (const [x, y, side] of [[8.4, 15.6, 'x'], [16.4, 9.4, 'y']]) {
      const k = x + y;
      B.block(x - 0.45, y - 0.45, 0.9, 0.9);
      B.add(k, () => {
        iso.box(x - 0.55, y - 0.55, 0, 1.1, 1.1, 6, { top: C.stone4, left: C.stone3, right: C.stone2 }, k, { edge: C.stone5 });
        iso.box(x - 0.45, y - 0.45, 6, 0.9, 0.9, TOP + 40, { top: () => null, left: (u, z) => darken(stoneWall(u * 1.3, z % 100), 0.95), right: (u, z) => darken(stoneWall(u * 1.3 + 0.5, z % 100), 0.78) }, k);
      });
      if (side === 'x') torch(B, 'x', y, 46, x + 0.47, k + 0.6); else torch(B, 'y', x, 46, y + 0.47, k + 0.6);
    }

    // ---------------- the drain to the sewers ----------------
    grate(B, 19.0, 8.6, 1.2, 1.2);
    rubble(B, 21.6, 6.4, 0.8, 4);
    B.light(19.6, 9.2, 0, 70, [0.3, 0.55, 0.45], 0.1);

    rat(B, 'y', 4.6, 18.0, 11, 1); rat(B, 'x', 4.0, 16.0, 13, 2);
  },
};
