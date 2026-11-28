// Lanternfall - deep-desert kit (the Singing Dunes): a voxel-space dune renderer that draws real
// rolling ridges with lit crests and per-pixel depth, a buried tomb gate, fire braziers, the bleached
// ribcage of something enormous, tumbleweeds, sand streaming off the crests and bronze wind-chimes.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken } from './props.js';
import { tombWall } from './desert.js';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
/** Pick from a colour ramp by lightness 0..1 with a 4x4 ordered dither. */
export function ditherRamp(ramp, l, sx, y) {
  const f = Math.max(0, Math.min(ramp.length - 1.001, l * (ramp.length - 1))), i0 = Math.floor(f);
  return ramp[f - i0 > BAYER[(y & 3) * 4 + (sx & 3)] ? i0 + 1 : i0];
}
const RAMP = ['wood2', 'wood3', 'wood4', 'sand1', 'wood5', 'gold2', 'sand2'].map(k => C[k]);

/**
 * Dune field. H(wx, wy) -> height in z units (0 = flat floor). Every screen column is walked front to
 * back (voxel-space style) so each pixel is drawn once; pixel depth = wx + wy, so moving things behind a
 * ridge are hidden by it. floor(wx, wy) gives the floor colour the dune feet blend into.
 */
export function duneField(B, H, floor, opts = {}) {
  const { iso, r } = B;
  const key = opts.key ?? -2.5e5, seed = opts.seed ?? 5;
  const vMax = opts.vMax ?? 40, vMin = opts.vMin ?? -16, DV = 1 / 12;
  const N = Math.ceil((vMax - vMin) / DV);
  B.add(key, () => {
    let prev = new Float32Array(N), cur = new Float32Array(N);
    for (let sx = -1; sx < r.w; sx++) {
      const u = (sx + 0.5 - iso.ox) / 24;
      for (let k = 0; k < N; k++) { const v = vMax - k * DV; cur[k] = Math.max(0, H((u + v) / 2, (v - u) / 2)); }
      if (sx >= 0) {
        let ybuf = r.h;
        for (let k = 0; k < N; k++) {
          const v = vMax - k * DV, wx = (u + v) / 2, wy = (v - u) / 2, h = cur[k];
          const top = iso.oy + v * 12 - h * S;
          if (top >= ybuf) continue;
          const yt = Math.max(0, Math.ceil(top));
          if (h > 0.5 && yt < ybuf) {
            const dHdv = k > 0 ? (cur[k - 1] - h) / DV : 0;        // height change toward the camera
            const dHdu = (h - prev[k]) * 24;                        // per world unit along u
            let lum = 0.66 + dHdu * 0.03 + dHdv * 0.01 - Math.max(0, Math.min(0.18, (10 - v) * 0.018));
            const rip = frac(wx * 1.15 + wy * 2.4 + fbm(wx * 0.4, wy * 0.4, seed) * 2.6 + h * 0.03);
            if (rip < 0.1) lum -= 0.09;
            else if (rip < 0.16) lum += 0.05;
            lum = Math.max(0.2, lum);
            const nt = k + 1 < N ? iso.oy + (v - DV) * 12 - cur[k + 1] * S : 1e9;
            const crest = nt >= yt && h > 4;                            // nothing further back rises above this: a crest
            const blend = h < 6 ? (h - 0.5) / 5.5 : 1;
            for (let y = yt; y < ybuf; y++) {
              r.d = v;
              if (blend < 1 && hash2(sx, y, seed) > blend) { r.pset(sx, y, floor(wx, wy)); continue; }
              let l = lum;
              if (crest && y - yt < 2) l = Math.max(l + 0.25, 0.8);
              if (opts.color) { const c = opts.color(l, Math.hypot(dHdu, dHdv), wx, wy, h, sx, y, crest && y - yt < 2); if (c != null) { r.pset(sx, y, c); continue; } }
              r.pset(sx, y, ditherRamp(RAMP, l, sx, y));
            }
          }
          ybuf = Math.min(ybuf, yt);
        }
      }
      [prev, cur] = [cur, prev];
    }
  });
}

/** One ridge of an amphitheatre of dunes: returns fn(wx, wy) -> height. crest(u) is the crest's v. */
export function duneRidge(crest, amp, front = 5, back = 1.6) {
  return (wx, wy) => {
    const u = wx - wy, v = wx + wy, d = v - crest(u), A = amp(u);
    if (d >= 0) { const f = 1 - d / (front instanceof Function ? front(u) : front); return f > 0 ? A * f * f * (3 - 2 * f) : 0; }
    const f = 1 + d / back; return f > 0 ? A * Math.pow(f, 0.7) : 0;
  };
}

/** Iron fire-brazier on a stone stand (flames animate, warm light). */
export function brazier(B, x, y, h = 26) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S);
    for (let j = 0; j < H; j++) {
      const hw = j < 4 ? 9 - j : j > H - 6 ? 5 + (j - (H - 6)) : 5;
      for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, i < -hw * 0.3 ? C.sand2 : i > hw * 0.4 ? C.wood3 : (j % 7 === 0 ? C.wood4 : C.sand1));
    }
    r.ellipse(sx, sy - H - 2, 13, 5, (a, b, dx, dy) => (dy < -0.4 ? C.stone2 : dx < 0 ? C.stone3 : C.stone1));
    r.ellipse(sx, sy - H - 3, 10, 3, C.ink);
    for (let i = -8; i <= 8; i += 4) r.pset(sx + i, sy - H - 3, C.fire1);
  });
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(x, y, h);
    rr.em = 1;
    for (let i = -8; i <= 8; i++) {
      const hgt = Math.max(1, Math.round(17 - Math.abs(i) * 1.7 + Math.sin(t * 12 + i * 1.9 + x) * 3 + Math.sin(t * 5.7 + i) * 2));
      for (let j = 0; j < hgt; j++) { const f = j / hgt; rr.pset(sx + i, sy - 4 - j, f < 0.3 ? C.fire4 : f < 0.6 ? C.fire3 : f < 0.85 ? C.fire2 : C.fire1); }
    }
    for (let k = 0; k < 3; k++) {                                                          // sparks
      const ph = (t * 0.9 + k * 0.33 + x * 0.1) % 1;
      rr.pset(sx + Math.round(Math.sin(t * 2 + k * 2) * 6 * ph), sy - 20 - Math.round(ph * 26), ph < 0.5 ? C.fire3 : C.fire1);
    }
    rr.em = 0;
  });
  B.light(x, y, h + 14, 120, [1.15, 0.68, 0.32], 0.3);
}

/**
 * Sandstone tomb gate half-swallowed by a dune: a tapering pylon wall along x, its face toward +y,
 * a dark stair going down, a carved winged sun over the door, sand drifted against its foot.
 * door: [u0, u1] along x. glow: a faint gold light breathing up out of the stair.
 */
export function tombGate(B, x, y, w = 4.6, d = 1.4, h = 80, door = [x + 1.8, x + 2.8], opts = {}) {
  B.block(x, y, w, d);
  B.block(x, y + d, door[0] - x, 0.35); B.block(door[1], y + d, x + w - door[1], 0.35);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const wall = tombWall(h + 10);
  const [du0, du1] = door, DH = opts.doorH ?? 46, fy = y + d;
  B.add(key, () => {
    iso.box(x, y, 0, w, d, h, {
      top: (wx, wy) => (hash2(Math.floor(wx * 6), Math.floor(wy * 6), 3) < 0.4 ? C.sand2 : C.gold2),
      left: (u, z) => {
        if (u > du0 - 0.18 && u < du1 + 0.18 && z < DH + 7 && !(u > du0 && u < du1 && z < DH)) return frac(z / 4) < 0.2 ? C.wood3 : C.sand3;   // door frame
        return wall(u, z);
      },
      right: (u, z) => darken(wall(u, z), 0.7),
    }, key, { edge: C.cream });
    r.d = key;
    // the stair opening: darkness with steps dropping away
    const P = (u, z) => iso.p(u, fy + 0.01, z);
    r.poly([P(du0, 0), P(du1, 0), P(du1, DH), P(du0, DH)], (sx, sy) => {
      const [, , z] = [0, 0, (P(du0, 0)[1] - sy + (sx - P(du0, 0)[0]) * 0.5) / S];
      const step = Math.floor(z / 5);
      if (z < 30 && frac(z / 5) < 0.18) return step < 2 ? C.wood3 : step < 4 ? C.wood2 : C.wood1;
      return z < 12 ? C.wood1 : C.ink;
    });
    // winged sun over the door
    const [cx, cy] = P((du0 + du1) / 2, DH + 18);
    r.ellipse(cx, cy, 6, 6, (a, b, dx, dy) => (dx + dy < -0.3 ? C.gold3 : C.gold2));
    for (const sd of [-1, 1]) for (let k = 0; k < 5; k++) {
      const len = 22 - k * 3;
      for (let i = 7; i < 7 + len; i++) r.pset(cx + sd * i, cy - 2 + k * 2 + Math.round((i - 7) * sd * 0.5) - Math.round((i - 7) * 0.08 * (4 - k)), k & 1 ? C.blue3 : C.gold2);
    }
    // sand drifted against the foot, spilling over the cornice
    for (const [u0, u1] of [[x - 0.6, du0 - 0.15], [du1 + 0.15, x + w + 0.5]]) {
      const n = Math.round((u1 - u0) * 30);
      for (let k = 0; k <= n; k++) {
        const u = u0 + (u1 - u0) * k / n, m = Math.sin(Math.PI * k / n), hh = (12 + 16 * vnoise(u * 1.3, 1, 7)) * m;
        const [bx, by] = iso.p(u, fy + 0.3, 0);
        for (let j = 0; j < hh * S; j++) r.pset(bx, by - j, j > hh * S - 2 ? C.sand3 : j > hh * S * 0.6 ? C.sand2 : (hash2(k, j, 4) < 0.3 ? C.wood5 : C.gold2));
      }
    }
    for (let k = 0; k < 40; k++) {
      const u = x + w * (0.1 + 0.8 * hash2(k, 1, 9)), hh = 3 + hash2(k, 2, 9) * 7;
      const [bx, by] = iso.p(u, y + d * 0.6, h);
      for (let j = 0; j < hh; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) < hh - j) r.pset(bx + i, by - j, j > hh - 2 ? C.sand3 : C.sand2);
    }
  });
  if (opts.glow !== false) {
    B.anim(key + 0.02, (rr, t) => {                                                       // breath of gold from below
      rr.d = key + 0.02;
      const [bx, by] = iso.p((du0 + du1) / 2, fy + 0.02, 0);
      const k = 0.5 + 0.5 * Math.sin(t * 1.3);
      rr.em = 1;
      for (let i = 0; i < 9; i++) {
        const ph = (t * 0.25 + i / 9) % 1, px = bx + Math.round((hash2(i, 1, 5) - 0.5) * (du1 - du0) * 20), py = by - 4 - Math.round(ph * DH * S * 0.9);
        if (ph < 0.85 && (i + Math.floor(t * 2)) % 3) rr.pset(px + Math.round(Math.sin(t * 2 + i) * 2), py, k > 0.6 ? C.gold3 : C.gold2);
      }
      rr.em = 0;
    });
    B.light((du0 + du1) / 2, fy + 0.4, 12, 90, [0.95, 0.7, 0.25], 0.2);
  }
}

/** The bleached ribcage (and great horned skull) of something enormous, half buried. Spine along x. */
export function ribcage(B, x0, x1, y, R = 1.5, H = 56, skull = true) {
  const { iso, r } = B;
  const N = Math.max(3, Math.round((x1 - x0) / 0.55));
  const bone = (lit, n) => (n > 0.86 ? C.stone3 : lit ? (n < 0.4 ? C.cream : C.sand3) : (n < 0.5 ? C.sand2 : C.stone4));
  for (let i = 0; i < N; i++) {
    const xi = x0 + (x1 - x0) * i / (N - 1), m = Math.sin(Math.PI * (0.15 + 0.85 * i / (N - 1))), hh = H * (0.45 + 0.55 * m), rr0 = R * (0.55 + 0.45 * m);
    B.block(xi - 0.12, y - 0.25, 0.24, 0.5);
    {
      const kk = xi + y;
      B.add(kk, () => {
        r.d = kk;
        for (let a = 0; a <= 1; a += 0.003) {                                               // a great curved tusk of a rib, curling back
          const zz = hh * Math.sin(a * Math.PI * 0.55) / Math.sin(Math.PI * 0.55), yy = y - rr0 * a * a * 1.1 + rr0 * 0.2 * Math.sin(a * Math.PI);
          const [px, py] = iso.p(xi, yy, zz);
          const th = Math.max(1, Math.round(5 - a * 3.6));
          for (let t = -th; t <= th; t++) r.pset(px + t, py, bone(t < 0, hash2(Math.round(a * 60), t, i)));
        }
      });
    }
  }
  const ks = x0 + y;
  B.block(x0 - 0.2, y - 0.2, x1 - x0 + 0.4, 0.4);
  B.add(ks + (x1 - x0) / 2, () => {                                                         // spine knuckles
    r.d = ks + (x1 - x0) / 2;
    for (let i = 0; i <= N * 3; i++) {
      const [px, py] = iso.p(x0 + (x1 - x0) * i / (N * 3), y, 4);
      r.ellipse(px, py, 4, 3, (a, b, dx, dy) => (dy < -0.3 ? C.cream : dx < 0 ? C.sand3 : C.stone4));
    }
  });
  if (!skull) return;
  const sxw = x0 - 1.3;
  B.block(sxw - 0.9, y - 0.9, 1.8, 1.8);
  B.add(sxw + y, () => {                                                                    // the skull, jaw sunk in sand
    r.d = sxw + y;
    const [cx, cy] = iso.p(sxw, y, 0);
    for (let j = 0; j < 30; j++) {
      const hw = Math.round(j < 10 ? 22 + j * 0.6 : 28 - (j - 10) * 0.9);
      for (let i = -hw; i <= hw; i++) r.pset(cx + i + Math.round(j * 0.3), cy - j, bone(i < 4, hash2(i >> 1, j >> 1, 33)));
    }
    for (const [ex, ey] of [[-9, 18], [9, 20]]) r.ellipse(cx + ex + 5, cy - ey, 5, 4, (a, b, dx, dy) => (dy < 0 ? C.ink : C.wood1));   // eye hollows
    for (let i = -10; i <= 10; i += 4) { r.rect(cx + i, cy - 7, 2, 5, C.cream); r.pset(cx + i, cy - 3, C.stone4); }               // teeth
    for (const sd of [-1, 1]) for (let k = 0; k < 34; k++) {                                // great curling horns
      const a = k / 34, px = cx + 6 + sd * (24 + a * 14 - a * a * 8), py = cy - 26 - a * 24 + a * a * 18;
      const th = Math.round(4 - a * 3);
      for (let t = -th; t <= th; t++) r.pset(Math.round(px + t * 0.3), Math.round(py + t), bone(t < 0, hash2(k, t, 8)));
    }
    r.ellipse(cx + 4, cy, 34, 6, (a, b, dx, dy) => (dy < -0.2 ? C.sand2 : C.gold2));            // drift
  });
}

/** Tumbleweeds bouncing along a line from (x0,y0) to (x1,y1), wrapping round. */
export function tumbleweeds(B, x0, y0, x1, y1, n = 2, period = 14, seed = 1) {
  const { iso } = B;
  B.anim(-1.2e5, (rr, t) => {
    for (let i = 0; i < n; i++) {
      const ph = (t / period + i / n + hash2(i, 1, seed) * 0.2) % 1;
      const off = (hash2(i, 2, seed) - 0.5) * 3;
      const px = x0 + (x1 - x0) * ph - off * 0.5, py = y0 + (y1 - y0) * ph + off * 0.5;
      const hop = Math.abs(Math.sin(t * 3.1 + i * 2)) * 10;
      rr.d = px + py;
      const [sx, sy] = iso.p(px, py, 0);
      rr.ellipse(sx, sy, 8, 3, (a, b, dx, dy) => (hash2(a, b, 2) < 0.5 ? null : C.wood2));           // a soft shadow
      const spin = t * 5 + i;
      const R = 7 + hash2(i, 3, seed) * 3, cy = sy - R - hop;
      for (let k = 0; k < 26; k++) {
        const a = spin + k * 0.9, b = k * 1.7 + i;
        const r1 = R * (0.4 + 0.6 * hash2(k, i, 4));
        rr.line(sx + Math.cos(a) * r1, cy + Math.sin(b) * r1 * 0.9, sx + Math.cos(a + 1.4) * R * 0.8, cy + Math.sin(b + 2.1) * R * 0.75, k % 3 ? C.wood4 : C.wood5);
      }
    }
  });
}

/** Sand streaming off a crest in the wind. pts: [[x, y, z], ...]; wind toward screen +x. */
export function sandStreamers(B, pts, seed = 1) {
  const { iso } = B;
  for (let p = 0; p < pts.length; p++) {
    const [x, y, z] = pts[p];
    B.anim(-1.3e5, (rr, t) => {
      rr.d = x + y + 0.5;
      const [sx, sy] = iso.p(x, y, z);
      const gust = 0.5 + 0.5 * Math.sin(t * 0.7 + p * 2.3);
      for (let k = 0; k < 40; k++) {
        const ph = (t * (0.45 + hash2(k, 1, p + seed) * 0.4) + hash2(k, 2, p + seed)) % 1;
        if (hash2(k, 3, p) > gust + 0.15) continue;
        const dx = ph * (60 + hash2(k, 4, p) * 50), dy = -ph * 10 - Math.sin(ph * 6 + k) * 3 + ph * ph * 16;
        const ox = (hash2(k, 5, p) - 0.5) * 30;
        rr.pset(sx + ox + dx, sy - 1 + dy, ph < 0.4 ? C.sand3 : C.sand2);
        if (ph < 0.25) rr.pset(sx + ox + dx - 1, sy - 1 + dy, C.sand2);
      }
    });
  }
}

/** Wind-chime arch: two weathered posts and a beam hung with bronze tubes that swing and catch the light. */
export function windChimes(B, x, y, w = 1.8, h = 62, n = 7, seed = 1) {
  B.block(x - 0.15, y - 0.15, 0.3, 0.3); B.block(x + w - 0.15, y - 0.15, 0.3, 0.3);
  const { iso, r } = B;
  const key = x + w / 2 + y;
  B.add(key, () => {
    for (const px of [x, x + w]) iso.box(px - 0.12, y - 0.12, 0, 0.24, 0.24, h, { top: C.wood4, left: (u, z) => (frac(z / 9 + u) < 0.1 ? C.wood2 : C.wood4), right: C.wood2 }, px + y);
    iso.box(x - 0.35, y - 0.1, h, w + 0.7, 0.2, 6, { top: C.wood5, left: C.wood3, right: C.wood2 }, key);
    r.d = key;
    for (const px of [x - 0.3, x + w + 0.3]) { const [a, b] = iso.p(px, y + 0.1, h + 3); r.rect(a - 1, b - 1, 3, 3, C.gold1); }
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    for (let i = 0; i < n; i++) {
      const u = x + w * (i + 0.5) / n;
      const [tx, ty] = iso.p(u, y, h);
      const L = 18 + Math.round(hash2(i, 1, seed) * 22), sw = Math.sin(t * 2.4 + i * 1.3) * 0.18 + Math.sin(t * 5.1 + i) * 0.05;
      const str = 6;
      for (let j = 0; j < str; j++) rr.pset(tx + Math.round(Math.sin(sw) * j), ty + j, C.stone2);
      const bx = tx + Math.sin(sw) * str, by = ty + str;
      const glint = Math.sin(t * 3 + i * 2.2) > 0.85;
      for (let j = 0; j < L; j++) {
        const px = Math.round(bx + Math.sin(sw) * j);
        rr.pset(px - 1, by + j, C.gold1); rr.pset(px, by + j, glint && j < 5 ? C.white : C.gold3); rr.pset(px + 1, by + j, C.gold2);
      }
    }
  });
}

/** A thin stream of sand trickling from a crack in the ceiling (top z) to a little heap on the floor. */
export function sandTrickle(B, x, y, top = 110, seed = 1) {
  const { iso, r } = B;
  B.add(x + y - 0.2, () => {
    r.d = x + y - 0.2;
    const [sx, sy] = iso.p(x, y, 0);
    for (let i = -7; i <= 7; i++) { const hh = Math.round(5 * (1 - (i / 8) ** 2)); for (let j = 0; j < hh; j++) r.pset(sx + i, sy - j + Math.round(Math.abs(i) * 0.2), j === hh - 1 ? C.sand2 : i < 0 ? C.gold2 : C.wood5); }
  });
  B.anim(x + y + 0.02, (rr, t) => {
    rr.d = x + y + 0.02;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(top * S), sway = Math.sin(t * 1.3 + seed) * 0.6;
    for (let j = 4; j < H; j++) {
      const ph = (j + t * 90) % 7;
      if (ph < 2 && hash2(j, Math.floor(t * 6), seed) < 0.6) continue;
      const px = sx + Math.round(sway * j / H + (hash2(j, Math.floor(t * 9), seed) - 0.5) * 1.2);
      rr.pset(px, sy - j, j > H - 8 ? C.wood5 : (j & 1 ? C.sand2 : C.gold2));
    }
    for (let k = 0; k < 4; k++) { const ph = (t * 3 + k * 0.25) % 1; rr.pset(sx + Math.round((k - 1.5) * ph * 6), sy - 5 - Math.round(Math.sin(ph * Math.PI) * 4), C.sand2); }   // splashes
  });
}
