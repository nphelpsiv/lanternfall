// Lanternfall - desert prop kit (the Sunscar Expanse): rippled sand, dunes, date palms, mud-brick
// houses with domes, silk market canopies, rugs, spice heaps, clay pots, camels that chew and swish,
// half-buried colossus heads, columns and obelisks, carved sandstone walls, scarabs and a sarcophagus.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken, rugTex } from './props.js';

/** Wind-rippled desert sand. */
export function desertSand(seed = 1) {
  return (wx, wy) => {
    const n = fbm(wx * 0.35, wy * 0.35, seed);
    const rip = frac(wx * 1.1 + wy * 2.3 + fbm(wx * 0.5, wy * 0.5, seed + 2) * 2.2);
    const h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), seed + 3);
    if (h < 0.006) return C.stone3;                                                             // pebbles
    if (rip < 0.07) return n > 0.5 ? C.wood4 : C.sand1;
    if (rip < 0.13) return C.sand2;
    return n > 0.6 ? (h < 0.3 ? C.sand2 : C.gold2) : n > 0.38 ? (h < 0.5 ? C.wood5 : C.gold2) : C.wood5;
  };
}

/** A dune: an elongated mound with a sharp lit crest and a shadowed lee side (splatted from samples). */
export function dune(B, x, y, rx, ry, h, seed = 1, block = true) {
  if (block) B.block(x - rx * 0.7, y - ry * 0.7, rx * 1.4, ry * 1.4);
  const { iso, r } = B;
  const key = x + y - Math.min(rx, ry) * 0.3;
  B.add(key, () => {
    r.d = key;
    const st = 0.5 / Math.max(rx, ry) / 24 * 1.6;
    for (let s = -2; s <= 2; s += st) for (let gx = -1; gx <= 1; gx += st) {
      const gy = s - gx; if (gy < -1 || gy > 1) continue;
      const q = gx * gx + gy * gy; if (q > 1) continue;
      const crest = 1 - Math.abs(gx * 0.8 - gy * 0.6) * 0.9;                                 // a ridge running across
      const z = h * Math.pow(1 - q, 0.9) * (0.55 + 0.45 * crest);
      const wx = x + gx * rx, wy = y + gy * ry;
      const [sx, sy] = iso.p(wx, wy, z);
      const lee = gx * 0.8 - gy * 0.6;                                                         // which side of the crest
      const rip = frac(wx * 1.3 + wy * 2.1 + vnoise(wx * 0.6, wy * 0.6, seed) * 1.5);
      const dith = hash2(Math.round(sx), Math.round(sy), seed) < 0.5;
      let c = lee < -0.25 ? C.gold2 : lee < -0.05 ? (dith ? C.gold2 : C.wood5) : lee < 0.2 ? (dith ? C.wood5 : C.sand1) : (dith ? C.sand1 : C.wood4);
      if (Math.abs(lee) < 0.03 && q < 0.8) c = C.sand2;                                      // the crest
      else if (rip < 0.08) c = darken(c, 0.88);
      if (q > 0.9) c = lee < 0 ? C.wood5 : C.sand1;
      r.pset(sx, sy, c); r.pset(sx, sy + 1, c);
    }
  });
}

/** Date palm with a ringed, curving trunk and drooping fronds (they stir in the breeze). */
export function palm(B, x, y, h = 80, seed = 1, lean = 0.25) {
  B.block(x - 0.2, y - 0.2, 0.4, 0.4);
  const { iso, r } = B;
  const key = x + y + 0.2;
  const H = h * S;
  const top = () => { const [sx, sy] = iso.p(x, y, 0); return [sx + lean * H * 0.35 * (seed % 2 ? 1 : -1), sy - H]; };
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const dir = seed % 2 ? 1 : -1;
    for (let j = 0; j < H; j++) {
      const f = j / H, cx = sx + dir * lean * H * 0.35 * f * f, w = Math.round(4 - f * 1.5);
      const ring = frac(j / 5) < 0.3;
      for (let i = -w; i <= w; i++) r.pset(Math.round(cx + i), sy - j, ring ? (i < 0 ? C.wood3 : C.wood1) : i < -w * 0.3 ? C.wood5 : i > w * 0.4 ? C.wood2 : C.wood4);
    }
    const [tx, ty] = top();
    for (const [dx, dy] of [[-3, 3], [2, 4], [0, 6], [-1, 2]]) r.ellipse(tx + dx, ty + dy, 2.5, 2.5, (a, b, ex, ey) => (ex < -0.3 ? C.wood4 : C.wood2));   // dates
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const [tx, ty] = top();
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + seed, sway = Math.sin(t * 1.3 + k + seed) * 0.06;
      const L = 30 + hash2(k, 1, seed) * 12, back = Math.sin(a) < 0;
      let px = tx, py = ty;
      const dx = Math.cos(a + sway), dy0 = Math.sin(a) * 0.45;
      for (let s = 0; s < L; s++) {
        const f = s / L;
        px = tx + dx * s; py = ty + dy0 * s - 8 * Math.sin(f * Math.PI * 0.6) + f * f * 22;
        const c = back ? C.grass2 : (f < 0.5 ? C.grass4 : C.grass3);
        rr.pset(Math.round(px), Math.round(py), c); rr.pset(Math.round(px), Math.round(py) + 1, darken(c, 0.8));
        if (s % 2 === 0 && s > 3) { const lf = Math.round(5 * (1 - f) + 1); for (let q = 1; q <= lf; q++) { rr.pset(Math.round(px - dy0 * q * 0.5), Math.round(py + q), back ? C.grass1 : C.grass3); rr.pset(Math.round(px + dy0 * q * 0.3), Math.round(py + q * 0.8 - 1), back ? C.grass2 : C.grass5); } }
      }
    }
  });
}

/** Mud-brick house: rounded edges, flat roof with a parapet, optional dome, arched door, small windows. */
export function adobe(B, x, y, w, d, h = 44, opts = {}) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = opts.key ?? (x + w / 2 + y + d / 2);
  const [c0, c1, c2] = (opts.cols || ['sand2', 'wood5', 'sand1']).map(k => C[k]);
  const wallF = dim => (u, z) => {
    const n = vnoise(u * 3, z / 9, 5), crack = hash2(Math.floor(u * 7), Math.floor(z / 5), 9) < 0.03;
    let c = n > 0.7 ? c0 : n > 0.3 ? c1 : c2;
    if (crack) c = darken(c, 0.75);
    if (z < 5) c = darken(c, 0.82);
    return dim === 1 ? c : darken(c, dim);
  };
  B.add(key, () => {
    iso.box(x, y, 0, w, d, h, { top: (wx, wy) => (hash2(Math.floor(wx * 8), Math.floor(wy * 8), 3) < 0.2 ? c1 : c0), left: wallF(1), right: wallF(0.8) }, key, { edge: C.cream });
    // parapet
    for (const [bx, by, bw, bd] of [[x, y + d - 0.15, w, 0.15], [x + w - 0.15, y, 0.15, d], [x, y, w, 0.15], [x, y, 0.15, d]]) iso.box(bx, by, h, bw, bd, 5, { top: C.cream, left: wallF(1), right: wallF(0.8) }, key);
    r.d = key;
    const q = (face, u0, u1, z0, z1, c) => (face === 'left' ? iso.wallQuad('y', y + d + 0.01, u0, u1, z0, z1, c) : iso.wallQuad('x', x + w + 0.01, u0, u1, z0, z1, c));
    if (opts.door) {
      const dr = opts.door, um = (dr.u0 + dr.u1) / 2, hw = (dr.u1 - dr.u0) / 2;
      q(dr.face, dr.u0 - 0.12, dr.u1 + 0.12, 0, 34, (sx, sy) => null);
      for (let zz = 0; zz < 34; zz += 0.7) {
        const top = zz < 24 ? hw : hw * Math.sqrt(Math.max(0, 1 - ((zz - 24) / 10) ** 2));
        if (top <= 0) continue;
        q(dr.face, um - top, um + top, zz, zz + 0.8, opts.doorLit ? C.fire2 : (zz > 30 ? C.wood1 : C.ink));
      }
      if (opts.doorLit) { const [lx, ly] = dr.face === 'left' ? [um, y + d + 0.8] : [x + w + 0.8, um]; B.light(lx, ly, 14, 70, [1.0, 0.65, 0.3], 0.1); }
    }
    for (const wd of opts.windows || []) {
      r.em = wd.lit ? 1 : 0;
      q(wd.face, wd.u0, wd.u1, wd.z0, wd.z1, wd.lit ? C.fire2 : C.ink);
      r.em = 0;
      q(wd.face, wd.u0 - 0.06, wd.u1 + 0.06, wd.z0 - 2, wd.z0, C.cream);
    }
    // wooden beam ends poking out (vigas)
    for (let u = x + 0.4; u < x + w - 0.2; u += 0.7) q('left', u, u + 0.12, h - 8, h - 5, C.wood2);
  });
  if (opts.dome) {
    const [dx, dy, R] = opts.dome, [dc0, dc1, dc2] = (opts.domeCols || ['white', 'ghost3', 'ghost2']).map(k => C[k]);
    B.add(key + 0.5, () => {
      r.d = key + 0.5;
      const [sx, sy] = iso.p(dx, dy, h + 5);
      const rx = R * 34, ry = rx;
      r.ellipse(sx, sy, rx + 2, (rx + 2) * 0.5, C.cream);
      for (let j = 0; j < ry; j++) {
        const hw = Math.round(rx * Math.sqrt(1 - (j / ry) ** 2));
        for (let i = -hw; i <= hw; i++) { const f = i / Math.max(1, hw); r.pset(sx + i, sy - j, f < -0.35 ? dc0 : f < 0.35 ? dc1 : dc2); }
      }
      r.rect(sx - 1, sy - ry - 6, 2, 6, C.gold2); r.pset(sx, sy - ry - 8, C.gold3);
    });
  }
}

/** Silk market canopy on four poles with a sagging striped roof and scalloped valance. */
export function silkCanopy(B, x, y, w = 2.2, d = 1.6, h = 40, cols = ['red3', 'gold2']) {
  const { iso, r } = B;
  const key = x + w + y + d;
  const [a, b] = cols.map(k => C[k]);
  for (const [px, py] of [[x, y], [x + w, y], [x, y + d], [x + w, y + d]]) {
    B.block(px - 0.05, py - 0.05, 0.1, 0.1);
    const k2 = px + py;
    B.add(k2, () => iso.box(px - 0.05, py - 0.05, 0, 0.1, 0.1, h, { top: C.wood3, left: C.wood3, right: C.wood1 }, k2));
  }
  B.add(key, () => {
    r.d = key;
    const P = (u, v) => { const sag = Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 6; return iso.p(x + u * w, y + v * d, h - sag); };
    const N = 18;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const u0 = i / N, v0 = j / N, u1 = (i + 1) / N, v1 = (j + 1) / N;
      const stripe = Math.floor(u0 * 6) & 1;
      const shade = 1 - (v0 - u0) * 0.08;
      const c = stripe ? a : b;
      r.poly([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], shade < 1 ? darken(c, Math.max(0.8, shade)) : c);
    }
    // valance along the two front edges
    for (let s = 0; s <= 1.0001; s += 1 / 40) {
      for (const [px, py] of [iso.p(x + s * w, y + d, h), iso.p(x + w, y + s * d, h)]) {
        const sc = Math.round(Math.abs(Math.sin(s * Math.PI * 8)) * 4) + 2;
        for (let j = 0; j < sc; j++) r.pset(px, py + j, (Math.floor(s * 8) & 1) ? a : b);
      }
    }
    for (let s = 0.0625; s < 1; s += 0.125) { const [px, py] = iso.p(x + s * w, y + d, h); r.pset(px, py + 7, C.gold3); }   // tassels
  });
}

/** A rug laid on the sand. */
export function sandRug(B, x0, y0, x1, y1, cols = ['red2', 'gold2', 'red3', 'blue2']) {
  const tex = rugTex(x0, y0, x1, y1, cols);
  B.add(-2.9e5, () => B.iso.box(x0, y0, 0, x1 - x0, y1 - y0, 0.6, { top: tex, left: C[cols[0]], right: darken(C[cols[0]], 0.7) }, -2.9e5));
}

/** Open sacks heaped with coloured spices. */
export function spiceSacks(B, x, y, cols = ['red4', 'gold2', 'fire1', 'grass4']) {
  const { iso, r } = B;
  B.block(x - 0.2, y - 0.2, 1.2, 0.9);
  const key = x + y + 0.6;
  B.add(key, () => {
    r.d = key;
    cols.forEach((col, i) => {
      const [sx, sy] = iso.p(x + (i % 2) * 0.55, y + Math.floor(i / 2) * 0.5, 0);
      for (let j = 0; j < 10; j++) { const hw = 6 + (j > 6 ? 1 : 0); for (let k = -hw; k <= hw; k++) r.pset(sx + k, sy - j, k < -2 ? C.sand3 : k > 3 ? C.sand1 : C.sand2); }
      r.hline(sx - 7, sx + 7, sy - 10, C.sand3);
      for (let j = 0; j < 6; j++) { const hw = Math.round(6 * (1 - j / 6)); for (let k = -hw; k <= hw; k++) r.pset(sx + k, sy - 10 - j, k < 0 ? darken(C[col], 1.15, 1.1) : C[col]); }
    });
  });
}

/** A group of clay pots and amphorae. */
export function claypots(B, x, y, n = 3, seed = 1) {
  const { iso, r } = B;
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    for (let i = 0; i < n; i++) {
      const [sx, sy] = iso.p(x + (hash2(i, 1, seed) - 0.5) * 0.6, y + (hash2(i, 2, seed) - 0.5) * 0.6, 0);
      const H = 12 + hash2(i, 3, seed) * 8, R = 4 + hash2(i, 4, seed) * 2.5;
      for (let j = 0; j < H; j++) {
        const f = j / H, hw = Math.round(R * (f < 0.7 ? Math.sin((f / 0.7) * Math.PI * 0.85 + 0.3) : 0.45));
        for (let k = -hw; k <= hw; k++) r.pset(sx + k, sy - j, k < -hw * 0.3 ? C.fire1 : k > hw * 0.4 ? C.rust : C.red4);
      }
      r.hline(sx - Math.round(R * 0.6), sx + Math.round(R * 0.6), sy - H, C.rust);
      r.hline(sx - Math.round(R * 0.8), sx + Math.round(R * 0.8), Math.round(sy - H * 0.45), C.cream);
    }
  });
}

/** A camel standing or resting, chewing, blinking and swishing its tail. facing: 1 = screen-right, -1 = left. */
export function camel(B, x, y, facing = 1, seed = 1, sitting = false, saddle = 'red3') {
  B.block(x - 0.7, y - 0.5, 1.4, 1.0);
  const { iso } = B;
  const key = x + y + 0.3;
  const body = C.wood3, shade = C.wood2, dark = C.wood1, light = C.wood4;
  B.anim(key, (rr, t) => {
    rr.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const f = facing, legH = sitting ? 0 : 30, by = sy - legH - 11;
    const X = dx => Math.round(sx + f * dx);
    // shadow
    rr.ellipse(sx, sy, 22, 5, (a, b, dx, dy) => null);
    // legs (knobbly knees, padded feet)
    if (!sitting) for (const [lx, ph, far] of [[-13, 0, 1], [-9, 1, 0], [11, 2, 1], [15, 3, 0]]) {
      const k = Math.round(Math.sin(t * 0.5 + ph) * 0.4);
      for (let j = 0; j < legH; j++) {
        const w = j > legH * 0.45 && j < legH * 0.55 ? 3 : 2;
        for (let i = 0; i < w; i++) rr.pset(X(lx) + i + k, sy - j, far ? dark : (i ? shade : body));
      }
      rr.rect(X(lx) - 1 + k, sy - 1, 4, 2, C.wood1);
    } else {
      rr.ellipse(sx, sy - 4, 22, 5, (a, b, dx, dy) => (dy > 0 ? dark : shade));
      for (const lx of [-12, 10]) rr.rect(X(lx) - 3, sy - 3, 8, 3, shade);
    }
    // body + hump
    rr.ellipse(sx, by, 21, 11, (a, b, dx, dy) => (dy < -0.45 && dx * f < 0.3 ? light : dy > 0.45 ? shade : body));
    rr.ellipse(X(-1), by - 12, 10, 9, (a, b, dx, dy) => (dy > 0.5 ? null : dy < -0.35 && dx * f < 0.3 ? light : body));
    // saddle blanket + bags
    for (let i = -9; i <= 9; i++) for (let j = 0; j < 6; j++) rr.pset(X(i - 1), by - 17 + j + Math.round(Math.abs(i) * 0.25), (i + j) % 5 === 0 ? C.gold3 : C[saddle]);
    for (const sd of [-12, 9]) { rr.rect(X(sd), by - 8, 5, 8, C.wood2); rr.pset(X(sd) + 2, by - 6, C.gold2); }
    // neck sweeping up to the head
    const chew = Math.round(Math.sin(t * 4 + seed) * 1), nod = Math.round(Math.sin(t * 0.8 + seed) * 1.5);
    for (let s = 0; s < 22; s++) {
      const px = X(18 + s * 0.55 + (s < 8 ? -s * 0.15 : 0)), py = by - 2 - Math.round(s * 0.95) + (s < 8 ? Math.round(s * 0.5) : 4);
      rr.rect(px - 2, py, 5, 3, s < 10 ? body : (s & 1 ? body : light));
    }
    const hx = X(32), hy = by - 22 + nod;
    rr.ellipse(hx, hy, 6, 4, (a, b, dx, dy) => (dy > 0.4 ? shade : dy < -0.4 ? light : body));
    rr.rect(f > 0 ? hx + 3 : hx - 8, hy - 1 + chew, 6, 4, body);
    rr.pset(X(32 + 8), hy + 2 + chew, C.wood1);
    const blink = (t + seed) % 4 < 0.12;
    rr.pset(X(32 + 1), hy - 2, blink ? body : C.ink); rr.pset(X(32 + 2), hy - 3, blink ? body : C.wood1);
    rr.pset(X(32 - 3), hy - 5, shade); rr.pset(X(32 - 3), hy - 6, shade);
    rr.rect(X(26), hy + 4, 1, 6, C[saddle]);                                                          // a tassel on the bridle
    // tail
    const sw = Math.round(Math.sin(t * 2.2 + seed) * 2);
    for (let s = 0; s < 11; s++) rr.pset(X(-21 - Math.round(s * 0.2)) + (s > 5 ? sw : 0), by - 3 + s, s > 7 ? C.wood2 : shade);
  });
}

/** Colossal stone face of a queen, half-swallowed by the sand, facing the camera. Sculpted by a relief
 *  height-map lit from the upper left; striped headdress, closed eyes, a faint smile; sand heaped at the chin. */
export function colossusHead(B, x, y, s = 1, sink = 0.35, seed = 1) {
  B.block(x - 1.3 * s, y - 1.3 * s, 2.6 * s, 2.6 * s);
  const { iso, r } = B;
  const key = x + y + 0.6 * s;
  const STONE = ['wood2', 'wood3', 'wood4', 'sand1', 'wood5', 'sand2', 'sand3'].map(k => C[k]);
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const g = (a, b, cx, cy, rx, ry) => Math.exp(-(((a - cx) / rx) ** 2 + ((b - cy) / ry) ** 2));
  // relief over normalised face coords (a: -1..1 across, b: -1 top .. 1 chin)
  const relief = (a, b) => {
    let h = Math.sqrt(Math.max(0, 1 - a * a * 0.85)) * 0.8;                                        // rounded face
    h += g(a, b, 0, 0.08, 0.13, 0.32) * 0.5;                                                       // nose
    h += (g(a, b, -0.36, -0.3, 0.26, 0.07) + g(a, b, 0.36, -0.3, 0.26, 0.07)) * 0.2;               // brows
    h -= (g(a, b, -0.36, -0.17, 0.2, 0.08) + g(a, b, 0.36, -0.17, 0.2, 0.08)) * 0.25;              // eye hollows
    h += (g(a, b, -0.36, -0.15, 0.15, 0.04) + g(a, b, 0.36, -0.15, 0.15, 0.04)) * 0.14;            // closed lids
    h += (g(a, b, 0, 0.5, 0.24, 0.05) + g(a, b, 0, 0.6, 0.2, 0.05)) * 0.15;                        // lips
    h -= g(a, b, 0, 0.55, 0.22, 0.02) * 0.14;
    h += (g(a, b, -0.5, 0.3, 0.2, 0.2) + g(a, b, 0.5, 0.3, 0.2, 0.2)) * 0.1;                       // cheeks
    return h;
  };
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const W = Math.round(30 * s), FH = Math.round(44 * s);                                         // face half-width, height
    const top = sy - Math.round(FH * 2 * (1 - sink)) - Math.round(12 * s), cy = top + Math.round(12 * s);
    const put = (px, py, l) => {
      const f = Math.max(0, Math.min(STONE.length - 1.001, l * (STONE.length - 1))), i0 = Math.floor(f);
      r.pset(px, py, STONE[f - i0 > (BAY[(py & 3) * 4 + (px & 3)] + 0.5) / 16 ? i0 + 1 : i0]);
    };
    // the nemes headdress: a wide hood with striped lappets falling past the face
    const HW = Math.round(W * 1.55);
    for (let py = top - Math.round(10 * s); py < sy; py++) {
      const b = (py - cy) / FH;
      const hw = b < -0.15 ? HW * Math.sqrt(Math.max(0, 1 - ((b + 0.15) / 0.42) ** 2)) : HW * (1 + Math.max(0, b - 0.5) * 0.5);
      for (let i = -Math.round(hw); i <= Math.round(hw); i++) {
        const a = i / hw, stripe = (Math.floor((py - top) / (4 * s)) & 1) === 0;
        let l = 0.62 - a * 0.28 - Math.max(0, b) * 0.15;
        if (Math.abs(a) > 0.85) l -= 0.15;
        const n = vnoise(i * 0.2, py * 0.2, seed);
        if (n > 0.72) l -= 0.1;
        if (stripe && b > -0.6) { r.pset(sx + i, py, a < 0.2 ? (l > 0.5 ? C.blue3 : C.blue2) : C.blue1); continue; }
        put(sx + i, py, l);
      }
    }
    // the face
    for (let py = cy; py < sy; py++) {
      const b = (py - cy) / FH * 2 - 1;
      const jaw = b < 0.35 ? 1 : Math.sqrt(Math.max(0, 1 - ((b - 0.35) / 0.75) ** 2));
      const hw = Math.round(W * jaw);
      for (let i = -hw; i <= hw; i++) {
        const a = i / W;
        const dx = relief(a + 0.03, b) - relief(a - 0.03, b), dy = relief(a, b + 0.03) - relief(a, b - 0.03);
        let l = 0.6 - dx * 5.5 - dy * 3.5 - Math.max(0, Math.abs(a) - 0.8) * 1.2;
        if (hash2(Math.floor(i / 2), Math.floor(py / 2), seed) < 0.04) l -= 0.15;                   // pits in the stone
        if (Math.abs(a + 0.55 - b * 0.2) < 0.02 && b > -0.5 && b < 0.4) l -= 0.25;                   // an old crack
        put(sx + i, py, l);
      }
    }
    // a gold band across the brow
    for (let i = -W; i <= W; i++) { const a = i / W, py = cy + Math.round(2 * s - (1 - a * a) * 2); r.pset(sx + i, py, a < 0.3 ? C.gold2 : C.gold1); r.pset(sx + i, py + 1, C.gold1); }
    r.ellipse(sx, cy - Math.round(2 * s), Math.round(4 * s), Math.round(4 * s), (q, w, dx, dy) => (dx + dy < 0 ? C.gold3 : C.gold2));
    // sand heaped round the chin, with a lit crest
    const MR = Math.round(HW * 1.25), MH = Math.round(FH * sink * 1.1);
    for (let i = -MR; i <= MR; i++) {
      const a = i / MR, hh = Math.round(MH * Math.pow(1 - a * a, 0.6) * (0.85 + 0.15 * Math.sin(i * 0.15 + seed)));
      for (let j = 0; j < hh; j++) {
        const py = sy + Math.round(MR * 0.12 * (1 - a * a)) - j;
        let l = j > hh - 2 ? 0.85 : 0.55 - a * 0.25 + (j / hh) * 0.1;
        if (frac(i * 0.07 + j * 0.25) < 0.1) l -= 0.08;
        put(sx + i, py, l);
      }
    }
  });
}

/** Sandstone column (fluted), optionally broken off. */
export function sandColumn(B, x, y, h = 70, broken = false, R = 0.45) {
  B.block(x - R, y - R, R * 2, R * 2);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    const [cx, cy] = iso.p(x, y, 0);
    const rx = Math.round(R * 34), ry = R * 17, HP = h * S;
    iso.box(x - R - 0.08, y - R - 0.08, 0, R * 2 + 0.16, R * 2 + 0.16, 6, { top: C.sand3, left: C.sand2, right: C.sand1 }, key, { edge: C.cream });
    for (let i = -rx; i <= rx; i++) {
      const f = i / rx, q = Math.sqrt(Math.max(0, 1 - f * f));
      r.d = key + q * R;
      const flute = frac((Math.asin(f) + 2) * 3) < 0.25;
      let c = f < -0.45 ? C.sand3 : f < 0.15 ? C.sand2 : f < 0.6 ? C.sand1 : C.wood4;
      if (flute) c = darken(c, 0.85);
      const top = broken ? HP * (0.7 + 0.3 * hash2(Math.floor(i / 3), 1, 7)) : HP;
      for (let j = 9; j < top; j++) r.pset(cx + i, Math.round(cy + q * ry - j), c);
    }
    if (!broken) {
      const [tx, ty] = iso.p(x, y, h);
      iso.box(x - R - 0.12, y - R - 0.12, h, R * 2 + 0.24, R * 2 + 0.24, 8, { top: C.sand3, left: C.sand2, right: C.sand1 }, key + R, { edge: C.cream });
      r.d = key + R; r.hline(tx - rx, tx + rx, ty + 2, C.wood4);
    }
  });
}

/** Obelisk with carved glyphs, upright or toppled along x. */
export function obelisk(B, x, y, h = 90, toppled = false) {
  const { iso, r } = B;
  const glyph = (u, z) => (hash2(Math.floor(u * 9), Math.floor(z / 6), 4) < 0.25 && frac(z / 6) > 0.3 && frac(u * 9) > 0.3);
  if (!toppled) {
    B.block(x - 0.35, y - 0.35, 0.7, 0.7);
    const key = x + y;
    B.add(key, () => {
      iso.box(x - 0.55, y - 0.55, 0, 1.1, 1.1, 8, { top: C.sand3, left: C.sand2, right: C.sand1 }, key, { edge: C.cream });
      const N = 30;
      for (let k = 0; k < N; k++) {
        const z0 = 8 + (h - 8) * k / N, z1 = 8 + (h - 8) * (k + 1) / N, s = 0.32 * (1 - k / N * 0.35);
        iso.box(x - s, y - s, z0, s * 2, s * 2, z1 - z0, { left: (u, z) => (glyph(u, z) ? C.wood4 : C.sand2), right: (u, z) => (glyph(u, z) ? C.wood2 : C.sand1) }, key);
      }
      const s = 0.32 * 0.65;
      r.d = key;
      const tip = iso.p(x, y, h + 14);
      r.poly([iso.p(x - s, y + s, h), iso.p(x + s, y + s, h), tip], C.gold2);
      r.poly([iso.p(x + s, y + s, h), iso.p(x + s, y - s, h), tip], C.gold1);
    });
  } else {
    B.block(x, y - 0.35, h / 26, 0.7);
    const key = x + h / 52 + y;
    B.add(key, () => {
      for (let u = 0; u < h / 26; u += 1) {
        const L = Math.min(1, h / 26 - u), k2 = x + u + L / 2 + y;
        iso.box(x + u, y - 0.32, 0, L, 0.64, 18, { top: (wx, wy) => (glyph(wx, wy * 10) ? C.wood4 : C.sand3), left: (uu, z) => (glyph(uu, z) ? C.wood4 : C.sand2), right: C.sand1 }, k2, { edge: C.cream });
      }
    });
  }
}

/** Sandstone block wall texture with carved, painted pictographs (sun, eye, bird, scarab, wave). */
export function tombWall(top = 100, opts = {}) {
  const ICONS = [
    ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
    ['.......', '..###..', '.#...#.', '#..#..#', '.#...#.', '..###..', '.......'],
    ['...##..', '..####.', '#.###..', '.####..', '..##...', '..#.#..', '.#...#.'],
    ['.#...#.', '..###..', '.#####.', '#######', '.#####.', '..###..', '.#.#.#.'],
    ['.......', '#..#..#', '.##.##.', '.......', '#..#..#', '.##.##.', '.......'],
  ];
  const paint = ['blue3', 'red3', 'gold2', 'teal3', 'gold3'].map(k => C[k]);
  return (u, z) => {
    const bh = 9, row = Math.floor(z / bh), fz = z / bh - row;
    const s = (u + (row & 1) * 0.35) / 0.7, seg = Math.floor(s), fu = s - seg;
    let c = hash2(seg, row, 11) < 0.3 ? C.sand2 : hash2(seg, row, 12) < 0.5 ? C.sand3 : C.gold2;
    if (fz < 0.1 || fu < 0.04) return C.wood3;
    if (vnoise(u * 4, z / 5, 3) > 0.72) c = darken(c, 0.9);
    // a painted frieze band
    if (z > 44 && z < 62) {
      const cell = Math.floor(u / 0.42), cu = frac(u / 0.42), cz = (z - 46) / 14;
      const icon = ICONS[Math.abs(cell) % ICONS.length];
      const gi = Math.floor(cu * 7), gj = Math.floor((1 - cz) * 7);
      if (gi >= 0 && gi < 7 && gj >= 0 && gj < 7 && icon[gj][gi] === '#') return paint[Math.abs(cell) % paint.length];
      if (z < 46 || z > 60) return C.red2;
      return C.sand3;
    }
    if (z > top - 16) return darken(c, 0.5 + 0.5 * (top - z) / 16);
    return c;
  };
}

/** Scarab beetles that scuttle in little loops on the floor. */
export function scarabs(B, x, y, n = 4, R = 1.2, seed = 1) {
  const { iso } = B;
  B.anim(x + y + 0.05, (rr, t) => {
    for (let i = 0; i < n; i++) {
      const ph = hash2(i, 1, seed) * 10, sp = 0.4 + hash2(i, 2, seed) * 0.4;
      const a = t * sp + ph, px = x + Math.cos(a) * R * (0.4 + hash2(i, 3, seed) * 0.6), py = y + Math.sin(a * 1.3) * R * 0.6;
      rr.d = px + py;
      const [sx, sy] = iso.p(px, py, 0);
      const pause = Math.sin(t * 2 + ph) > 0.6;
      rr.ellipse(sx, sy - 2, 3, 2, (q, w, dx, dy) => (dy < -0.3 && dx < 0 ? C.teal4 : C.teal2));
      rr.pset(sx + (Math.cos(a) > 0 ? 3 : -3), sy - 2, C.ink);
      if (!pause) { rr.pset(sx - 2, sy, C.ink); rr.pset(sx + 2, sy, C.ink); }
    }
  });
}

/** Stone sarcophagus with a golden lid carved like a sleeping king. Lies along y. */
export function sarcophagus(B, x, y, w = 1.2, d = 2.6, z0 = 0) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const side = (u, z) => (frac(z / 6) < 0.12 ? C.wood3 : hash2(Math.floor(u * 5), Math.floor(z / 6), 3) < 0.15 ? C.sand1 : C.sand2);
  B.add(key, () => {
    iso.box(x, y, z0, w, d, 20, { top: C.sand3, left: side, right: (u, z) => darken(side(u, z), 0.78) }, key, { edge: C.cream });
    r.d = key;
    const P = (u, v, z) => iso.p(x + u * w, y + v * d, z + z0);
    // golden lid: head at the -y end, crossed arms, striped headdress
    r.poly([P(0.12, 0.06, 21), P(0.88, 0.06, 21), P(0.88, 0.94, 21), P(0.12, 0.94, 21)], (sx, sy) => {
      const [wx, wy] = iso.inv(sx + 0.5, sy + 0.5, 21 + z0), u = (wx - x) / w, v = (wy - y) / d;
      if (v < 0.24) { const hd = Math.hypot((u - 0.5) / 0.32, (v - 0.14) / 0.1); if (hd < 0.6) return C.gold3; return Math.floor(v * 60) & 1 ? C.blue3 : C.gold2; }
      if (v < 0.42 && Math.abs(u - 0.5) < 0.3) return Math.floor(u * 14) & 1 ? C.red3 : C.blue3;            // collar
      if (Math.abs(v - 0.5 - (u - 0.5) * 0.4) < 0.03 || Math.abs(v - 0.5 + (u - 0.5) * 0.4) < 0.03) return C.gold1;   // crossed arms
      return hash2(Math.floor(u * 8), Math.floor(v * 16), 2) < 0.2 ? C.gold1 : C.gold2;
    });
    const [ex, ey] = P(0.5, 0.14, 21); r.pset(ex - 2, ey, C.ink); r.pset(ex + 2, ey + 1, C.ink);
  });
  B.light(x + w / 2, y + d / 2, 30 + z0, 60, [1.0, 0.8, 0.35], 0.1);
}

/** Jackal-headed guardian statue in black basalt with gold trim, on a sandstone plinth (crook and flail
 *  crossed on its chest). facing: 1 = snout toward screen right, -1 = left. */
export function jackalStatue(B, x, y, h = 90, facing = 1, seed = 1) {
  B.block(x - 0.5, y - 0.5, 1.0, 1.0);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.5, y - 0.5, 0, 1.0, 1.0, 12, { top: C.sand2, left: (u, z) => (frac(z / 6) < 0.15 ? C.wood3 : C.sand1), right: C.wood4 }, key, { edge: C.sand3 });
    r.d = key;
    const [sx, sy0] = iso.p(x, y, 12);
    const k = h * S / 135, sy = sy0 + 2;
    const P = (j) => Math.round(sy - j * k);
    const band = (j0, j1, hw0, hw1, col) => {
      for (let j = j0; j < j1; j += 1 / k) {
        const f = (j - j0) / (j1 - j0), hw = (hw0 + (hw1 - hw0) * f) * k;
        for (let i = -Math.round(hw); i <= Math.round(hw); i++) r.pset(sx + i, P(j), col(i / Math.max(1, hw), j));
      }
    };
    const basalt = (a, j) => { const n = hash2(Math.round(a * 9), Math.round(j / 2), seed); return a < -0.45 ? (n < 0.2 ? C.stone2 : C.stone3) : a < 0.35 ? (n < 0.15 ? C.stone1 : C.stone2) : C.stone1; };
    band(0, 38, 8, 7, (a, j) => basalt(a * 0.8, j));                                           // legs (as one block, a seam down the middle)
    for (let j = 0; j < 36 * k; j++) r.pset(sx, Math.round(sy - j), C.ink);
    band(36, 62, 15, 11, (a, j) => (Math.abs(a) < 0.22 ? (Math.floor(j / 3) & 1 ? C.gold2 : C.gold1) : (a < -0.4 ? C.sand2 : a < 0.4 ? C.sand1 : C.wood4)));   // pleated kilt
    band(60, 64, 11, 11, () => C.gold2);                                                       // belt
    band(64, 92, 8, 12, basalt);                                                               // torso
    band(90, 96, 13, 13, (a, j) => (Math.floor((a + 1) * 6) & 1 ? C.blue3 : C.gold2));        // collar
    band(96, 100, 4, 4, basalt);                                                               // neck
    // crossed arms holding crook and flail
    for (const sd of [-1, 1]) { r.line(sx - sd * 11 * k, P(88), sx + sd * 7 * k, P(76), C.stone2); r.line(sx - sd * 11 * k, P(87), sx + sd * 7 * k, P(75), C.stone3); }
    r.line(sx - 3 * k, P(74), sx + 4 * k, P(98), C.gold3); r.line(sx - 2 * k, P(74), sx + 5 * k, P(98), C.gold1);
    r.line(sx + 4 * k, P(98), sx + 8 * k, P(103), C.gold3);
    r.line(sx + 3 * k, P(74), sx - 4 * k, P(97), C.gold2);
    for (let t = 0; t < 3; t++) r.line(sx - 4 * k, P(97), sx - (8 + t * 2) * k, P(90 - t * 2), t & 1 ? C.blue3 : C.gold2);
    // head: skull, long snout, tall ears
    band(100, 116, 6, 6, basalt);
    const fx = facing;
    for (let j = 101; j < 109; j += 1 / k) { const len = (13 - (j - 101) * 0.6) * k; for (let i = 0; i < len; i++) r.pset(sx + fx * Math.round(5 * k + i), P(j), j < 103 ? C.stone1 : C.stone2); }
    r.pset(sx + fx * Math.round(18 * k), P(104), C.ink);
    r.rect(sx + fx * Math.round(2 * k) - 1, P(111), 3, 2, C.gold3);                            // a gold eye
    for (const ex of [-3, 3]) for (let j = 114; j < 136; j += 1 / k) { const hw = Math.max(0, (3.4 - (j - 114) * 0.15) * k); for (let i = -Math.round(hw); i <= Math.round(hw); i++) r.pset(sx + Math.round(ex * k) + i, P(j), i <= -hw * 0.3 ? C.stone3 : i >= hw * 0.4 ? C.stone1 : C.stone2); }
    band(108, 112, 7, 7, () => C.gold1);                                                       // headband
  });
}
