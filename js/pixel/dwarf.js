// Lanternfall - dwarven kit (Ironhearth Hold): carved ashlar walls with knotwork bands, rune-inlaid
// floors, a great forge hearth, anvils, towering dwarf-king statues, a cartwheel chandelier, a stone
// throne, hanging banners, a mine cart on rails and the great iron-banded gate.

import { C } from './palette.js';
import { hash2, vnoise, S } from './raster.js';
import { frac, darken } from './props.js';

/** Big carved stone blocks with a gold knotwork band. fn(u, z) for iso.box faces. */
export function dwarfWall(top = 120, seed = 1, band = [58, 68]) {
  return (u, z) => {
    if (z > top) return null;
    const bh = 14, row = Math.floor(z / bh), fz = z / bh - row;
    const s = (u + (row & 1) * 0.55) / 1.1, seg = Math.floor(s), fu = s - seg;
    if (z > band[0] && z < band[1]) {                                                      // knotwork band
      const bz = (z - band[0]) / (band[1] - band[0]), w = frac(u * 1.6);
      const a = Math.abs(bz - 0.5 - 0.38 * Math.sin(w * Math.PI * 2)), b = Math.abs(bz - 0.5 + 0.38 * Math.sin(w * Math.PI * 2));
      if (bz < 0.1 || bz > 0.9) return C.stone1;
      if (a < 0.12 || b < 0.12) return (a < b) === (w < 0.5) ? C.gold2 : C.gold1;
      return C.stone1;
    }
    if (fz < 0.08 || fu < 0.03) return C.stone0;                                            // mortar
    let c = hash2(seg, row, seed) < 0.4 ? C.stone2 : C.stone3;
    if (fz > 0.86 || fu < 0.08) c = C.stone4;                                               // chamfered top edge catches the light
    else if (fz < 0.18 || fu > 0.94) c = C.stone1;
    else if (vnoise(u * 3, z / 4, seed) > 0.72) c = darken(c, 0.88);
    if (hash2(seg, row, seed + 5) < 0.06 && fz > 0.3 && fz < 0.75 && fu > 0.35 && fu < 0.65) c = C.gold1;   // a carved rune
    if (z > top - 18) c = darken(c, 0.5 + 0.5 * (top - z) / 18);
    return c;
  };
}

/** Floor of great hexagonal-ish flagstones with gold-inlaid rune circles. */
export function dwarfFloor(seed = 1) {
  return (wx, wy) => {
    const gx = wx / 1.4, gy = wy / 1.4 + (Math.floor(wx / 1.4) & 1) * 0.5;
    const fx = frac(gx), fy = frac(gy);
    if (fx < 0.04 || fy < 0.04) return C.stone0;
    const n = hash2(Math.floor(gx), Math.floor(gy), seed);
    let c = n < 0.33 ? C.stone2 : n < 0.8 ? C.stone3 : C.stone4;
    if (vnoise(wx * 2.2, wy * 2.2, seed + 1) > 0.7) c = darken(c, 0.88);
    if (n > 0.975) { const d = Math.hypot(fx - 0.5, fy - 0.5); if (d > 0.26 && d < 0.32) return C.gold1; if (d < 0.1) return C.gold2; }
    if (hash2(Math.floor(wx * 9), Math.floor(wy * 9), seed + 2) < 0.025) c = C.stone1;
    return c;
  };
}

/** Iron anvil on a wooden stump; the horn points toward +x. */
export function anvil(B, x, y) {
  B.block(x - 0.35, y - 0.3, 0.7, 0.6);
  const { iso, r } = B;
  const key = x + y;
  const iron = { top: C.stone3, left: C.stone1, right: C.stone0 };
  B.add(key, () => {
    iso.box(x - 0.28, y - 0.25, 0, 0.56, 0.5, 14, { top: C.wood4, left: (u, z) => (frac(u * 8) < 0.2 ? C.wood2 : C.wood3), right: C.wood2 }, key);
    iso.box(x - 0.16, y - 0.12, 14, 0.32, 0.24, 6, iron, key);
    iso.box(x - 0.3, y - 0.16, 20, 0.6, 0.32, 7, { top: C.stone4, left: C.stone2, right: C.stone1 }, key, { edge: C.stone5 });
    r.d = key;
    const P = (a, b, c) => iso.p(a, b, c);
    r.poly([P(x + 0.3, y - 0.12, 27), P(x + 0.62, y, 25), P(x + 0.3, y + 0.12, 27)], C.stone4);
    r.poly([P(x + 0.3, y + 0.12, 27), P(x + 0.62, y, 25), P(x + 0.3, y + 0.12, 21)], C.stone1);
    const [hx, hy] = P(x - 0.1, y, 27); r.rect(hx - 6, hy - 3, 9, 3, C.stone1); r.line(hx + 2, hy - 2, hx + 9, hy - 6, C.wood4);   // a hammer resting on it
  });
}

/** Towering stone dwarf-king statue on a plinth: horned helm, great braided beard, hands on a hammer. */
export function dwarfStatue(B, x, y, h = 130, seed = 1) {
  B.block(x - 0.75, y - 0.75, 1.5, 1.5);
  const { iso, r } = B;
  const key = x + y;
  const ST = ['stone1', 'stone2', 'stone3', 'stone4', 'stone5'].map(k => C[k]);
  B.add(key, () => {
    iso.box(x - 0.75, y - 0.75, 0, 1.5, 1.5, 16, { top: C.stone3, left: (u, z) => (z > 12 ? C.gold1 : frac(u * 3) < 0.05 ? C.stone1 : C.stone2), right: (u, z) => (z > 12 ? C.gold1 : C.stone1) }, key, { edge: C.stone4 });
    r.d = key;
    const [sx, sy0] = iso.p(x, y, 16);
    const k = h * S / 190, sy = sy0 + 3;
    const P = j => Math.round(sy - j * k);
    const shade = (a, j, base = 0.55) => {
      let l = base - a * 0.4 + (hash2(Math.round(a * 12), Math.round(j / 3), seed) < 0.1 ? -0.1 : 0);
      return ST[Math.max(0, Math.min(4, Math.round(l * 4)))];
    };
    const band = (j0, j1, hw0, hw1, col) => {
      for (let j = j0; j < j1; j += 1 / k) {
        const f = (j - j0) / (j1 - j0), hw = (hw0 + (hw1 - hw0) * f) * k;
        for (let i = -Math.round(hw); i <= Math.round(hw); i++) r.pset(sx + i, P(j), col(i / Math.max(1, hw), j));
      }
    };
    band(0, 30, 22, 20, (a, j) => (Math.abs(a) < 0.08 ? C.stone0 : shade(a, j, 0.45)));     // boots and legs
    band(28, 96, 24, 28, (a, j) => shade(a, j));                                            // mail coat
    for (let j = 30; j < 96; j += 6) for (let i = -24; i <= 24; i += 4) r.pset(sx + Math.round(i * k), P(j + ((i >> 2) & 1) * 3), C.stone1);
    band(90, 98, 27, 27, (a) => (a < 0 ? C.gold2 : C.gold1));                                // belt
    band(96, 142, 28, 31, (a, j) => shade(a, j, 0.6));                                      // chest and shoulders
    for (const sd of [-1, 1]) band(126, 146, 6, 6, (a, j) => shade(a + sd * 0.8, j, 0.6)); // pauldrons hint
    // beard: a great braided wedge
    for (let j = 70; j < 150; j += 1 / k) {
      const hw = ((j - 70) / 80 * 17 + 4) * k;
      for (let i = -Math.round(hw); i <= Math.round(hw); i++) {
        const a = i / hw, braid = frac(i / (5 * k) + j * 0.06) < 0.25;
        r.pset(sx + i, P(j), braid ? C.stone2 : shade(a, j, 0.8));
      }
    }
    for (const bx of [-6, 6]) { r.rect(sx + Math.round(bx * k) - 2, P(74), 5, 4, C.gold2); }   // beard rings
    // the hammer: head down on the plinth, hands folded on the haft
    r.rect(sx - Math.round(14 * k), P(18), Math.round(28 * k), Math.round(18 * k), C.stone2);
    r.rect(sx - Math.round(14 * k), P(18), Math.round(10 * k), Math.round(18 * k), C.stone3);
    r.hline(sx - Math.round(14 * k), sx + Math.round(14 * k), P(10), C.gold1);
    r.rect(sx - 2, P(110), 5, Math.round(92 * k), C.wood3);
    r.ellipse(sx, P(108), Math.round(10 * k), Math.round(6 * k), (a, b, dx, dy) => (dx < 0 ? C.stone4 : C.stone2));   // hands
    // head: face, nose, brows, horned helm
    band(146, 170, 13, 14, (a, j) => (j < 156 ? shade(a, j, 0.7) : C.stone1));
    r.rect(sx - 1, P(158), 3, Math.round(10 * k), C.stone4);                                 // nose guard
    band(166, 182, 16, 10, (a, j) => (j < 169 ? C.gold2 : shade(a, j, 0.65)));              // helm
    for (const sd of [-1, 1]) for (let t = 0; t < 26; t++) {                                // horns
      const f = t / 26, px = sx + sd * Math.round((14 + f * 16) * k), py = P(172 + f * 22 - f * f * 8);
      const th = Math.round((1 - f) * 4 * k) + 1;
      for (let q = -th; q <= th; q++) r.pset(px, py + q, q < 0 ? C.stone5 : C.stone3);
    }
  });
}

/** A cartwheel chandelier on a chain, ringed with candles that flicker. */
export function wheelChandelier(B, x, y, z = 84, R = 0.9, n = 8) {
  const { iso, r } = B;
  const key = x + y + R;
  B.add(key, () => {
    r.d = key;
    const [cx, cy] = iso.p(x, y, z);
    for (let j = 0; j < 300; j += 4) { r.rect(cx - 1, cy - 26 - j, 3, 2, C.stone1); r.pset(cx, cy - 27 - j, C.stone4); r.pset(cx, cy - 28 - j, C.stone2); }
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const [px, py] = iso.p(x + Math.cos(a) * R, y + Math.sin(a) * R, z); r.line(cx, cy - 26, px, py, C.stone2); }
    for (let k = 0; k < 120; k++) {
      const a = k / 120 * Math.PI * 2, [px, py] = iso.p(x + Math.cos(a) * R, y + Math.sin(a) * R, z);
      r.rect(px - 1, py - 1, 3, 3, Math.sin(a) > 0 ? C.wood2 : C.wood4);
    }
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI; const [ax, ay] = iso.p(x + Math.cos(a) * R, y + Math.sin(a) * R, z), [bx, by] = iso.p(x - Math.cos(a) * R, y - Math.sin(a) * R, z); r.line(ax, ay, bx, by, C.wood3); }
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01; rr.em = 1;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2 + 0.2, [px, py] = iso.p(x + Math.cos(a) * R, y + Math.sin(a) * R, z);
      rr.rect(px - 1, py - 6, 2, 5, C.cream);
      const fl = Math.round(Math.sin(t * 11 + k * 2.1));
      rr.pset(px, py - 7, C.fire3); rr.pset(px + (fl > 0 ? 1 : 0), py - 8, C.fire4); rr.pset(px, py - 9 - (fl & 1), C.fire2);
    }
    rr.em = 0;
  });
  B.light(x, y, z - 4, 230, [1.3, 0.85, 0.45], 0.12);
}

/** Carved stone throne facing +x, its tall back against the wall, a white bear-fur over the seat. */
export function stoneThrone(B, x, y) {
  B.block(x - 0.6, y - 0.7, 1.2, 1.4);
  const { iso, r } = B;
  const key = x + y;
  const st = { top: C.stone4, left: (u, z) => (z > 54 ? C.gold1 : frac(z / 9) < 0.1 ? C.stone1 : C.stone3), right: C.stone2 };
  B.add(key, () => {
    iso.box(x - 0.6, y - 0.7, 0, 0.3, 1.4, 66, st, key - 0.4, { edge: C.stone5 });
    iso.box(x - 0.3, y - 0.65, 0, 0.9, 1.3, 18, st, key, { edge: C.stone5 });
    iso.box(x - 0.3, y - 0.7, 18, 0.8, 0.2, 14, st, key);
    iso.box(x - 0.3, y + 0.5, 18, 0.8, 0.2, 14, st, key + 0.2);
    r.d = key + 0.3;
    const [fx, fy] = iso.p(x + 0.1, y, 19);
    r.ellipse(fx, fy, 15, 7, (a, b, dx, dy) => (hash2(a, b, 3) < 0.15 ? C.ghost2 : dy < 0 ? C.white : C.ghost3));
    for (let i = -10; i <= 10; i += 3) r.line(fx + i, fy + 6, fx + i + 1, fy + 14, C.ghost2);   // fur hanging over the front
    for (const dy of [-0.7, 0.7]) { const [gx, gy] = iso.p(x - 0.45, y + dy, 70); r.ellipse(gx, gy, 4, 4, (a, b, ex, ey) => (ex < 0 ? C.gold3 : C.gold1)); }
  });
}

/** A long cloth banner hanging flat on a wall. plane 'x' (x=0 wall, u=y) or 'y'. emblem: 'anvil' | 'mountain'. */
export function wallBanner(B, plane, u, z = 100, cols = ['red2', 'gold2', 'red1'], emblem = 'anvil', len = 70, w = 1.0) {
  const { iso, r } = B;
  const [bg, fg, dk] = cols.map(k => C[k]);
  B.add(-1e5 + 4, () => {
    r.d = -1e9;
    iso.wallQuad(plane, 0.03, u - w / 2 - 0.1, u + w / 2 + 0.1, z - len - 4, z + 6, (sx, sy) => {
      const uu = plane === 'y' ? (sx + 0.5 - iso.ox) / 24 + 0.03 : 0.03 - (sx + 0.5 - iso.ox) / 24;
      const zz = (iso.oy + (0.03 + uu) * 12 - sy - 0.5) / S;
      const a = (uu - u) / (w / 2), b = (z - zz) / len;
      if (zz > z + 2 && Math.abs(a) < 1.15) return zz < z + 5 ? C.wood3 : null;           // the pole
      if (Math.abs(a) > 1 || b < 0 || b > 1 - 0.12 * (1 - Math.abs(a)) - 0.0) return null;
      if (b > 0.88 - 0.12 * Math.abs(a) && b < 1) { if (b > 1 - 0.12 * (1 - Math.abs(a))) return null; }
      if (Math.abs(a) > 0.8) return fg;                                                    // gold border
      const ex = a * 1.2, ey = (b - 0.42) * 2.6;
      if (emblem === 'anvil') {
        if ((ey > -0.35 && ey < -0.12 && Math.abs(ex + 0.1) < 0.6) || (ey >= -0.12 && ey < 0.1 && Math.abs(ex) < 0.18) || (ey >= 0.1 && ey < 0.25 && Math.abs(ex) < 0.42)) return fg;
        if (ey > -0.35 && ey < -0.2 && ex > 0.45 && ex < 0.75 && ey > -0.35 + (ex - 0.45) * 0.4) return fg;
      } else if (emblem === 'mountain') {
        if (ey > -0.4 + Math.abs(ex) * 0.9 && ey < 0.3) return Math.abs(ex) < 0.25 && ey < -0.15 ? C.white : fg;
      }
      return a < -0.5 ? darken(bg, 1.1, 1.1) : a > 0.5 ? dk : bg;
    });
  });
}

/** Mine rails along x (fixed y) from x0 to x1: sleepers and two iron rails, as a floor decal. */
export function railsX(B, x0, x1, y) {
  const { iso } = B;
  B.add(-1.9e5, () => {
    iso.box(x0, y - 0.45, 0, x1 - x0, 0.9, 0, {
      top: (wx, wy) => {
        const dy = wy - y;
        if (Math.abs(Math.abs(dy) - 0.27) < 0.035) return Math.abs(dy) > 0.27 ? C.stone2 : C.stone4;
        if (frac(wx * 2.2) < 0.32 && Math.abs(dy) < 0.42) return frac(wx * 2.2) < 0.06 ? C.wood1 : C.wood3;
        return null;
      },
    }, -1.9e5);
  });
}

/** A mine cart on the rails, heaped with ore and a few glinting gems. */
export function mineCart(B, x, y) {
  B.block(x - 0.55, y - 0.4, 1.1, 0.8);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    const band = (u, z) => (frac(u * 3) < 0.1 || z > 21 ? C.stone1 : C.wood3);
    iso.box(x - 0.55, y - 0.38, 6, 1.1, 0.76, 18, { top: (wx, wy) => (hash2(Math.floor(wx * 12), Math.floor(wy * 12), 4) < 0.15 ? (hash2(Math.floor(wx * 12), Math.floor(wy * 12), 5) < 0.5 ? C.blue5 : C.red4) : hash2(Math.floor(wx * 8), Math.floor(wy * 8), 6) < 0.5 ? C.stone3 : C.stone2), left: band, right: (u, z) => darken(band(u, z), 0.75) }, key, { edge: C.stone3 });
    r.d = key + 0.4;
    for (const dx of [-0.32, 0.32]) { const [wx, wy] = iso.p(x + dx, y + 0.4, 5); r.ellipse(wx, wy, 4, 5, (a, b, ex, ey) => (Math.hypot(ex, ey) < 0.4 ? C.stone3 : C.stone0)); }
    const [ox, oy] = iso.p(x, y, 26);
    for (let i = -12; i <= 12; i++) { const hh = Math.round(6 * (1 - (i / 13) ** 2)); for (let j = 0; j < hh; j++) r.pset(ox + i, oy - j, hash2(i, j, 7) < 0.12 ? C.blue5 : i < 0 ? C.stone3 : C.stone2); }
  });
  B.anim(key + 0.02, (rr, t) => {                                                         // gem glints
    rr.d = key + 0.02; rr.em = 1;
    const ph = (t * 0.6) % 1;
    if (ph < 0.12) { const [ox, oy] = iso.p(x, y, 26); const gx = ox - 6 + Math.round(hash2(Math.floor(t * 0.6), 1, 3) * 12); rr.pset(gx, oy - 4, C.white); rr.pset(gx - 1, oy - 4, C.blue6); rr.pset(gx + 1, oy - 4, C.blue6); rr.pset(gx, oy - 5, C.blue6); }
    rr.em = 0;
  });
}

/** The great gate on a wall: round-arched, iron-banded, with a gold anvil-and-mountain boss. */
export function greatGate(B, plane, u0, u1, h = 80) {
  const { iso, r } = B;
  const um = (u0 + u1) / 2, hw = (u1 - u0) / 2, ZS = 22, zs = h - hw * ZS;
  B.add(-1e5 + 3, () => {
    r.d = -1e9;
    iso.wallQuad(plane, 0.015, u0 - 0.6, u1 + 0.6, 0, h + 16, (sx, sy) => {
      const u = plane === 'y' ? (sx + 0.5 - iso.ox) / 24 + 0.015 : 0.015 - (sx + 0.5 - iso.ox) / 24;
      const z = (iso.oy + (0.015 + u) * 12 - sy - 0.5) / S;
      const du = u - um, inner = z <= zs ? Math.abs(du) : Math.hypot(du, (z - zs) / ZS);
      if (inner > hw + 0.55) return null;
      if (inner > hw) {                                                                    // voussoirs
        const ang = Math.atan2(z - Math.min(z, zs), du), seg = Math.floor(ang * 4 + (z < zs ? z / 10 : 0));
        if (frac(ang * 4) < 0.08 || (z < zs && frac(z / 10) < 0.1) || inner > hw + 0.5) return C.stone0;
        return hash2(seg, 2, 4) < 0.5 ? C.stone4 : C.stone3;
      }
      if (Math.abs(du) < 0.05) return C.stone0;                                            // the seam between the leaves
      const boss = Math.hypot(du / 0.55, (z - h * 0.45) / 13);
      if (boss < 1) { if (boss > 0.85) return C.gold1; const my = (z - h * 0.45) / 13, mx = du / 0.55; return my > -0.3 + Math.abs(mx) * 1.1 ? (my > 0.45 ? C.white : C.gold3) : C.gold2; }
      if (frac(z / 16) < 0.12) return frac(du * 3) < 0.15 ? C.stone4 : C.stone1;          // iron bands with rivets
      return frac(du * 2.5) < 0.08 ? C.wood0 : (du < 0 ? C.wood2 : C.wood1);
    });
  });
}

/** The great forge on the x=0 wall between u0 and u1: stone jambs, a hood climbing out of sight, a roaring
 *  firebox (emissive) with flames and sparks, and a strong orange light. */
export function forgeHearth(B, u0, u1, h = 46, top = 140, wall = dwarfWall(top)) {
  const { iso, r } = B;
  const D = 1.1;
  B.add(-1e5 + 3, () => {
    r.d = -1e5 + 3; r.em = 1;
    iso.wallQuad('x', 0.012, u0, u1, 0, h, (sx, sy) => {
      const u = 0.012 - (sx + 0.5 - iso.ox) / 24, z = (iso.oy + (0.012 + u) * 12 - sy - 0.5) / S;
      if (z < 8) return hash2(sx >> 1, sy >> 1, 3) < 0.4 ? C.fire2 : (hash2(sx, sy, 4) < 0.5 ? C.red4 : C.fire1);   // coals
      if (z < 14) return hash2(sx, sy, 5) < 0.3 ? C.red3 : C.red2;
      return z > h - 8 ? C.ink : C.red1;
    });
    r.em = 0;
  });
  B.add(u0 - 0.2, () => {
    for (const [a, b] of [[u0 - 0.6, u0], [u1, u1 + 0.6]]) iso.box(0, a, 0, D, b - a, h, { top: C.stone3, left: (u, z) => wall(u, z + 5), right: (u, z) => darken(wall(u, z + 3), 0.85) }, D + b);
    iso.box(0, u0 - 0.6, h, D + 0.15, u1 - u0 + 1.2, 10, { top: C.stone4, left: C.gold1, right: (u, z) => (z < h + 2 || z > h + 8 ? C.stone1 : C.gold2) }, D + u1 + 0.6, { edge: C.gold3 });
    iso.box(0, u0 - 0.3, h + 10, D - 0.2, u1 - u0 + 0.6, top - h, { top: () => null, left: (u, z) => wall(u, z), right: (u, z) => darken(wall(u + 0.3, z), 0.8) }, D + u1);
  });
  B.anim(-1e5 + 3.5, (rr, t) => {
    rr.em = 1;
    for (let k = 0; k < 26; k++) {
      const u = u0 + (u1 - u0) * (k + 0.5) / 26;
      const [bx, by] = iso.p(0.25, u, 6);
      const hgt = Math.max(3, Math.round(16 + Math.sin(t * 9 + k * 1.9) * 8 + Math.sin(t * 4.3 + k * 0.7) * 5 - Math.abs(k - 12.5) * 0.4));
      for (let j = 0; j < hgt; j++) {
        const f = j / hgt, hw = f < 0.6 ? 2 : f < 0.85 ? 1 : 0;
        const c = f < 0.3 ? C.fire4 : f < 0.6 ? C.fire3 : f < 0.85 ? C.fire2 : C.fire1;
        for (let i = -hw; i <= hw; i++) rr.pset(bx + i + Math.round(Math.sin(t * 6 + j * 0.3 + k) * f * 1.5), by - j, Math.abs(i) === hw && hw > 0 ? C.fire1 : c);
      }
    }
    for (let k = 0; k < 6; k++) {
      const ph = (t * 0.7 + k / 6) % 1, u = u0 + (u1 - u0) * hash2(k, Math.floor(t * 0.7 + k / 6), 2);
      const [px, py] = iso.p(0.5 + ph * 0.6, u, 10 + ph * 40);
      rr.pset(px + Math.round(Math.sin(t * 5 + k) * 2), py, ph < 0.5 ? C.fire4 : C.fire2);
    }
    rr.em = 0;
  });
  B.light(1.4, (u0 + u1) / 2, 20, 260, [1.7, 0.85, 0.35], 0.25);
}
