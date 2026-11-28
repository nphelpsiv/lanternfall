// Lanternfall - countryside prop kit (farms, meadows, camps): wind-rippled wheat, a windmill with
// turning sails, barns, haystacks, scarecrows, crop rows, standing stones and trilithons, campfires,
// tents, a fortune-teller's pavilion and painted caravan wagons.

import { C } from './palette.js';
import { hash2, vnoise, fbm, NO_DEPTH, S } from './raster.js';
import { frac, darken } from './props.js';
import { gableRoof, houseWall } from './exterior.js';

let wheatTag = -2.6e5;

/** Meadow grass thick with wildflowers. */
export function meadowGround(seed = 1, flowers = ['gold3', 'white', 'purp4', 'pink2', 'red4', 'blue5']) {
  const fl = flowers.map(k => C[k]);
  return (wx, wy) => {
    const n = fbm(wx * 0.35, wy * 0.35, seed);
    const h = hash2(Math.floor(wx * 14), Math.floor(wy * 10), seed + 1);
    if (h < 0.035) return fl[Math.floor(hash2(Math.floor(wx * 14), Math.floor(wy * 10), seed + 2) * fl.length)];
    let t = n > 0.62 ? 4 : n > 0.48 ? 3 : n > 0.36 ? 2 : 1;
    if (h > 0.85) t += 1; else if (h < 0.2) t -= 1;
    return [C.grass1, C.grass2, C.grass3, C.grass4, C.grass5, C.grass6][Math.max(0, Math.min(5, t))];
  };
}

/** Dirt road with wheel ruts along x (axis 'x') or y. */
export function roadDirt(axis, c) {
  return (wx, wy) => {
    const along = axis === 'x' ? wy - c : wx - c;
    if (Math.abs(Math.abs(along) - 0.45) < 0.08) return hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.5 ? C.wood1 : C.wood2;
    const n = fbm(wx * 1.4, wy * 1.4, 12), h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), 5);
    if (h < 0.03) return C.stone3;
    return n > 0.6 ? C.wood4 : n > 0.4 ? C.wood3 : C.wood2;
  };
}

/** Rectangular plot of ripe wheat (h world px tall) whose top ripples in the wind. */
export function wheatPlot(B, x, y, w, d, h = 12) {
  const { iso } = B;
  const TAG = (wheatTag -= 10);
  B.block(x, y, w, d);
  const stalks = (u, z) => (hash2(Math.floor(u * 22), 3, 7) < 0.3 ? C.gold1 : z > h - 3 ? C.gold3 : hash2(Math.floor(u * 22), Math.floor(z / 2), 8) < 0.5 ? C.sand1 : C.gold2);
  for (let yy = y; yy < y + d - 0.01; yy += 1) for (let xx = x; xx < x + w - 0.01; xx += 1) {
    const cw = Math.min(1, x + w - xx), cd = Math.min(1, y + d - yy), key = xx + cw / 2 + yy + cd / 2;
    B.add(key, () => iso.box(xx, yy, 0, cw, cd, h, { top: C.gold2, left: stalks, right: (u, z) => darken(stalks(u, z), 0.8) }, key, { topKey: TAG }));
  }
  const cols = [C.sand1, C.gold1, C.gold2, C.gold3, C.sand3];
  let idx = null, wx, wy, cache, frame = -1;
  B.anim(TAG, (rr, t) => {
    if (!idx) {
      const list = []; for (let i = 0; i < rr.depth.length; i++) if (rr.depth[i] === TAG) list.push(i);
      idx = Int32Array.from(list); wx = new Float32Array(idx.length); wy = new Float32Array(idx.length); cache = new Uint32Array(idx.length);
      for (let k = 0; k < idx.length; k++) { const p = iso.inv(idx[k] % rr.w + 0.5, ((idx[k] / rr.w) | 0) + 0.5, h); wx[k] = p[0]; wy[k] = p[1]; }
    }
    const f = Math.floor(t * 10);
    if (f !== frame) {
      frame = f; const tt = f / 10;
      for (let k = 0; k < idx.length; k++) {
        const ear = hash2(Math.floor(wx[k] * 26 + wy[k] * 9), Math.floor(wy[k] * 26 - wx[k] * 4), 4);
        const wave = Math.sin((wx[k] + wy[k] * 0.6) * 1.1 - tt * 1.8) + Math.sin(wx[k] * 2.7 - tt * 2.6) * 0.35;
        let c = ear < 0.22 ? 0 : ear < 0.5 ? 1 : ear < 0.85 ? 2 : 3;
        if (wave > 0.85) c += 1; if (wave > 1.15) c += 1; if (wave < -0.9) c -= 1;
        cache[k] = cols[Math.max(0, Math.min(4, c))];
      }
    }
    for (let k = 0; k < idx.length; k++) rr.color[idx[k]] = cache[k];
    // ragged, swaying fringe of wheat-ears along every edge
    for (const tf of tufts) {
      rr.d = tf.k;
      const sway = Math.round(Math.sin(t * 2.2 - tf.ex * 1.3 - tf.ey * 0.7) * 1.3);
      for (let j = 0; j < tf.h; j++) rr.pset(tf.sx + (j > tf.h * 0.5 ? sway : 0), tf.sy - j, j >= tf.h - 2 ? tf.tip : tf.c);
    }
  });
  const tufts = [];
  const edge = (x0, y0, x1, y1) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (let s = 0; s <= L; s += 0.06) {
      const ex = x0 + (x1 - x0) * s / L, ey = y0 + (y1 - y0) * s / L, hh = hash2(Math.floor(ex * 40), Math.floor(ey * 40), 11);
      const [sx, sy] = iso.p(ex, ey, h);
      tufts.push({ sx: Math.round(sx), sy: Math.round(sy), ex, ey, k: ex + ey + 0.05, h: 4 + Math.floor(hh * 6), c: hh < 0.4 ? C.gold2 : C.sand2, tip: hh < 0.5 ? C.gold3 : C.sand3 });
    }
  };
  edge(x, y, x + w, y); edge(x, y, x, y + d); edge(x, y + d, x + w, y + d); edge(x + w, y, x + w, y + d);
}

/** Rows of leafy crops (cabbage | carrot | pumpkin). */
export function cropRows(B, x0, y0, x1, y1, kind = 'cabbage') {
  const { iso, r } = B;
  for (let y = y0 + 0.3; y < y1; y += 0.7) for (let x = x0 + 0.3; x < x1; x += 0.6) {
    const key = x + y;
    B.add(key, () => {
      r.d = key;
      const [sx, sy] = iso.p(x, y, 0);
      r.hline(sx - 6, sx + 6, sy + 2, C.wood1);
      if (kind === 'cabbage') r.ellipse(sx, sy - 3, 5, 4, (a, b, dx, dy) => (dy < -0.3 ? C.grass5 : dx > 0.4 ? C.grass2 : (Math.abs(dx) < 0.15 ? C.grass4 : C.grass3)));
      else if (kind === 'carrot') { for (const k of [-2, 0, 2]) r.line(sx, sy, sx + k, sy - 7, C.grass4); r.rect(sx - 1, sy - 1, 3, 2, C.fire1); }
      else { r.ellipse(sx, sy - 3, 5, 3.5, (a, b, dx) => (dx < -0.3 ? C.fire2 : dx > 0.4 ? C.red3 : C.fire1)); r.pset(sx, sy - 7, C.grass3); r.line(sx + 3, sy - 3, sx + 8, sy - 1, C.grass3); }
    });
  }
}

/** Domed haystack. */
export function haystack(B, x, y, s = 1) {
  B.block(x - 0.6 * s, y - 0.6 * s, 1.2 * s, 1.2 * s);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = 22 * s, H = 30 * s;
    for (let j = 0; j < H; j++) {
      const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / H) ** 1.8)));
      for (let i = -hw; i <= hw; i++) {
        const n = hash2(i, j, 5);
        r.pset(sx + i, sy - j, n < 0.12 ? C.sand1 : i < -hw * 0.3 ? (n < 0.5 ? C.sand3 : C.gold3) : i > hw * 0.5 ? C.gold1 : C.gold2);
      }
    }
    for (let k = 0; k < 10; k++) { const a = hash2(k, 1, 6) * 6; r.line(sx + Math.cos(a) * rx * 0.6, sy - H * 0.4, sx + Math.cos(a) * rx * 0.9, sy - H * 0.2, C.sand3); }
  });
}

/** Square hay bale. */
export function hayBale(B, x, y, z = 0, s = 0.8) {
  B.block(x, y, s, s * 0.6, z);
  const key = x + y + s;
  const straw = (u, zz) => (frac((zz - z) / 4) < 0.15 ? C.sand1 : hash2(Math.floor(u * 20), Math.floor(zz), 3) < 0.3 ? C.gold3 : C.gold2);
  B.add(key, () => B.iso.box(x, y, z, s, s * 0.6, 12, { top: (wx, wy) => (hash2(Math.floor(wx * 20), Math.floor(wy * 20), 4) < 0.3 ? C.sand3 : C.gold3), left: straw, right: (u, zz) => darken(straw(u, zz), 0.8) }, key));
}

/** Scarecrow on a pole. Its head turns now and then... when nobody's looking. */
export function scarecrow(B, x, y, seed = 1, shirt = 'red2') {
  B.block(x - 0.15, y - 0.15, 0.3, 0.3);
  const { iso, r } = B;
  const key = x + y;
  const sc = C[shirt], sd = darken(C[shirt], 0.7);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    r.rect(sx - 1, sy - 50, 3, 50, C.wood2); r.pset(sx + 1, sy - 50, C.wood1);
    r.rect(sx - 16, sy - 42, 33, 2, C.wood2);
    // shirt + patched trousers
    for (let j = 0; j < 18; j++) { const hw = 6 + (j < 4 ? 0 : 1); for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - 44 + j, (i + j) % 7 === 0 ? sd : i < -3 ? darken(sc, 1.15, 1.1) : sc); }
    r.rect(sx - 2, sy - 38, 4, 4, C.blue3);                                            // a patch
    for (let i = -16; i <= -7; i++) r.rect(sx + i, sy - 44, 1, 5, i % 3 ? sc : sd);
    for (let i = 7; i <= 16; i++) r.rect(sx + i, sy - 44, 1, 5, i % 3 ? sc : sd);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) r.pset(sx + s * (17 + (k & 1)), sy - 44 + k * 2, C.sand3);   // straw hands
    r.rect(sx - 5, sy - 26, 4, 12, C.wood3); r.rect(sx + 2, sy - 26, 4, 12, C.wood3); r.rect(sx + 2, sy - 22, 4, 3, C.teal2);
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) r.pset(sx + s * 3 + k - 1, sy - 14, C.sand3);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const cyc = (t + seed * 3.1) % 11, turn = cyc > 9.5 ? (cyc < 10.2 ? 2 : 1) : 0;
    const hx = sx + (turn === 2 ? 2 : 0), hy = sy - 52;
    rr.ellipse(hx, hy, 7, 7, (a, b, dx, dy) => (dx < -0.4 ? C.sand3 : dx > 0.5 ? C.sand1 : C.sand2));            // sack head
    rr.pset(hx - 3 + turn, hy - 1, C.ink); rr.pset(hx + 2 + turn, hy - 1, C.ink);
    for (let k = -3; k <= 3; k++) rr.pset(hx + k + turn, hy + 3 + (k & 1), C.wood1);                                 // stitched grin
    rr.rect(hx - 9, hy - 6, 19, 2, C.wood2); rr.rect(hx - 5, hy - 12, 11, 6, C.wood2); rr.hline(hx - 5, hx + 5, hy - 8, C.red2);   // hat
    const flap = Math.round(Math.sin(t * 3 + seed) * 1.2);                                                              // sleeves flap
    rr.pset(sx - 17, sy - 40 + flap, C.sand3); rr.pset(sx + 17, sy - 40 - flap, C.sand3);
  });
}

/** Round windmill tower with a cap and four turning sails facing +y. */
export function windmill(B, x, y, R = 1.2, H = 100) {
  B.block(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7);
  const { iso, r } = B;
  const key = x + y;
  const rx0 = R * 34, ry0 = R * 17;
  B.add(key, () => {
    const [cx, cy] = iso.p(x, y, 0);
    for (let i = -rx0; i <= rx0; i++) {
      const f = i / rx0, base = cy + Math.sqrt(Math.max(0, 1 - f * f)) * ry0;
      r.d = key + Math.sqrt(Math.max(0, 1 - f * f)) * R;
      for (let j = 0; j < H * S; j++) {
        const taper = 1 - (j / (H * S)) * 0.28;
        if (Math.abs(i) > rx0 * taper) continue;
        const ff = i / (rx0 * taper);
        const row = Math.floor(j / 6), brick = frac((ff * 9 + (row & 1) * 0.5));
        let c = frac(j / 6) < 0.15 || brick < 0.08 ? C.stone3 : ff < -0.45 ? C.cream : ff < 0.2 ? C.stone6 : ff < 0.6 ? C.stone5 : C.stone4;
        if (j < 10) c = frac(j / 5) < 0.2 ? C.stone1 : ff < 0 ? C.stone4 : C.stone3;
        r.pset(cx + Math.round(i * (1 - (j / (H * S)) * 0.0)), base - j, c);
      }
    }
    r.d = key + R;
    // door + windows on the front
    const [dx, dy] = iso.p(x + R * 0.7, y + R * 0.7, 0);
    for (let j = 0; j < 28; j++) for (let i = -7; i <= 7; i++) { if (j > 22 && Math.hypot(i, j - 22) > 7) continue; r.pset(dx + i, dy - j, Math.abs(i) > 5 || (j > 22 && Math.hypot(i, j - 22) > 5.5) ? C.wood1 : (i + 7) % 4 === 0 ? C.wood2 : C.wood3); }
    r.em = 1;
    for (const [ox, oz] of [[-6, 44], [6, 76]]) { const [wx, wy] = iso.p(x + R * 0.7, y + R * 0.7, oz); r.rect(wx + ox - 3, wy - 5, 7, 9, C.fire2); r.rect(wx + ox, wy - 5, 1, 9, C.wood1); }
    r.em = 0;
    // conical cap
    const [tx, ty] = iso.p(x, y, H);
    const crx = rx0 * 0.86, CH = 44;
    r.ellipse(tx, ty + 1, crx + 3, ry0 * 0.55, (a, b, ddx, ddy) => (ddy > -0.1 ? (ddy > 0.6 ? C.wood0 : C.wood1) : null));     // brim
    for (let j = 0; j < CH; j++) {
      const hw = Math.round((crx + 2) * Math.pow(1 - j / CH, 0.85));
      for (let i = -hw; i <= hw; i++) {
        const f = i / Math.max(1, hw), sh = frac((Math.asin(Math.max(-1, Math.min(1, f))) + 2) * 2.2);
        let c = f < -0.35 ? C.wood5 : f < 0.15 ? C.wood4 : f < 0.6 ? C.wood3 : C.wood2;
        if (sh < 0.12 || frac(j / 6) < 0.12) c = darken(c, 0.7);
        r.pset(tx + i, ty - j, c);
      }
    }
    r.rect(tx - 1, ty - CH - 6, 2, 7, C.wood1); r.rect(tx - 2, ty - CH - 7, 4, 2, C.gold2);                               // finial
  });
  // sails (in the x-z plane, on the +y side of the cap)
  const [hx, hy] = iso.p(x, y + R + 0.35, H - 6);
  B.anim(key + R + 0.5, (rr, t) => {
    rr.d = key + R + 0.5;
    const th = t * 0.6;
    const P = (ang, L, off) => {          // a point L units out along the blade at angle ang, offset sideways
      const u = Math.cos(ang) * L - Math.sin(ang) * off, v = Math.sin(ang) * L + Math.cos(ang) * off;
      return [hx + u * 24, hy + u * 12 - v * 24];
    };
    const LEN = 3.7, WID = 0.62;
    for (let k = 0; k < 4; k++) {
      const a = th + k * Math.PI / 2;
      rr.poly([P(a, 0.7, 0.04), P(a, LEN, 0.04), P(a, LEN, WID), P(a, 0.8, WID)], (sx, sy) => ((sx * 7 + sy * 3) % 11 === 0 ? C.sand3 : C.cream));
      for (let L = 0.7; L <= LEN + 0.01; L += 0.43) { const [px, py] = P(a, L, 0), [qx, qy] = P(a, L, WID); rr.line(px, py, qx, qy, C.wood2); }
      for (const o of [WID * 0.5, WID]) { const [ox, oy] = P(a, 0.7, o), [ex, ey] = P(a, LEN, o); rr.line(ox, oy, ex, ey, C.wood2); }
      const [ax, ay] = P(a, 0, 0), [bx, by] = P(a, LEN + 0.15, 0); rr.line(ax, ay, bx, by, C.wood1); rr.line(ax + 1, ay, bx + 1, by, C.wood1);
    }
    rr.ellipse(hx, hy, 5, 5, (a, b, dx, dy) => (dx + dy < -0.5 ? C.wood3 : C.wood1)); rr.pset(hx, hy, C.stone4);
  });
  B.light(x + R * 0.7 + 0.6, y + R * 0.7 + 0.6, 18, 60, [1.0, 0.68, 0.34], 0.08);
}

/** Red barn with big X-braced doors and a hayloft. */
export function barn(B, x, y, w = 4, d = 5, h = 46) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const boards = dim => (u, z) => {
    if (z < 4) return C.stone2;
    const f = frac(u * 4);
    const c = f < 0.1 ? C.red0 : hash2(Math.floor(u * 4), 1, 4) < 0.4 ? C.red2 : C.red3;
    return dim === 1 ? c : darken(c, dim);
  };
  B.add(key, () => iso.box(x, y, 0, w, d, h, { left: boards(1), right: boards(0.78) }, key));
  B.add(key + 0.001, () => {
    r.d = key;
    const Y = y + d + 0.01, um = x + w / 2;
    const q = (u0, u1, z0, z1, c) => iso.wallQuad('y', Y, u0, u1, z0, z1, c);
    q(um - 1.1, um + 1.1, 0, 32, C.cream); q(um - 1.0, um + 1.0, 0, 31, C.red1);
    for (const s of [-1, 1]) {
      q(um + (s < 0 ? -1.0 : 0), um + (s < 0 ? 0 : 1.0), 0, 31, (sx, sy) => null);
    }
    // X braces drawn as lines across each door leaf
    for (const [u0, u1] of [[um - 1.0, um], [um, um + 1.0]]) {
      const a = iso.p(u0, Y, 1), b = iso.p(u1, Y, 30), c2 = iso.p(u0, Y, 30), d2 = iso.p(u1, Y, 1);
      r.line(a[0], a[1], b[0], b[1], C.cream); r.line(c2[0], c2[1], d2[0], d2[1], C.cream);
      r.line(a[0], a[1] - 1, b[0], b[1] - 1, C.cream); r.line(c2[0], c2[1] + 1, d2[0], d2[1] + 1, C.cream);
    }
    q(um - 0.03, um + 0.03, 0, 31, C.cream);
    q(um - 0.5, um + 0.5, 36, 46, C.cream); q(um - 0.42, um + 0.42, 37, 45, C.wood1);                                   // hayloft
    for (let k = 0; k < 6; k++) { const [sx, sy] = iso.p(um - 0.35 + k * 0.14, Y, 37); r.line(sx, sy, sx + (k & 1 ? 1 : -1), sy + 3, C.gold3); }
  });
  gableRoof(B, x, y, w, d, h, 26, 'y', ['stone3', 'stone2', 'stone4', 'stone1'], key + 1, 0.35);
}

/** Standing stones forming a gateway: two uprights and a lintel. */
export function trilithon(B, x, y, gap = 1.6, h = 56) {
  const { iso, r } = B;
  for (const ox of [0, gap + 0.6]) B.block(x + ox, y, 0.6, 0.5);
  const key = x + gap / 2 + y + 0.6;
  const stone = (u, z) => (hash2(Math.floor(u * 8), Math.floor(z / 4), 3) < 0.15 ? C.stone2 : z < 8 && hash2(Math.floor(u * 20), Math.floor(z), 4) < 0.5 ? C.moss : C.stone3);
  B.add(key, () => {
    for (const ox of [0, gap + 0.6]) iso.box(x + ox, y, 0, 0.6, 0.5, h, { top: C.stone4, left: stone, right: (u, z) => darken(stone(u, z), 0.75) }, key, { edge: C.stone5 });
    iso.box(x - 0.15, y - 0.05, h, gap + 1.5, 0.6, 12, { top: (wx, wy) => (hash2(Math.floor(wx * 6), Math.floor(wy * 6), 2) < 0.3 ? C.moss : C.stone4), left: stone, right: (u, z) => darken(stone(u, z), 0.75) }, key + 0.5, { edge: C.stone5 });
  });
}

/** Campfire: a ring of stones, logs, dancing flames. */
export function campfire(B, x, y) {
  B.block(x - 0.45, y - 0.45, 0.9, 0.9);
  const { iso, r } = B;
  const key = x + y;
  B.add(key - 0.5, () => {
    r.d = key - 0.5;
    const [sx, sy] = iso.p(x, y, 0);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const px = sx + Math.cos(a) * 15, py = sy + Math.sin(a) * 7.5; r.ellipse(px, py - 1, 3.5, 2.5, (q, w2, dx, dy) => (dy < -0.2 ? C.stone4 : C.stone2)); }
    r.ellipse(sx, sy, 11, 5, C.ink);
    r.line(sx - 9, sy + 2, sx + 7, sy - 3, C.wood2); r.line(sx - 8, sy - 3, sx + 9, sy + 2, C.wood3); r.line(sx - 8, sy - 2, sx + 9, sy + 3, C.wood1);
  });
  B.anim(key, (rr, t) => {
    const [sx, sy] = iso.p(x, y, 0);
    rr.em = 1;
    for (let i = -7; i <= 7; i++) {
      const hgt = Math.max(1, Math.round(15 - Math.abs(i) * 1.6 + Math.sin(t * 13 + i * 1.7) * 3 + Math.sin(t * 6.2 + i) * 2));
      for (let j = 0; j < hgt; j++) { const f = j / hgt; rr.pset(sx + i, sy - 1 - j, f < 0.3 ? C.fire4 : f < 0.6 ? C.fire3 : f < 0.85 ? C.fire2 : C.fire1); }
    }
    rr.em = 0;
  });
  B.light(x, y, 14, 200, [1.5, 0.85, 0.4], 0.3);
}

/** Simple A-frame canvas tent opening toward +y. */
export function tent(B, x, y, w = 1.6, d = 2.0, h = 26, cols = ['sand2', 'sand3', 'sand1']) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const [c0, c1, c2] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const mx = x + w / 2;
    const A = (a, b, c) => iso.p(a, b, c);
    r.poly([A(x, y, 0), A(mx, y, h), A(mx, y + d, h), A(x, y + d, 0)], (sx, sy) => (sx % 6 === 0 ? c2 : c1));
    r.poly([A(x + w, y, 0), A(mx, y, h), A(mx, y + d, h), A(x + w, y + d, 0)], (sx, sy) => (sx % 6 === 0 ? darken(c2, 0.8) : c2));
    r.poly([A(x, y + d, 0), A(mx, y + d, h), A(x + w, y + d, 0)], c0);
    r.poly([A(mx - 0.25, y + d + 0.01, 0), A(mx, y + d + 0.01, h * 0.75), A(mx + 0.25, y + d + 0.01, 0)], C.ink);
    r.line(...A(mx, y - 0.2, h + 3), ...A(mx, y + d + 0.2, h + 3), C.wood2);
  });
}

/** Round striped pavilion with a pointed roof and a pennant (the fortune-teller's tent). */
export function pavilion(B, x, y, R = 1.5, h = 34, cols = ['purp2', 'gold2'], glow = [1.0, 0.5, 1.1]) {
  B.block(x - R * 0.85, y - R * 0.85, R * 1.7, R * 1.7);
  const { iso, r } = B;
  const key = x + y;
  const [a, b] = cols.map(k => C[k]);
  B.add(key, () => {
    const [cx, cy] = iso.p(x, y, 0);
    const rx = R * 34, ry = R * 17, H = h * S;
    r.d = key + R;
    for (let i = -rx; i <= rx; i++) {
      const f = i / rx, base = cy + Math.sqrt(Math.max(0, 1 - f * f)) * ry;
      const stripe = Math.floor((Math.asin(Math.max(-1, Math.min(1, f))) + 2) * 4) & 1;
      for (let j = 0; j < H; j++) r.pset(cx + i, base - j, (stripe ? a : b) === a ? (f > 0.5 ? darken(a, 0.75) : a) : (f > 0.5 ? darken(b, 0.75) : b));
    }
    // doorway glowing from within
    r.em = 1;
    for (let j = 0; j < H * 0.8; j++) { const hw = Math.round(7 * (1 - j / (H * 0.8)) + 2); for (let i = -hw; i <= hw; i++) r.pset(cx + i, cy + ry - j, j < 3 ? C.purp4 : (i + j) & 1 ? C.purp3 : C.pink2); }
    r.em = 0;
    // conical roof
    const [tx, ty] = iso.p(x, y, h);
    for (let j = 0; j < 40; j++) {
      const hw = Math.round((rx + 4) * (1 - j / 40));
      for (let i = -hw; i <= hw; i++) {
        const st = Math.floor((i / Math.max(1, hw) + 1) * 3) & 1;
        r.pset(tx + i, ty - j + (j === 0 ? 0 : 0), st ? (i > hw * 0.4 ? darken(a, 0.75) : a) : (i > hw * 0.4 ? darken(b, 0.75) : b));
      }
    }
    r.ellipse(tx, ty, rx + 5, ry * 0.6, (q, w2, ddx, ddy) => (ddy > 0.1 ? (Math.floor(q / 4) & 1 ? b : a) : null));
    r.rect(tx, ty - 50, 1, 12, C.wood2);
    for (let k = 0; k < 6; k++) r.rect(tx + 1, ty - 50 + k, 7 - k, 1, C.red3);
    for (let k = 0; k < 6; k++) { const px = tx - rx + k * rx * 0.4, py = ty + ry * 0.5 + 2; r.pset(px, py, C.gold3); r.pset(px, py + 1, C.gold2); }
  });
  B.light(x + R * 0.8, y + R * 0.8, 14, 90, glow, 0.2);
}

/** Painted travellers' caravan (vardo) on big wheels, door facing +x, with a lantern and chimney. */
export function caravan(B, x, y, cols = ['red2', 'gold2', 'teal2']) {
  const w = 1.4, d = 2.6;
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const [body, trim, roof] = cols.map(k => C[k]);
  const panel = dim => (u, z) => {
    if (z < 16) return null;
    if (z < 18 || z > 46) return trim;
    if (frac(u * 2.2) < 0.08) return trim;
    if (z > 26 && z < 38 && frac(u * 2.2) > 0.3 && frac(u * 2.2) < 0.7) return hash2(Math.floor(u * 2.2), 1, 3) < 0.6 ? C.fire2 : C.wood1;   // little windows
    return dim === 1 ? body : darken(body, dim);
  };
  B.add(key, () => {
    iso.box(x + 0.1, y + 0.2, 10, w - 0.2, d - 0.4, 6, { top: C.wood2, left: C.wood1, right: C.wood0 }, key);
    iso.box(x, y, 16, w, d, 32, { left: panel(1), right: (u, z) => { const c = panel(0.8)(u, z); return (u > y + 1.0 && u < y + 1.6 && z < 44) ? (u > y + 1.05 && u < y + 1.55 && z > 18 ? C.wood3 : trim) : c; } }, key);
    r.d = key;
    // curved roof
    for (let k = 0; k <= 16; k++) {
      const f = k / 16, z = 48 + Math.sin(f * Math.PI) * 12, yy = y - 0.15 + f * 0;
      const [ax, ay] = iso.p(x - 0.1 + f * (w + 0.2), y - 0.15, z), [bx, by] = iso.p(x - 0.1 + f * (w + 0.2), y + d + 0.15, z);
      r.line(ax, ay, bx, by, f < 0.5 ? roof : darken(roof, 0.75)); r.line(ax, ay + 1, bx, by + 1, f < 0.5 ? roof : darken(roof, 0.75));
    }
    const [e0x, e0y] = iso.p(x - 0.1, y + d + 0.15, 48), [e1x, e1y] = iso.p(x + w + 0.1, y + d + 0.15, 48);
    for (let k = 0; k <= 20; k++) { const f = k / 20; const px = e0x + (e1x - e0x) * f, py = e0y + (e1y - e0y) * f - Math.sin(f * Math.PI) * 18; r.pset(px, py, trim); r.pset(px, py + 1, trim); }
    iso.box(x + 0.3, y + 0.5, 56, 0.2, 0.2, 14, { top: C.stone1, left: C.stone2, right: C.stone1 }, key);       // chimney
    // big spoked wheels
    for (const [wx, wy] of [[x + w, y + 0.5], [x + w, y + d - 0.5]]) {
      const [cx, cy] = iso.p(wx + 0.02, wy, 10);
      r.ellipse(cx, cy, 6, 10, (a, b, dx, dy) => (dx * dx + dy * dy > 0.65 ? C.wood1 : (Math.abs(dx) < 0.15 || Math.abs(dy) < 0.12 || Math.abs(dx - dy) < 0.15) ? trim : null));
    }
    const [lx, ly] = iso.p(x + w + 0.05, y + 1.85, 44);
    r.em = 1; r.rect(lx - 2, ly - 6, 5, 6, C.fire3); r.pset(lx, ly - 4, C.white); r.em = 0; r.rect(lx - 2, ly - 7, 5, 1, C.stone1);
    for (let k = 0; k < 3; k++) { const [sx, sy] = iso.p(x + w + 0.25, y + 1.1 + k * 0.18, 16 - k * 5); r.rect(sx - 4, sy, 9, 1, C.wood3); }   // little steps
  });
  B.light(x + w + 0.5, y + 1.85, 40, 90, [1.1, 0.72, 0.38], 0.12);
}
