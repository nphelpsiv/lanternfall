// Lanternfall - old-stone kit (the Hum Stones and other ancient places): rune-carved standing stones
// that pulse with a travelling hum, fallen stones, a breathing altar slab, rings of light that roll
// across the ground, giant toadstool thrones, a grassy barrow, drystone walls and ribbon offerings.

import { C } from './palette.js';
import { hash2, vnoise, S } from './raster.js';
import { frac, darken } from './props.js';

const RUNES = [
  ['..#..', '.#.#.', '#...#', '.#.#.', '..#..', '..#..', '..#..'],
  ['#...#', '.#.#.', '..#..', '..#..', '.#.#.', '#...#', '.....'],
  ['.###.', '#....', '#.##.', '#..#.', '.##..', '.....', '..#..'],
  ['#.#.#', '#.#.#', '.###.', '..#..', '..#..', '.#.#.', '#...#'],
  ['..#..', '.###.', '#.#.#', '..#..', '.#.#.', '.#.#.', '#...#'],
];
export const HUM = ['teal1', 'teal2', 'teal3', 'teal4', 'blue6', 'white'];

/** Rough standing stone with a rune carved on its +y face that glows with the hum.
 *  phase: where it sits in the travelling pulse (radians). */
export function standingStone(B, x, y, h = 50, seed = 1, phase = 0, w = 0.7, d = 0.45) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const top = h - 4 - hash2(seed, 2, 5) * 8;
  const prof = u => top + Math.sin(u * 5.3 + seed) * 3 + Math.sin(u * 13 + seed * 2) * 1.5;   // ragged crown
  const stone = (u, z, lit) => {
    if (z > prof(u)) return null;
    const n = hash2(Math.floor(u * 10), Math.floor(z / 3), seed);
    let c = n < 0.12 ? C.stone2 : n > 0.85 ? C.stone4 : C.stone3;
    if (z < 10 && hash2(Math.floor(u * 22), Math.floor(z), seed + 1) < 0.55 - z * 0.05) c = C.moss;
    if (vnoise(u * 3, z / 8, seed) > 0.74) c = C.ghost1;                                         // lichen
    return lit ? c : darken(c, 0.72);
  };
  B.add(key, () => {
    iso.box(x, y, 0, w, d, h, { top: () => null, left: (u, z) => stone(u, z, true), right: (u, z) => stone(u, z, false) }, key);
    r.d = key;
    for (let i = 0; i <= 30; i++) {                                                               // fill the ragged crown
      const f = i / 30, u = x + f * w, zt = prof(u);
      const [ax, ay] = iso.p(u, y + d, zt), [bx, by] = iso.p(u, y, zt);
      r.line(ax, ay, bx, by, f < 0.5 ? C.stone5 : C.stone4);
    }
  });
  const glyph = RUNES[seed % RUNES.length];
  const [gx0, gy0] = iso.p(x + w / 2, y + d + 0.02, h * 0.5);
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const k = 0.5 + 0.5 * Math.sin(t * 1.6 - phase);
    const lvl = Math.min(5, Math.floor(k * k * 6.5));
    rr.em = lvl >= 3 ? 1 : 0;
    const c = C[HUM[lvl]];
    for (let j = 0; j < glyph.length; j++) for (let i = 0; i < 5; i++) if (glyph[j][i] === '#') {
      const px = Math.round(gx0 - 4 + i * 2), py = Math.round(gy0 - 7 + j * 2 + (i * 2 - 4) * 0.5);
      rr.pset(px, py, c); rr.pset(px + 1, py, c); rr.pset(px, py + 1, c); rr.pset(px + 1, py + 1, c);
    }
    rr.em = 0;
  });
}

/** A stone that toppled long ago, lying in the grass. */
export function fallenStone(B, x, y, len = 1.6, dir = 'x', seed = 3) {
  const [w, d] = dir === 'x' ? [len, 0.6] : [0.6, len];
  B.block(x, y, w, d);
  const key = x + w / 2 + y + d / 2;
  const st = (u, z) => (z < 3 && hash2(Math.floor(u * 20), z, seed) < 0.5 ? C.moss : hash2(Math.floor(u * 9), Math.floor(z / 3), seed) < 0.2 ? C.stone2 : C.stone3);
  B.add(key, () => B.iso.box(x, y, 0, w, d, 12, { top: (wx, wy) => (vnoise(wx * 3, wy * 3, seed) > 0.62 ? C.moss : hash2(Math.floor(wx * 9), Math.floor(wy * 9), seed) < 0.2 ? C.stone3 : C.stone4), left: st, right: (u, z) => darken(st(u, z), 0.72) }, key, { edge: C.stone5 }));
}

/** Low recumbent altar slab with a spiral that breathes with light. */
export function altarStone(B, x, y, w = 1.4, d = 0.9) {
  B.block(x, y, w, d);
  const { iso } = B;
  const key = x + w / 2 + y + d / 2;
  const st = (u, z) => (hash2(Math.floor(u * 9), Math.floor(z / 3), 6) < 0.2 ? C.stone2 : C.stone3);
  B.add(key, () => iso.box(x, y, 0, w, d, 14, { top: (wx, wy) => (hash2(Math.floor(wx * 12), Math.floor(wy * 12), 6) < 0.2 ? C.stone3 : C.stone4), left: st, right: (u, z) => darken(st(u, z), 0.72) }, key, { edge: C.stone5 }));
  const pts = [];
  for (let a = 0; a < Math.PI * 6; a += 0.1) { const rad = 0.03 + a * 0.019; pts.push([x + w / 2 + Math.cos(a) * rad * 1.4, y + d / 2 + Math.sin(a) * rad, a]); }
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    for (const [px, py, a] of pts) {
      const k = 0.5 + 0.5 * Math.sin(t * 2 - a * 0.6);
      rr.em = k > 0.45 ? 1 : 0;
      const [sx, sy] = iso.p(px, py, 14);
      rr.pset(sx, sy, C[HUM[Math.min(5, 1 + Math.floor(k * 5))]]);
    }
    rr.em = 0;
  });
  B.light(x + w / 2, y + d / 2, 20, 130, [0.35, 0.9, 1.0], 0.25);
}

/** Expanding rings of light that roll across the ground from a point (drawn under everything). */
export function humRipples(B, x, y, maxR = 5, period = 3.2) {
  const { iso } = B;
  B.anim(-1.8e5, (rr, t) => {
    rr.d = -1.8e5;
    for (let k = 0; k < 2; k++) {
      const f = frac(t / period + k * 0.5), R = 0.4 + f * maxR;
      const c = f < 0.4 ? C.teal4 : f < 0.75 ? C.teal3 : C.teal2;
      rr.em = f < 0.6 ? 1 : 0;
      const n = Math.floor(R * 44);
      for (let i = 0; i < n; i++) {
        if ((i + Math.floor(t * 8)) % 3 === 0) continue;
        const a = i / n * Math.PI * 2;
        const [sx, sy] = iso.p(x + Math.cos(a) * R, y + Math.sin(a) * R, 0);
        rr.pset(sx, sy, c);
      }
    }
    rr.em = 0;
  });
}

/** Giant toadstool (a fae throne). */
export function toadstool(B, x, y, h = 22, cap = 'red3', seed = 1) {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S);
    for (let j = 0; j < H; j++) { const hw = 3 + (j < 4 ? 2 : 0); for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, i < -hw * 0.3 ? C.cream : i > hw * 0.4 ? C.stone4 : C.stone5); }
    const cy = sy - H, rx = 11 + h * 0.2;
    r.ellipse(sx, cy + 1, rx - 1, 4, C.stone4);                                                     // gills
    r.em = 1;
    r.ellipse(sx, cy - 3, rx, 8, (a, b, dx, dy) => (dy > 0.5 ? null : (hash2(Math.round(a / 3), Math.round(b / 3), seed) < 0.12 ? C.white : dx < -0.4 && dy < 0 ? C.red4 : dx > 0.5 ? darken(C[cap], 0.75) : C[cap])));
    r.em = 0;
  });
  B.light(x, y, h + 8, 60, [1.0, 0.45, 0.5], 0.15);
}

/** Grassy burial mound with a stone-framed doorway facing +y. */
export function barrow(B, x, y, rx = 3, ry = 2.4, h = 34) {
  B.block(x - rx * 0.85, y - ry * 0.85, rx * 1.7, ry * 1.7);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    // the dome, splatted from world samples (back to front, so nearer samples overwrite)
    for (let s = -2; s <= 2; s += 0.006) for (let gx = -1; gx <= 1; gx += 0.006) {
      const gy = s - gx; if (gy < -1 || gy > 1) continue;
      const q = gx * gx + gy * gy; if (q > 1) continue;
      const z = h * Math.pow(1 - q, 0.55), wx = x + gx * rx, wy = y + gy * ry;
      r.d = key;
      const [sx, sy] = iso.p(wx, wy, z);
      const shade = -gx * 0.7 - gy * 0.25 + (1 - q) * 0.3;                                      // lit from the upper left
      const n = hash2(Math.floor(wx * 14), Math.floor(wy * 14), 8);
      let c = shade > 0.45 ? C.grass4 : shade > 0.05 ? C.grass3 : shade > -0.35 ? C.grass2 : C.grass1;
      if (n < 0.03) c = C.white; else if (n < 0.05) c = C.gold3; else if (n > 0.92) c = C.grass5;
      if (q > 0.88 && n < 0.35) c = C.stone3;                                                    // kerb stones at the foot
      r.pset(sx, sy, c); r.pset(sx, sy + 1, c);
    }
    // doorway: two uprights, a lintel and darkness, set into the +y slope
    const Y = y + ry * 0.92, k2 = key + 1.4;
    r.d = k2;
    iso.wallQuad('y', Y - 0.2, x - 0.45, x + 0.45, 0, 23, (sx, sy) => ((sx * 3 + sy) % 11 === 0 ? C.shadow : C.void));
    iso.box(x - 0.75, Y - 0.5, 0, 0.3, 0.5, 24, { top: C.stone4, left: C.stone3, right: C.stone2 }, k2, { edge: C.stone5 });
    iso.box(x + 0.45, Y - 0.5, 0, 0.3, 0.5, 24, { top: C.stone4, left: C.stone3, right: C.stone2 }, k2, { edge: C.stone5 });
    iso.box(x - 0.9, Y - 0.6, 24, 1.8, 0.65, 7, { top: (wx, wy) => (hash2(Math.floor(wx * 10), Math.floor(wy * 10), 2) < 0.4 ? C.moss : C.stone4), left: C.stone3, right: C.stone2 }, k2, { edge: C.stone5 });
  });
}

/** Low drystone wall along x or y. */
export function stoneWall(B, dir, a0, a1, fixed, h = 10) {
  for (let a = a0; a < a1 - 0.01; a += 1) {
    const b = Math.min(a + 1, a1);
    const [x, y, w, d] = dir === 'x' ? [a, fixed, b - a, 0.4] : [fixed, a, 0.4, b - a];
    B.block(x, y, w, d);
    const key = x + w / 2 + y + d / 2;
    const st = (u, z) => { const row = Math.floor(z / 3.4), s = (u + (row & 1) * 0.11) / 0.22; return frac(z / 3.4) < 0.25 || frac(s) < 0.12 ? C.stone1 : hash2(Math.floor(s), row, 4) < 0.35 ? C.stone4 : hash2(Math.floor(s), row, 5) < 0.2 ? C.moss : C.stone3; };
    B.add(key, () => B.iso.box(x, y, 0, w, d, h + hash2(Math.floor(a * 3), Math.floor(fixed), 2) * 3, { top: (wx, wy) => (hash2(Math.floor(wx * 9), Math.floor(wy * 9), 1) < 0.4 ? C.moss : C.stone4), left: st, right: (u, z) => darken(st(u, z), 0.72) }, key));
  }
}

/** Ribbons tied to branches, fluttering (screen-space offsets from the tree base: [dx, dy, len]). */
export function ribbons(B, x, y, spots, cols = ['red3', 'gold3', 'blue5', 'white', 'pink2', 'teal4']) {
  const { iso } = B;
  const key = x + y + 0.3;
  B.anim(key, (rr, t) => {
    rr.d = key;
    const [bx, by] = iso.p(x, y, 0);
    spots.forEach(([ox, oy, len], i) => {
      const c = C[cols[i % cols.length]];
      rr.pset(bx + ox, by + oy - 1, C.wood1); rr.pset(bx + ox + 1, by + oy - 1, C.wood1);
      for (let j = 0; j < len; j++) { const px = Math.round(bx + ox + Math.sin(t * 4 + i + j * 0.5) * j * 0.22 + j * 0.25); rr.pset(px, by + oy + j, c); rr.pset(px + 1, by + oy + j, j > len - 3 ? c : darken(c, 0.8)); }
    });
  });
}
