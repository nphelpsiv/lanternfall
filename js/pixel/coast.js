// Lanternfall - coast prop kit (harbours, cliffs, sea caves): stone quays, piers on stilts, bobbing
// boats with masts and sails, a swinging dockside crane, buoys, nets, lobster pots, drying fish, gulls,
// cliff faces of layered rock, and a striped lighthouse.

import { C } from './palette.js';
import { hash2, vnoise, S } from './raster.js';
import { frac, darken } from './props.js';

/** Sea colours for waterArea (the shore colour becomes a line of foam). */
export const SEA = { deep: 'blue0', mid: 'blue1', hi: 'blue2', glint: 'blue5', shore: 'ghost3' };
export const LAGOON = { deep: 'teal1', mid: 'teal2', hi: 'teal3', glint: 'blue6', shore: 'ghost3' };

/** Dressed-stone quay face on a wall plane, from water level z0 up to z1 (with a weed line). */
export function quayWall(B, plane, k, u0, u1, z0, z1 = 0, key = -2.5e5) {
  const { iso, r } = B;
  B.add(key, () => {
    r.d = key;
    iso.wallQuad(plane, k, u0, u1, z0, z1, (sx, sy) => {
      const [u, z] = plane === 'y' ? [(sx - iso.ox) / 24 + k, null] : [k - (sx - iso.ox) / 24, null];
      const zz = plane === 'y' ? (iso.oy + (u + k) * 12 - sy) / S : (iso.oy + (k + u) * 12 - sy) / S;
      const row = Math.floor((zz - z0) / 5), s = (u + (row & 1) * 0.3) / 0.6;
      if (zz < z0 + 4) return hash2(Math.floor(u * 20), Math.floor(zz), 3) < 0.6 ? C.teal1 : C.grass1;   // weed at the waterline
      if (zz > z1 - 2) return C.stone4;                                                                     // coping
      if (frac((zz - z0) / 5) < 0.2 || frac(s) < 0.06) return C.stone1;
      return hash2(Math.floor(s), row, 4) < 0.3 ? C.stone2 : C.stone3;
    });
  });
}

/** Plank pier deck (top at z) on posts that reach down to the water at zw. */
export function pier(B, x0, y0, x1, y1, z = 0, zw = -12) {
  const alongX = x1 - x0 >= y1 - y0;
  B.block(x0, y0, x1 - x0, y1 - y0);
  const top = (wx, wy) => {
    const v = alongX ? wx : wy, f = frac(v * 3.4), id = Math.floor(v * 3.4);
    if (f < 0.12) return C.wood0;
    const w = alongX ? wy : wx;
    if (frac(w * 0.5 + 0.02) < 0.04) return C.wood1;                    // nail lines
    return hash2(id, 1, 7) < 0.35 ? C.wood3 : hash2(id, 2, 7) < 0.5 ? C.wood4 : C.wood5;
  };
  for (let y = y0; y < y1 - 0.01; y += 1) for (let x = x0; x < x1 - 0.01; x += 1) {
    const w = Math.min(1, x1 - x), d = Math.min(1, y1 - y), key = x + w / 2 + y + d / 2;
    B.add(key, () => {
      const posts = [];
      if (alongX ? frac(x - x0) < 0.01 : true) for (const py of alongX ? [y0, y1 - 0.18] : []) posts.push([x, py]);
      if (!alongX && frac(y - y0) < 0.01) for (const px of [x0, x1 - 0.18]) posts.push([px, y]);
      for (const [px, py] of posts) B.iso.box(px, py, zw - 4, 0.18, 0.18, z - zw + 2, { top: C.wood2, left: (u, zz) => (zz < zw + 3 ? C.teal1 : C.wood2), right: (u, zz) => (zz < zw + 3 ? C.blue1 : C.wood1) }, key);
      B.iso.box(x, y, z - 2.5, w, d, 2.5, { top, left: C.wood1, right: C.wood0 }, key);
    });
  }
}

/** Short mooring bollard. */
export function bollard(B, x, y, z = 0) {
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    for (let j = 0; j < 10; j++) { const hw = j > 7 ? 4 : 3; for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, i < -1 ? C.stone3 : i > 1 ? C.stone0 : C.stone2); }
    r.hline(sx - 4, sx + 4, sy - 10, C.stone4);
    for (let i = -3; i <= 3; i++) r.pset(sx + i, sy - 5 + (i & 1), C.sand2);                            // a turn of rope
  });
}

/** Coil of rope. */
export function ropeCoil(B, x, y, z = 0) {
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    for (let k = 0; k < 4; k++) r.ellipse(sx, sy - 1 - k * 1.4, 7 - k, 3.5 - k * 0.4, (a, b, dx, dy) => (dx * dx + dy * dy < 0.45 ? null : (a + b + k) % 3 === 0 ? C.sand1 : C.sand2));
  });
}

/** Wicker lobster pots stacked. */
export function lobsterPots(B, x, y, n = 3, z = 0) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.4, y - 0.4, 0.8, 0.8);
  B.add(key, () => {
    r.d = key;
    const spots = [[-0.25, -0.2, 0], [0.2, 0.15, 0], [0, 0, 12]].slice(0, n);
    for (const [dx, dy, dz] of spots) {
      const [sx, sy] = iso.p(x + dx, y + dy, z + dz);
      r.ellipse(sx, sy - 7, 9, 8, (a, b, ex, ey) => (ey > 0.6 ? null : ((a + b) % 3 === 0 || (a - b) % 3 === 0) ? C.wood1 : ex < -0.3 ? C.wood5 : C.wood4));
      r.hline(sx - 9, sx + 9, sy - 2, C.wood2);
    }
  });
}

/** A net hung to dry on two poles (along x). */
export function netRack(B, x, y, len = 1.6, z = 0) {
  const { iso, r } = B;
  B.block(x, y, len, 0.15);
  const key = x + len / 2 + y;
  B.add(key, () => {
    r.d = key;
    for (const px of [x, x + len]) { const [a, b] = iso.p(px, y, z); r.rect(a - 1, b - 30, 2, 30, C.wood2); }
    const [ax, ay] = iso.p(x, y, z + 20), [bx, by] = iso.p(x + len, y, z + 20);
    r.line(ax, ay, bx, by, C.wood3);
    for (let i = 0; i <= Math.abs(bx - ax); i++) {
      const f = i / Math.abs(bx - ax), px = ax + (bx - ax) * f, py = ay + (by - ay) * f;
      const drop = 14 + Math.sin(f * Math.PI) * 4;
      for (let j = 1; j < drop; j++) if ((i + j) % 4 === 0 || (i - j + 400) % 4 === 0) r.pset(px, py + j, (i + j) % 8 === 0 ? C.stone4 : C.sand1);
      if (hash2(i, 1, 9) < 0.06) r.ellipse(px, py + drop * 0.6, 2, 2, C.red3);                         // a float
    }
  });
}

/** Rack of fish hung up to dry. */
export function fishRack(B, x, y, len = 1.4, z = 0) {
  const { iso, r } = B;
  B.block(x, y, len, 0.15);
  const key = x + len / 2 + y;
  B.add(key, () => {
    r.d = key;
    for (const px of [x, x + len]) { const [a, b] = iso.p(px, y, z); r.rect(a - 1, b - 28, 2, 28, C.wood2); }
    const [ax, ay] = iso.p(x, y, z + 18), [bx, by] = iso.p(x + len, y, z + 18);
    r.line(ax, ay, bx, by, C.wood3);
    const n = Math.floor(len * 6);
    for (let k = 1; k < n; k++) {
      const f = k / n, px = Math.round(ax + (bx - ax) * f), py = Math.round(ay + (by - ay) * f);
      const c = k % 3 ? C.ghost1 : C.stone4;
      r.rect(px - 1, py + 1, 3, 7, c); r.pset(px, py + 8, c); r.pset(px - 1, py + 9, C.stone3); r.pset(px + 1, py + 9, C.stone3);
      r.pset(px, py + 2, C.ink);
    }
  });
}

/** Little gull standing on something; it looks about now and then. */
export function gull(B, x, y, z, seed = 1) {
  const { iso } = B;
  const key = x + y + 0.4;
  B.anim(key, (rr, t) => {
    rr.d = key;
    const [sx, sy] = iso.p(x, y, z);
    const look = Math.sin(t * 0.7 + seed * 2) > 0.3 ? 1 : -1, hop = (t + seed) % 7 < 0.25 ? 2 : 0;
    const by = sy - hop;
    rr.ellipse(sx, by - 4, 4, 2.5, (a, b, dx, dy) => (dy < -0.2 ? C.white : C.ghost2));
    rr.hline(sx - 4 * look, sx - 1 * look, by - 5, C.stone4);                                             // wing
    rr.rect(sx + look * 3 - (look < 0 ? 1 : 0), by - 8, 2, 3, C.white);
    rr.pset(sx + look * 5, by - 7, C.fire2); rr.pset(sx + look * 3 + (look > 0 ? 1 : 0), by - 7, C.ink);
    rr.pset(sx - 1, by - 1, C.fire1); rr.pset(sx + 1, by - 1, C.fire1);
  });
}

/** Bobbing buoy with a slow blinking light. */
export function buoy(B, x, y, zw = -12, col = 'red3', seed = 1) {
  const { iso } = B;
  const key = x + y;
  B.anim(key, (rr, t) => {
    rr.d = key;
    const bob = Math.round(Math.sin(t * 1.6 + seed) * 1.5), tilt = Math.round(Math.sin(t * 1.1 + seed) * 1.2);
    const [sx, sy] = iso.p(x, y, zw);
    const y0 = sy + bob;
    rr.ellipse(sx, y0, 8, 3, (a, b, dx, dy) => (dy > 0 ? C.ghost2 : null));                                 // foam ring
    for (let j = 0; j < 14; j++) { const hw = Math.round(6 * (1 - j / 16)); for (let i = -hw; i <= hw; i++) rr.pset(sx + i + Math.round(tilt * j / 14), y0 - j, Math.floor(j / 4) & 1 ? C.white : i > hw * 0.4 ? darken(C[col], 0.7) : C[col]); }
    rr.rect(sx + tilt - 1, y0 - 18, 2, 4, C.stone1);
    const on = (t + seed) % 2.5 < 0.5;
    rr.em = on ? 1 : 0; rr.rect(sx + tilt - 1, y0 - 21, 3, 3, on ? C.fire4 : C.fire1); rr.em = 0;
  });
}

/**
 * A boat lying along y (bow toward +y), floating at water level zw and bobbing gently.
 * opts: { W, fb (freeboard), hull:[main, dark, stripe], mast (height, 0 = none), sail:'set'|'furled', sailCols, flag, name, seed, lantern }
 */
export function boat(B, x, y, L = 3, opts = {}) {
  const { iso } = B;
  const W = opts.W ?? L * 0.36, FB = opts.fb ?? 10, zw = opts.zw ?? -12, seed = opts.seed ?? 1;
  const [hm, hd, hs] = (opts.hull || ['wood3', 'wood1', 'teal3']).map(k => C[k]);
  const sailA = C[(opts.sailCols || ['cream', 'sand3'])[0]], sailB = C[(opts.sailCols || ['cream', 'sand3'])[1]];
  B.block(x - W / 2, y, W, L);
  const key = x + y + L / 2 + W / 2;
  const n = Math.ceil(L * 40);
  const half = s => (W / 2) * Math.pow(Math.min(1, (1 - s) * 2.4), 0.65) * Math.min(1, 0.55 + s * 3);
  const sheer = s => FB + (s > 0.75 ? (s - 0.75) * 26 : 0) + (s < 0.1 ? (0.1 - s) * 30 : 0);
  if (opts.lantern) B.light(x, y + L * 0.15, zw + FB + 22, 70, [1.1, 0.75, 0.4], 0.12);
  B.anim(key, (rr, t) => {
    rr.d = key;
    const bob = opts.beached ? 0 : Math.sin(t * 1.3 + seed) * 1.6, roll = opts.beached ? 0.07 : Math.sin(t * 0.9 + seed * 2) * 0.05;
    const Z = zw + bob;
    const P = (px, py, pz) => iso.p(px, py, pz + (px - x) * roll * 20);
    // waterline ripple
    for (let k = 0; k <= n; k++) {
      const s = k / n, w = half(s) * 0.85 + 0.08;
      if (!opts.beached) for (const sd of [-1, 1]) { const [a, b] = iso.p(x + sd * w, y + s * L, zw); if ((k + Math.floor(t * 6)) % 3) rr.pset(a, b, C.ghost2); }
    }
    // far side, outer + inner
    for (let k = 0; k <= n; k++) {
      const s = k / n, w = half(s), zg = Z + sheer(s), yy = y + s * L;
      const [a, b] = P(x - w, yy, zg), [c, d] = P(x - w * 0.72, yy, Z);
      rr.line(a, b, c, d, hd);
    }
    for (let k = 0; k <= n; k++) {
      const s = k / n, w = half(s), zg = Z + sheer(s), yy = y + s * L, zf = Z + FB * 0.35;
      const [a, b] = P(x - w, yy, zg), [c, d] = P(x - w * 0.68, yy, zf);
      rr.line(a, b, c, d, darken(hm, 0.8));
      const [e, f] = P(x + w * 0.68, yy, zf);
      rr.line(c, d, e, f, (k >> 2) & 1 ? C.wood2 : C.wood3);                                              // floorboards
    }
    // thwarts
    for (const s of [0.3, 0.55, 0.78]) { const w = half(s) * 0.95, zz = Z + sheer(s) - 3, yy = y + s * L; const [a, b] = P(x - w, yy, zz), [c, d] = P(x + w, yy, zz); rr.line(a, b, c, d, C.wood4); rr.line(a, b + 1, c, d + 1, C.wood2); }
    // near side (+x), outer hull with a painted stripe
    for (let k = 0; k <= n; k++) {
      const s = k / n, w = half(s), zg = Z + sheer(s), yy = y + s * L;
      const [a, b] = P(x + w, yy, zg), [c, d] = P(x + w * 0.72, yy, Z);
      const len = Math.max(1, Math.round(d - b));
      for (let j = 0; j <= len; j++) {
        const f = j / len, px = Math.round(a + (c - a) * f), py = Math.round(b + (d - b) * f);
        rr.pset(px, py, f < 0.12 ? C.wood4 : f < 0.3 ? hs : f > 0.85 ? hd : (Math.floor(f * 6) & 1 ? hm : darken(hm, 0.85)));
      }
    }
    // gunwale rails
    for (let k = 0; k < n; k++) for (const sd of [-1, 1]) {
      const s = k / n, s2 = (k + 1) / n;
      const [a, b] = P(x + sd * half(s), y + s * L, Z + sheer(s)), [c, d] = P(x + sd * half(s2), y + s2 * L, Z + sheer(s2));
      rr.line(a, b, c, d, sd > 0 ? C.wood5 : C.wood4);
    }
    // mast, yard, sail, rigging, flag
    if (opts.mast) {
      const ms = 0.5, my = y + ms * L, zb = Z + FB * 0.35, zt = Z + opts.mast;
      const [ma, mb] = P(x, my, zb), [mc, md] = P(x, my, zt);
      const [ba, bb] = P(x, y + 0.04 * L, Z + sheer(0.04)), [fa, fb2] = P(x, y + 0.99 * L, Z + sheer(0.99));
      rr.line(mc, md, ba, bb, C.wood1); rr.line(mc, md, fa, fb2, C.wood1);                                // stays
      if (opts.sail === 'set') {
        const zy = zt - 8, zl = Z + FB + 16, sw = W * 0.95;
        const sway = Math.sin(t * 1.4 + seed) * 0.04;
        const corners = [P(x - sw, my, zy), P(x + sw, my, zy), P(x + sw * 1.02, my + 0.25 + sway, zl), P(x - sw * 1.02, my + 0.25 + sway, zl)];
        rr.poly(corners, (px, py) => { const v = (py - corners[0][1]) / Math.max(1, corners[3][1] - corners[0][1]); return Math.floor(v * 5) & 1 ? sailB : ((px * 3 + py) % 17 === 0 ? C.stone5 : sailA); });
        const [ya, yb] = P(x - sw - 0.1, my, zy), [yc, yd] = P(x + sw + 0.1, my, zy); rr.line(ya, yb, yc, yd, C.wood1); rr.line(ya, yb - 1, yc, yd - 1, C.wood2);
      } else if (opts.sail === 'furled') {
        const zy = zt - 10, sw = W * 1.05;
        const [ya, yb] = P(x - sw, my, zy), [yc, yd] = P(x + sw, my, zy);
        rr.line(ya, yb, yc, yd, C.wood1);
        for (let o = 1; o <= 3; o++) rr.line(ya + 1, yb + o, yc - 1, yd + o, o === 3 ? C.sand2 : sailA);
      }
      rr.line(ma, mb, mc, md, C.wood2); rr.line(ma + 1, mb, mc + 1, md, C.wood1);
      if (opts.flag) {
        const fc = C[opts.flag];
        for (let i = 0; i < 9; i++) { const wv = Math.round(Math.sin(t * 6 - i * 0.7) * 1.2); for (let j = 0; j < Math.max(1, 5 - Math.floor(i / 2)); j++) rr.pset(mc + 1 + i, md + 1 + j + wv, fc); }
      }
    }
    if (opts.lantern) {
      const [lx, ly] = P(x, y + L * 0.15, Z + FB + 16);
      rr.line(lx, ly - 4, lx, ly - 14, C.wood1);
      rr.em = 1; rr.rect(lx - 2, ly - 4, 5, 6, C.fire3); rr.pset(lx, ly - 2, C.white); rr.em = 0;
    }
  });
}

/** Wooden dockside crane with a crate swinging on its rope (jib points toward +y). */
export function crane(B, x, y, h = 90, reach = 2.2) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.4, y - 0.4, 0, 0.8, 0.8, 8, { top: C.stone4, left: C.stone3, right: C.stone2 }, key, { edge: C.stone5 });
    iso.box(x - 0.15, y - 0.15, 8, 0.3, 0.3, h, { top: C.wood3, left: (u, z) => (frac(z / 14) < 0.06 ? C.wood1 : C.wood3), right: C.wood1 }, key);
    r.d = key;
    const [ta, tb] = iso.p(x, y, h + 8), [ja, jb] = iso.p(x, y + reach, h - 4), [ba, bb] = iso.p(x, y, h - 30);
    for (let o = 0; o < 3; o++) r.line(ta, tb + o, ja, jb + o, o === 1 ? C.wood3 : C.wood2);
    r.line(ba, bb, ja, jb + 2, C.wood2);                                                                    // strut
    r.ellipse(ta, tb + 18, 5, 5, (a, b, dx, dy) => (dx * dx + dy * dy < 0.4 ? C.wood1 : C.wood2));       // winch wheel
  });
  const [ja, jb] = iso.p(x, y + reach, h - 4);
  B.anim(key + reach, (rr, t) => {
    rr.d = key + reach;
    const ang = Math.sin(t * 1.1) * 0.12, len = 58;
    const ex = ja + Math.sin(ang) * len, ey = jb + Math.cos(ang) * len;
    rr.line(ja, jb + 2, ex, ey, C.sand1);
    const cx = Math.round(ex), cy = Math.round(ey);
    for (let j = 0; j < 12; j++) for (let i = -8; i <= 8; i++) {
      const lit = i < 0;
      rr.pset(cx + i, cy + j + Math.round(Math.abs(i) * (lit ? -0.25 : 0.25)) + 2, j === 0 || j === 11 || i === -8 || i === 8 || i === 0 ? C.wood1 : lit ? C.wood4 : C.wood3);
    }
    for (let i = -8; i <= 8; i++) rr.pset(cx + i, cy + 2 - Math.round(Math.abs(i) * 0.25) - 1, C.wood5);
  });
}

/**
 * Cliff faces along an ordered edge polyline [[x,y],...] of a plateau (top z0) dropping to z1.
 * The plateau must be on the left of the direction of travel (outward normal on the right).
 */
export function cliff(B, pts, z0 = 0, z1 = -60, key = -2.5e5, seed = 3, opts = {}) {
  const { iso, r } = B;
  const samples = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const L = Math.hypot(bx - ax, by - ay); let nx = (by - ay) / L, ny = -(bx - ax) / L;   // right-hand normal
    if (opts.low && !opts.low((ax + bx) / 2 + nx * 0.15, (ay + by) / 2 + ny * 0.15)) { nx = -nx; ny = -ny; }   // make it face the low side
    for (let s = 0; s < L; s += 0.02) samples.push([ax + (bx - ax) * s / L, ay + (by - ay) * s / L, nx, ny]);
  }
  samples.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  B.add(key, () => {
    r.d = key;
    for (const [px, py, nx, ny] of samples) {
      if (nx + ny <= -0.15) continue;                                     // faces away from the camera
      const lit = nx < ny;                                                // faces down-left (the lit side)
      const [ta, tb] = iso.p(px, py, z0), [ba, bb] = iso.p(px, py, z1);
      const bulge = Math.round((vnoise(px * 2.2, py * 2.2, seed) - 0.5) * 6);
      for (let y = Math.round(tb); y <= bb; y++) {
        const zz = z0 - (y - tb) / S;
        const band = Math.floor((zz + vnoise(px * 1.5, py * 1.5, seed + 1) * 10) / 7);
        const n = hash2(Math.floor((px + py) * 9), band, seed);
        let c = band & 1 ? C.stone3 : C.stone2;
        if (n < 0.15) c = C.stone1; else if (n > 0.85) c = C.stone4;
        const sp = hash2(Math.floor((px + py) * 26), Math.floor(zz / 2.5), seed + 5);
        if (sp < 0.14) c = darken(c, 0.78); else if (sp > 0.94) c = C.stone4;
        if (frac((px + py) * 1.3 + vnoise(px, zz * 0.05, seed + 7) * 0.6) < 0.025) c = C.stone0;              // fissures
        if (zz > z0 - 3 && opts.lip !== null) c = C[opts.lip ?? 'grass2'];          // turf (or snow, or stone) lip
        else if (zz < z1 + 6) c = hash2(Math.floor((px + py) * 20), Math.floor(zz), 4) < 0.6 ? C.teal1 : C.stone1;   // wet foot
        if (!lit) c = darken(c, 0.75);
        r.pset(ta + bulge * ((y - tb) / Math.max(1, bb - tb)), y, c);
      }
    }
  });
}

/** Striped lighthouse: tapering tower, gallery, glazed lamp room and cap. lit: the great lamp burns. */
export function lighthouse(B, x, y, R = 1.3, H = 150, opts = {}) {
  const { iso, r } = B;
  B.block(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7);
  const key = x + y;
  const rx0 = R * 34, ry0 = R * 17, HP = H * S, TAPER = 0.36;
  const bands = opts.bands || ['white', 'red3'];
  const [b0, b1] = bands.map(k => C[k]);
  B.add(key, () => {
    const [cx, cy] = iso.p(x, y, 0);
    for (let j = 0; j < HP; j++) {
      const tp = 1 - (j / HP) * TAPER, rxj = Math.round(rx0 * tp), ryj = ry0 * tp;
      const band = Math.floor(j / (HP / 6)) & 1;
      for (let i = -rxj; i <= rxj; i++) {
        const f = i / rxj, q = Math.sqrt(Math.max(0, 1 - f * f));
        r.d = key + q * R;
        let c = band ? b1 : b0;
        if (frac(j / 7) < 0.1) c = darken(c, 0.85);
        if (f > 0.15) c = darken(c, f < 0.6 ? 0.82 : 0.66, f < 0.6 ? 0.86 : 0.7);
        if (j < 12) c = frac(j / 6) < 0.18 ? C.stone1 : f < 0 ? C.stone4 : C.stone2;
        r.pset(cx + i, Math.round(cy + q * ryj - j), c);
      }
    }
    r.d = key + R;
    // door + little windows up the front
    const [dx, dy] = iso.p(x + R * 0.7, y + R * 0.7, 0);
    for (let j = 0; j < 30; j++) for (let i = -7; i <= 7; i++) { if (j > 24 && Math.hypot(i, j - 24) > 7) continue; r.pset(dx + i, dy - j, Math.abs(i) > 5 || (j > 24 && Math.hypot(i, j - 24) > 5.5) ? C.stone1 : (i + 7) % 4 === 0 ? C.teal1 : C.teal2); }
    for (const z of [50, 90, 125]) {
      const tp = 1 - (z * S / HP) * TAPER, [wx, wy] = iso.p(x + R * 0.7 * tp, y + R * 0.7 * tp, z);
      r.em = opts.windowsLit ? 1 : 0;
      r.rect(wx - 2, wy - 6, 5, 9, opts.windowsLit ? C.fire2 : C.blue1); r.em = 0; r.rect(wx - 3, wy - 7, 7, 1, C.stone4);
    }
    // gallery
    const tp = 1 - TAPER, [gx, gy] = iso.p(x, y, H), grx = rx0 * tp + 10, gry = ry0 * tp + 5;
    r.ellipse(gx, gy, grx, gry, (a, b, ex, ey) => (ey > 0.3 ? C.stone2 : C.stone4));
    for (let i = -grx; i <= grx; i++) { const f = i / grx, yy = gy + Math.sqrt(Math.max(0, 1 - f * f)) * gry; r.pset(gx + i, yy + 1, C.stone1); r.pset(gx + i, yy + 2, C.stone1); }
    // lamp room (glass), lamp, cap
    const lrx = rx0 * tp * 0.8, LH = 30;
    for (let j = 0; j < LH; j++) for (let i = -lrx; i <= lrx; i++) {
      const pane = Math.floor((i / lrx + 1) * 3);
      const frame = frac((i / lrx + 1) * 3) < 0.12 || j < 2 || j > LH - 3;
      r.pset(gx + i, gy - 2 - j, frame ? C.ink : opts.lit ? (j > 8 && j < 22 && Math.abs(i) < 7 ? C.white : C.fire3) : (pane + (j >> 3)) & 1 ? C.blue1 : C.blue2);
    }
    if (!opts.lit) { r.ellipse(gx, gy - 15, 6, 8, (a, b, ex, ey) => (ex < -0.3 ? C.gold2 : C.gold1)); r.ellipse(gx, gy - 15, 2, 3, C.stone1); }
    for (let j = 0; j < 20; j++) { const hw = Math.round((lrx + 4) * (1 - j / 20)); for (let i = -hw; i <= hw; i++) r.pset(gx + i, gy - 2 - LH - j, i < -hw * 0.3 ? C.red4 : i > hw * 0.4 ? C.red1 : C.red2); }
    r.rect(gx, gy - LH - 30, 1, 10, C.ink);
    for (let k = 0; k < 5; k++) r.pset(gx + 1 + k, gy - LH - 28 + (k & 1), C.ink);                        // weathervane
    // railing
    for (let i = -grx; i <= grx; i += 4) { const f = i / grx, yy = gy + Math.sqrt(Math.max(0, 1 - f * f)) * gry; r.rect(gx + i, yy - 8, 1, 8, C.ink); }
    for (let i = -grx; i <= grx; i++) { const f = i / grx, yy = gy + Math.sqrt(Math.max(0, 1 - f * f)) * gry; r.pset(gx + i, yy - 8, C.stone1); }
  });
  if (opts.lit) {
    const [gx, gy] = iso.p(x, y, H);
    B.anim(key + R + 1, (rr, t) => {
      rr.d = key + R + 1; rr.em = 1;
      const a = t * 0.8, dir = Math.cos(a);
      if (Math.abs(dir) > 0.15) {
        const L = 420 * Math.abs(dir), sgn = Math.sign(dir), spread = 0.09;
        for (let k = 0; k < L; k += 1) {
          const half = Math.round(4 + k * spread);
          for (let j = -half; j <= half; j += 1) if (((k + j) & 3) === 0 && hash2(k, j, 3) < 0.6 - k / L * 0.5) rr.pset(gx + sgn * k, gy - 16 + j + Math.round(k * Math.sin(a) * 0.15), k < 40 ? C.fire4 : C.fire3);
        }
      }
      rr.em = 0;
    });
    B.light(x, y, H + 15, 220, [1.4, 1.1, 0.6], 0.05);
  } else {
    B.light(x, y, H + 15, 40, [0.6, 0.4, 0.2], 0.3);                                  // a last faint ember
  }
}
