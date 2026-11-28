// Lanternfall - exterior kit: ground materials (cobbles, grass, dirt), timber houses with
// gabled roofs, lamp posts, a well, pines, bushes, fences, carts. Everything registers on the
// Builder in lighting zone 1 (exterior) unless told otherwise.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken, woodC, stoneC } from './props.js';

const HX = 16 * S, HY = 8 * S;

// =========================== ground materials ===========================
/** Jittered-grid cellular noise: returns [F1, F2, cellId, dx, dy] at (x, y). */
function cells(x, y, seed) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let f1 = 9, f2 = 9, id = 0, ddx = 0, ddy = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = xi + i, cy = yi + j;
    const px = cx + 0.15 + hash2(cx, cy, seed) * 0.7, py = cy + 0.15 + hash2(cx, cy, seed + 1) * 0.7;
    const dx = x - px, dy = y - py, d = Math.sqrt(dx * dx + dy * dy);
    if (d < f1) { f2 = f1; f1 = d; id = hash2(cx, cy, seed + 2); ddx = dx; ddy = dy; } else if (d < f2) f2 = d;
  }
  return [f1, f2, id, ddx, ddy];
}

export const EXT = {
  /** Rounded cobblestones with dark mortar, puddles and fallen leaves. */
  cobble(wx, wy) {
    const pd = fbm(wx * 0.32, wy * 0.32, 51);
    const [f1, f2, id, dx, dy] = cells(wx * 3.3, wy * 3.3, 7);
    if (pd > 0.69) {                                            // puddle: reflects the night sky
      if (pd < 0.705) return C.stone1;
      const streak = hash2(Math.floor(wx * 20), Math.floor(wy * 3), 4) < 0.08;
      return streak ? C.blue3 : (f2 - f1 < 0.1 ? C.blue0 : C.blue1);
    }
    const lf = hash2(Math.floor(wx * 11), Math.floor(wy * 11), 61);
    if (lf < 0.018) return lf < 0.006 ? C.fire1 : lf < 0.012 ? C.rust : C.gold1;
    if (f2 - f1 < 0.12) return vnoise(wx * 4, wy * 4, 3) > 0.7 ? C.moss : C.stone0;
    let t = id < 0.35 ? 2 : id < 0.8 ? 3 : 4;
    if (dx + dy < -0.22) t += 1;                                // lit upper-left rim of each stone
    if (dx + dy > 0.28) t -= 1;
    return stoneC(t);
  },
  /** Packed dirt with pebbles. */
  dirt(wx, wy) {
    const n = fbm(wx * 1.5, wy * 1.5, 12);
    const h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), 5);
    if (h < 0.03) return C.stone3;
    if (h < 0.045) return C.stone5;
    return n > 0.62 ? C.wood3 : n > 0.4 ? C.wood2 : C.wood1;
  },
  /** Dark grass with blade texture, clover and rare flowers. */
  grass(wx, wy) {
    const n = fbm(wx * 1.2, wy * 1.2, 33);
    const b = hash2(Math.floor(wx * 16), Math.floor(wy * 9), 8);
    if (b < 0.004) return C.gold3;
    if (b < 0.008) return C.pink2;
    let t = n > 0.6 ? 3 : n > 0.42 ? 2 : 1;
    if (b > 0.86) t += 1; else if (b < 0.2) t -= 1;
    return [C.grass0, C.grass1, C.grass2, C.grass3, C.grass4][Math.max(0, Math.min(4, t))];
  },
};

/** Flat ground patch (horizontal quad at z=0). */
export function ground(B, x0, y0, x1, y1, mat, key = -3e5) {
  B.add(key, () => B.iso.box(x0, y0, -4, x1 - x0, y1 - y0, 4, { top: mat }, key));
}

/** Blend two materials with a noisy mask (e.g. grass verges along a cobbled street). */
export function blend(a, b, fn) { return (wx, wy) => (fn(wx, wy) ? b(wx, wy) : a(wx, wy)); }

// =========================== walls / roofs ===========================
/** Timber-framed plaster house wall with a stone plinth. u along the wall, z up. */
export function houseWall(plaster = ['cream', 'sand3', 'sand2'], timber = ['wood2', 'wood1']) {
  const [p0, p1, p2] = plaster.map(k => C[k]), [t0, t1] = timber.map(k => C[k]);
  return (u, z) => {
    if (z < 7) {                                                 // stone plinth
      const row = Math.floor(z / 3.5), s = (u + (row & 1) * 0.3) / 0.6;
      if (frac(z / 3.5) < 0.2 || frac(s) < 0.08) return C.stone1;
      return hash2(Math.floor(s), row, 4) < 0.5 ? C.stone3 : C.stone2;
    }
    const fu = ((u % 1.6) + 1.6) % 1.6;
    if (fu < 0.16) return fu < 0.04 ? t0 : t1;                   // vertical posts
    if ((z > 7 && z < 9.5) || (z > 30 && z < 33)) return z > 32 || (z > 8.7 && z < 9.5) ? t0 : t1;   // sill + mid beam
    // diagonal braces in the lower panels
    const pu = (fu - 0.16) / 1.44, pz = (z - 9.5) / 20.5;
    if (z < 30 && Math.abs(pu - pz) < 0.06) return t1;
    const n = fbm(u * 1.4, z / 14, 3);
    if (hash2(Math.floor(u * 20), Math.floor(z), 9) < 0.03) return p2;
    return n > 0.62 ? p1 : n < 0.3 ? p2 : p0;
  };
}

/**
 * Gabled roof over the footprint [x, x+w] x [y, y+d] starting at wall height h, ridge rising R.
 * ridge: 'y' (ridge runs along y; slopes face -x / +x) or 'x' (slopes face -y / +y).
 */
export function gableRoof(B, x, y, w, d, h, R, ridge, cols = ['red2', 'red1', 'red3', 'red0'], key, ov = 0.28) {
  const { iso, r } = B;
  const [c0, c1, c2, c3] = cols.map(k => C[k]);
  const X = x + w, Y = y + d;
  const along = ridge === 'y';
  const half = (along ? w : d) / 2, k = R / half;
  const mid = along ? x + half : y + half, zr = h + R;
  // extended eaves
  const ex0 = x - (along ? ov : ov * 0.6), ex1 = X + (along ? ov : ov * 0.6);
  const ey0 = y - (along ? ov * 0.6 : ov), ey1 = Y + (along ? ov * 0.6 : ov);
  const zEave = h - k * ov;
  const P = (a, b, c) => iso.p(a, b, c);

  // solve the world point on a slope plane for a screen pixel
  const solve = (sx, sy, sgn) => {
    const a = (sx + 0.5 - iso.ox) / HX, syy = sy + 0.5 - iso.oy;
    if (along) {        // z = zr - sgn*k*(x - mid)
      const xx = (syy + a * HY + (zr + sgn * k * mid) * S) / (2 * HY + sgn * k * S);
      return [xx, xx - a, Math.abs(xx - mid)];
    }
    const yy = (syy - a * HY + (zr + sgn * k * mid) * S) / (2 * HY + sgn * k * S);
    return [yy + a, yy, Math.abs(yy - mid)];
  };
  const shingle = (lit) => (sx, sy) => {
    const [wx, wy, dist] = solve(sx, sy, lit ? -1 : 1);
    const u = along ? wy : wx;                                    // along the ridge
    const row = Math.floor(dist * 5.2), fr = dist * 5.2 - row;
    const tab = Math.floor(u * 4 + (row & 1) * 0.5);
    if (dist < 0.1) return c3;                                    // ridge cap
    if (fr > 0.82) return lit ? c1 : c3;                          // shadow line under each row
    const v = hash2(tab, row, 17);
    if (frac(u * 4 + (row & 1) * 0.5) < 0.08) return lit ? c1 : c3;
    let c = lit ? (v < 0.3 ? c2 : c0) : (v < 0.3 ? c0 : c1);
    if (vnoise(wx * 3, wy * 3, 9) > 0.74) c = lit ? C.moss : darken(C.moss, 0.7);   // moss
    return c;
  };
  B.add(key, () => {
    r.d = key;
    if (along) {
      // back (-x) slope: faces up-left -> lit
      r.poly([P(ex0, ey0, zEave), P(mid, ey0, zr), P(mid, ey1, zr), P(ex0, ey1, zEave)], shingle(true));
      // gable end on the +y face
      r.poly([P(x, Y, h), P(mid, Y, zr - 0.5), P(X, Y, h)], (sx, sy) => ((sx + sy) % 9 === 0 ? C.wood1 : (Math.floor(sy / 3) & 1) ? C.wood2 : C.wood3));
      r.poly([P(ex1, ey0, zEave), P(mid, ey0, zr), P(mid, ey1, zr), P(ex1, ey1, zEave)], shingle(false));
      r.line(...P(mid, ey0, zr), ...P(mid, ey1, zr), c3);
      r.line(...P(ex0, ey1, zEave), ...P(mid, ey1, zr), C.wood1); r.line(...P(mid, ey1, zr), ...P(ex1, ey1, zEave), C.wood1);
    } else {
      r.poly([P(ex0, ey0, zEave), P(ex1, ey0, zEave), P(ex1, mid, zr), P(ex0, mid, zr)], shingle(true));
      r.poly([P(X, y, h), P(X, mid, zr - 0.5), P(X, Y, h)], (sx, sy) => ((sx + sy) % 9 === 0 ? C.wood1 : (Math.floor(sy / 3) & 1) ? C.wood1 : C.wood2));
      r.poly([P(ex0, ey1, zEave), P(ex1, ey1, zEave), P(ex1, mid, zr), P(ex0, mid, zr)], shingle(false));
      r.line(...P(ex0, mid, zr), ...P(ex1, mid, zr), c3);
      r.line(...P(ex1, ey0, zEave), ...P(ex1, mid, zr), C.wood1); r.line(...P(ex1, mid, zr), ...P(ex1, ey1, zEave), C.wood1);
    }
  });
}

/**
 * A house: walls + windows + door + gabled roof + chimney.
 * opts: { h, R, ridge, wall, roof, windows:[{face:'left'|'right', u0, u1, z0, z1, lit}], door:{face,u0,u1}, chimney:[x,y], key }
 */
export function house(B, x, y, w, d, opts = {}) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const h = opts.h ?? 46, R = opts.R ?? 30, ridge = opts.ridge ?? 'y';
  const key = opts.key ?? (x + w / 2 + y + d / 2);
  const wall = opts.wall || houseWall();
  const X = x + w, Y = y + d;
  B.add(key, () => iso.box(x, y, 0, w, d, h, { left: wall, right: (u, z) => darken(wall(u, z), 0.8, 0.85) }, key));
  const quad = (face, u0, u1, z0, z1, c) => (face === 'left' ? iso.wallQuad('y', Y + 0.01, u0, u1, z0, z1, c) : iso.wallQuad('x', X + 0.01, u0, u1, z0, z1, c));
  for (const wd of opts.windows || []) {
    B.add(key + 0.001, () => {
      r.d = key;
      quad(wd.face, wd.u0 - 0.12, wd.u1 + 0.12, wd.z0 - 2.5, wd.z1 + 2.5, C.wood1);
      if (wd.lit) r.em = 1;
      quad(wd.face, wd.u0, wd.u1, wd.z0, wd.z1, (sx, sy) => (wd.lit ? ((sx + sy) & 1 ? C.fire2 : (sy & 2 ? C.fire3 : C.fire2)) : ((sx + sy) & 1 ? C.blue1 : C.blue0)));
      r.em = 0;
      const um = (wd.u0 + wd.u1) / 2, zm = (wd.z0 + wd.z1) / 2;
      quad(wd.face, um - 0.04, um + 0.04, wd.z0, wd.z1, C.wood1);
      quad(wd.face, wd.u0, wd.u1, zm - 0.6, zm + 0.6, C.wood1);
      quad(wd.face, wd.u0 - 0.18, wd.u1 + 0.18, wd.z0 - 4, wd.z0 - 2, C.wood3);
      if (wd.shutters) { quad(wd.face, wd.u0 - 0.38, wd.u0 - 0.12, wd.z0, wd.z1, C.teal2); quad(wd.face, wd.u1 + 0.12, wd.u1 + 0.38, wd.z0, wd.z1, C.teal1); }
      if (wd.box) { quad(wd.face, wd.u0 - 0.1, wd.u1 + 0.1, wd.z0 - 7, wd.z0 - 4, C.wood2); for (let i = 0; i < 6; i++) quad(wd.face, wd.u0 + i * (wd.u1 - wd.u0) / 6, wd.u0 + i * (wd.u1 - wd.u0) / 6 + 0.06, wd.z0 - 4, wd.z0 - 2, i & 1 ? C.red3 : C.pink2); }
    });
    if (wd.lit) {
      const um = (wd.u0 + wd.u1) / 2;
      const [lx, ly] = wd.face === 'left' ? [um, Y + 0.9] : [X + 0.9, um];
      B.light(lx, ly, wd.z0, 70, [0.95, 0.62, 0.3], 0.05);
    }
  }
  if (opts.door) {
    const dr = opts.door;
    B.add(key + 0.002, () => {
      r.d = key;
      quad(dr.face, dr.u0 - 0.12, dr.u1 + 0.12, 0, 33, C.wood1);
      quad(dr.face, dr.u0, dr.u1, 0, 30, (sx, sy) => ((sx >> 1) % 3 === 0 ? C.wood1 : (sx >> 1) % 3 === 1 ? C.wood3 : C.wood2));
      quad(dr.face, dr.u0, dr.u1, 8, 9.5, C.stone2); quad(dr.face, dr.u0, dr.u1, 22, 23.5, C.stone2);
    });
  }
  if (opts.chimney) {
    const [cx, cy] = opts.chimney;
    const ck = key + 1.5;
    B.add(ck, () => {
      iso.box(cx, cy, 0, 0.6, 0.6, h + R + 12, { top: C.stone0, left: (u, z) => (z < h + R * 0.55 ? null : stoneWallSmall(u, z)), right: (u, z) => (z < h + R * 0.55 ? null : darken(stoneWallSmall(u, z), 0.75)) }, ck);
      iso.box(cx - 0.06, cy - 0.06, h + R + 10, 0.72, 0.72, 3, { top: C.stone1, left: C.stone4, right: C.stone2 }, ck);
    });
  }
  gableRoof(B, x, y, w, d, h, R, ridge, opts.roof, key + 1);
}
function stoneWallSmall(u, z) {
  const row = Math.floor(z / 4), s = (u + (row & 1) * 0.15) / 0.3;
  if (frac(z / 4) < 0.22 || frac(s) < 0.1) return C.stone1;
  return hash2(Math.floor(s), row, 3) < 0.5 ? C.stone4 : C.stone3;
}

// =========================== street furniture ===========================
/** Iron lamp post with a glowing lantern (strong warm light in the exterior zone). */
export function lampPost(B, x, y, h = 52, radius = 140) {
  B.block(x - 0.1, y - 0.1, 0.35, 0.35);
  const { iso, r } = B;
  const key = x + y + 0.1;
  B.add(key, () => {
    iso.box(x - 0.08, y - 0.08, 0, 0.26, 0.26, 4, { top: C.stone2, left: C.stone2, right: C.stone1 }, key);
    iso.box(x, y, 4, 0.1, 0.1, h - 4, { top: C.stone2, left: C.stone2, right: C.ink }, key);
    const [sx, sy] = iso.p(x + 0.05, y + 0.05, h);
    r.d = key;
    r.rect(sx - 4, sy - 2, 9, 2, C.stone1);                      // lantern base
    r.rect(sx - 4, sy - 13, 9, 1, C.stone1);
    for (let j = 0; j < 4; j++) r.pset(sx - 2 + j * 1.5, sy - 15 + (j === 0 || j === 3 ? 1 : 0), C.stone1);
    r.pset(sx, sy - 16, C.stone2);
    r.em = 1;
    r.rect(sx - 3, sy - 12, 7, 10, C.fire2); r.rect(sx - 2, sy - 11, 5, 8, C.fire3); r.rect(sx - 1, sy - 9, 3, 4, C.fire4); r.pset(sx, sy - 7, C.white);
    r.em = 0;
    r.rect(sx, sy - 12, 1, 10, C.stone1); r.rect(sx - 4, sy - 12, 1, 10, C.stone1); r.rect(sx + 4, sy - 12, 1, 10, C.stone1);
  });
  B.light(x + 0.3, y + 0.3, h - 6, radius, [1.25, 0.82, 0.42], 0.06);
}

/** Stone well with a little shingled roof, crank and bucket. */
export function well(B, x, y) {
  B.block(x - 0.7, y - 0.7, 1.4, 1.4);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = 1.0 * HX * 0.75, ry = rx / 2;
    for (let j = 0; j < 14; j++) {
      r.ellipse(sx, sy - j, rx, ry, (px_, py_, dx, dy) => {
        if (dy < 0 && j < 13) return null;
        const row = Math.floor(j / 3.5), col = Math.floor((dx + (row & 1) * 0.15) * 5);
        if (j % 4 === 0 || (col & 7) === 0) return C.stone1;
        return dx < -0.3 ? C.stone4 : dx > 0.4 ? C.stone2 : C.stone3;
      });
    }
    r.ellipse(sx, sy - 14, rx, ry, C.stone4); r.ellipse(sx, sy - 14, rx - 3, ry - 2, C.void); r.ellipse(sx + 1, sy - 13, rx - 6, ry - 4, C.blue0);
    // posts + roof
    for (const dx of [-rx + 2, rx - 3]) r.rect(sx + dx, sy - 40, 2, 27, dx < 0 ? C.wood3 : C.wood2);
    r.rect(sx - rx + 2, sy - 33, rx * 2 - 3, 2, C.wood2);                 // crank bar
    r.rect(sx - 1, sy - 31, 1, 9, C.stone2); r.rect(sx - 3, sy - 23, 5, 5, C.wood3); r.hline(sx - 3, sx + 1, sy - 21, C.stone2);
    for (let j = 0; j < 10; j++) {
      const w = rx + 4 - j * 0.3;
      for (let i = -Math.round(w); i <= Math.round(w); i++) {
        const t = j / 10;
        const yy = sy - 40 - j + Math.round(Math.abs(i) * (1 - t) * 0.5);
        if (yy > sy - 40 + 1) continue;
        r.pset(sx + i, yy, (i + j) % 4 === 0 ? C.red1 : i < 0 ? C.red3 : C.red2);
      }
    }
  });
}

/** Layered pine tree (pixel-drawn). */
export function pine(B, x, y, h = 70, seed = 1) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y + 0.2;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S);
    r.rect(sx - 2, sy - 10, 5, 10, C.wood2); r.rect(sx - 2, sy - 10, 1, 10, C.wood3); r.rect(sx + 2, sy - 10, 1, 10, C.wood0);
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const top = sy - 8 - Math.round((H - 10) * (t + 1) / tiers) - 4, bot = sy - 6 - Math.round((H - 10) * t / tiers);
      const wBot = Math.round((tiers - t) * H / 11 + 3);
      for (let yy = top; yy <= bot; yy++) {
        const f = (yy - top) / Math.max(1, bot - top);
        const half = Math.round(2 + f * wBot);
        for (let i = -half; i <= half; i++) {
          // ragged edge + droop
          if (Math.abs(i) > half - 2 && hash2(sx + i, yy, seed) < 0.45) continue;
          const lit = i < -half * 0.25, shadeR = i > half * 0.35;
          let c = lit ? C.grass2 : shadeR ? C.grass0 : C.grass1;
          if (lit && hash2(i, yy, seed + 3) < 0.25) c = C.grass3;
          if (yy > bot - 2 && hash2(i, yy, seed + 5) < 0.6) c = C.grass0;
          if (hash2(sx + i * 3, yy * 7, seed + 9) < 0.04) c = C.teal1;
          r.pset(sx + i, yy, c);
        }
      }
    }
  });
}

/** Round leafy bush. */
export function bush(B, x, y, size = 1, cols = ['grass1', 'grass2', 'grass3', 'grass4']) {
  B.block(x - 0.4 * size, y - 0.4 * size, 0.8 * size, 0.8 * size);
  const { iso, r } = B;
  const key = x + y + 0.1;
  const [c0, c1, c2, c3] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rr = 9 * size;
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2, bx = sx + Math.cos(a) * rr * 0.5, by = sy - rr * 0.7 + Math.sin(a) * rr * 0.3;
      r.ellipse(bx, by, rr * 0.6, rr * 0.5, (px_, py_, dx, dy) => {
        const n = hash2(px_, py_, 7);
        if (dx * dx + dy * dy > 0.75 && n < 0.4) return null;
        return dy < -0.3 && dx < 0.2 ? (n < 0.3 ? c3 : c2) : dy > 0.4 ? c0 : c1;
      });
    }
  });
}

/** Wooden picket fence along x (dir 'x') or y. */
export function fence(B, dir, a0, a1, fixed, h = 14) {
  if (dir === 'x') B.block(a0, fixed - 0.05, a1 - a0, 0.2); else B.block(fixed - 0.05, a0, 0.2, a1 - a0);
  for (let a = a0; a < a1 - 0.01; a += 1) {
    const b = Math.min(a + 1, a1);
    const [x, y, w, d] = dir === 'x' ? [a, fixed, b - a, 0.08] : [fixed, a, 0.08, b - a];
    const key = x + w / 2 + y + d / 2;
    B.add(key, () => {
      for (let p = 0; p < 4; p++) {
        const f = p / 4;
        const [px_, py_] = dir === 'x' ? [x + f * w, y] : [x, y + f * d];
        B.iso.box(px_, py_, 0, 0.1, 0.1, h + (p === 0 ? 2 : 0), { top: C.wood4, left: C.wood3, right: C.wood1 }, key);
      }
      B.iso.box(x, y, h * 0.35, w, d, 1.5, { top: C.wood3, left: C.wood3, right: C.wood2 }, key);
      B.iso.box(x, y, h * 0.75, w, d, 1.5, { top: C.wood4, left: C.wood3, right: C.wood2 }, key);
    });
  }
}

/** Hand cart with two wheels, loaded with sacks/crates. */
export function cart(B, x, y) {
  B.block(x, y, 2.6, 1.0);
  const { iso, r } = B;
  const key = x + y + 0.8;
  B.add(key, () => {
    iso.box(x, y, 7, 1.6, 0.9, 6, { top: (wx, wy) => (frac(wx * 3) < 0.12 ? C.wood2 : C.wood4), left: (u, z) => (frac(z / 3) < 0.25 ? C.wood1 : C.wood3), right: C.wood2 }, key, { edge: C.wood5 });
    iso.box(x + 1.6, y + 0.35, 9, 1.2, 0.07, 1.5, { top: C.wood4, left: C.wood3, right: C.wood2 }, key);   // handles
    iso.box(x + 1.6, y + 0.55, 9, 1.2, 0.07, 1.5, { top: C.wood4, left: C.wood3, right: C.wood2 }, key);
    r.d = key;
    const [wx, wy] = iso.p(x + 0.8, y + 0.9, 6);
    r.ellipse(wx, wy, 6, 7, (px_, py_, dx, dy) => (dx * dx + dy * dy > 0.55 ? C.wood1 : (Math.abs(dx) < 0.12 || Math.abs(dy) < 0.12) ? C.wood3 : null));
    r.rect(wx - 1, wy - 1, 2, 2, C.stone3);
    // cargo
    const [cx, cy] = iso.p(x + 0.5, y + 0.4, 13);
    r.ellipse(cx, cy - 4, 6, 5, (a, b, dx) => (dx < -0.3 ? C.sand3 : dx > 0.4 ? C.sand1 : C.sand2));
    const [px2, py2] = iso.p(x + 1.1, y + 0.5, 13);
    r.ellipse(px2, py2 - 4, 5, 5, (a, b, dx) => (dx < -0.3 ? C.sand3 : dx > 0.4 ? C.sand1 : C.sand2));
    r.ellipse(px2 + 4, py2 - 9, 2.5, 2.5, C.red3); r.ellipse(px2 + 1, py2 - 10, 2.5, 2.5, C.red4);  // apples
  });
}

/** Wooden bench. */
export function streetBench(B, x, y, len = 1.4) {
  B.block(x, y, len, 0.4);
  const key = x + y + len / 2;
  B.add(key, () => {
    B.iso.box(x + 0.1, y, 0, 0.1, 0.4, 7, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    B.iso.box(x + len - 0.2, y, 0, 0.1, 0.4, 7, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    B.iso.box(x, y, 7, len, 0.4, 2, { top: (wx, wy) => (frac(wy * 6) < 0.2 ? C.wood2 : C.wood4), left: C.wood3, right: C.wood2 }, key, { edge: C.wood5 });
    B.iso.box(x, y, 9, len, 0.08, 9, { top: C.wood4, left: (u, z) => (frac(z / 3) < 0.3 ? C.wood1 : C.wood3), right: C.wood2 }, key);
  });
}

/** Hanging shop sign on an iron bracket. */
export function hangingSign(B, x, y, z, dir = 'x', cols = ['wood3', 'gold2']) {
  const { iso, r } = B;
  const key = x + y + 0.3;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    r.line(sx - 10, sy - 2, sx + 10, sy - 2, C.ink); r.line(sx - 10, sy - 2, sx - 4, sy - 8, C.ink);
    r.pset(sx - 6, sy - 1, C.stone2); r.pset(sx + 6, sy - 1, C.stone2);
    r.rect(sx - 8, sy, 17, 12, C[cols[0]]); r.rect(sx - 8, sy, 17, 1, C.wood4); r.rect(sx - 8, sy + 11, 17, 1, C.wood1);
    r.rect(sx - 3, sy + 3, 7, 6, C[cols[1]]); r.pset(sx, sy + 4, C.wood1);
  });
}
