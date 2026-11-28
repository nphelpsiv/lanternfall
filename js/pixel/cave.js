// Lanternfall - cave kit (sea grottoes, crystal caverns, tombs): rough rock walls with a ragged top,
// stalagmites, glowing crystal clusters, treasure heaps that glint, a pirate-ish flag, and the
// pedestal that holds one of the Dawnlantern's shards.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken } from './props.js';

/** Rock wall texture fn(u, z) for iso.box faces; returns null above a ragged ceiling line (the void shows). */
export function caveWall(top = 100, seed = 1, opts = {}) {
  const wet = opts.wet ?? true, tint = opts.tint;
  return (u, z) => {
    const prof = top - 8 + Math.sin(u * 1.7 + seed) * 7 + Math.sin(u * 4.3 + seed * 2) * 4 + (vnoise(u * 2, seed, seed) - 0.5) * 10;
    if (z > prof) return null;
    // rough rock: mottled body, slanting strata with lit ledges, the odd vertical fissure
    const m = vnoise(u * 3.2, z / 8, seed) * 0.65 + vnoise(u * 9, z / 3, seed + 9) * 0.35, n = m;
    let c = m < 0.36 ? C.stone2 : m < 0.6 ? C.stone3 : C.stone4;
    const lf = frac((z + u * 3.5 + fbm(u * 0.7, seed, seed + 1) * 16) / 11);
    if (lf < 0.07) c = C.stone1;
    else if (lf < 0.14) c = m > 0.45 ? C.stone5 : C.stone4;
    if (frac(u * 1.25 + fbm(z * 0.04, u * 0.3, seed + 2) * 0.9) < 0.02) c = C.stone1;
    const sp = hash2(Math.floor(u * 24), Math.floor(z / 2), seed + 3);
    if (sp < 0.08) c = darken(c, 0.75);
    if (tint && n > 0.66 && sp > 0.55) c = C[tint];
    if (wet && z < 16 && hash2(Math.floor(u * 22), Math.floor(z), seed + 4) < 0.65 - z / 30) c = (Math.floor(u * 22) + Math.floor(z)) & 1 ? C.teal1 : C.moss;
    if (z > prof - 14) c = darken(c, 0.5 + 0.5 * (prof - z) / 14);                                        // fades into the dark above
    return c;
  };
}

/** Stalagmite: a tapering cone of drippy rock. */
export function stalagmite(B, x, y, h = 30, seed = 1, cols = ['stone4', 'stone3', 'stone2']) {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const { iso, r } = B;
  const key = x + y;
  const [c0, c1, c2] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S), W = 5 + h * 0.12;
    for (let j = 0; j < H; j++) {
      const hw = Math.round(W * Math.pow(1 - j / H, 0.8) + (j < 3 ? 2 : 0));
      for (let i = -hw; i <= hw; i++) {
        const f = i / Math.max(1, hw);
        let c = f < -0.35 ? c0 : f < 0.4 ? c1 : c2;
        if (frac(j / 5 + hash2(i, 1, seed) * 0.3) < 0.15) c = darken(c, 0.85);
        r.pset(sx + i, sy - j, c);
      }
    }
    r.ellipse(sx, sy, W + 3, 3, (a, b, dx, dy) => (dy < 0 ? null : c2));
  });
}

/** Cluster of glowing crystals (emissive), optionally pulsing. */
export function crystals(B, x, y, n = 5, seed = 1, cols = ['blue4', 'blue5', 'blue6'], light = [0.5, 0.8, 1.3], size = 1) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  const [c0, c1, c2] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const shards = [];
    for (let i = 0; i < n; i++) shards.push([(hash2(i, 1, seed) - 0.5) * 22 * size, (hash2(i, 2, seed) - 0.5) * 8 * size, (12 + hash2(i, 3, seed) * 26) * size, (hash2(i, 4, seed) - 0.5) * 0.9, 2 + Math.round(hash2(i, 5, seed) * 3 * size)]);
    shards.sort((a, b) => a[1] - b[1]);
    const [sx, sy] = iso.p(x, y, 0);
    r.em = 1;
    for (const [dx, dy, h, lean, w] of shards) {
      const bx = sx + dx, by = sy + dy;
      for (let j = 0; j < h; j++) {
        const hw = Math.max(0, Math.round(w * (j > h - w * 2 ? (h - j) / (w * 2) : 1)));
        const cx = bx + lean * j;
        for (let i = -hw; i <= hw; i++) r.pset(Math.round(cx + i), by - j, i < 0 ? c2 : i === 0 ? c1 : c0);
      }
    }
    r.em = 0;
  });
  B.light(x, y, 14, 80, light, 0.15);
}

/** Heap of coins and trinkets that glints. */
export function treasurePile(B, x, y, s = 1, seed = 1) {
  B.block(x - 0.5 * s, y - 0.5 * s, s, s);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = 18 * s, H = 14 * s;
    for (let j = 0; j < H; j++) {
      const hw = Math.round(rx * Math.sqrt(1 - j / H));
      for (let i = -hw; i <= hw; i++) {
        const n = hash2(i, j, seed);
        r.pset(sx + i, sy - j + Math.round(Math.abs(i) * 0.15), n < 0.15 ? C.gold1 : n > 0.85 ? C.gold3 : i < -hw * 0.3 ? C.gold3 : i > hw * 0.5 ? C.gold1 : C.gold2);
      }
    }
    // trinkets: a goblet, a crown, a pearl string, a gem
    r.rect(sx - 6, sy - H - 6, 3, 6, C.gold2); r.hline(sx - 8, sx - 2, sy - H - 7, C.gold3); r.pset(sx - 5, sy - H, C.gold1);
    for (let i = -4; i <= 4; i += 2) r.pset(sx + 6 + i, sy - H - 2 - (i % 4 === 0 ? 2 : 0), C.gold3);
    r.hline(sx + 2, sx + 10, sy - H, C.gold2);
    for (let i = 0; i < 6; i++) r.pset(sx - rx * 0.6 + i * 2, sy - 3 + (i & 1), C.white);
    r.rect(sx + rx * 0.4, sy - 6, 3, 3, C.red4); r.pset(sx + rx * 0.4, sy - 6, C.pink2);
    r.rect(sx - rx * 0.2, sy - H * 0.5, 2, 2, C.blue5);
  });
  B.anim(key + 0.01, (rr, t) => {                                                         // glints
    rr.d = key + 0.01; rr.em = 1;
    const [sx, sy] = iso.p(x, y, 0);
    for (let k = 0; k < 3; k++) {
      const ph = (t * 0.8 + k * 0.37 + seed * 0.1) % 1;
      if (ph > 0.25) continue;
      const gx = sx + Math.round((hash2(k, Math.floor(t * 0.8 + k * 0.37), seed) - 0.5) * 26 * s), gy = sy - Math.round(hash2(k, Math.floor(t * 0.8 + k * 0.37) + 9, seed) * 10 * s) - 2;
      const L = ph < 0.12 ? 2 : 1;
      rr.pset(gx, gy, C.white);
      for (let i = 1; i <= L; i++) { rr.pset(gx - i, gy, C.fire4); rr.pset(gx + i, gy, C.fire4); rr.pset(gx, gy - i, C.fire4); rr.pset(gx, gy + i, C.fire4); }
    }
    rr.em = 0;
  });
  B.light(x, y, 10, 50, [1.0, 0.8, 0.3], 0.1);
}

/** A flag on a pole, rippling. design: 'skull' (a grinning skull and bones, cartoon) or a plain colour. */
export function flagPole(B, x, y, h = 70, design = 'skull', cols = ['ink', 'white']) {
  B.block(x - 0.1, y - 0.1, 0.2, 0.2);
  const { iso, r } = B;
  const key = x + y;
  const [bg, fg] = cols.map(k => C[k]);
  B.add(key, () => { r.d = key; const [sx, sy] = iso.p(x, y, 0); r.rect(sx - 1, sy - h * S, 2, h * S, C.wood2); r.pset(sx, sy - h * S - 1, C.gold2); });
  const SK = ['..###..', '.#####.', '#.###.#', '#######', '.##.##.', '..###..', '#.....#', '.#...#.', '..#.#..', '.#...#.', '#.....#'];
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const [sx, sy] = iso.p(x, y, h);
    const W = 26, Hh = 18;
    for (let i = 0; i < W; i++) {
      const wave = Math.round(Math.sin(t * 5 - i * 0.35) * (i / W) * 2.5);
      for (let j = 0; j < Hh; j++) {
        let c = bg;
        if (design === 'skull') { const gx = i - 9, gy = j - 3; if (gx >= 0 && gx < 7 && gy >= 0 && gy < SK.length && SK[gy][gx] === '#') c = fg; }
        rr.pset(sx + 1 + i, sy + j + wave, j === 0 || j === Hh - 1 ? darken(bg, 0.8) : c);
      }
    }
  });
}

/** Rock pedestal holding a glowing shard of the Dawnlantern (pulses and sheds sparkles via fx). */
export function shardPedestal(B, x, y, col = 'pink2', glow = [1.2, 0.5, 0.8], pedestal = ['stone4', 'stone3', 'stone2']) {
  B.block(x - 0.45, y - 0.45, 0.9, 0.9);
  const { iso, r } = B;
  const key = x + y;
  const [p0, p1, p2] = pedestal.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let j = 0; j < 30; j++) {
      const hw = Math.round(j < 6 ? 14 - j : j > 24 ? 10 + (j - 24) : 8 + Math.sin(j * 0.7) * 1.5);
      for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, (j === 29) ? p0 : i < -hw * 0.3 ? p0 : i > hw * 0.45 ? p2 : (hash2(i, j, 4) < 0.1 ? p2 : p1));
    }
    r.ellipse(sx, sy - 30, 16, 6, (a, b, dx, dy) => (dy < 0 ? p0 : p1));
  });
  B.anim(key + 0.02, (rr, t) => {
    rr.d = key + 0.02;
    const [sx, sy] = iso.p(x, y, 0);
    const hover = Math.round(Math.sin(t * 1.8) * 2), pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
    const cy = sy - 60 + hover;
    rr.em = 1;
    for (let j = -16; j <= 16; j++) {                                                       // the shard: a long jagged crystal
      const hw = Math.round((1 - Math.abs(j) / 17) * 7 + (j === 4 ? 1 : 0));
      for (let i = -hw; i <= hw; i++) rr.pset(sx + i + Math.round(j * 0.15), cy + j, i < -1 ? C.white : i > 1 ? C[col] : (pulse > 0.6 ? C.white : C[col]));
    }
    const R = 13 + Math.round(pulse * 4);                                                     // halo
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2 + t * 0.6; if (k % 2) rr.pset(Math.round(sx + Math.cos(a) * R), Math.round(cy + Math.sin(a) * R * 1.2), C[col]); }
    rr.em = 0;
  });
  B.light(x, y, 52, 110, glow, 0.2);
}
