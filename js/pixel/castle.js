// Lanternfall - castle kit (Brightspire): pale limestone curtain walls with a wall-walk and merlons, round
// towers with slate cones, a gatehouse with a half-raised portcullis, tall palace doors, pennants that
// stream in the wind, sentry boxes, training dummies, an archery butt, topiary and a royal carriage.

import { C } from './palette.js';
import { hash2, vnoise, S } from './raster.js';
import { frac, darken } from './props.js';
import { wallUZ } from './chapel.js';

/** Pale limestone ashlar for castle walls. fn(u, z). */
export function castleWall(top = 100, seed = 1) {
  return (u, z) => {
    if (z > top) return null;
    if (z < 6) return frac(u * 1.6) < 0.06 ? C.stone2 : C.stone3;                              // plinth
    const bh = 9, row = Math.floor(z / bh), fz = z / bh - row;
    const s = (u + (row & 1) * 0.42) / 0.84, fu = frac(s);
    if (fz < 0.1 || fu < 0.04) return C.stone2;
    const n = hash2(Math.floor(s), row, seed);
    let c = n < 0.3 ? C.stone4 : n < 0.85 ? C.stone5 : C.stone6;
    if (fz > 0.85) c = C.stone6;
    if (vnoise(u * 3, z / 6, seed) > 0.74) c = darken(c, 0.9);
    if (z < 22 && vnoise(u * 2, z / 3, seed + 3) > 0.68) c = C.moss;                         // a little damp moss at the foot
    return c;
  };
}

/** Curtain wall along a plane: 'x' = the wall at x in [-T, 0] running along y (u0..u1), 'y' = along x at y in [-T, 0].
 *  A walkway on top, merlons on the outer edge, an inner parapet lip. */
export function curtainWall(B, plane, u0, u1, h = 90, T = 1.4, wall = castleWall(h + 20)) {
  const { iso } = B;
  const walk = (wx, wy) => (frac((plane === 'x' ? wy : wx) * 1.2) < 0.06 ? C.stone3 : C.stone4);
  B.add(-1.5e5, () => {
    if (plane === 'x') iso.box(-T, u0, 0, T, u1 - u0, h, { top: walk, right: (u, z) => wall(u, z), left: (u, z) => darken(wall(u, z), 0.8) }, -1.5e5);
    else iso.box(u0, -T, 0, u1 - u0, T, h, { top: walk, left: (u, z) => wall(u, z), right: (u, z) => darken(wall(u, z), 0.8) }, -1.5e5);
  });
  B.add(-1.49e5, () => {
    for (let u = u0 + 0.1; u < u1 - 0.3; u += 0.9) {
      const w = Math.min(0.5, u1 - u);
      if (plane === 'x') { iso.box(-T, u, h, 0.35, w, 13, { top: C.stone5, left: C.stone4, right: C.stone5 }, -1.49e5, { edge: C.stone6 }); iso.box(-0.25, u, h, 0.25, w, 6, { top: C.stone5, left: C.stone4, right: C.stone5 }, -1.49e5); }
      else { iso.box(u, -T, h, w, 0.35, 13, { top: C.stone5, left: C.stone5, right: C.stone4 }, -1.49e5, { edge: C.stone6 }); iso.box(u, -0.25, h, w, 0.25, 6, { top: C.stone5, left: C.stone5, right: C.stone4 }, -1.49e5); }
    }
  });
}

/** Round tower: limestone drum with arrow slits, a corbelled crenellated top and a slate cone with a finial. */
export function roundTower(B, x, y, R = 1.5, H = 130, opts = {}) {
  const { iso, r } = B;
  B.block(x - R, y - R, R * 2, R * 2);
  const key = opts.key ?? x + y;
  const roof = (opts.roof || ['blue2', 'blue3', 'blue1']).map(k => C[k]);
  const wall = castleWall(H + 40, opts.seed ?? 2);
  B.add(key, () => {
    r.d = key;
    const [cx, cy] = iso.p(x, y, 0), rx = R * 34, ry = R * 17;
    const shadeAt = (f, z) => {
      const ang = Math.asin(Math.max(-1, Math.min(1, f)));
      const u = ang * R + x * 0.37, c = wall(u + 3, z);
      const sl = (frac(ang * 2.2 + 0.5) < 0.05 && frac(z / 34) > 0.45 && frac(z / 34) < 0.8) ? C.ink : null;   // arrow slits
      return sl || (f < -0.45 ? c : f < 0.35 ? darken(c, 0.92) : darken(c, 0.72));
    };
    for (let i = -Math.round(rx); i <= Math.round(rx); i++) {
      const f = i / rx, q = Math.sqrt(Math.max(0, 1 - f * f));
      for (let j = 0; j < H * S; j++) r.pset(cx + i, Math.round(cy + q * ry - j), shadeAt(f, j / S));
    }
    // corbelled crown and merlons
    const top = cy - H * S;
    for (let i = -Math.round(rx + 5); i <= Math.round(rx + 5); i++) {
      const f = i / (rx + 5), q = Math.sqrt(Math.max(0, 1 - f * f));
      for (let j = 0; j < 10; j++) r.pset(cx + i, Math.round(top + q * (ry + 3) - j), j < 2 ? C.stone2 : f < -0.3 ? C.stone6 : f < 0.4 ? C.stone5 : C.stone3);
      if ((Math.floor((f + 1) * 7) & 1) === 0) for (let j = 10; j < 20; j++) r.pset(cx + i, Math.round(top + q * (ry + 3) - j), f < -0.3 ? C.stone6 : f < 0.4 ? C.stone5 : C.stone3);
    }
    // slate cone
    const RH = (opts.roofH ?? 70) * S, base = top - 14, Rr = rx + 8;
    for (let j = 0; j < RH; j++) {
      const w = Rr * (1 - j / RH);
      for (let i = -Math.round(w); i <= Math.round(w); i++) {
        const f = i / Math.max(1, w), q = Math.sqrt(Math.max(0, 1 - f * f));
        const py = Math.round(base + q * (ry + 4) * (1 - j / RH) - j);
        const tile = frac((j + (Math.floor(f * 8) & 1) * 3) / 6) < 0.18;
        r.pset(cx + i, py, tile ? roof[2] : f < -0.25 ? roof[1] : f < 0.4 ? roof[0] : roof[2]);
      }
    }
    r.rect(cx - 1, base - RH - 10, 2, 10, C.gold1); r.pset(cx, base - RH - 11, C.gold3);
  });
  if (opts.flag) pennant(B, x, y, 0, opts.flag, { base: H + (opts.roofH ?? 70) + 18, pole: 0, key: key + 0.1 });
}

/** A long swallow-tailed pennant on a pole (streams and ripples), with a sun emblem. */
export function pennant(B, x, y, h = 70, cols = ['blue3', 'gold3'], opts = {}) {
  const { iso, r } = B;
  const key = opts.key ?? x + y;
  const [bg, fg] = cols.map(k => C[k]);
  const pole = opts.pole ?? h, base = opts.base ?? 0;
  if (pole > 0) {
    B.block(x - 0.1, y - 0.1, 0.2, 0.2);
    B.add(key, () => { r.d = key; const [sx, sy] = iso.p(x, y, base); r.rect(sx - 1, sy - pole * S, 2, pole * S, C.wood2); r.pset(sx, sy - pole * S - 1, C.gold3); r.pset(sx - 1, sy - pole * S - 1, C.gold2); });
  }
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const [sx, sy] = iso.p(x, y, base + pole - 2);
    const L = 34, W = 12;
    for (let i = 0; i < L; i++) {
      const f = i / L, wave = Math.round(Math.sin(t * 5 + x - i * 0.32) * f * 3.5), hw = W * (1 - f * 0.45);
      const notch = f > 0.82 ? (f - 0.82) / 0.18 * hw * 0.8 : 0;
      for (let j = 0; j < hw; j++) {
        if (Math.abs(j - hw / 2) < notch / 2) continue;
        const ex = i - 9, ey = j - hw / 2;
        let c = bg;
        if (Math.hypot(ex, ey) < 3) c = fg;
        else if (Math.hypot(ex, ey) < 5.5 && (Math.floor(Math.atan2(ey, ex) * 2.6) & 1)) c = fg;
        if (j === 0) c = darken(bg, 1.15, 1.15);
        rr.pset(sx + 1 + i, sy + j + wave, c);
      }
    }
  });
}

/** Gatehouse arch on a wall plane with a half-raised iron portcullis and darkness (or a road) beyond. */
export function portcullisGate(B, plane, u0, u1, h = 56, raised = 0.45) {
  const { iso, r } = B;
  const um = (u0 + u1) / 2, hw = (u1 - u0) / 2, ZS = 20, zs = h - hw * ZS, k = 0.015;
  const inside = (u, z, g) => { const du = Math.abs(u - um); if (z < 0 || du > hw + g) return false; return z <= zs || Math.hypot(du, (z - zs) / ZS) < hw + g; };
  B.add(-1e5 + 3, () => {
    r.d = -1e9;
    iso.wallQuad(plane, k, u0 - 0.6, u1 + 0.6, 0, h + 14, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5);
      if (!inside(u, z, 0.45)) return null;
      if (!inside(u, z, 0)) { const ang = Math.atan2(z - Math.min(z, zs), u - um); return frac(ang * 3.5 + (z < zs ? z / 9 : 0)) < 0.1 ? C.stone2 : (hash2(Math.floor(ang * 3.5), 2, 3) < 0.5 ? C.stone6 : C.stone5); }
      const gz = z - h * raised;                                                           // the portcullis grid, lifted
      if (gz > 0 && (frac((u - um) * 4.2) < 0.18 || frac(gz / 8) < 0.16)) return frac((u - um) * 4.2) < 0.18 && frac(gz / 8) < 0.16 ? C.stone3 : C.stone1;
      if (gz > 0 && gz < 4 && frac((u - um) * 4.2) < 0.18) return C.stone4;
      return z < 3 ? C.stone2 : z < h * 0.4 ? C.shadow : C.void;
    });
  });
}

/** Tall palace double doors (white wood, gold trim, a sun) on a wall plane, z0 above the floor. */
export function palaceDoors(B, plane, u0, u1, h = 60, z0 = 0) {
  const { iso, r } = B;
  const um = (u0 + u1) / 2, hw = (u1 - u0) / 2, ZS = 18, zs = z0 + h - hw * ZS, k = 0.015;
  B.add(-1e5 + 3, () => {
    r.d = -1e9;
    iso.wallQuad(plane, k, u0 - 0.5, u1 + 0.5, z0, z0 + h + 12, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5);
      const du = u - um, inner = z <= zs ? Math.abs(du) : Math.hypot(du, (z - zs) / ZS);
      if (z < z0 || inner > hw + 0.35) return null;
      if (inner > hw) return inner > hw + 0.28 ? C.stone3 : frac(z / 6) < 0.15 ? C.gold1 : C.stone6;
      if (Math.abs(du) < 0.04) return C.gold1;
      const sun = Math.hypot(du / 0.42, (z - z0 - h * 0.58) / 9);
      if (sun < 1) return sun < 0.5 ? C.gold3 : (Math.floor(Math.atan2(z - z0 - h * 0.58, du) * 4) & 1 ? C.gold2 : C.gold1);
      const panel = frac((Math.abs(du) - 0.08) / (hw - 0.08) * 2) < 0.08 || frac((z - z0) / (h * 0.25)) < 0.05;
      return panel ? C.gold1 : du < 0 ? C.cream : C.stone5;
    });
  });
}

/** Striped sentry box with a little pitched roof (opening toward +y). */
export function sentryBox(B, x, y, cols = ['blue2', 'cream']) {
  B.block(x - 0.45, y - 0.45, 0.9, 0.9);
  const { iso, r } = B;
  const key = x + y;
  const [a, b] = cols.map(k => C[k]);
  B.add(key, () => {
    const stripe = (u) => (Math.floor(u * 6) & 1 ? a : b);
    iso.box(x - 0.45, y - 0.45, 0, 0.9, 0.9, 52, { top: C.stone4, left: (u, z) => (Math.abs(u - x) < 0.22 && z < 44 ? C.shadow : stripe(u)), right: (u) => darken(stripe(u), 0.75) }, key);
    r.d = key;
    const P = (dx, dy, z) => iso.p(x + dx, y + dy, z);
    r.poly([P(-0.55, -0.55, 52), P(0.55, -0.55, 52), P(0.55, 0.55, 52), P(-0.55, 0.55, 52)], C.stone2);
    r.poly([P(-0.55, 0.55, 52), P(0.55, 0.55, 52), P(0, 0, 66)], C.blue3);
    r.poly([P(0.55, 0.55, 52), P(0.55, -0.55, 52), P(0, 0, 66)], C.blue1);
    const [fx, fy] = P(0, 0, 66); r.pset(fx, fy - 1, C.gold3);
  });
}

/** Straw training dummy on a post, with a bucket helm and a wooden shield. */
export function trainingDummy(B, x, y, seed = 1) {
  B.block(x - 0.2, y - 0.2, 0.4, 0.4);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    r.rect(sx - 1, sy - 64, 3, 64, C.wood2);
    r.rect(sx - 16, sy - 48, 32, 3, C.wood3);                                             // arms
    r.ellipse(sx, sy - 40, 9, 13, (a, b, dx, dy) => (hash2(a, b, seed) < 0.25 ? C.wood5 : dx < -0.2 ? C.gold2 : C.sand1));   // straw body
    for (let i = -8; i <= 8; i += 2) r.pset(sx + i, sy - 27 + (i & 2 ? 1 : 0), C.wood4);
    r.rect(sx - 6, sy - 64, 12, 9, C.stone3); r.rect(sx - 6, sy - 64, 4, 9, C.stone5); r.hline(sx - 7, sx + 6, sy - 55, C.stone2);   // bucket helm
    r.ellipse(sx + 12, sy - 38, 6, 8, (a, b, dx, dy) => (Math.abs(dx) < 0.2 || Math.abs(dy) < 0.15 ? C.gold2 : dx < 0 ? C.red3 : C.red2));   // shield
  });
}

/** Archery butt: a straw boss with painted rings on a wooden easel, facing +y; arrows stuck in it. */
export function archeryTarget(B, x, y) {
  B.block(x - 0.4, y - 0.2, 0.8, 0.4);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    r.line(sx - 14, sy, sx - 6, sy - 46, C.wood3); r.line(sx + 14, sy - 4, sx + 6, sy - 46, C.wood2); r.line(sx, sy + 2, sx + 2, sy - 40, C.wood2);
    r.ellipse(sx, sy - 34, 17, 19, (a, b, dx, dy) => {
      const d = Math.hypot(dx, dy);
      return d > 0.86 ? C.sand1 : d > 0.66 ? C.white : d > 0.46 ? C.blue3 : d > 0.26 ? C.red3 : C.gold3;
    });
    for (const [dx, dy, a] of [[-3, -36, 0.4], [4, -30, -0.3], [9, -40, 0.2]]) { r.line(sx + dx, sy + dy, sx + dx + Math.round(Math.cos(a) * 10), sy + dy + Math.round(Math.sin(a) * 4) - 3, C.wood4); r.pset(sx + dx + Math.round(Math.cos(a) * 10), sy + dy + Math.round(Math.sin(a) * 4) - 3, C.white); }
  });
}

/** Topiary: a clipped green cone or ball in a stone urn. */
export function topiary(B, x, y, shape = 'cone', h = 40) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let j = 0; j < 14; j++) { const hw = j < 3 ? 7 : j > 11 ? 10 : 8 - Math.round(Math.sin(j / 14 * Math.PI) * 2); for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, i < -hw * 0.3 ? C.stone5 : i > hw * 0.4 ? C.stone3 : C.stone4); }
    const top = sy - 14, H = h * S;
    for (let j = 0; j < H; j++) {
      const f = j / H, hw = shape === 'cone' ? 13 * (1 - f) + 1 : 14 * Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2));
      for (let i = -Math.round(hw); i <= Math.round(hw); i++) {
        const a = i / Math.max(1, hw), n = hash2(sx + i, top - j, 4);
        r.pset(sx + i, top - j, n < 0.12 ? C.grass1 : a < -0.35 ? C.grass4 : a < 0.35 ? C.grass3 : C.grass2);
      }
    }
  });
}

/** The royal carriage: a white-and-gold coach on red wheels, along x, door on the +y side. */
export function carriage(B, x, y) {
  B.block(x - 1.3, y - 0.6, 2.6, 1.2);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    const side = (u, z) => (z < 14 ? C.stone2 : frac(z / 5) < 0.12 || Math.abs(u - x) < 0.04 ? C.gold2 : Math.abs(u - x) < 0.38 && z > 22 && z < 40 ? C.blue1 : C.cream);
    iso.box(x - 1.0, y - 0.55, 12, 2.0, 1.1, 34, { top: C.cream, left: side, right: (u, z) => darken(side(u, z), 0.78) }, key, { edge: C.gold2 });
    r.d = key + 0.4;
    const roofP = (dx, dy, z) => iso.p(x + dx, y + dy, z);
    r.poly([roofP(-1.1, -0.65, 46), roofP(1.1, -0.65, 46), roofP(1.1, 0.65, 46), roofP(-1.1, 0.65, 46)], C.gold1);
    r.poly([roofP(-0.9, -0.5, 50), roofP(0.9, -0.5, 50), roofP(0.9, 0.5, 50), roofP(-0.9, 0.5, 50)], C.cream);
    const [cx, cy] = roofP(0, 0, 54); r.ellipse(cx, cy, 6, 4, C.gold2); r.pset(cx, cy - 5, C.gold3);   // a crown on top
    for (const [dx, dy] of [[-0.7, 0.62], [0.7, 0.62]]) {
      const [wx, wy] = iso.p(x + dx, y + dy, 11);
      r.ellipse(wx, wy, 9, 11, (a, b, ex, ey) => { const d = Math.hypot(ex, ey); return d > 0.82 ? C.red1 : d < 0.25 ? C.gold2 : (Math.floor(Math.atan2(ey, ex) * 2.5) & 1) && d < 0.8 ? C.red3 : null; });
    }
    const [lx, ly] = iso.p(x + 1.05, y + 0.6, 40); r.rect(lx - 2, ly - 4, 4, 5, C.gold1);
  });
  const [lx, ly] = [x + 1.05, y + 0.6];
  B.anim(key + 0.5, (rr, t) => { rr.d = key + 0.5; rr.em = 1; const [px, py] = iso.p(lx, ly, 40); rr.rect(px - 1, py - 3, 2, 3, Math.sin(t * 7) > 0.5 ? C.fire4 : C.fire3); rr.em = 0; });
  B.light(x + 1.05, y + 0.6, 40, 70, [1.1, 0.8, 0.45], 0.1);
}

/** Pale courtyard flagstones with a darker cross of paving. */
export function courtyardFloor(seed = 1) {
  return (wx, wy) => {
    const gx = wx / 1.0, gy = wy / 1.0 + (Math.floor(wx) & 1) * 0.5;
    if (frac(gx) < 0.05 || frac(gy) < 0.05) return C.stone2;
    const n = hash2(Math.floor(gx), Math.floor(gy), seed);
    let c = n < 0.3 ? C.stone3 : n < 0.85 ? C.stone4 : C.stone5;
    if (vnoise(wx * 2, wy * 2, seed + 1) > 0.72) c = darken(c, 0.9);
    if (hash2(Math.floor(wx * 9), Math.floor(wy * 9), seed + 2) < 0.02) c = C.moss;
    return c;
  };
}

/** A broad basin of shimmering silver water with four arching jets; put a statue at its centre. */
export function silverFountain(B, x, y, R = 2.2) {
  B.block(x - R, y - R, R * 2, R * 2);
  const { iso, r } = B;
  const key = x + y - R * 0.9;
  const rx = R * 24 * 0.98 * 1.41, ry = rx / 2;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let j = 0; j < 14; j++) {
      r.ellipse(sx, sy - j, rx, ry, (px, py, dx, dy) => {
        if (dy < 0 && j < 13) return null;
        const blk = Math.floor((Math.atan2(dy, dx) + 3.2) * 5);
        if (j % 7 === 0 || frac((Math.atan2(dy, dx) + 3.2) * 5) < 0.06) return C.stone2;
        return dx < -0.35 ? C.stone6 : dx > 0.45 ? C.stone4 : (blk & 1 ? C.stone5 : C.stone6);
      });
    }
    r.ellipse(sx, sy - 14, rx, ry, (px, py, dx, dy) => (dx + dy < -0.5 ? C.stone6 : C.stone5));
    r.ellipse(sx, sy - 14, rx - 5, ry - 3, C.stone2);
  });
  let idx = null;
  B.anim(key + 0.01, (rr, t) => {                                                          // shimmering silver surface
    const [sx, sy] = iso.p(x, y, 0);
    rr.d = key + 0.01;
    const f = Math.floor(t * 10);
    for (let py = Math.round(sy - 12 - ry + 4); py <= sy - 12 + ry - 3; py++) {
      const dyn = (py - (sy - 12)) / (ry - 3);
      const w = Math.round((rx - 6) * Math.sqrt(Math.max(0, 1 - dyn * dyn)));
      for (let px = sx - w; px <= sx + w; px++) {
        const n = vnoise(px * 0.18 + f * 0.15, py * 0.4 - f * 0.05, 3);
        rr.pset(px, py, n > 0.8 ? C.white : n > 0.62 ? C.ghost2 : n > 0.42 ? C.ghost1 : n > 0.3 ? C.blue4 : C.blue3);
      }
    }
  });
  B.anim(x + y + 0.6, (rr, t) => {                                                          // four silver jets arcing in
    rr.d = x + y + 0.6; rr.em = 1;
    for (let q = 0; q < 4; q++) {
      const a = q / 4 * Math.PI * 2 + Math.PI / 4, ex = x + Math.cos(a) * R * 0.95, ey = y + Math.sin(a) * R * 0.95;
      const [sx0, sy0] = iso.p(ex, ey, 14), [sx1, sy1] = iso.p(x + Math.cos(a) * R * 0.35, y + Math.sin(a) * R * 0.35, 12);
      for (let k = 0; k < 18; k++) {
        const ph = (k / 18 + t * 1.2) % 1;
        const px = sx0 + (sx1 - sx0) * ph, py = sy0 + (sy1 - sy0) * ph - Math.sin(ph * Math.PI) * 26;
        rr.pset(Math.round(px), Math.round(py), ph < 0.5 ? C.white : C.ghost3);
      }
    }
    rr.em = 0;
  });
  for (let q = 0; q < 4; q++) {                                                             // little stone spout-fish on the rim
    const a = q / 4 * Math.PI * 2 + Math.PI / 4, ex = x + Math.cos(a) * R * 0.95, ey = y + Math.sin(a) * R * 0.95;
    B.add(ex + ey + 0.02, () => { r.d = ex + ey + 0.02; const [px, py] = iso.p(ex, ey, 14); r.ellipse(px, py - 3, 4, 3, (q2, w2, dx, dy) => (dx < 0 ? C.stone6 : C.stone4)); r.pset(px, py - 3, C.ink); });
  }
  B.light(x, y, 20, 150, [0.6, 0.7, 0.95], 0.06);
}

/** The royal throne at height z, facing +y: gilded frame, red velvet, a tall back crowned with a sun. */
export function royalThrone(B, x, y, z = 0) {
  B.block(x - 0.6, y - 0.6, 1.2, 1.2);
  const { iso, r } = B;
  const key = x + y;
  const gold = { top: C.gold3, left: C.gold2, right: C.gold1 };
  const velvet = (u, zz) => (frac(u * 6) < 0.1 ? C.red1 : C.red3);
  B.add(key, () => {
    iso.box(x - 0.55, y - 0.6, z, 1.1, 0.22, 76, { top: C.gold3, left: (u, zz) => (zz > 18 && zz < 68 && Math.abs(u - x) < 0.4 ? velvet(u, zz) : C.gold2), right: C.gold1 }, key - 0.5, { edge: C.gold3 });
    iso.box(x - 0.55, y - 0.4, z, 1.1, 0.95, 16, { top: (wx, wy) => (Math.abs(wx - x) < 0.4 && wy > y - 0.35 ? C.red3 : C.gold2), left: (u, zz) => (zz > 4 && zz < 13 && Math.abs(u - x) < 0.42 ? C.red2 : C.gold2), right: C.gold1 }, key, { edge: C.gold3 });
    for (const dx of [-0.55, 0.39]) iso.box(x + dx, y - 0.4, z + 16, 0.16, 0.9, 12, gold, key + 0.1 + dx * 0.1, { edge: C.gold3 });
    r.d = key + 0.2;
    const [cx, cy] = iso.p(x, y - 0.5, z + 82);
    r.ellipse(cx, cy, 10, 10, (a, b, dx, dy) => (Math.hypot(dx, dy) < 0.5 ? (dx + dy < 0 ? C.gold3 : C.gold2) : (Math.floor((Math.atan2(dy, dx) + 4) * 2.5) & 1 ? C.gold2 : null)));
    for (const dx of [-0.55, 0.55]) { const [kx, ky] = iso.p(x + dx, y + 0.45, z + 29); r.ellipse(kx, ky, 3, 3, (a, b, ex, ey) => (ex < 0 ? C.gold3 : C.gold1)); }
  });
}

/** The tall golden stand where the Dawnlantern hung - its cage now open and dark (lit: it burns again). */
export function lanternCradle(B, x, y, z = 0, lit = false) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    for (let j = 0; j < 8; j++) r.ellipse(sx, sy - j, 10 - j * 0.6, 5 - j * 0.3, (a, b, dx, dy) => (dx < 0 ? C.gold2 : C.gold1));
    r.rect(sx - 2, sy - 96, 4, 90, C.gold1); r.rect(sx - 2, sy - 96, 2, 90, C.gold2);
    for (let j = 20; j < 90; j += 14) r.rect(sx - 3, sy - j, 6, 2, C.gold3);
    r.line(sx, sy - 96, sx + 20, sy - 104, C.gold2); r.line(sx, sy - 95, sx + 20, sy - 103, C.gold1);   // the crook arm
    const lx = sx + 20, ly = sy - 100;
    r.line(lx, ly, lx, ly + 6, C.stone3);
    for (const [ax, bx2] of [[-8, -8], [8, 8], [-3, -3], [3, 3]]) r.line(lx + ax, ly + 8, lx + bx2, ly + 30, ax < 0 && ax > -5 ? C.gold3 : C.gold1);
    r.ellipse(lx, ly + 7, 9, 3, (a, b, dx, dy) => (dy < 0 ? C.gold3 : C.gold1)); r.ellipse(lx, ly + 31, 9, 3, (a, b, dx, dy) => (dy < 0 ? C.gold2 : C.gold1));
    if (!lit) { r.line(lx + 8, ly + 8, lx + 14, ly + 18, C.gold1); for (let j = 10; j < 30; j++) r.pset(lx, ly + j, (j & 3) ? C.ink : C.shadow); }   // the little door hangs open; inside: nothing
  });
  if (lit) {
    B.anim(key + 0.01, (rr, t) => {
      rr.d = key + 0.01; rr.em = 1;
      const [sx, sy] = iso.p(x, y, z), lx = sx + 20, ly = sy - 100, p = 0.5 + 0.5 * Math.sin(t * 2);
      rr.ellipse(lx, ly + 19, 6, 10, (a, b, dx, dy) => (Math.hypot(dx, dy) < 0.4 ? C.white : p > 0.5 ? C.fire4 : C.gold3));
      rr.em = 0;
    });
    B.light(x + 0.6, y - 0.2, z + 70, 320, [1.6, 1.3, 0.8], 0.05);
  }
}
