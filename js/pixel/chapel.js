// Lanternfall - chapel / holy-place prop kit: stained glass, pews, altar, candelabras, votive rack,
// pipe organ, font, lectern, statue, brazier, banners, bell-cote, and churchyard bits.

import { C } from './palette.js';
import { hash2, vnoise, fbm, NO_DEPTH, S } from './raster.js';
import { frac, plankTop, darken, stoneC, candleFlame } from './props.js';
import { makeCharacter, ANCHOR_X, ANCHOR_Y } from './sprites.js';

const woodBox = { top: C.wood4, left: C.wood3, right: C.wood2 };

/** Screen pixel -> (u, z) on a wall plane ('x' = the x=k wall, 'y' = the y=k wall). */
export function wallUZ(iso, plane, k, sx, sy) {
  if (plane === 'y') { const u = (sx - iso.ox) / 24 + k; return [u, (iso.oy + (u + k) * 12 - sy) / S]; }
  const u = k - (sx - iso.ox) / 24; return [u, (iso.oy + (k + u) * 12 - sy) / S];
}

/** A small bird motif (facing right). b = body, w = eye, o = beak. */
const BIRD = [
  '......bb...',
  '.....bbwbo.',
  'bb..bbbbb..',
  '.bbbbbbbb..',
  '..bbbbbbb..',
  '...bbbbb...',
  '....b..b...',
];
export function stampBird(r, sx, sy, body, flip = false, sc = 1) {
  const w = BIRD[0].length;
  for (let j = 0; j < BIRD.length; j++) for (let i = 0; i < w; i++) {
    const ch = BIRD[j][flip ? w - 1 - i : i];
    if (ch === '.') continue;
    const c = ch === 'b' ? body : ch === 'w' ? C.ink : C.fire2;
    for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) r.pset(sx + (i - (w >> 1)) * sc + a, sy + (j - 3) * sc + b, c);
  }
}

/** Chapel stone wall: big ashlar blocks, plinth, cornice, damp streaks. */
export function chapelWall(top = 84) {
  return (u, z) => {
    if (z > top - 4) return z > top - 1.5 ? C.stone5 : C.stone3;
    if (z < 6) return frac(u * 1.4) < 0.06 ? C.stone0 : z > 5 ? C.stone3 : C.stone2;
    const bh = 9, row = Math.floor(z / bh), fz = z / bh - row;
    const s = (u + (row & 1) * 0.55) / 1.1, seg = Math.floor(s), fu = s - seg;
    if (fz < 0.1 || fu < 0.035) return C.stone1;
    if (fz > 0.86 || fu > 0.965) return C.stone4;
    const v = hash2(seg, row, 5);
    if (fbm(u * 0.7, z / 30, 9) > 0.62 && hash2(Math.floor(u * 22), Math.floor(z / 1.5), 2) < 0.5) return C.stone2;   // damp streaks
    if (hash2(Math.floor(u * 24), Math.floor(z / 1.5), 13) < 0.03) return C.stone2;
    return v < 0.25 ? C.stone2 : v < 0.85 ? C.stone3 : C.sand1;
  };
}

/** Checkered flagstone floor with worn edges and hairline cracks. */
export function chapelFloor(wx, wy) {
  const T = 0.8, u = wx / T, v = wy / T, iu = Math.floor(u), iv = Math.floor(v), fu = u - iu, fv = v - iv;
  if (fu < 0.05 || fv < 0.05) return C.stone1;
  if (Math.abs(fbm(wx * 1.3, wy * 1.3, 17) - 0.5) < 0.007) return C.stone1;
  let t = (iu + iv) & 1 ? 4 : 3;
  if (fu < 0.13 || fv < 0.13) t += 1;
  if (fu > 0.92 || fv > 0.92) t -= 1;
  if (vnoise(wx * 5, wy * 5, 4) > 0.74) t -= 1;
  if (hash2(Math.floor(wx * 18), Math.floor(wy * 18), 6) < 0.015) t -= 1;
  return stoneC(t);
}

// ---------------------------------------------------------------- stained glass
const GLASS = {
  blue:   ['blue3', 'blue4', 'blue2', 'teal3', 'blue5'],
  gold:   ['gold2', 'fire2', 'gold3', 'fire1', 'cream'],
  red:    ['red3', 'red4', 'fire1', 'red2', 'gold2'],
  teal:   ['teal3', 'teal4', 'grass4', 'teal2', 'blue4'],
  violet: ['purp3', 'purp4', 'blue3', 'purp2', 'pink2'],
};

/** Tall pointed (lancet) stained-glass window with a glowing bird. */
export function lancet(B, plane, u0, u1, z0, z1, scheme = 'blue', bird = 'gold3', flip = false) {
  const { iso, r } = B;
  const um = (u0 + u1) / 2, hw = (u1 - u0) / 2, zs = z1 - (z1 - z0) * 0.3;
  const k = 0.012;
  const inside = (u, z, grow) => {
    const nu = Math.abs(u - um) / (hw + grow);
    if (z < z0 - grow * 18 || nu > 1) return false;
    if (z <= zs) return true;
    const t = (z - zs) / (z1 + grow * 18 - zs);
    return t < 1 && nu < Math.pow(Math.cos(t * Math.PI / 2), 0.75);
  };
  const cols = GLASS[scheme].map(c => C[c]);
  B.add(-1e5 + 5, () => {
    r.d = NO_DEPTH;
    const box = (g, fn) => iso.wallQuad(plane, k, u0 - g - 0.1, u1 + g + 0.1, z0 - g * 20 - 4, z1 + g * 20 + 4, fn);
    box(0.16, (sx, sy) => { const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5); return inside(u, z, 0.16) ? C.stone1 : null; });
    box(0.1, (sx, sy) => { const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5); return inside(u, z, 0.1) ? (u < um ? C.stone5 : C.stone4) : null; });
    iso.wallQuad(plane, k, u0 - 0.24, u1 + 0.24, z0 - 6, z0 - 3, C.stone5);       // sill
    iso.wallQuad(plane, k, u0 - 0.24, u1 + 0.24, z0 - 7, z0 - 6, C.stone1);
    r.em = 1;
    box(0, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, k, sx + 0.5, sy + 0.5);
      if (!inside(u, z, 0)) return null;
      if (Math.abs(u - um) / hw > 0.88 || z < z0 + 1.2) return C.ink;                      // lead border
      const a = u * 5 + z / 9, b = u * 5 - z / 9;
      if (frac(a) < 0.11 || frac(b) < 0.11) return C.ink;                                  // diamond leading
      const n = hash2(Math.floor(a), Math.floor(b), 7);
      const c = cols[Math.floor(n * cols.length)];
      return (sx + sy) % 5 === 0 ? darken(c, 0.85) : c;
    });
    const [bx, by] = plane === 'y' ? iso.p(um, k, (z0 + zs) / 2 + 4) : iso.p(k, um, (z0 + zs) / 2 + 4);
    r.ellipse(bx, by, 9, 7, C.ink);
    r.ellipse(bx, by, 8, 6, C.cream);
    stampBird(r, bx, by, C[bird], flip);
    r.em = 0;
  });
}

/** Round rose window: rings of petals around a glowing bird. */
export function roseWindow(B, u, z, R = 1.2, scheme = ['red3', 'blue4', 'gold2', 'teal3'], bird = 'white') {
  const { iso, r } = B;
  const k = 0.012, ZS = 18;
  const pol = (sx, sy) => { const [uu, zz] = wallUZ(iso, 'y', k, sx + 0.5, sy + 0.5); const du = uu - u, dz = (zz - z) / ZS; return [Math.hypot(du, dz), Math.atan2(dz, du)]; };
  B.add(-1e5 + 5, () => {
    r.d = NO_DEPTH;
    const box = g => [u - R - g, u + R + g, z - (R + g) * ZS, z + (R + g) * ZS];
    let [a0, a1, b0, b1] = box(0.3);
    iso.wallQuad('y', k, a0, a1, b0, b1, (sx, sy) => { const [d] = pol(sx, sy); return d < R + 0.26 ? (d > R + 0.2 ? C.stone1 : d > R + 0.06 ? C.stone5 : C.stone4) : null; });
    r.em = 1;
    [a0, a1, b0, b1] = box(0);
    iso.wallQuad('y', k, a0, a1, b0, b1, (sx, sy) => {
      const [d, ang] = pol(sx, sy);
      if (d > R + 0.06) return null;
      const rn = d / R;
      if (rn > 0.95) return C.ink;
      if (rn < 0.3) return rn > 0.27 ? C.ink : C.cream;
      const sect = (ang / (Math.PI * 2) + 1) * 12, fs = frac(sect), is = Math.floor(sect);
      if (rn > 0.78) { if (rn < 0.81 || fs < 0.12) return C.ink; return is & 1 ? C[scheme[2]] : C[scheme[3]]; }
      if (rn < 0.33 || rn > 0.75) return C.ink;
      // petals: rounded lobes between the spokes
      const lobe = Math.sin(fs * Math.PI) * 0.42 + 0.33;
      if (fs < 0.07 || fs > 0.93) return C.ink;
      if (rn > lobe + 0.02 && rn < lobe + 0.06) return C.ink;
      const c = C[scheme[is & 1]];
      return rn < lobe ? ((sx + sy) % 6 === 0 ? darken(c, 0.85) : c) : C[scheme[(is >> 1) & 1 ? 2 : 3]];
    });
    const [bx, by] = iso.p(u, k, z);
    stampBird(r, bx, by, C[bird], false);
    r.em = 0;
  });
}

/** Cloth banner hanging on a wall plane. */
export function banner(B, plane, u, z, cols = ['blue2', 'blue3', 'gold2'], len = 34) {
  const { iso, r } = B;
  B.add(-1e5 + 8, () => {
    r.d = NO_DEPTH;
    const [a, b, g] = cols.map(c => C[c]);
    iso.wallQuad(plane, 0.02, u - 0.46, u + 0.46, z + 1, z + 3, C.wood2);                 // rod
    iso.wallQuad(plane, 0.02, u - 0.38, u + 0.38, z - len, z + 1, (sx, sy) => {
      const [uu, zz] = wallUZ(iso, plane, 0.02, sx + 0.5, sy + 0.5);
      const du = Math.abs(uu - u), lz = z - zz;
      if (lz > len - 6 && du * 18 < lz - (len - 6)) return null;                           // swallow-tail notch
      if (du > 0.3) return g;
      return uu < u - 0.1 ? b : a;
    });
    const [bx, by] = plane === 'y' ? iso.p(u, 0.02, z - len * 0.45) : iso.p(0.02, u, z - len * 0.45);
    stampBird(r, bx, by, g, plane === 'x');
  });
}

// ---------------------------------------------------------------- furniture
function pewBack(u, z) {
  if (z < 2) return C.wood1;
  if (z > 16.5) return z > 18 ? C.wood5 : C.wood3;
  const f = frac(u * 2.5);
  if (f < 0.07) return C.wood1;
  if (f < 0.12) return C.wood4;
  return vnoise(u * 25, z / 3, 4) > 0.72 ? C.wood2 : C.wood3;
}

/** A church pew along x (seat faces -y, backrest on the +y side). Built in 1-unit segments for sorting. */
export function pew(B, x0, x1, y) {
  B.block(x0, y, x1 - x0, 0.62);
  for (let x = x0; x < x1 - 0.01; x += 1) {
    const w = Math.min(1, x1 - x), key = x + w / 2 + y + 0.32;
    const first = x === x0, last = x + w >= x1 - 0.001;
    B.add(key, () => {
      const { iso } = B;
      iso.box(x, y + 0.06, 6, w, 0.46, 2, { top: plankTop, left: C.wood2, right: C.wood1 }, key, { edge: C.wood5 });
      iso.box(x, y + 0.5, 0, w, 0.11, 19, { top: C.wood4, left: pewBack, right: C.wood1 }, key, { edge: C.wood5 });
      for (const ex of [first ? x0 : null, last ? x1 - 0.11 : null]) if (ex != null) {
        iso.box(ex, y, 0, 0.11, 0.62, 12, woodBox, key);
        iso.box(ex, y + 0.3, 12, 0.11, 0.32, 9, woodBox, key, { edge: C.wood5 });
      }
    });
  }
}

/** Altar with a white cloth, gold trim and the Dawnlantern emblem. */
export function altar(B, x, y, z = 0, w = 2.8, d = 0.9) {
  B.block(x, y, w, d, z);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const cloth = (u, zz) => {
    const lz = zz - z;
    if (lz < 3) return C.stone2;
    if (lz < 4.5) return C.gold1;
    if (lz < 6) return C.gold2;
    if (frac((u - x) * 4) < 0.12) return C.stone5;                     // folds
    return (u - x) < 0.18 || (x + w - u) < 0.18 ? C.gold2 : C.cream;
  };
  B.add(key, () => {
    iso.box(x, y, z, w, d, 18, { top: (wx, wy) => (wy > y + d - 0.1 ? C.gold2 : frac(wx * 3) < 0.05 ? C.stone6 : C.white), left: cloth, right: (u, zz) => (zz - z < 3 ? C.stone1 : C.stone5) }, key);
    // the Dawnlantern emblem stitched on the front
    r.d = key;
    const [ex, ey] = iso.p(x + w / 2, y + d, z + 11);
    r.em = 1;
    r.rect(ex - 2, ey - 4, 5, 7, C.gold2); r.rect(ex - 1, ey - 3, 3, 5, C.fire3); r.pset(ex, ey - 2, C.white);
    r.hline(ex - 3, ex + 3, ey - 5, C.gold1); r.pset(ex, ey - 6, C.gold2);
    for (const [a, b] of [[-5, -1], [5, -1], [-4, -4], [4, -4], [-4, 2], [4, 2], [0, 5]]) r.pset(ex + a, ey + b, C.gold3);
    r.em = 0;
    // a small golden lantern relic + an open book on top
    const [lx, ly] = iso.p(x + w / 2, y + d / 2, z + 18);
    r.rect(lx - 3, ly - 1, 7, 2, C.gold1); r.rect(lx - 2, ly - 10, 5, 9, C.gold1);
    r.em = 1; r.rect(lx - 1, ly - 9, 3, 7, C.fire3); r.pset(lx, ly - 7, C.white); r.pset(lx, ly - 6, C.fire4); r.em = 0;
    r.hline(lx - 3, lx + 3, ly - 11, C.gold2); r.pset(lx, ly - 12, C.gold2); r.pset(lx, ly - 13, C.gold3);
    const [bx, by] = iso.p(x + 0.7, y + d / 2, z + 18);
    r.rect(bx - 4, by - 2, 8, 3, C.cream); r.pset(bx, by - 2, C.stone4); r.hline(bx - 3, bx - 1, by - 1, C.stone4); r.hline(bx + 1, bx + 3, by - 1, C.stone4); r.hline(bx - 4, bx + 3, by + 1, C.red2);
  });
  B.light(x + w / 2, y + d / 2 + 0.3, z + 30, 90, [1.25, 0.95, 0.55], 0.12);
}

/** Standing three-branched candelabra. */
export function candelabra(B, x, y, z = 0, h = 34) {
  B.block(x - 0.15, y - 0.15, 0.3, 0.3, z);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.14, y - 0.14, z, 0.28, 0.28, 3, { top: C.gold1, left: C.gold1, right: C.wood1 }, key);
    iso.box(x - 0.03, y - 0.03, z + 3, 0.06, 0.06, h - 3, { top: C.gold2, left: C.gold2, right: C.gold1 }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, z + h);
    r.hline(sx - 7, sx + 7, sy, C.gold1); r.hline(sx - 6, sx + 6, sy - 1, C.gold2);
    for (const dx of [-7, 0, 7]) { r.rect(sx + dx - 1, sy - 2, 3, 1, C.gold2); r.rect(sx + dx - 1, sy - 7, 2, 5, C.cream); r.pset(sx + dx, sy - 7, C.sand3); }
  });
  for (const k of [-1, 0, 1]) candleFlame(B, x + k * 0.146, y - k * 0.146, z + h + 5, key);
  B.light(x, y, z + h + 6, 95, [1.15, 0.75, 0.38], 0.2);
}

/** Tiered stand of little red votive candles (most lit) against the y=0 wall. */
export function votives(B, x, y, w = 1.8) {
  B.block(x, y, w, 0.75);
  const { iso, r } = B;
  const key = x + w / 2 + y + 0.4;
  const iron = { top: C.stone1, left: C.stone1, right: C.ink };
  const cups = [];
  for (const [ty, tz] of [[y + 0.6, 8], [y + 0.37, 14], [y + 0.14, 20]])
    for (let cx = x + 0.12; cx < x + w - 0.08; cx += 0.22) cups.push([cx, ty, tz, hash2(Math.floor(cx * 10), Math.floor(ty * 10), 3)]);
  B.add(key, () => {
    iso.box(x, y, 0, w, 0.75, 8, iron, key, { edge: C.stone3 });
    iso.box(x, y, 8, w, 0.5, 6, iron, key, { edge: C.stone3 });
    iso.box(x, y, 14, w, 0.27, 6, iron, key, { edge: C.stone3 });
    r.d = key;
    for (const [cx, cy, cz, n] of cups) {
      const [sx, sy] = iso.p(cx, cy, cz);
      r.em = n < 0.82 ? 1 : 0;
      r.rect(sx - 1, sy - 3, 3, 3, n < 0.82 ? C.red4 : C.red2); r.pset(sx + 1, sy - 3, n < 0.82 ? C.red3 : C.red1);
      r.em = 0;
    }
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key; rr.em = 1;
    for (const [cx, cy, cz, n] of cups) {
      if (n >= 0.82) continue;
      const [sx, sy] = iso.p(cx, cy, cz);
      const ph = Math.floor(t * 7 + n * 20) % 4;
      rr.pset(sx, sy - 4, C.fire3);
      if (ph !== 3) rr.pset(sx + (ph === 1 ? 1 : 0), sy - 5, ph === 0 ? C.fire4 : C.fire2);
    }
    rr.em = 0;
  });
  B.light(x + w / 2, y + 0.9, 18, 100, [1.2, 0.55, 0.32], 0.3);
}

/** Pipe organ against the x=0 wall, y0..y1: console + golden pipes up the wall. */
export function organ(B, y0, y1, top = 74) {
  const { iso, r } = B;
  B.block(0, y0 + 0.2, 1.0, y1 - y0 - 0.4);
  // pipes painted up the wall (tallest in the middle)
  B.add(-1e5 + 4, () => {
    r.d = NO_DEPTH;
    const n = Math.floor((y1 - y0) / 0.2), mid = (n - 1) / 2;
    iso.wallQuad('x', 0.015, y0 - 0.1, y1 + 0.1, 20, 30, C.wood1);
    for (let i = 0; i < n; i++) {
      const u = y0 + i * 0.2 + 0.02, ht = 34 + (top - 34) * (1 - Math.pow(Math.abs(i - mid) / (mid + 1), 1.4));
      iso.wallQuad('x', 0.015, u, u + 0.16, 28, ht, (sx, sy) => {
        const [uu] = wallUZ(iso, 'x', 0.015, sx + 0.5, sy + 0.5);
        const f = (uu - u) / 0.16;
        return f < 0.25 ? C.gold3 : f < 0.6 ? C.gold2 : f < 0.85 ? C.gold1 : C.wood1;
      });
      iso.wallQuad('x', 0.015, u + 0.04, u + 0.12, 32, 35, C.ink);                       // pipe mouth
      iso.wallQuad('x', 0.015, u, u + 0.16, ht, ht + 1.5, C.gold3);
    }
    iso.wallQuad('x', 0.015, y0 - 0.15, y1 + 0.15, top + 3, top + 7, C.wood3);          // carved crown
    iso.wallQuad('x', 0.015, y0 - 0.15, y1 + 0.15, top + 7, top + 8, C.wood5);
  });
  for (let y = y0 + 0.2; y < y1 - 0.21; y += 1) {
    const d = Math.min(1, y1 - 0.2 - y), key = 0.5 + y + d / 2;
    B.add(key, () => {
      iso.box(0, y, 0, 0.95, d, 22, { top: plankTop, left: C.wood2, right: (u, z) => (z > 15 && z < 18.5 ? (frac(u * 9) < 0.18 ? C.ink : C.white) : z > 18.5 ? C.wood3 : MAT_PANEL(u, z)) }, key, { edge: C.wood5 });
      iso.box(0, y, 22, 0.5, d, 12, { top: C.wood4, left: C.wood2, right: (u, z) => (z > 25 && z < 31 && frac(u * 1.5) > 0.3 && frac(u * 1.5) < 0.8 ? C.cream : C.wood2) }, key, { edge: C.wood5 });
    });
  }
}
function MAT_PANEL(u, z) {
  const f = frac(u * 1.25);
  if (f < 0.06 || z < 2) return C.wood1;
  if (z > 4 && z < 12 && f > 0.2 && f < 0.85) return f < 0.26 ? C.wood1 : C.wood3;
  return C.wood2;
}

/** Stone font / basin of softly glowing blessed water. */
export function font(B, x, y) {
  B.block(x - 0.35, y - 0.35, 0.7, 0.7);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 3, { top: C.stone3, left: C.stone3, right: C.stone2 }, key);
    iso.box(x - 0.12, y - 0.12, 3, 0.24, 0.24, 11, { left: C.stone4, right: C.stone2 }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, 15);
    for (let j = 0; j < 6; j++) r.hline(sx - 10 + j, sx + 10 - j, sy + j, j < 2 ? C.stone4 : C.stone3);
    r.ellipse(sx, sy, 11, 5, C.stone5);
    r.ellipse(sx, sy, 9, 4, C.stone2);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key; rr.em = 1;
    const [sx, sy] = iso.p(x, y, 15);
    rr.ellipse(sx, sy + 0.5, 8, 3.2, (px, py, dx, dy) => {
      const d = Math.hypot(dx, dy * 0.9);
      const w = Math.sin(d * 9 - t * 3);
      return w > 0.75 ? C.blue6 : (px + py) & 1 ? C.blue4 : C.blue5;
    });
    rr.em = 0;
  });
  B.light(x, y, 20, 70, [0.4, 0.6, 1.1], 0.08);
}

/** Lectern with a big open book. */
export function lectern(B, x, y) {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 3, woodBox, key);
    iso.box(x - 0.08, y - 0.08, 3, 0.16, 0.16, 18, woodBox, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, 22);
    for (let j = 0; j < 5; j++) r.hline(sx - 7 + j, sx + 7 - j, sy + j, C.wood3);
    r.poly([[sx - 9, sy - 1], [sx, sy - 5], [sx + 9, sy - 1], [sx, sy + 3]], C.wood2);
    r.poly([[sx - 8, sy - 2], [sx, sy - 6], [sx, sy + 1], [sx - 8, sy + 0]], C.cream);
    r.poly([[sx + 1, sy - 6], [sx + 8, sy - 2], [sx + 8, sy], [sx + 1, sy + 1]], C.stone6);
    for (let k = 0; k < 3; k++) { r.hline(sx - 6, sx - 2, sy - 3 + k * 1.3, C.stone4); r.hline(sx + 2, sx + 6, sy - 3 + k * 1.3, C.stone3); }
    r.pset(sx + 4, sy - 4, C.red3); r.pset(sx + 4, sy - 3, C.red3);
  });
}

/** A stone statue made from a recoloured character sprite, on a pedestal. */
export function statue(B, x, y, spec, opts = {}) {
  const ped = opts.ped ?? 12, sc = opts.scale ?? 1.25;
  B.block(x - 0.4, y - 0.4, 0.8, 0.8);
  const { iso, r } = B;
  const key = x + y;
  const spr = makeCharacter(spec);
  const ramp = [C.stone1, C.stone2, C.stone3, C.stone4, C.stone5, C.stone6];
  B.add(key, () => {
    iso.box(x - 0.4, y - 0.4, 0, 0.8, 0.8, ped - 3, { top: C.stone4, left: (u, z) => (frac(z / 3) < 0.2 ? C.stone2 : C.stone3), right: C.stone2 }, key, { edge: C.stone5 });
    iso.box(x - 0.46, y - 0.46, ped - 3, 0.92, 0.92, 3, { top: C.stone4, left: C.stone4, right: C.stone3 }, key, { edge: C.stone6 });
    r.d = key;
    const [bx, by] = iso.p(x, y, ped);
    const W = Math.round(spr.w * sc), H = Math.round(spr.h * sc);
    const ox = bx - Math.round(ANCHOR_X * sc), oy = by - Math.round(ANCHOR_Y * sc) + (opts.drop ?? 0);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = spr.data[Math.floor(j / sc) * spr.w + Math.floor(i / sc)];
      if (!c) continue;
      const lum = (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11;
      let t = Math.round((lum - 40) / 150 * 5);
      if (hash2(i, j, 4) < 0.06) t -= 1;                                   // weathering
      r.pset(ox + i, oy + j, ramp[Math.max(0, Math.min(5, t))]);
    }
    if (opts.moss) for (let i = 0; i < 40; i++) { const px = ox + Math.floor(hash2(i, 1, 9) * W), py = oy + H - 1 - Math.floor(hash2(i, 2, 9) * 14); if (r.get(px, py) !== C.void) r.pset(px, py, i & 1 ? C.moss : C.grass2); }
    if (opts.bird) { r.em = 1; stampBird(r, bx + 7, oy + 14, C[opts.bird]); r.em = 0; }
  });
  if (opts.bird) B.light(x + 0.2, y + 0.2, ped + 50, 60, [1.0, 0.85, 0.5], 0.05);
}

/** Iron brazier with a crackling fire. */
export function brazier(B, x, y, z = 0) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6, z);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, z);
    r.line(sx - 7, sy + 1, sx - 4, sy - 12, C.stone1); r.line(sx + 7, sy + 1, sx + 4, sy - 12, C.stone1); r.line(sx, sy + 3, sx, sy - 12, C.stone2);
    for (let j = 0; j < 6; j++) r.hline(sx - 10 + j, sx + 10 - j, sy - 18 + j, j < 1 ? C.stone3 : j < 3 ? C.stone2 : C.stone1);
    r.ellipse(sx, sy - 18, 10, 3.5, C.ink);
    for (let i = -6; i <= 6; i += 3) r.pset(sx + i, sy - 18, C.red3);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key; rr.em = 1;
    const [fx, fy] = iso.p(x, y, z);
    for (let i = -6; i <= 6; i++) {
      const hgt = Math.max(1, Math.round(9 - Math.abs(i) * 1.1 + Math.sin(t * 12 + i * 1.9) * 2.2 + Math.sin(t * 6.1 + i) * 1.5));
      for (let j = 0; j < hgt; j++) { const f = j / hgt; rr.pset(fx + i, fy - 19 - j, f < 0.3 ? C.fire4 : f < 0.6 ? C.fire3 : f < 0.85 ? C.fire2 : C.fire1); }
    }
    rr.em = 0;
  });
  B.light(x, y, z + 30, 150, [1.4, 0.8, 0.38], 0.25);
}

/** Bunches of herbs hung to dry along a wall. */
export function herbBundles(B, plane, u0, u1, z) {
  const { iso, r } = B;
  B.add(-1e5 + 8, () => {
    r.d = NO_DEPTH;
    const P = u => (plane === 'y' ? iso.p(u, 0.02, z) : iso.p(0.02, u, z));
    const [ax, ay] = P(u0), [bx, by] = P(u1);
    r.line(ax, ay, bx, by, C.wood2);
    const cols = [C.grass3, C.grass4, C.moss, C.purp3, C.gold2, C.grass2];
    for (let u = u0 + 0.25, i = 0; u < u1 - 0.1; u += 0.42, i++) {
      const [sx, sy] = P(u);
      r.pset(sx, sy + 1, C.wood1); r.pset(sx, sy + 2, C.wood1);
      const c = cols[i % cols.length];
      for (let j = 0; j < 9; j++) { const hw = j < 2 ? 1 : Math.min(3, 1 + (j >> 1)); for (let k = -hw; k <= hw; k++) if (hash2(k, j, i) < 0.75) r.pset(sx + k, sy + 3 + j, (k + j) & 1 ? c : darken(c, 0.75)); }
      r.hline(sx - 1, sx + 1, sy + 4, C.cream);
    }
  });
}

/** A stone bell-cote standing on top of the y=0 wall at u, with a swinging bell and a bird finial. */
export function bellCote(B, u, top, h = 44) {
  const { iso, r } = B;
  const z0 = top, z1 = top + h;
  B.add(-1.49e5, () => {
    const sw = (uu, z) => {
      const row = Math.floor(z / 6), s = (uu + (row & 1) * 0.3) / 0.6;
      if (frac(z / 6) < 0.16 || frac(s) < 0.06) return C.stone1;
      return hash2(Math.floor(s), row, 8) < 0.5 ? C.stone3 : C.stone4;
    };
    iso.box(u - 1.1, -0.5, z0, 2.2, 0.55, h, { top: C.stone2, left: sw, right: (a, b) => darken(sw(a, b), 0.7) }, NO_DEPTH);
    r.d = NO_DEPTH;
    // gable cap
    const A = iso.p(u - 1.25, 0.08, z1), Bp = iso.p(u + 1.25, 0.08, z1), T = iso.p(u, 0.08, z1 + 16);
    r.poly([A, T, Bp], C.stone4);
    const A2 = iso.p(u - 1.25, -0.55, z1), T2 = iso.p(u, -0.55, z1 + 16);
    r.poly([A2, T2, T, A], C.stone5);
    r.line(A[0], A[1], T[0], T[1], C.stone6); r.line(T[0], T[1], Bp[0], Bp[1], C.stone2);
    // arched opening
    iso.wallQuad('y', 0.06, u - 0.62, u + 0.62, z0 + 6, z1 - 6, (sx, sy) => {
      const [uu, z] = wallUZ(iso, 'y', 0.06, sx + 0.5, sy + 0.5);
      const du = Math.abs(uu - u) / 0.62, zs = z1 - 18;
      if (z > zs && du > Math.sqrt(Math.max(0, 1 - ((z - zs) / 12) ** 2))) return null;
      return du > 0.85 || z < z0 + 7.5 ? C.stone1 : C.void;
    });
  });
  // the bell (gently swaying) + gold bird finial
  B.anim(-1.48e5, (rr, t) => {
    rr.d = NO_DEPTH;
    const [hx, hy] = iso.p(u, 0.0, z1 - 10);
    const a = Math.sin(t * 0.9) * 0.12;
    rr.line(hx, hy - 1, hx, hy + 2, C.stone2);
    for (let j = 0; j < 14; j++) {
      const hw = Math.round(2 + j * 0.42 + (j > 11 ? 1.5 : 0)), cx = hx + Math.round(Math.sin(a) * (j + 3));
      for (let i = -hw; i <= hw; i++) rr.pset(cx + i, hy + 3 + j, i < -hw * 0.4 ? C.gold3 : i > hw * 0.5 ? C.gold1 : C.gold2);
    }
    rr.pset(hx + Math.round(Math.sin(a) * 18), hy + 19, C.wood2);
    const [fx, fy] = iso.p(u, 0.08, z1 + 16);
    rr.rect(fx, fy - 4, 1, 4, C.gold1);
    stampBird(rr, fx, fy - 8, C.gold2, Math.sin(t * 0.2) > 0);
  });
}

// ---------------------------------------------------------------- churchyard
/** Old mossy standing stone with a carved bird. */
export function oldStone(B, x, y, h = 15, seed = 1) {
  B.block(x - 0.25, y - 0.12, 0.5, 0.26);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S), lean = (hash2(seed, 3) - 0.5) * 0.25;
    for (let j = 0; j < H; j++) {
      const top = H - j, hw = top < 5 ? Math.round(Math.sqrt(Math.max(0, 25 - (5 - top) ** 2)) * 1.2) : 6;
      const cx = sx + Math.round(j * lean);
      for (let i = -hw; i <= hw; i++) {
        let c = i < -hw + 2 ? C.stone4 : i > hw - 2 ? C.stone1 : (hash2(i, j, seed) < 0.15 ? C.stone2 : C.stone3);
        if (j < 6 + hash2(i, seed, 5) * 6 && hash2(i, j, seed + 3) < 0.55) c = (i + j) & 1 ? C.moss : C.grass2;
        r.pset(cx + i, sy - j, c);
      }
    }
    const cx = sx + Math.round(H * 0.6 * lean);
    stampBird(r, cx, sy - Math.round(H * 0.62), C.stone1, seed & 1);
    r.hline(sx - 7, sx + 7, sy + 1, C.grass1);
  });
}

/** Stone bird bath; a little bird hops on the rim and drinks now and then. */
export function birdbath(B, x, y) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.25, y - 0.25, 0, 0.5, 0.5, 3, { top: C.stone3, left: C.stone3, right: C.stone2 }, key);
    iso.box(x - 0.09, y - 0.09, 3, 0.18, 0.18, 13, { left: (u, z) => (z < 8 && hash2(Math.floor(u * 20), Math.floor(z), 2) < 0.4 ? C.moss : C.stone4), right: C.stone2 }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, 17);
    for (let j = 0; j < 4; j++) r.hline(sx - 11 + j * 2, sx + 11 - j * 2, sy + j, j < 1 ? C.stone4 : C.stone2);
    r.ellipse(sx, sy, 12, 4.5, C.stone5);
    r.ellipse(sx, sy, 10, 3.5, C.blue2);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key;
    const [sx, sy] = iso.p(x, y, 17);
    rr.pset(sx - 3 + Math.round(Math.sin(t * 0.7) * 3), sy - 1, C.blue5);
    rr.pset(sx + 2, sy + 1, (Math.floor(t * 2) & 1) ? C.blue4 : C.blue3);
    const cyc = t % 7, dip = cyc > 3 && cyc < 3.6, hop = cyc > 5 && cyc < 5.3;
    const bx = sx + 9, by = sy - 3 - (hop ? 2 : 0);
    rr.rect(bx - 2, by - 2, 4, 3, C.rust); rr.pset(bx - 3, by - 1, C.wood1); rr.pset(bx - 3, by, C.wood1);
    rr.pset(bx - 1, by - 1, C.fire1);
    const hx = dip ? bx - 3 : bx - 2, hy = dip ? by : by - 3;
    rr.rect(hx, hy, 2, 2, C.wood2); rr.pset(hx - 1, hy + 1, C.gold2); rr.pset(hx, hy, C.ink);
    rr.pset(bx - 1, by + 1, C.wood1); rr.pset(bx + 1, by + 1, C.wood1);
  });
}

/** Straw bee skep on a little stand. */
export function skep(B, x, y) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.3, y - 0.3, 0, 0.6, 0.6, 6, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, 6);
    for (let j = 0; j < 17; j++) {
      const hw = Math.round(9 * Math.sqrt(Math.max(0, 1 - (j / 17) ** 2)) + 0.5);
      for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, (j % 3 === 0) ? C.sand1 : i < -hw * 0.3 ? C.sand3 : i > hw * 0.5 ? C.sand1 : C.sand2);
    }
    r.rect(sx - 1, sy - 3, 3, 3, C.ink);
  });
}
