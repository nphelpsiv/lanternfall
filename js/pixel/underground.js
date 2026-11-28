// Lanternfall - underground prop kit (sewers, cellars, caves): brick walls, flowing water channels,
// torches, arched openings, ladders, light shafts, pipes with falling water, glowing mushrooms,
// sluice gates, junk piles and rubble.

import { C } from './palette.js';
import { hash2, vnoise, fbm, NO_DEPTH, S } from './raster.js';
import { frac, darken, stoneC } from './props.js';
import { wallUZ } from './chapel.js';

// ---------------------------------------------------------------- materials
/** Old sewer brickwork: dark mortar, damp moss at the bottom, algae streaks, shadowed vault. */
export function brickWall(top = 90, opts = {}) {
  const cols = (opts.cols || ['red1', 'red2', 'rust', 'wood2', 'stone2', 'red2']).map(k => C[k]);
  return (u, z) => {
    const bh = 5, row = Math.floor(z / bh), fz = z / bh - row;
    const s = (u + (row & 1) * 0.22) / 0.44, seg = Math.floor(s), fu = s - seg;
    let c;
    if (fz < 0.2 || fu < 0.08) c = C.stone0;
    else {
      c = cols[Math.floor(hash2(seg, row, 31) * cols.length)];
      if (fz > 0.8) c = darken(c, 1.25, 1.2);
      if (hash2(Math.floor(u * 30), Math.floor(z / 1.5), 7) < 0.05) c = darken(c, 0.7);
    }
    const damp = 10 + fbm(u * 0.9, 0.5, 4) * 12;
    if (z < damp && hash2(Math.floor(u * 22), Math.floor(z / 1.5), 3) < 0.6 - z / (damp * 2)) return (Math.floor(u * 22) + Math.floor(z)) & 1 ? C.moss : C.grass1;
    if (fbm(u * 2.4, 3.3, 9) > 0.66 && z < 60 && hash2(Math.floor(u * 24), Math.floor(z / 2), 1) < 0.7) return C.teal1;   // algae streak
    if (z > top - 18) return darken(c, 0.55 + 0.45 * (top - z) / 18);
    return c;
  };
}

/** Worn stone slabs with grime, moss in the cracks and puddles. */
export function sewerFloor(wx, wy) {
  const p = fbm(wx * 0.35, wy * 0.35, 77);
  if (p > 0.68) {
    if (p < 0.69) return C.stone1;
    return hash2(Math.floor(wx * 16), Math.floor(wy * 4), 8) < 0.06 ? C.blue3 : (vnoise(wx * 3, wy * 3, 2) > 0.6 ? C.blue1 : C.blue0);
  }
  const row = Math.floor(wy * 1.6), off = (row & 1) * 0.3, u = (wx + off) * 1.4, col = Math.floor(u);
  const fx = u - col, fy = wy * 1.6 - row;
  if (fx < 0.06 || fy < 0.09) return hash2(col, row, 5) < 0.3 ? C.moss : C.stone0;
  let t = hash2(col, row, 3) < 0.4 ? 2 : 3;
  if (fx > 0.9 || fy > 0.88) t -= 1;
  if (fx < 0.15 || fy < 0.2) t += 1;
  if (fbm(wx * 0.8, wy * 0.8, 12) > 0.62) t -= 1;                    // grime
  return stoneC(t);
}

// ---------------------------------------------------------------- water
/** Precomputed flow texture (tiled in world units). */
const FLOW = (() => {
  const w = 128, h = 48, a = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = i / 16, v = j / 16;
    a[j * w + i] = fbm(u * 1.3, v * 2.6, 61) * 0.7 + vnoise(u * 5, v * 9, 62) * 0.3;
  }
  return { w, h, a };
})();

/**
 * Water channel running along x from x0 to x1, between y0 and y1, surface `depth` px below the floor.
 * Bakes the far bank wall and a dark water base; an anim makes it flow (speed in units/s along +x).
 */
export function waterChannel(B, x0, x1, y0, y1, depth = 12, opts = {}) {
  const { iso, r } = B;
  const WD = -2.05e5, speed = opts.speed ?? 0.9;
  const deep = C[opts.deep || 'teal1'], mid = C[opts.mid || 'teal2'], hi = C[opts.hi || 'teal3'], glint = C[opts.glint || 'blue5'];
  const bank = opts.bank || ((u, z) => {   // dressed stone blocks, z = height above the water
    const row = Math.floor(z / 4), s = (u + (row & 1) * 0.3) / 0.6;
    if (frac(z / 4) < 0.2 || frac(s) < 0.07) return C.stone0;
    return hash2(Math.floor(s), row, 12) < 0.5 ? C.stone2 : C.stone3;
  });
  B.add(WD, () => iso.box(x0, y0, -depth, x1 - x0, y1 - y0, 0, { top: (wx, wy) => (hash2(Math.floor(wx * 8), Math.floor(wy * 8), 4) < 0.5 ? deep : mid) }, WD));
  B.add(-1.99e5, () => iso.box(x0, y0 - 0.4, -depth, x1 - x0, 0.4, depth, { left: (u, z) => (z > -1.5 ? C.stone4 : z < -depth + 3 ? (hash2(Math.floor(u * 20), Math.floor(z), 3) < 0.5 ? C.teal1 : C.moss) : bank(u, z + depth)) }, -1.99e5));
  const T = FLOW;
  B.anim(WD, (rr, t) => {
    const pts = [iso.p(x0, y0, -depth), iso.p(x1, y0, -depth), iso.p(x1, y1, -depth), iso.p(x0, y1, -depth)];
    const W = rr.w, dep = rr.depth;
    rr.em = opts.glow === false ? 0 : 1;   // glow: the water keeps its own colours even in the dark
    rr.poly(pts, (sx, sy) => {
      if (dep[sy * W + sx] !== WD) return null;
      const [wx, wy] = iso.inv(sx + 0.5, sy + 0.5, -depth);
      const u = wx - t * speed, v = wy - y0;
      const i = ((Math.floor(u * 16) % T.w) + T.w) % T.w, j = ((Math.floor(v * 16 + Math.sin(u * 2 + t) * 1.5) % T.h) + T.h) % T.h;
      const n = T.a[j * T.w + i];
      const edge = v < 0.25 || y1 - wy < 0.12;
      if (n > 0.66) return (n > 0.72 && ((sx + sy + (t * 4 | 0)) & 3) === 0) ? glint : hi;
      if (edge && n > 0.5) return hi;
      return n > 0.45 ? mid : deep;
    });
    rr.em = 0;
  });
}

// ---------------------------------------------------------------- walls & openings
/** Arched opening on a wall plane with a stone ring; `fill(u, z)` paints the inside (default: darkness). */
export function archOpening(B, plane, u0, u1, z0, z1, opts = {}) {
  const { iso, r } = B;
  const k = opts.k ?? 0.012, um = (u0 + u1) / 2, hw = (u1 - u0) / 2, ZS = 18;
  const zs = z1 - hw * ZS;
  const inside = (u, z, g) => {
    const du = Math.abs(u - um);
    if (du > hw + g || z < z0) return false;
    if (z <= zs) return true;
    return Math.hypot(du, (z - zs) / ZS) < hw + g;
  };
  B.add(opts.key ?? -1e5 + 3, () => {
    r.d = NO_DEPTH;
    const box = g => iso.wallQuad(plane, k, u0 - g - 0.05, u1 + g + 0.05, z0, z1 + g * ZS + 2, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5);
      if (!inside(u, z, g)) return null;
      if (g > 0) {   // voussoirs
        const ang = Math.atan2(z - Math.min(z, zs), u - um), seg = Math.floor(ang * 5 + (z < zs ? z / 6 : 0));
        if (inside(u, z, g - 0.04) && !inside(u, z, 0.04)) return frac(ang * 5) < 0.12 || (z < zs && frac(z / 6) < 0.18) ? C.stone1 : hash2(seg, 1, 3) < 0.5 ? C.stone4 : C.stone3;
        return inside(u, z, 0.04) ? null : C.stone1;
      }
      return opts.fill ? opts.fill(u, z, (u - um) / hw, (z - z0) / (z1 - z0)) : C.void;
    });
    box(opts.ring ?? 0.3);
    box(0);
  });
}

/** Brick pilaster (column) against a wall. plane 'x': against the x=0 wall at y=u; 'y': against y=0 at x=u. */
export function pilaster(B, plane, u, h = 90, wall = brickWall(h)) {
  const [x, y, w, d] = plane === 'x' ? [0, u - 0.3, 0.45, 0.6] : [u - 0.3, 0, 0.6, 0.45];
  B.block(x, y, w, d);
  const key = x + w / 2 + y + d / 2;
  const trim = z => (z < 5 || (z > 52 && z < 56) ? C.stone3 : null);
  B.add(key, () => B.iso.box(x, y, 0, w, d, h, { top: C.stone0, left: (a, z) => trim(z) || wall(a + 0.3, z), right: (a, z) => trim(z) || darken(wall(a, z), 0.75) }, key));
}

/** Wall torch in an iron bracket with a flickering flame. k: distance of the wall face from the plane origin. */
export function torch(B, plane, u, z, k = 0.02, key = -1e5 + 7) {
  const { iso, r } = B;
  const pos = plane === 'x' ? [k, u, z] : [u, k, z];
  B.add(key, () => {
    const [sx, sy] = iso.p(...pos);
    r.d = key > -1e4 ? key : NO_DEPTH;
    r.rect(sx - 1, sy - 1, 3, 4, C.stone1); r.pset(sx, sy + 3, C.stone1);
    r.rect(sx - 1, sy - 9, 3, 9, C.wood2); r.pset(sx + 1, sy - 9, C.wood1);
    r.rect(sx - 2, sy - 11, 5, 3, C.stone1); r.pset(sx - 2, sy - 12, C.stone2); r.pset(sx + 2, sy - 12, C.stone2);
  });
  const seed = u * 3.1;
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(...pos);
    rr.em = 1;
    for (let j = 0; j < 12; j++) {
      const f = j / 12, wv = Math.round(Math.sin(t * 13 + j * 0.9 + seed) * f * 1.6);
      const hw = Math.max(0, Math.round((1 - f) * 2.8 - 0.2));
      for (let i = -hw; i <= hw; i++) rr.pset(sx + i + wv, sy - 12 - j, f < 0.25 ? C.fire4 : f < 0.5 ? C.fire3 : f < 0.8 ? C.fire2 : C.fire1);
    }
    if (Math.sin(t * 7 + seed) > 0.6) rr.pset(sx + Math.round(Math.sin(t * 3 + seed) * 2), sy - 26 - ((t * 20) % 6 | 0), C.fire2);
    rr.em = 0;
  });
  const off = plane === 'x' ? [0.6, 0.3] : [0.3, 0.6];
  B.light(pos[0] + off[0], pos[1] + off[1], z + 10, 135, [1.35, 0.78, 0.36], 0.28);
}

/** Iron ladder fixed to a wall, running up out of sight. */
export function ladderOn(B, plane, u0, u1, z0, z1) {
  const { iso, r } = B;
  B.add(-1e5 + 6, () => {
    r.d = NO_DEPTH;
    iso.wallQuad(plane, 0.03, u0, u0 + 0.07, z0, z1, C.stone4);
    iso.wallQuad(plane, 0.03, u1 - 0.07, u1, z0, z1, C.stone2);
    for (let z = z0 + 6; z < z1; z += 7) { iso.wallQuad(plane, 0.03, u0, u1, z, z + 1.4, C.stone3); iso.wallQuad(plane, 0.03, u0, u1, z - 0.6, z, C.stone1); }
  });
}

/** Column of pale light falling from a grate above, with drifting specks. */
export function lightShaft(B, x0, y0, w, top = 140, col = ['ghost1', 'ghost2', 'blue6']) {
  const { iso } = B;
  const x1 = x0 + w, y1 = y0 + w;
  const [c0, c1, c2] = col.map(k => C[k]);
  B.anim(x0 + y0 + w + 0.2, (rr, t) => {
    const P = (a, b, c) => iso.p(a, b, c);
    const pts = [P(x0, y0, top), P(x1, y0, top), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0), P(x0, y1, top)];
    const [, ybot] = P(x1, y1, 0), [, ytop] = P(x0, y0, top);
    rr.em = 1;
    const ph = Math.floor(t * 1.5);
    rr.poly(pts, (sx, sy) => {
      const f = (sy - ytop) / (ybot - ytop);                                   // 0 at the top, 1 at the floor
      if ((sx + sy) & 1) return null;
      const h = hash2(sx >> 1, (sy >> 1) + ph * 7, 7);
      if (h < 0.05 + 0.13 * (1 - f)) return h < 0.03 ? c1 : c0;
      return null;
    });
    for (let k = 0; k < 7; k++) {
      const ph2 = (t * 0.05 + k * 0.143) % 1;
      const [sx, sy] = P(x0 + w * (0.2 + 0.6 * hash2(k, 1, 9)) + Math.sin(t * 0.7 + k) * 0.1, y0 + w * hash2(k, 2, 9), top * (1 - ph2) * 0.8);
      rr.pset(sx, sy, c2);
    }
    rr.em = 0;
  });
  B.light(x0 + w / 2, y0 + w / 2, 4, 95, [0.55, 0.7, 1.0], 0.03);
}

/** A pipe sticking out of a wall, pouring a stream of water down to `toZ`. */
export function pipeOutflow(B, plane, u, z, toZ, opts = {}) {
  const { iso, r } = B;
  const out = 0.35, rad = opts.rad ?? 5;
  const mouth = plane === 'x' ? [out, u] : [u, out];
  B.add(-1e5 + 6, () => {
    r.d = NO_DEPTH;
    const [sx, sy] = plane === 'x' ? iso.p(0.02, u, z) : iso.p(u, 0.02, z);
    r.ellipse(sx, sy, rad + 2, rad + 2, C.stone1);
    const [mx, my] = iso.p(mouth[0], mouth[1], z);
    r.line(sx, sy - rad, mx, my - rad, C.rust); r.line(sx, sy + rad, mx, my + rad, C.stone1);
    for (let i = -rad + 1; i < rad; i++) r.line(sx, sy + i, mx, my + i, i < -1 ? C.rust : i < 2 ? C.red1 : C.stone1);
    r.ellipse(mx, my, rad * 0.7, rad, C.stone2);
    r.ellipse(mx, my, rad * 0.5, rad - 1.5, C.void);
  });
  B.anim(-1e5 + 6.5, (rr, t) => {
    const [mx, my] = iso.p(mouth[0] + (plane === 'x' ? 0.12 : 0), mouth[1] + (plane === 'y' ? 0.12 : 0), z - rad / S * 0.6);
    const [, by] = iso.p(mouth[0] + (plane === 'x' ? 0.25 : 0), mouth[1] + (plane === 'y' ? 0.25 : 0), toZ);
    rr.em = 0;
    for (let y = my; y < by; y++) {
      const ph = (y - t * 70) / 4;
      for (let i = -2; i <= 2; i++) {
        const v = hash2(i, Math.floor(ph), 3);
        rr.pset(mx + i + (y - my > 6 ? 1 : 0), y, i === -2 || i === 2 ? (v < 0.5 ? C.blue4 : null) : v < 0.3 ? C.blue6 : v < 0.7 ? C.blue5 : C.blue4);
      }
    }
    for (let k = 0; k < 6; k++) {                                             // splash
      const a = (t * 3 + k * 0.37) % 1, dx = Math.round((k - 2.5) * 3 * a);
      rr.pset(mx + dx + 1, by - Math.round(Math.sin(a * Math.PI) * 6), a < 0.5 ? C.white : C.blue5);
    }
  });
}

/** Big pipe running along a wall at height z. */
export function wallPipe(B, plane, u0, u1, z, rad = 4) {
  const { iso, r } = B;
  B.add(-1e5 + 5, () => {
    r.d = NO_DEPTH;
    for (let i = -rad; i <= rad; i++) {
      const c = i < -rad + 2 ? C.stone4 : i < 0 ? C.rust : i < rad - 1 ? C.red1 : C.stone0;
      iso.wallQuad(plane, 0.03, u0, u1, z + i, z + i + 1, c);
    }
    for (let u = u0 + 0.8; u < u1; u += 2.4) {
      iso.wallQuad(plane, 0.03, u, u + 0.12, z - rad - 1, z + rad + 1, C.stone3);
      iso.wallQuad(plane, 0.03, u + 0.12, u + 0.16, z - rad - 1, z + rad + 1, C.stone1);
    }
  });
}

/** Rusty iron door with rivets and a big padlock. */
export function ironDoor(B, plane, u0, u1, h = 36) {
  const { iso, r } = B;
  B.add(-1e5 + 6, () => {
    r.d = NO_DEPTH;
    iso.wallQuad(plane, 0.015, u0 - 0.14, u1 + 0.14, 0, h + 4, C.stone1);
    iso.wallQuad(plane, 0.015, u0, u1, 0, h, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, 0.015, sx + 0.5, sy + 0.5);
      const fu = (u - u0) / (u1 - u0);
      if (Math.abs(z - h * 0.3) < 1 || Math.abs(z - h * 0.75) < 1 || fu < 0.05 || fu > 0.95) return C.stone1;
      if ((Math.abs(z - h * 0.3) < 2.2 || Math.abs(z - h * 0.75) < 2.2) && frac(fu * 6) < 0.15) return C.stone4;   // rivets
      const n = fbm(u * 6, z / 5, 71);
      return n > 0.62 ? C.rust : n > 0.5 ? C.red1 : C.stone2;
    });
    const [lx, ly] = plane === 'x' ? iso.p(0.02, u1 - 0.25, h * 0.5) : iso.p(u1 - 0.25, 0.02, h * 0.5);
    r.ellipse(lx, ly - 4, 3, 3, (a, b, dx, dy) => (dx * dx + dy * dy > 0.4 ? C.stone4 : null));
    r.rect(lx - 3, ly - 2, 7, 6, C.gold1); r.rect(lx - 2, ly - 1, 5, 4, C.gold2); r.pset(lx, ly + 1, C.ink); r.pset(lx - 2, ly - 1, C.gold3);
  });
}

/** Cluster of glowing mushrooms. */
export function mushrooms(B, x, y, n = 6, seed = 1, cols = ['teal4', 'grass6', 'teal3'], light = [0.3, 0.9, 0.75]) {
  const { iso, r } = B;
  const key = x + y + 0.2;
  B.add(key, () => {
    r.d = key;
    const shrooms = [];
    for (let i = 0; i < n; i++) shrooms.push([x + (hash2(i, 1, seed) - 0.5) * 0.9, y + (hash2(i, 2, seed) - 0.5) * 0.9, 3 + Math.floor(hash2(i, 3, seed) * 6), C[cols[i % cols.length]]]);
    shrooms.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
    for (const [mx, my, h, c] of shrooms) {
      const [sx, sy] = iso.p(mx, my, 0);
      r.rect(sx, sy - h, 2, h, C.stone5); r.pset(sx + 1, sy - h, C.stone4);
      const cw = Math.max(2, Math.round(h * 0.7));
      r.em = 1;
      for (let j = 0; j < 3; j++) r.hline(sx - cw + j + 1, sx + cw - j, sy - h - j, j === 2 ? C.white : c);
      r.pset(sx - 1, sy - h - 1, C.white);
      r.em = 0;
    }
  });
  B.light(x, y, 6, 70, light, 0.12);
}

/** Pile of rubble stones (blocks movement). */
export function rubble(B, x, y, rad = 1.0, seed = 1) {
  B.block(x - rad * 0.8, y - rad * 0.8, rad * 1.6, rad * 1.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const rocks = [];
    for (let i = 0; i < 14; i++) {
      const a = hash2(i, 1, seed) * 6.28, d = Math.sqrt(hash2(i, 2, seed)) * rad;
      rocks.push([x + Math.cos(a) * d, y + Math.sin(a) * d, (1 - d / rad) * 14, 3 + hash2(i, 3, seed) * 4]);
    }
    rocks.sort((a, b) => a[0] + a[1] + a[2] * 0.05 - (b[0] + b[1] + b[2] * 0.05));
    for (const [rx, ry, rz, s] of rocks) {
      const [sx, sy] = iso.p(rx, ry, rz);
      r.ellipse(sx, sy - s * 0.6, s * 1.4, s, (a, b, dx, dy) => (dx + dy < -0.5 ? C.stone4 : dx + dy > 0.6 ? C.stone1 : C.stone2));
    }
  });
}

/** Junk heap of forgotten things with twinkling shiny bits. */
export function junkHeap(B, x, y, rad = 1.1, seed = 3) {
  B.block(x - rad * 0.7, y - rad * 0.7, rad * 1.4, rad * 1.4);
  const { iso, r } = B;
  const key = x + y;
  const glints = [];
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const RX = rad * 26, RY = rad * 22;
    const junk = [C.wood2, C.wood3, C.stone2, C.stone3, C.rust, C.red1, C.cream, C.wood1, C.teal2, C.stone4];
    for (let j = 0; j < RY; j++) {
      const hw = Math.round(RX * Math.sqrt(Math.max(0, 1 - (j / RY) ** 1.6)));
      for (let i = -hw; i <= hw; i++) {
        const cell = hash2(Math.floor((i + 40) / 3), Math.floor(j / 2), seed);
        let c = junk[Math.floor(cell * junk.length)];
        if (i < -hw * 0.5) c = darken(c, 1.15, 1.1); else if (i > hw * 0.4) c = darken(c, 0.7);
        if (hash2(i, j, seed + 1) < 0.04) { c = C.gold2; if (glints.length < 14) glints.push([sx + i, sy - j]); }
        r.pset(sx + i, sy - j + 2, c);
      }
    }
    // a teacup "throne" with a bottle-cap crown on top
    r.ellipse(sx, sy - RY - 2, 5, 3, C.cream); r.rect(sx - 4, sy - RY - 6, 9, 4, C.cream); r.ellipse(sx, sy - RY - 6, 4.5, 1.5, C.wood2);
    r.rect(sx + 5, sy - RY - 5, 2, 2, C.cream); r.hline(sx - 4, sx + 4, sy - RY - 4, C.red3);
    r.hline(sx - 2, sx + 2, sy - RY - 10, C.gold2); r.pset(sx - 2, sy - RY - 11, C.gold3); r.pset(sx, sy - RY - 11, C.gold3); r.pset(sx + 2, sy - RY - 11, C.gold3);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.em = 1;
    for (let i = 0; i < glints.length; i++) {
      const [gx, gy] = glints[i];
      const s = Math.sin(t * 2.3 + i * 1.7);
      if (s > 0.85) { rr.pset(gx, gy, C.white); rr.pset(gx - 1, gy, C.gold3); rr.pset(gx + 1, gy, C.gold3); rr.pset(gx, gy - 1, C.gold3); rr.pset(gx, gy + 1, C.gold3); }
      else if (s > 0.3) rr.pset(gx, gy, C.gold3);
    }
    rr.em = 0;
  });
}

/** A sluice gate across a channel (gate raised a little) with a big brass wheel on the near bank. */
export function sluiceGate(B, x, y0, y1, depth = 12, top = 34) {
  const { iso, r } = B;
  const key = x + 0.15 + (y0 + y1) / 2;
  const iron = { top: C.stone2, left: C.stone2, right: C.stone1 };
  B.block(x - 0.1, y0 - 0.45, 0.5, 0.45); B.block(x - 0.1, y1, 0.5, 0.45);
  B.add(key, () => {
    iso.box(x - 0.1, y0 - 0.45, -depth, 0.5, 0.45, top + depth, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    iso.box(x - 0.1, y1, -depth, 0.5, 0.45, top + depth, { top: C.wood3, left: C.wood2, right: C.wood1 }, key + 0.5);
    iso.box(x - 0.1, y0 - 0.45, top, 0.5, y1 - y0 + 0.9, 5, { top: C.wood4, left: C.wood3, right: C.wood2 }, key + 0.5, { edge: C.wood5 });
    iso.box(x, y0, -depth + 5, 0.3, y1 - y0, top - 4 + depth - 5, { top: C.stone3, left: iron.left, right: (u, z) => (frac(z / 6) < 0.15 ? C.stone3 : frac(u * 3) < 0.1 ? C.stone0 : (fbm(u * 4, z / 6, 5) > 0.6 ? C.rust : C.stone2)) }, key);
  });
}
export function valveWheel(B, x, y, h = 18) {
  B.block(x - 0.2, y - 0.2, 0.4, 0.4);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.15, y - 0.15, 0, 0.3, 0.3, h, { top: C.stone3, left: C.stone3, right: C.stone1 }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, h + 10);
    r.ellipse(sx, sy, 11, 11, (a, b, dx, dy) => { const d = dx * dx + dy * dy; return d > 0.62 ? (dx + dy < 0 ? C.gold3 : C.gold1) : null; });
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + 0.3; r.line(sx, sy, sx + Math.cos(a) * 9, sy + Math.sin(a) * 9, C.gold2); }
    r.ellipse(sx, sy, 2.5, 2.5, C.gold1); r.pset(sx - 1, sy - 1, C.gold3);
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; r.pset(sx + Math.round(Math.cos(a) * 12), sy + Math.round(Math.sin(a) * 12), C.gold2); }
  });
}

/** A rolled-up bedroll. */
export function bedroll(B, x, y, col = 'red2') {
  B.block(x, y, 1.3, 0.6);
  const key = x + y + 0.9;
  B.add(key, () => {
    B.iso.box(x, y, 0, 1.3, 0.6, 1, { top: (wx, wy) => (frac(wy * 5) < 0.2 ? C.cream : C[col]), left: C.red1, right: C.red1 }, key);
    B.iso.box(x - 0.05, y + 0.02, 1, 0.35, 0.56, 5, { top: C.grass3, left: C.grass2, right: C.grass1 }, key, { edge: C.grass4 });
  });
}

/** A small lantern standing on a surface at z. */
export function smallLantern(B, x, y, z = 0, col = [1.2, 0.8, 0.4]) {
  const { iso, r } = B;
  const key = x + y + 0.05;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    r.rect(sx - 3, sy - 1, 7, 1, C.stone1); r.rect(sx - 3, sy - 10, 7, 1, C.stone1); r.pset(sx, sy - 11, C.stone2); r.pset(sx - 1, sy - 12, C.stone2); r.pset(sx + 1, sy - 12, C.stone2);
    r.em = 1; r.rect(sx - 2, sy - 9, 5, 8, C.fire2); r.rect(sx - 1, sy - 7, 3, 4, C.fire3); r.pset(sx, sy - 5, C.white); r.em = 0;
    r.rect(sx, sy - 9, 1, 8, C.stone1);
  });
  B.light(x, y, z + 12, 90, col, 0.15);
}
