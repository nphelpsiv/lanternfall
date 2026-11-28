// Lanternfall - village kit: wishing fountain, festival lantern strings, market stalls, notice
// board, leafy oaks, signposts, sewer grate, flower planters, stone steps. Animated bits (water,
// swaying lanterns) are registered with B.anim so they move in the live game.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken } from './props.js';

const HX = 16 * S;

// ----------------------------------------------------------------- fountain
/** Round wishing fountain with a lantern on top and animated water. */
export function fountain(B, x, y, R = 1.7) {
  B.block(x - R, y - R, R * 2, R * 2);
  const { iso, r } = B;
  const key = x + y;
  const rx = R * HX * 0.98, ry = rx / 2;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    // basin wall (stacked rings), carved stone blocks
    for (let j = 0; j < 12; j++) {
      r.ellipse(sx, sy - j, rx, ry, (px, py, dx, dy) => {
        if (dy < 0 && j < 11) return null;
        const blk = Math.floor((Math.atan2(dy, dx) + 3.2) * 4);
        if (j % 6 === 0 || hash2(blk, Math.floor(j / 6), 3) < 0.08) return C.stone1;
        if ((blk + Math.floor(j / 6)) % 5 === 0 && frac((Math.atan2(dy, dx) + 3.2) * 4) < 0.12) return C.stone1;
        const moss = vnoise(px * 0.4, py * 0.6, 5) > 0.66 && j < 5;
        if (moss) return dx < 0 ? C.moss : darken(C.moss, 0.7);
        return dx < -0.35 ? C.stone4 : dx > 0.45 ? C.stone2 : C.stone3;
      });
    }
    // rim
    r.ellipse(sx, sy - 12, rx, ry, (px, py, dx, dy) => (dx + dy < -0.5 ? C.stone5 : C.stone4));
    r.ellipse(sx, sy - 12, rx - 4, ry - 2, C.stone1);
    // water surface
    r.ellipse(sx, sy - 10, rx - 5, ry - 3, (px, py, dx, dy) => (vnoise(px * 0.3, py * 0.7, 2) > 0.6 ? C.blue2 : C.blue1));
    // coins at the bottom glint through
    for (let k = 0; k < 9; k++) {
      const a = hash2(k, 1, 4) * 6.28, d = 0.3 + hash2(k, 2, 4) * 0.55;
      r.pset(sx + Math.cos(a) * (rx - 7) * d, sy - 10 + Math.sin(a) * (ry - 4) * d, k % 3 ? C.gold1 : C.gold2);
    }
    // central pillar + upper bowl
    iso.box(x - 0.22, y - 0.22, 6, 0.44, 0.44, 26, { top: C.stone4, left: (u, z) => (frac(z / 6) < 0.15 ? C.stone2 : C.stone4), right: (u, z) => (frac(z / 6) < 0.15 ? C.stone1 : C.stone2) }, key);
    const [bx, by] = iso.p(x, y, 30);
    for (let j = 0; j < 4; j++) r.ellipse(bx, by - j, 13 - j * 0.5, 6.5, (px, py, dx, dy) => (dy < 0 && j < 3 ? null : dx < -0.3 ? C.stone5 : dx > 0.4 ? C.stone3 : C.stone4));
    r.ellipse(bx, by - 4, 10, 4.5, C.blue2);
    // lantern finial
    const [lx, ly] = iso.p(x, y, 46);
    r.rect(lx - 1, ly + 2, 3, 8, C.stone2);
    r.rect(lx - 4, ly - 1, 9, 2, C.stone1); r.rect(lx - 4, ly - 12, 9, 1, C.stone1); r.pset(lx, ly - 14, C.stone2); r.rect(lx - 2, ly - 13, 5, 1, C.stone1);
    r.em = 1; r.rect(lx - 3, ly - 11, 7, 10, C.fire2); r.rect(lx - 2, ly - 10, 5, 8, C.fire3); r.rect(lx - 1, ly - 8, 3, 4, C.fire4); r.em = 0;
    r.rect(lx, ly - 11, 1, 10, C.stone1);
  });
  // animated water: ripples on the basin + spill from the upper bowl
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(x, y, 0);
    rr.em = 0;
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.45 + k / 3) % 1;
      const a = rx * 0.28 + ph * (rx - 12), b = a / 2;
      const col = ph < 0.6 ? C.blue4 : C.blue3;
      for (let i = 0; i < 40; i++) {
        const ang = (i / 40) * Math.PI * 2;
        if ((i + k) % 3 === 0) continue;
        rr.pset(sx + Math.cos(ang) * a, sy - 10 + Math.sin(ang) * b, col);
      }
    }
    const [bx, by] = iso.p(x, y, 30);
    for (let k = 0; k < 14; k++) {
      const side = k % 2 ? 1 : -1, ph = (t * 1.6 + k * 0.37) % 1;
      const dx = side * (10 + ph * 6), dy = -4 + ph * ph * 30;
      rr.pset(bx + dx + (k % 4) - 1, by + dy, ph < 0.5 ? C.blue6 : C.blue5);
    }
    for (let k = 0; k < 4; k++) if (Math.sin(t * 7 + k * 2.3) > 0.85) rr.pset(sx - rx * 0.5 + k * 9, sy - 11 - (k & 1) * 2, C.white);
  });
  B.light(x, y, 44, 130, [1.2, 0.85, 0.45], 0.12);
  B.light(x, y, 8, 70, [0.35, 0.5, 0.8], 0.15);
}

// ----------------------------------------------------------------- festival lanterns
const LANTERN_COLS = [['red3', 'red4'], ['gold2', 'gold3'], ['teal3', 'teal4'], ['purp3', 'purp4'], ['fire1', 'fire2']];
/**
 * A rope of paper lanterns hung between points [[x, y, z], ...] (z in world px).
 * The lanterns sway gently and glow; every other one casts a small coloured light.
 */
export function lanternString(B, pts, spacing = 0.75, lightEvery = 2) {
  const { iso } = B;
  const lanterns = [];
  const segs = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0, z0] = pts[i], [x1, y1, z1] = pts[i + 1];
    const len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(2, Math.round(len / spacing));
    const sag = 6 + len * 2.2;
    const at = u => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0 + (z1 - z0) * u - Math.sin(u * Math.PI) * sag];
    segs.push(at);
    for (let k = 1; k < n; k++) lanterns.push({ p: at(k / n), c: LANTERN_COLS[(lanterns.length * 3 + i) % LANTERN_COLS.length], seed: lanterns.length });
  }
  lanterns.forEach((L, i) => { if (i % lightEvery === 0) { const col = C[L.c[1]]; B.light(L.p[0], L.p[1], L.p[2] - 6, 46, [((col & 255) / 255) * 1.1, (((col >>> 8) & 255) / 255) * 1.1, (((col >>> 16) & 255) / 255) * 1.1], 0.12); } });
  B.anim(Math.max(...pts.map(p => p[0] + p[1])) + 0.5, (rr, t) => {
    // rope
    rr.em = 0;
    for (const at of segs) {
      let prev = null;
      for (let k = 0; k <= 24; k++) {
        const [wx, wy, wz] = at(k / 24);
        const sw = Math.sin(t * 1.3 + wx) * 0.6;
        const [sx, sy] = iso.p(wx, wy, wz);
        rr.d = wx + wy + 0.5;
        if (prev) rr.line(prev[0], prev[1], sx + sw, sy, C.wood1);
        prev = [sx + sw, sy];
      }
    }
    // lanterns
    for (const L of lanterns) {
      const [wx, wy, wz] = L.p;
      const sw = Math.sin(t * 1.3 + wx) * 0.6 + Math.sin(t * 2.1 + L.seed) * 0.8;
      const [sx0, sy0] = iso.p(wx, wy, wz);
      const sx = Math.round(sx0 + sw), sy = Math.round(sy0);
      rr.d = wx + wy + 0.55;
      const [c0, c1] = [C[L.c[0]], C[L.c[1]]];
      rr.pset(sx, sy + 1, C.wood1);
      rr.em = 1;
      rr.rect(sx - 2, sy + 2, 5, 7, c0); rr.rect(sx - 1, sy + 2, 3, 7, c1); rr.rect(sx - 1, sy + 4, 2, 3, C.fire4);
      rr.em = 0;
      rr.rect(sx - 1, sy + 2, 3, 1, C.wood1); rr.rect(sx - 1, sy + 9, 3, 1, C.wood1); rr.pset(sx, sy + 10, c0);
    }
  });
}

// ----------------------------------------------------------------- market stall
/** Market stall: counter, posts, a striped sloping awning and goods. dir: 'x' faces +y, 'y' faces +x. */
export function marketStall(B, x, y, w = 2.2, d = 1.1, opts = {}) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const stripes = (opts.stripes || ['red3', 'cream']).map(k => C[k]);
  const goods = opts.goods || 'fruit';
  B.add(key, () => {
    // counter
    iso.box(x, y + d * 0.45, 0, w, d * 0.55, 14, { top: (wx, wy) => (frac(wx * 3) < 0.1 ? C.wood2 : C.wood4), left: (u, z) => (frac(u * 2.5) < 0.12 ? C.wood1 : frac(z / 5) < 0.15 ? C.wood2 : C.wood3), right: C.wood2 }, key, { edge: C.wood5 });
    // posts
    for (const [px, py] of [[x, y], [x + w - 0.12, y], [x, y + d - 0.12], [x + w - 0.12, y + d - 0.12]]) iso.box(px, py, 0, 0.12, 0.12, py < y + 0.5 ? 40 : 34, { top: C.wood3, left: C.wood3, right: C.wood1 }, key);
    // goods on the counter
    r.d = key + 0.05;
    for (let i = 0; i < Math.round(w * 4); i++) {
      const [gx, gy] = iso.p(x + 0.15 + i * 0.24, y + d * 0.7 + (i % 2) * 0.12, 14);
      if (goods === 'fruit') { const c = [C.red3, C.fire1, C.grass4, C.gold2][i % 4]; r.ellipse(gx, gy - 2, 2.2, 2, c); r.pset(gx - 1, gy - 3, C.white); }
      else if (goods === 'jars') { r.rect(gx - 1, gy - 5, 3, 5, [C.teal3, C.purp3, C.gold2][i % 3]); r.rect(gx - 1, gy - 6, 3, 1, C.wood1); r.pset(gx - 1, gy - 4, C.white); }
      else if (goods === 'bread') { r.ellipse(gx, gy - 2, 3, 2, C.wood5); r.hline(gx - 1, gx + 1, gy - 3, C.wood6); }
      else { r.rect(gx - 2, gy - 3, 4, 3, [C.blue3, C.red2, C.gold1][i % 3]); }
    }
  });
  // awning: slopes down toward +y (front)
  B.add(key + 0.4, () => {
    r.d = key + 0.4;
    const P = (a, b, c) => iso.p(a, b, c);
    const x0 = x - 0.15, x1 = x + w + 0.15, y0 = y - 0.1, y1 = y + d + 0.35;
    r.poly([P(x0, y0, 42), P(x1, y0, 42), P(x1, y1, 32), P(x0, y1, 32)], (sx, sy) => {
      const [wx] = iso.inv(sx, sy, 37);
      const s = Math.floor((wx - x0) * 3.2) & 1;
      return s ? stripes[0] : stripes[1];
    });
    // scalloped front edge
    for (let u = x0; u < x1; u += 0.16) {
      const [sx, sy] = P(u, y1, 32);
      const s = Math.floor((u - x0) * 3.2) & 1;
      r.rect(sx, sy, 3, 3, s ? stripes[0] : stripes[1]); r.pset(sx + 1, sy + 3, s ? stripes[0] : stripes[1]);
    }
    r.line(...P(x0, y1, 32), ...P(x1, y1, 32), darken(stripes[0], 0.6));
  });
}

// ----------------------------------------------------------------- notice board
export function noticeBoard(B, x, y) {
  B.block(x, y, 1.4, 0.3);
  const { iso, r } = B;
  const key = x + y + 0.8;
  B.add(key, () => {
    iso.box(x, y, 0, 0.12, 0.12, 40, { top: C.wood3, left: C.wood3, right: C.wood1 }, key);
    iso.box(x + 1.28, y, 0, 0.12, 0.12, 40, { top: C.wood3, left: C.wood3, right: C.wood1 }, key);
    iso.box(x, y + 0.12, 14, 1.4, 0.08, 22, { top: C.wood2, left: (u, z) => (z < 15.5 || z > 34.5 ? C.wood1 : vnoise(u * 9, z, 2) > 0.6 ? C.wood3 : C.wood2), right: C.wood1 }, key);
    // tiny roof
    iso.box(x - 0.1, y - 0.12, 38, 1.6, 0.42, 2, { top: C.red2, left: C.red1, right: C.red0 }, key);
    // papers
    r.d = key + 0.01;
    const papers = [[0.15, 30, 0.35, 6], [0.6, 31, 0.3, 7], [1.0, 29, 0.28, 5], [0.25, 20, 0.4, 7], [0.75, 19, 0.45, 8]];
    for (const [u, z, w, hh] of papers) {
      iso.wallQuad('y', y + 0.21, x + u, x + u + w, z - hh, z, (sx, sy) => (sy % 2 === 0 && hash2(sx, sy, 3) < 0.6 ? C.sand2 : C.cream));
      const [px, py] = iso.p(x + u + w / 2, y + 0.21, z);
      r.pset(px, py + 1, C.red3);
    }
    // the WANTED poster of a goblin (Pip!)
    const [wx, wy] = iso.p(x + 0.95, y + 0.21, 19);
    r.rect(wx - 1, wy + 1, 3, 3, C.orc2); r.pset(wx - 2, wy + 1, C.orc2); r.pset(wx + 2, wy + 1, C.orc2);
  });
}

// ----------------------------------------------------------------- oak
/** Leafy round-canopy tree. */
export function oak(B, x, y, h = 64, seed = 1, cols = ['grass0', 'grass1', 'grass2', 'grass3', 'grass4']) {
  B.block(x - 0.35, y - 0.35, 0.7, 0.7);
  const { iso, r } = B;
  const key = x + y + 0.3;
  const [c0, c1, c2, c3, c4] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = h * S;
    // trunk + roots
    for (let j = 0; j < H * 0.55; j++) {
      const w = 3 + Math.max(0, 4 - j * 0.4);
      for (let i = -w; i <= w; i++) r.pset(sx + i, sy - j, i < -w * 0.4 ? C.wood3 : i > w * 0.5 ? C.wood0 : (hash2(i, j >> 1, seed) < 0.2 ? C.wood1 : C.wood2));
    }
    // canopy clusters
    const blobs = [];
    for (let k = 0; k < 13; k++) {
      const a = hash2(k, 1, seed) * 6.28, d = hash2(k, 2, seed);
      blobs.push([sx + Math.cos(a) * 20 * d * (h / 64), sy - H * 0.72 + Math.sin(a) * 12 * d * (h / 64) - (k < 4 ? 8 : 0), 11 + hash2(k, 3, seed) * 7]);
    }
    blobs.sort((a, b) => a[1] - b[1]);
    for (const [bx, by, br] of blobs) {
      r.ellipse(bx, by, br * (h / 64), br * 0.8 * (h / 64), (px, py, dx, dy) => {
        const n = hash2(px, py, seed + 7);
        if (dx * dx + dy * dy > 0.7 && n < 0.45) return null;
        const lit = dx + dy * 1.3;
        if (lit < -0.75) return n < 0.35 ? c4 : c3;
        if (lit < -0.2) return n < 0.25 ? c3 : c2;
        if (lit > 0.7) return c0;
        return n < 0.15 ? c2 : c1;
      });
    }
  });
}

// ----------------------------------------------------------------- signpost
/** Wooden signpost with arrow boards. arrows: [{ dir: 'l'|'r', z }] */
export function signpost(B, x, y, arrows = [{ dir: 'l', z: 34 }, { dir: 'r', z: 27 }]) {
  B.block(x - 0.1, y - 0.1, 0.25, 0.25);
  const { iso, r } = B;
  const key = x + y + 0.1;
  B.add(key, () => {
    iso.box(x, y, 0, 0.12, 0.12, 40, { top: C.wood4, left: C.wood3, right: C.wood1 }, key);
    r.d = key + 0.01;
    for (const a of arrows) {
      const [sx, sy] = iso.p(x + 0.06, y + 0.06, a.z);
      const s = a.dir === 'l' ? -1 : 1;
      for (let i = 0; i < 16; i++) {
        const tip = i > 12 ? i - 12 : 0;
        for (let j = tip; j < 6 - tip; j++) r.pset(sx + s * (i + 1), sy - 3 + j + Math.round(i * 0.5 * -s * 0), j === 0 ? C.wood5 : j === 5 - tip ? C.wood1 : C.wood4);
      }
      for (let i = 3; i < 11; i += 2) r.pset(sx + s * i, sy, C.wood1);
    }
  });
}

// ----------------------------------------------------------------- ground details
/** Iron sewer grate in the street (with a faint green glow from below). */
export function grate(B, x, y, w = 1.0, d = 1.0) {
  const { iso, r } = B;
  B.add(-2.9e5, () => {
    r.d = -2.9e5;
    iso.box(x - 0.1, y - 0.1, 0, w + 0.2, d + 0.2, 0, { top: C.stone4 }, -2.9e5);
    iso.box(x, y, 0, w, d, 0, { top: (wx, wy) => (frac((wx - x) * 6) < 0.3 || frac((wy - y) * 2.5) < 0.18 ? C.stone1 : C.ink) }, -2.9e5);
  });
  B.anim(-2.89e5, (rr, t) => {
    rr.em = 1;
    for (let k = 0; k < 5; k++) {
      const u = (k + 0.5) / 5;
      if (Math.sin(t * 1.7 + k * 1.9) < 0.2) continue;
      const [sx, sy] = iso.p(x + u * w, y + d * (0.3 + 0.4 * ((k * 7) % 3) / 2), 0);
      rr.pset(sx, sy, C.orc2);
    }
    rr.em = 0;
  });
}
/** Stone planter box full of flowers. */
export function planter(B, x, y, w = 1.4, d = 0.6, flowers = ['red3', 'gold3', 'pink2', 'white']) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + y + (w + d) / 2;
  B.add(key, () => {
    iso.box(x, y, 0, w, d, 8, { top: C.wood1, left: (u, z) => (frac(u * 2) < 0.06 || frac(z / 4) < 0.15 ? C.stone1 : C.stone3), right: C.stone2 }, key, { edge: C.stone5 });
    r.d = key + 0.01;
    for (let i = 0; i < w * 9; i++) for (let j = 0; j < 3; j++) {
      const [px, py] = iso.p(x + 0.06 + i * (w - 0.12) / (w * 9), y + 0.1 + j * (d - 0.2) / 2, 8);
      const n = hash2(i, j, 5);
      r.pset(px, py - 1, n < 0.5 ? C.grass2 : C.grass3);
      r.pset(px, py - 2, n < 0.3 ? C.grass1 : C.grass3);
      if (n > 0.55) r.pset(px, py - 3, C[flowers[(i + j) % flowers.length]]);
    }
  });
}
/** Low stone curb / ring of setts around a plaza (purely decorative ground ring). */
export function plazaRing(cx, cy, R0, R1) {
  return (wx, wy, base) => {
    const d = Math.hypot(wx - cx, wy - cy);
    if (d < R0 || d > R1) return null;
    const a = Math.atan2(wy - cy, wx - cx);
    const ring = Math.floor((d - R0) * 2.6), seg = Math.floor(a * (4 + ring * 2));
    const f = frac((d - R0) * 2.6), g = frac(a * (4 + ring * 2));
    if (f < 0.12 || g < 0.08) return C.stone1;
    return hash2(seg, ring, 9) < 0.4 ? C.stone3 : (ring & 1 ? C.stone4 : C.stone2);
  };
}
