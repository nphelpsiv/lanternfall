// Lanternfall - the Gloamreach kit: ash ground, dead lamp posts, drifting lost lanterns, the Lantern Tree,
// broken walls, moths, obsidian, and the dark gloam-glass of Vesper's Spire.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S, NO_DEPTH } from './raster.js';
import { frac, darken } from './props.js';
import { bareTree } from './forest.js';
import { statue, wallUZ } from './chapel.js';

/** Cracked grey ash ground. Some cracks glow faintly purple (the Gloam seeping up). */
export function ashGround(seed = 1, opts = {}) {
  const veinK = opts.veins ?? 1;
  return (wx, wy) => {
    const n = fbm(wx * 0.3, wy * 0.3, seed + 3), h = hash2(Math.floor(wx * 12), Math.floor(wy * 12), seed + 1);
    const patch = fbm(wx * 0.18 + 5, wy * 0.18, seed + 5);
    if (patch > 0.5) {
      // dried, cracked patches: jittered-grid cells, F2-F1 gives a crack network like dried mud
      const gx = Math.floor(wx * 1.5), gy = Math.floor(wy * 1.5);
      let f1 = 9, f2 = 9;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const cx = (gx + i + hash2(gx + i, gy + j, seed)) / 1.5, cy = (gy + j + hash2(gx + i, gy + j, seed + 7)) / 1.5;
        const d = Math.hypot(wx - cx, wy - cy);
        if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
      }
      const crack = f2 - f1, wob = (vnoise(wx * 6, wy * 6, seed) - 0.5) * 0.03;
      if (crack + wob < 0.035) {
        const v = fbm(wx * 0.15 + 3, wy * 0.15, seed + 11);
        if (veinK > 0 && v > 0.66 - 0.06 * veinK) return crack < 0.018 ? C.purp3 : C.purp2;   // glowing gloam vein
        return C.stone1;
      }
      if (crack < 0.07 && h < 0.5) return C.stone2;
    }
    if (n > 0.64) return h < 0.6 ? C.stone4 : C.stone3;                                // ash drifts
    if (h < 0.012) return C.stone5;                                                   // flakes
    if (h > 0.985) return C.dusk;
    return n > 0.5 ? (h < 0.35 ? C.stone2 : C.stone3) : n > 0.36 ? (h < 0.55 ? C.stone2 : C.stone3) : (h < 0.6 ? C.stone2 : C.dusk);
  };
}

/** The old Lantern Road: big square cobbles, sunk and half-buried in ash. axis 'y' = runs along y. */
export function lanternRoad(x0, x1, seed = 4) {
  return (wx, wy) => {
    if (wx < x0 || wx > x1) return null;
    const bur = fbm(wx * 0.6, wy * 0.6, seed);
    if (bur > 0.62) return null;                                                     // drifted over with ash
    const u = wx * 2.2, v = wy * 2.2 + (Math.floor(wx * 2.2) & 1) * 0.5, fu = frac(u), fv = frac(v);
    if (fu < 0.1 || fv < 0.1) return C.stone1;
    const h = hash2(Math.floor(u), Math.floor(v), seed);
    if (wx - x0 < 0.12 || x1 - wx < 0.12) return C.stone2;
    return bur > 0.54 ? C.stone3 : h < 0.3 ? C.stone3 : h < 0.85 ? C.stone4 : C.stone2;
  };
}

/** A tall iron lamp post whose lantern went out long ago: cracked glass, bent arm. tilt leans it. */
export function deadLamp(B, x, y, h = 60, seed = 1, tilt = 0) {
  const { iso, r } = B;
  const key = x + y + 0.1;
  B.block(x - 0.12, y - 0.12, 0.3, 0.3);
  B.add(key, () => {
    r.d = key;
    iso.box(x - 0.12, y - 0.12, 0, 0.3, 0.3, 5, { top: C.stone2, left: C.stone2, right: C.stone1 }, key);
    const [bx, by] = iso.p(x + 0.03, y + 0.03, 5);
    const tx = bx + Math.round(tilt * h * S), ty = by - h * S;
    r.line(bx, by, tx, ty, C.ink); r.line(bx + 1, by, tx + 1, ty, C.stone2);
    // a curled arm with the lantern hanging off it
    const dir = hash2(seed, 2, 3) < 0.5 ? -1 : 1;
    for (let i = 0; i < 9; i++) r.pset(tx + dir * i, ty - Math.round(Math.sin(i / 8 * Math.PI) * 3), C.ink);
    const lx = tx + dir * 8, ly = ty + 2;
    r.line(lx, ly - 1, lx, ly + 2, C.ink);
    r.rect(lx - 3, ly + 2, 7, 1, C.ink); r.rect(lx - 3, ly + 12, 7, 1, C.ink);
    for (let j = 3; j < 12; j++) for (let i = -2; i <= 2; i++) {
      const c = hash2(i + 9, j, seed) < 0.18 ? C.stone4 : (i + j + seed) % 5 === 0 ? C.ghost1 : C.shadow;
      r.pset(lx + i, ly + j, c);
    }
    r.line(lx - 2, ly + 4, lx + 1, ly + 9, C.stone4);                                 // a crack in the glass
    r.rect(lx - 3, ly + 3, 1, 9, C.ink); r.rect(lx + 3, ly + 3, 1, 9, C.ink);
  });
}

/** Paper/glass lanterns that drift and bob in the air, lost and still faintly glowing. */
export function lostLanterns(B, list, seed = 1) {
  const { iso } = B;
  for (const [i, L] of list.entries()) {
    const col = L.col || (i % 3 === 0 ? [0.95, 0.6, 1.0] : [1.1, 0.75, 0.42]);
    B.light(L.x, L.y, L.z, L.r ?? 70, col, 0.25);
  }
  B.anim(1e4, (rr, t) => {
    rr.em = 1;
    for (const [i, L] of list.entries()) {
      const ph = i * 1.7 + seed;
      const dx = Math.sin(t * 0.21 + ph) * 0.35, dy = Math.cos(t * 0.17 + ph * 1.3) * 0.35, dz = Math.sin(t * 0.8 + ph) * 4;
      const [sx, sy] = iso.p(L.x + dx, L.y + dy, L.z + dz);
      rr.d = L.x + L.y + 0.5;
      const purple = i % 3 === 0;
      const body = purple ? [C.purp3, C.purp4, C.pink2] : [C.fire1, C.fire2, C.fire3];
      const s = L.s ?? 1, w = Math.round(3 * s), hh = Math.round(5 * s);
      for (let j = -hh; j <= hh; j++) {
        const ww = Math.round(w * Math.sqrt(1 - (j / (hh + 0.5)) ** 2));
        for (let k = -ww; k <= ww; k++) rr.pset(sx + k, sy + j, Math.abs(k) === ww ? body[0] : (j === 0 || Math.abs(j) === Math.round(hh / 2)) ? body[0] : body[1]);
      }
      rr.pset(sx, sy, body[2]); if (Math.sin(t * 9 + ph) > 0) rr.pset(sx, sy - 1, C.white);
      rr.em = 0;
      rr.rect(sx - 1, sy - hh - 1, 3, 1, C.ink); rr.rect(sx - 1, sy + hh + 1, 3, 1, C.ink);
      if (i % 2) rr.pset(sx, sy + hh + 2 + (Math.floor(t * 3 + i) & 1), purple ? C.purp2 : C.fire1);   // a dangling tassel
      rr.em = 1;
    }
    rr.em = 0;
  });
}

/** The Lantern Tree: a huge ash-grey dead tree hung with dozens of lost lanterns on threads. */
export function lanternTree(B, x, y, h = 150, seed = 3) {
  const { iso } = B;
  bareTree(B, x, y, h, seed, ['stone1', 'stone2', 'stone0'], 8);
  const hang = [];
  for (let i = 0; i < 16; i++) {
    const a = hash2(i, 1, seed) * Math.PI - Math.PI / 2 + (hash2(i, 5, seed) - 0.5);
    const rad = 18 + hash2(i, 2, seed) * 58;
    hang.push({ dx: Math.sin(a) * rad, dy: -h * S * (0.5 + hash2(i, 3, seed) * 0.42) + Math.abs(Math.sin(a)) * 18, len: 4 + Math.floor(hash2(i, 4, seed) * 10), purple: hash2(i, 6, seed) < 0.3 });
  }
  const key = x + y + 0.25;
  const [bx, by] = iso.p(x, y, 0);
  B.light(x, y, h * 0.62, 190, [1.0, 0.68, 0.55], 0.12);
  B.anim(key, (rr, t) => {
    rr.d = key;
    for (const [i, L] of hang.entries()) {
      const sw = Math.sin(t * 1.1 + i * 0.9) * 1.4;
      const ax = Math.round(bx + L.dx), ay = Math.round(by + L.dy);
      const lx = Math.round(ax + sw), ly = ay + L.len;
      rr.line(ax, ay, lx, ly, C.stone4);
      rr.em = 1;
      const [c0, c1] = L.purple ? [C.purp3, C.purp4] : [C.fire1, C.fire2];
      rr.rect(lx - 2, ly + 1, 5, 6, c1); rr.rect(lx - 2, ly + 1, 1, 6, c0); rr.rect(lx + 2, ly + 1, 1, 6, c0);
      if (Math.sin(t * 2.3 + i * 2.1) > -0.3) rr.pset(lx, ly + 3, L.purple ? C.pink2 : C.fire4);
      rr.em = 0;
      rr.rect(lx - 2, ly, 5, 1, C.ink); rr.rect(lx - 1, ly + 7, 3, 1, C.ink);
    }
  });
}

/** A broken wall of grey stone with a jagged top. axis 'x' = runs along x at y=fixed. */
export function ruinWall(B, axis, a0, a1, fixed, h = 40, seed = 1, T = 0.36) {
  const { iso } = B;
  const prof = (u) => h * (0.3 + 0.7 * vnoise(u * 1.4, 0.5, seed)) * (hash2(Math.floor(u * 3), 1, seed) < 0.15 ? 0.6 : 1);
  const tex = (u, z) => {
    if (z > prof(u)) return null;
    const row = Math.floor(z / 5), s = (u + (row & 1) * 0.2) * 2.5, fz = z / 5 - row;
    if (fz < 0.18 || frac(s) < 0.08) return C.stone1;
    const hh = hash2(Math.floor(s), row, seed);
    return z > prof(u) - 3 ? C.stone4 : hh < 0.35 ? C.stone2 : hh < 0.9 ? C.stone3 : C.dusk;
  };
  for (let a = a0; a < a1 - 1e-6; a += 1) {
    const d = Math.min(1, a1 - a);
    if (axis === 'x') {
      const key = a + d / 2 + fixed + T / 2;
      B.block(a, fixed, d, T);
      B.add(key, () => iso.box(a, fixed, 0, d, T, h, { top: () => null, left: (u, z) => tex(u, z), right: (u, z) => (z > prof(a + d) ? null : frac(z / 5) < 0.18 ? C.stone1 : C.stone2) }, key));
    } else {
      const key = fixed + T / 2 + a + d / 2;
      B.block(fixed, a, T, d);
      B.add(key, () => iso.box(fixed, a, 0, T, d, h, { top: () => null, right: (u, z) => tex(u, z), left: (u, z) => (z > prof(a + d) ? null : frac(z / 5) < 0.18 ? C.stone1 : C.stone2) }, key));
    }
  }
}

/** A lone stone chimney left standing from a house that is gone. */
export function chimney(B, x, y, h = 70, seed = 2) {
  const { iso } = B;
  const key = x + y + 0.5;
  B.block(x, y, 0.9, 0.9);
  const tex = (u, z) => { const row = Math.floor(z / 5), s = (u + (row & 1) * 0.2) * 3; return z / 5 - row < 0.2 || frac(s) < 0.1 ? C.stone1 : hash2(Math.floor(s), row, seed) < 0.4 ? C.stone2 : C.stone3; };
  B.add(key, () => {
    iso.box(x, y, 0, 0.9, 0.9, h, { top: C.ink, left: (u, z) => tex(u, z), right: (u, z) => darken(tex(u, z), 0.75) }, key);
    iso.box(x - 0.08, y - 0.08, h, 1.06, 1.06, 4, { top: C.stone3, left: C.stone3, right: C.stone2 }, key, { edge: C.stone4 });
    // the hearth opening at the bottom
    iso.box(x + 0.92, y + 0.15, 0, 0.0, 0.6, 18, { right: (u, z) => (z < 16 ? (z < 3 ? C.stone4 : C.ink) : null) }, key + 0.01);
  });
}

/** Grey moths fluttering round a point. */
export function moths(B, x, y, z, R = 0.6, n = 5, seed = 1) {
  const { iso } = B;
  B.anim(x + y + 0.6, (rr, t) => {
    rr.d = x + y + 0.6;
    for (let i = 0; i < n; i++) {
      const a = t * (0.9 + hash2(i, 1, seed) * 0.8) * (i & 1 ? 1 : -1) + i * 2.1;
      const rr0 = R * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
      const [sx, sy] = iso.p(x + Math.cos(a) * rr0, y + Math.sin(a) * rr0, z + Math.sin(t * 2.6 + i * 1.3) * 6);
      const flap = Math.floor(t * 18 + i * 3) & 1;
      rr.pset(sx, sy, C.stone5);
      if (flap) { rr.pset(sx - 1, sy - 1, C.ghost2); rr.pset(sx + 1, sy - 1, C.ghost2); }
      else { rr.pset(sx - 1, sy, C.stone4); rr.pset(sx + 1, sy, C.stone4); }
    }
  });
}

/** A circle of cold stones round a fire of purple gloam-flame that gives no warmth. */
export function gloamFire(B, x, y) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.4, y - 0.4, 0.8, 0.8);
  B.add(key, () => {
    r.d = key;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, [sx, sy] = iso.p(x + Math.cos(a) * 0.42, y + Math.sin(a) * 0.42, 0);
      r.rect(sx - 2, sy - 2, 4, 3, C.stone3); r.hline(sx - 2, sx + 1, sy - 2, C.stone4);
    }
    const [cx, cy] = iso.p(x, y, 0);
    r.line(cx - 6, cy, cx + 5, cy - 2, C.ink); r.line(cx - 4, cy - 3, cx + 6, cy + 1, C.stone1);
  });
  B.anim(key + 0.01, (rr, t) => {
    const [cx, cy] = iso.p(x, y, 0);
    rr.d = key + 0.01; rr.em = 1;
    for (let j = 0; j < 16; j++) {
      const f = j / 16, wv = Math.round(Math.sin(t * 6 + j * 0.7) * f * 2.4);
      const hw = Math.max(0, Math.round((1 - f) * 4.4 - 0.4));
      for (let i = -hw; i <= hw; i++) rr.pset(cx + i + wv, cy - 2 - j, f < 0.3 ? C.pink2 : f < 0.6 ? C.purp4 : C.purp3);
    }
    rr.em = 0;
  });
  B.light(x, y, 10, 110, [0.75, 0.4, 1.1], 0.3);
}

/** A brazier on a tall obsidian stand, burning with cold purple gloam-flame. */
export function gloamBrazier(B, x, y, h = 30) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  B.add(key, () => {
    iso.box(x - 0.32, y - 0.32, 0, 0.64, 0.64, 4, { top: C.dusk, left: C.shadow, right: C.ink }, key, { edge: C.stone1 });
    iso.box(x - 0.16, y - 0.16, 4, 0.32, 0.32, h - 8, { top: C.dusk, left: (u, z) => (frac(z / 8) < 0.15 ? C.purp1 : C.shadow), right: C.ink }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, h);
    r.ellipse(sx, sy - 1, 11, 5, (a, b, dx, dy) => (dy > 0.1 ? C.ink : dx * dx + dy * dy > 0.6 ? C.stone1 : C.purp0));
    r.hline(sx - 11, sx + 11, sy - 1, C.stone2);
    for (const dx of [-12, 12]) { r.pset(sx + dx, sy - 3, C.stone2); r.pset(sx + dx, sy - 4, C.stone2); }
  });
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(x, y, h);
    rr.d = key + 0.01; rr.em = 1;
    for (const [ox, sc, ph] of [[-4, 0.7, 0], [0, 1, 1.7], [4, 0.75, 3.1]]) {
      const n = Math.round(22 * sc);
      for (let j = 0; j < n; j++) {
        const f = j / n, wv = Math.round(Math.sin(t * 7 + j * 0.6 + ph) * f * 2.5);
        const hw = Math.max(0, Math.round((1 - f) * 4.5 * sc - 0.3));
        for (let i = -hw; i <= hw; i++) rr.pset(sx + ox + i + wv, sy - 3 - j, f < 0.25 ? C.pink2 : f < 0.55 ? C.purp4 : C.purp3);
      }
    }
    const s = (t * 14) % 30; rr.pset(sx + Math.round(Math.sin(t * 2) * 5), sy - 26 - s, C.purp4);
    rr.em = 0;
  });
  B.light(x, y, h + 18, 150, [0.8, 0.42, 1.2], 0.3);
}

/** A moth-winged knight in pale stone: armoured figure on a plinth, great dark moth wings spread behind. */
export function mothKnight(B, x, y, opts = {}) {
  const { iso, r } = B;
  const ped = opts.ped ?? 10, sc = opts.scale ?? 1.5, key = x + y;
  B.add(key - 0.01, () => {
    r.d = key - 0.01;
    const [bx, by] = iso.p(x, y, ped);
    const cy = by - Math.round(24 * sc);
    for (const side of [-1, 1]) {
      // each wing is a tilted ellipse: the upper one big and swept up, the lower one small and drooping
      const wing = (cx, cy0, rx, ry, th, upper) => {
        const R = Math.ceil(Math.max(rx, ry)) + 1, cs = Math.cos(th), sn = Math.sin(th);
        for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
          const lx = i * cs + j * sn, ly = -i * sn + j * cs;
          const e = (lx / rx) ** 2 + (ly / ry) ** 2;
          if (e > 1) continue;
          const px = Math.round(cx + i), py = Math.round(cy0 + j);
          const ang = Math.atan2(py - cy, (px - bx) * side);
          let c = e > 0.8 ? C.ink : frac(ang * 2.2) < 0.07 ? C.ink : e > 0.55 ? C.dusk : C.shadow;
          if (upper) { const ev = Math.hypot(lx / rx - 0.3 * side * side, ly / ry + 0.05); if (ev < 0.3) c = ev < 0.12 ? C.ink : ev < 0.2 ? C.purp3 : C.purp1; }   // the eye-spot
          else if (e > 0.62 && e <= 0.8) c = C.purp1;
          r.pset(px, py, c);
        }
      };
      wing(bx + side * 15 * sc, cy - 9 * sc, 17 * sc, 10 * sc, side * -0.6, true);
      wing(bx + side * 9 * sc, cy + 8 * sc, 10 * sc, 6 * sc, side * 0.5, false);
    }
  });
  statue(B, x, y, { race: 'human', cls: 'knight', outfit: { main: 'stone5', hat: 'helm', weapon: 'sword', cape: 'stone2' } }, { ped, scale: sc });
}

/** Polished obsidian masonry for the Spire: big blocks, faint purple glints, glowing seams. */
export function obsidianWall(top = 160, seed = 1) {
  return (u, z) => {
    const row = Math.floor(z / 16), fz = z / 16 - row;
    const s = (u + (row & 1) * 0.6) / 1.2, seg = Math.floor(s), fu = s - seg;
    if (fz < 0.08 || fu < 0.04) {
      return vnoise(u * 0.7, z * 0.04, seed) > 0.68 ? C.purp3 : C.void;                             // seams, some glowing
    }
    const h = hash2(seg, row, seed);
    let c = h < 0.4 ? C.ink : h < 0.85 ? C.shadow : C.dusk;
    if (fz > 0.86) c = C.purp1;                                                                      // bevel catching the glow
    if (fu > 0.9) c = C.void;
    if (frac(u * 0.9 + z * 0.02 + h) < 0.02 && fz > 0.2) c = C.purp0;                                // a glassy streak
    if (z > top - 30) { const k = Math.max(0, (top - z) / 30); if (hash2(Math.floor(u * 24), Math.floor(z), 3) > k) c = C.void; }
    return c;
  };
}

/** The great gates of the Spire: a pointed arch of black doors with a silver moth and a lantern-shaped lock. */
export function spireGate(B, plane, u0, u1, h = 110) {
  const { iso, r } = B;
  const k = 0.02, mid = (u0 + u1) / 2, hw = (u1 - u0) / 2, side = h * 0.62;
  const inArch = (u, z, pad = 0) => {
    const nu = Math.abs(u - mid) / (hw + pad);
    if (nu >= 1) return false;
    const top = side + pad * 10 + (h - side + pad * 10) * Math.sqrt(Math.max(0, 1 - nu * nu * 1.4));
    return z < top;
  };
  B.add(-1e5 + 6, () => {
    r.d = NO_DEPTH;
    iso.wallQuad(plane, k, u0 - 0.7, u1 + 0.7, 0, h + 20, (sx, sy) => {
      const [u, z] = wallUZ(iso, plane, k, sx, sy);
      if (inArch(u, z)) {
        const ax = Math.abs(u - mid);
        if (ax < 0.04) return C.void;                                                                 // the seam between the leaves
        // the silver moth across both leaves
        const eU = ((ax - 0.72) / 0.62) ** 2 + ((z - 80 - (ax - 0.72) * 14) / 17) ** 2;              // upper wings, swept up
        const eL = ((ax - 0.5) / 0.42) ** 2 + ((z - 56 + (ax - 0.5) * 8) / 11) ** 2;                 // lower wings
        if (ax > 0.1 && (eU < 1 || eL < 1)) {
          const e = eU < 1 ? eU : eL;
          if (e > 0.78) return C.stone4;                                                              // silver rim
          if (eU < 1 && Math.hypot((ax - 0.82) / 0.62, (z - 82) / 17) < 0.28) return Math.hypot((ax - 0.82) / 0.62, (z - 82) / 17) < 0.14 ? C.ink : C.stone3;
          return frac(Math.atan2(z - 68, ax) * 2.4) < 0.08 ? C.stone2 : C.stone1;
        }
        if (ax < 0.1 && z > 44 && z < 92) return C.stone4;                                            // the moth's body
        if (Math.hypot(ax / 0.13, (z - 95) / 4) < 1) return C.stone4;
        if (frac((u - u0) * 1.6) < 0.06) return C.shadow;                                             // panels
        if (Math.abs(z - 20) < 1.2 || Math.abs(z - side - 8) < 1.2) return frac(u * 5) < 0.2 ? C.stone4 : C.stone2;   // iron bands + studs
        return hash2(Math.floor(u * 8), Math.floor(z / 4), 3) < 0.08 ? C.dusk : C.ink;
      }
      if (inArch(u, z, 0.45)) {                                                                       // the arch frame
        const ring = Math.floor((u + z * 0.05) * 2.2);
        return frac((u + z * 0.05) * 2.2) < 0.1 ? C.void : ring & 1 ? C.stone1 : C.dusk;
      }
      return null;
    });
  });
  // the lantern-shaped lock glows and breathes; four little sockets wait for the Ember Shards
  B.anim(-1e5 + 7, (rr, t) => {
    const P = (u, z) => (plane === 'x' ? iso.p(k, u, z) : iso.p(u, k, z));
    const [lx, ly] = P(mid, 36);
    rr.d = NO_DEPTH + 1; rr.em = 1;
    const g = 0.5 + 0.5 * Math.sin(t * 1.6);
    rr.rect(lx - 2, ly - 12, 5, 1, C.stone4);
    for (let j = 0; j < 10; j++) { const w = j < 2 || j > 7 ? 1 : 2; for (let i = -w; i <= w; i++) rr.pset(lx + i, ly - 11 + j, g > 0.5 && Math.abs(i) < 2 && j > 2 && j < 8 ? C.pink2 : C.purp3); }
    rr.pset(lx, ly - 6, C.white);
    for (const [i, du] of [[0, -0.9], [1, -0.45], [2, 0.45], [3, 0.9]]) { const [px, py] = P(mid + du, 26); rr.rect(px - 1, py - 1, 3, 3, Math.sin(t * 2 + i) > 0.7 ? C.purp4 : C.purp1); }
    rr.em = 0;
  });
  B.light(plane === 'x' ? 0.8 : mid, plane === 'x' ? mid : 0.8, 40, 180, [0.8, 0.42, 1.15], 0.2);
}

/** A starry purple void (the bottom of the abyss, or the sky). */
export function starVoid(seed = 1) {
  return (wx, wy) => {
    const n = fbm(wx * 0.12, wy * 0.12, seed), m = fbm(wx * 0.3 + 4, wy * 0.3, seed + 2);
    const h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), seed + 3);
    if (h > 0.996) return C.white;
    if (h > 0.988) return n > 0.5 ? C.purp4 : C.ghost2;
    if (n * 0.7 + m * 0.4 > 0.72) return h < 0.5 ? C.purp1 : C.purp0;
    if (n > 0.5) return h < 0.3 ? C.purp0 : C.void;
    return h < 0.2 ? C.blue0 : C.void;
  };
}

/** Makes a cliff face (painted at depth faceKey) fall away into a starry purple void, with drifting mist. */
export function abyssFade(B, faceKey = -2.5e5, start = 8, span = 26) {
  let idx = null, base = null, dist = null;
  B.anim(faceKey + 0.1, (rr, t) => {
    if (!idx) {
      const list = [], ds = [];
      for (let sx = 0; sx < rr.w; sx++) {
        let run = -1;
        for (let sy = 0; sy < rr.h; sy++) {
          const i = sy * rr.w + sx;
          if (rr.depth[i] === faceKey) { run++; if (run > start) { list.push(i); ds.push(run); } } else run = -1;
        }
      }
      idx = Int32Array.from(list); dist = Int16Array.from(ds);
      base = new Uint32Array(idx.length);
      for (let k = 0; k < idx.length; k++) {
        const i = idx[k], sx = i % rr.w, sy = (i / rr.w) | 0;
        const n = fbm(sx * 0.02, sy * 0.035, 7), m = fbm(sx * 0.06 + 3, sy * 0.08, 8), h = hash2(sx, sy, 5);
        base[k] = h > 0.997 ? C.white : h > 0.99 ? (n > 0.5 ? C.purp4 : C.ghost2) : n * 0.7 + m * 0.4 > 0.74 ? (h < 0.5 ? C.purp1 : C.purp0) : n > 0.52 ? (h < 0.3 ? C.purp0 : C.void) : C.void;
      }
    }
    const col = rr.color;
    for (let k = 0; k < idx.length; k++) {
      const i = idx[k], sx = i % rr.w, sy = (i / rr.w) | 0, d = dist[k] - start;
      const f = Math.min(1, d / span), b = BAYER4[(sy & 3) * 4 + (sx & 3)];
      if (f < b) continue;
      let c = base[k];
      if (c === C.white && Math.sin(t * 3 + sx * 1.7 + sy) < -0.6) c = C.ghost1;                // twinkle
      const mist = vnoise(sx * 0.04 + t * 0.15, sy * 0.1, 3) * (1 - Math.min(1, d / 90));
      if (mist > 0.62 && ((sx + sy) & 1)) c = C.purp2; else if (mist > 0.5 && !((sx + sy) & 3)) c = C.purp1;
      col[i] = c;
    }
  });
}
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
