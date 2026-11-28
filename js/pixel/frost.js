// Lanternfall - snow and ice kit (the Frostfang Peaks): wind-carved snow, snow-laden pines, capped
// boulders, jagged crags with a cave mouth, a sagging rope bridge, mist welling up out of a chasm,
// icicles that drip, a mountain colouring for the dune renderer, frozen waterfalls and ice floors.

import { C } from './palette.js';
import { hash2, vnoise, fbm, S } from './raster.js';
import { frac, darken } from './props.js';
import { ditherRamp } from './dunes.js';

export const SNOW = ['blue2', 'blue3', 'ghost1', 'blue5', 'ghost2', 'ghost3', 'white'].map(k => C[k]);
export const ROCK = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4', 'stone5'].map(k => C[k]);
const BAYER16 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
export const ICE = ['blue1', 'blue2', 'blue3', 'blue4', 'blue5', 'blue6', 'white'].map(k => C[k]);

/** Wind-packed snow with soft drifts, sastrugi ripples and the odd sparkle. */
export function snowGround(seed = 1) {
  return (wx, wy) => {
    const n = fbm(wx * 0.3, wy * 0.3, seed), h = hash2(Math.floor(wx * 16), Math.floor(wy * 16), seed + 1);
    const rip = frac(wx * 0.8 - wy * 1.7 + fbm(wx * 0.5, wy * 0.5, seed + 2) * 2.4);
    if (h < 0.006) return C.white;
    if (rip < 0.06) return C.ghost2;
    if (rip < 0.1) return C.white;
    return n > 0.62 ? C.white : n > 0.42 ? (h < 0.5 ? C.ghost3 : C.white) : n > 0.3 ? C.ghost3 : C.ghost2;
  };
}

/** Colour hook for duneField: snow on gentle slopes and summits, bare rock on steep faces. */
export function mountainColor(seed = 1) {
  return (l, steep, wx, wy, h, sx, y, rim) => {
    const n = fbm(wx * 0.9, wy * 0.9, seed) - 0.5;
    if (rim) return C.white;
    const snowy = steep + n * 50 < 26 + h * 0.08;
    if (snowy) return ditherRamp(SNOW, Math.min(1, l * 1.05 + 0.25), sx, y);
    const strata = frac(h / 9 + vnoise(wx * 2, wy * 2, seed + 1) * 0.8) < 0.18 ? -0.12 : 0;
    return ditherRamp(ROCK, l * 0.85 + strata, sx, y);
  };
}

/** Snow-laden pine: dark tiers with snow heaped on their upper surfaces. */
export function snowPine(B, x, y, h = 80, seed = 1) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y + 0.2;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const H = Math.round(h * S);
    r.rect(sx - 2, sy - 10, 5, 10, C.wood2); r.rect(sx - 2, sy - 10, 1, 10, C.wood3);
    r.ellipse(sx, sy, 12, 4, (a, b, dx, dy) => (dy < 0 ? null : C.ghost2));               // snow round the foot
    const tiers = 6;
    for (let t = 0; t < tiers; t++) {
      const top = sy - 8 - Math.round((H - 10) * (t + 1) / tiers) - 4, bot = sy - 6 - Math.round((H - 10) * t / tiers);
      const wBot = Math.round((tiers - t) * H / 11 + 3);
      for (let yy = top; yy <= bot; yy++) {
        const f = (yy - top) / Math.max(1, bot - top);
        const half = Math.round(2 + f * wBot);
        for (let i = -half; i <= half; i++) {
          if (Math.abs(i) > half - 2 && hash2(sx + i, yy, seed) < 0.45) continue;
          const a = i / half;
          const snowLine = 0.3 + 0.25 * Math.abs(a) + (hash2(i, t, seed) - 0.5) * 0.25;   // snow sits on the upper part of each tier
          let c;
          if (f < snowLine && a < 0.55) c = a < -0.2 ? C.white : a < 0.25 ? C.ghost3 : C.ghost2;
          else c = a < -0.25 ? C.grass2 : a > 0.35 ? C.grass0 : C.grass1;
          if (yy > bot - 2 && c !== C.white && hash2(i, yy, seed + 5) < 0.6) c = C.grass0;
          r.pset(sx + i, yy, c);
        }
      }
    }
    r.rect(sx - 1, sy - H - 4, 3, 4, C.white);                                              // a little cap
  });
}

/** Boulder with a cap of snow. */
export function snowRock(B, x, y, s = 1, seed = 1) {
  B.block(x - 0.4 * s, y - 0.3 * s, 0.8 * s, 0.6 * s);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = Math.round(18 * s), ry = Math.round(12 * s);
    for (let j = -ry; j <= 2; j++) for (let i = -rx; i <= rx; i++) {
      const q = (i / rx) ** 2 + ((j + ry * 0.2) / ry) ** 2 + (vnoise(i * 0.25, j * 0.25, seed) - 0.5) * 0.4;
      if (q > 1) continue;
      const cap = j < -ry * 0.25 + Math.sin(i * 0.4 + seed) * 2 + (i / rx) * ry * 0.25;
      let c = cap ? (i < 0 ? C.white : C.ghost3) : i < -rx * 0.3 ? C.stone4 : i < rx * 0.3 ? C.stone3 : C.stone2;
      if (!cap && hash2(i >> 1, j >> 1, seed) < 0.12) c = C.stone1;
      r.pset(sx + i, sy + j, c);
    }
  });
}

/** A jagged crag of rock (a box with a ragged, snow-crusted top) with an optional dark cave mouth on its +y face. */
export function crag(B, x, y, w, d, h = 90, opts = {}) {
  B.block(x, y, w, d);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  const seed = opts.seed ?? 3;
  const prof = u => h - 10 + Math.sin(u * 2.1 + seed) * 9 + Math.sin(u * 5.3 + seed * 2) * 5 + (vnoise(u * 3, seed, seed) - 0.5) * 14;
  const tex = (u, z, dark) => {
    const p = prof(u);
    if (z > p) return null;
    if (z > p - 5 - vnoise(u * 7, 1, seed) * 4) return dark ? C.ghost2 : C.white;                                 // snow crust
    const m = vnoise(u * 3.2, z / 8, seed) * 0.65 + vnoise(u * 9, z / 3, seed + 9) * 0.35;
    let c = m < 0.38 ? C.stone2 : m < 0.6 ? C.stone3 : C.stone4;
    if (frac((z + u * 4 + fbm(u * 0.7, seed, seed + 1) * 14) / 12) < 0.08) c = C.stone1;
    if (frac(u * 1.4 + fbm(z * 0.04, u * 0.3, seed + 2) * 0.9) < 0.025) c = C.stone0;
    if (hash2(Math.floor(u * 20), Math.floor(z / 3), seed) < 0.05) c = C.ghost2;                                    // snow in the cracks
    return dark ? darken(c, 0.72) : c;
  };
  const m = opts.mouth;                                                                     // [u0, u1, height] on the +y face
  B.add(key, () => {
    iso.box(x, y, 0, w, d, h + 20, {
      top: () => null,
      left: (u, z) => {
        if (m && u > m[0] && u < m[1]) { const nu = (u - (m[0] + m[1]) / 2) / ((m[1] - m[0]) / 2); if (z < m[2] * Math.sqrt(Math.max(0, 1 - nu * nu * 0.7)) + (hash2(Math.floor(u * 12), 1, seed) - 0.5) * 4) return z < 3 ? C.ghost1 : (Math.abs(nu) > 0.75 ? C.shadow : C.void); }
        return tex(u, z, false);
      },
      right: (u, z) => tex(u + 7.3, z, true),
    }, key);
  });
}

/** Icicles hanging from points [[x, y, z], ...]; now and then one drips. */
export function icicles(B, pts, seed = 1) {
  const { iso, r } = B;
  for (const [i, [x, y, z]] of pts.entries()) {
    const key = x + y + 0.3;
    const L = 8 + Math.round(hash2(i, 1, seed) * 14);
    B.add(key, () => { r.d = key; const [sx, sy] = iso.p(x, y, z); for (let j = 0; j < L; j++) { const hw = j < L * 0.4 ? 1 : 0; for (let k = -hw; k <= hw; k++) r.pset(sx + k, sy + j, k < 0 ? C.white : k > 0 ? C.blue4 : C.blue6); } });
    B.anim(key + 0.01, (rr, t) => {
      const ph = (t * 0.35 + hash2(i, 2, seed)) % 1;
      if (ph > 0.5) return;
      rr.d = key + 0.01;
      const [sx, sy] = iso.p(x, y, z);
      rr.pset(sx, sy + L + Math.round(ph * ph * 160), C.blue6);
    });
  }
}

/** A rope bridge along x from x0 to x1 at y, sagging in the middle, with posts, hand ropes and slats. */
export function ropeBridge(B, x0, x1, y, w = 0.9, sag = 8) {
  const { iso, r } = B;
  const L = x1 - x0, zAt = x => -sag * Math.sin(Math.PI * Math.min(1, Math.max(0, (x - x0) / L)));
  const N = Math.round(L / 0.24);
  for (let k = 0; k < N; k++) {
    const xa = x0 + k * L / N, xb = xa + L / N * 0.78, z = zAt((xa + xb) / 2), kk = xa + y + w / 2;
    B.add(kk, () => iso.box(xa, y - w / 2, z - 2, xb - xa, w, 2, { top: hash2(k, 1, 4) < 0.15 ? C.wood3 : hash2(k, 2, 4) < 0.5 ? C.wood5 : C.wood4, left: C.wood2, right: C.wood1 }, kk));
  }
  for (const [px, py] of [[x0, y - w / 2], [x0, y + w / 2], [x1, y - w / 2], [x1, y + w / 2]]) {
    const kk = px + py;
    B.block(px - 0.1, py - 0.1, 0.2, 0.2);
    B.add(kk, () => { iso.box(px - 0.09, py - 0.09, -6, 0.18, 0.18, 38, { top: C.ghost3, left: C.wood3, right: C.wood2 }, kk); });
  }
  for (const side of [-1, 1]) {                                                              // hand ropes and hangers
    const yy = y + side * w / 2, kk = (x0 + x1) / 2 + yy + (side > 0 ? 0.6 : -0.6);
    B.add(kk, () => {
      r.d = kk;
      const R = 200;
      let prev = null;
      for (let k = 0; k <= R; k++) {
        const x = x0 + L * k / R, z = 30 + zAt(x) * 1.15 - 0;
        const p = iso.p(x, yy, z);
        if (prev) { r.line(prev[0], prev[1], p[0], p[1], C.wood4); r.pset(p[0], p[1] + 1, C.wood2); }
        prev = p;
        if (k % 10 === 5) { const q = iso.p(x, yy, zAt(x)); r.line(p[0], p[1], q[0], q[1], C.wood3); }
      }
    });
  }
}

/** Mist drifting in a chasm: animates over the cliff-face pixels baked at depth `faceKey`. */
export function chasmMist(B, faceKey = -2.5e5, cols = ['ghost1', 'blue3', 'ghost2']) {
  const [c0, c1, c2] = cols.map(k => C[k]);
  let idx = null, dist = null;
  B.anim(faceKey + 0.1, (rr, t) => {
    if (!idx) {
      const list = [], ds = [];
      for (let sx = 0; sx < rr.w; sx++) {
        let run = -1;
        for (let sy = 0; sy < rr.h; sy++) {
          const i = sy * rr.w + sx;
          if (rr.depth[i] === faceKey) { run++; if (run > 8) { list.push(i); ds.push(run); } } else run = -1;
        }
      }
      idx = Int32Array.from(list); dist = Int16Array.from(ds);
    }
    const col = rr.color, ph = t * 6;
    for (let k = 0; k < idx.length; k++) {
      const i = idx[k], sx = i % rr.w, sy = (i / rr.w) | 0;
      const d = dist[k];
      if (d > 10) {                                                                         // the depths fall away into darkness
        const f = Math.min(1, (d - 10) / 46), b = BAYER16[(sy & 3) * 4 + (sx & 3)];
        if (f > b) col[i] = f > 0.75 + b * 0.25 ? C.blue0 : C.blue1;
      }
      const dens = Math.min(1, (d - 8) / 70);
      const n = vnoise(sx * 0.05 + ph * 0.25, sy * 0.09 - ph * 0.05, 3);
      const v = dens * (0.35 + n * 0.95);
      if (v > 0.95) col[i] = c2;
      else if (v > 0.72 && ((sx + sy) & 1)) col[i] = c0;
      else if (v > 0.55 && !((sx + sy) & 3)) col[i] = c1;
    }
  });
}

/** A frozen waterfall poured down a face: plane 'x' or 'y' at u0..u1 from z0 up to z1, bulging icy columns. */
export function frozenFall(B, plane, u0, u1, z0, z1, k = 0.05, key = -1e5 + 4) {
  const { iso, r } = B;
  B.add(key, () => {
    r.d = key;
    iso.wallQuad(plane, k, u0, u1, z0, z1, (sx, sy) => {
      const u = plane === 'y' ? (sx + 0.5 - iso.ox) / 24 + k : k - (sx + 0.5 - iso.ox) / 24;
      const z = (iso.oy + (k + u) * 12 - sy - 0.5) / S;
      const nu = (u - u0) / (u1 - u0);
      const edge = Math.min(nu, 1 - nu) * (u1 - u0);
      if (edge < 0.15 * (0.5 + vnoise(z * 0.08, u, 3))) return null;
      const col = vnoise(u * 4.5, z * 0.012, 5) * 2 - 1, streak = vnoise(u * 22, z * 0.05, 6) - 0.5, l = 0.5 + col * 0.3 + streak * 0.25 + (z - z0) / (z1 - z0) * 0.1;
      return ditherRamp(ICE, l, sx, sy);
    });
  });
}

/** Ice floor: deep blue with cracks and frosty patches. */
export function iceFloor(seed = 1) {
  return (wx, wy) => {
    const n = fbm(wx * 0.6, wy * 0.6, seed);
    const crack = Math.abs(frac(wx * 0.7 + fbm(wx * 0.9, wy * 0.9, seed + 1) * 2) - 0.5) < 0.012 || Math.abs(frac(wy * 0.6 + fbm(wy, wx, seed + 2) * 2) - 0.5) < 0.01;
    if (crack) return C.blue6;
    if (n > 0.66) return hash2(Math.floor(wx * 12), Math.floor(wy * 12), seed) < 0.5 ? C.ghost3 : C.ghost2;
    return n > 0.5 ? C.blue4 : n > 0.36 ? C.blue3 : C.blue2;
  };
}

/** A dark cave mouth opening in a rocky slope at (x, y): an arch of darkness with a frosty rim and icicles. */
export function caveMouth(B, x, y, w = 44, h = 52, seed = 1) {
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let j = -4; j < h + 6; j++) {
      const f = j / h, hw = (w / 2) * Math.sqrt(Math.max(0, 1 - Math.max(0, f - 0.35) ** 2 / 0.4225)) + (hash2(j, 1, seed) - 0.5) * 3;
      for (let i = -Math.round(hw) - 4; i <= Math.round(hw) + 4; i++) {
        const inner = Math.abs(i) <= hw;
        if (!inner && j > h + 1) continue;
        const rim = !inner || f > 0.98;
        r.pset(sx + i, sy - j, rim ? (i < 0 ? C.stone3 : C.stone1) : j < 3 ? C.ghost1 : Math.abs(i) > hw - 3 ? C.shadow : C.void);
      }
    }
    for (let i = -Math.round(w / 2) + 3; i < w / 2 - 2; i += 3) {                            // icicles along the lip
      const L = 3 + Math.round(hash2(i, 2, seed) * 9), top = sy - Math.round(h * (1 + 0.6 * Math.sqrt(Math.max(0, 1 - (2 * i / w) ** 2)) * 0)) - Math.round((h - 0.35 * h) * 0) ;
      const ly = sy - Math.round(h * 0.35 + Math.sqrt(Math.max(0, 0.4225 - ((2 * Math.abs(i) / w) ** 2) * 0.4225)) * h) + 1;
      for (let j = 0; j < L; j++) r.pset(sx + i, ly + j, j < L * 0.5 ? C.blue6 : C.ghost3);
    }
    r.ellipse(sx, sy + 2, w * 0.7, 5, (a, b, dx, dy) => (dy < 0 ? null : C.ghost2));        // trampled snow at the threshold
  });
}

/**
 * A great frost wyrm, curled asleep around (cx, cy): scaled coils with glowing crystal spikes along its
 * back, a horned head resting on its own tail, frosty breath and a slow, sleepy "Zzz".
 * Draws the coils behind the centre before `centreKey` and the ones in front after it, so a pedestal at the
 * centre sits inside the coils.
 */
export function frostWyrm(B, cx, cy, R = 1.9, seed = 1) {
  const { iso, r } = B;
  B.block(cx - R - 0.3, cy - R - 0.3, (R + 0.3) * 2, (R + 0.3) * 2);
  const N = 120, segs = [];
  for (let k = 0; k <= N; k++) {
    const s = k / N, a = Math.PI * 0.25 + s * Math.PI * 2.3, rad = R - s * 1.0;
    const th = 22 * (1 - s * 0.8) + 3;
    segs.push({ x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad, th, s, k });
  }
  const outline = (g) => { const [sx, sy] = iso.p(g.x, g.y, g.th * 0.6); r.ellipse(sx, sy, g.th + 2, g.th * 0.72 + 2, C.blue0); };
  const drawSeg = (g) => {
    const [sx, sy] = iso.p(g.x, g.y, g.th * 0.6);
    const rx = g.th, ry = g.th * 0.72;
    r.ellipse(sx, sy, rx, ry, (px, py, dx, dy) => {
      const scale = ((Math.floor((px + g.k * 0.7) / 3) + Math.floor(py / 3)) & 1) === 0;
      if (dy > 0.55) return dy > 0.85 ? C.blue1 : (Math.floor(py / 3) & 1 ? C.ghost1 : C.blue4);   // pale belly plates
      if (dy < -0.6 && dx < 0.1) return scale ? C.blue5 : C.blue6;
      return dx < -0.3 ? (scale ? C.blue4 : C.blue5) : dx < 0.35 ? (scale ? C.blue3 : C.blue4) : (scale ? C.blue2 : C.blue3);
    });
  };
  const spikes = (list) => {
    r.em = 1;
    for (const g of list) {
      if (g.k % 11 !== 5 || g.s > 0.8) continue;                                            // a few crystal crests on the back
      const [sx, sy] = iso.p(g.x, g.y, g.th * 0.6);
      const H = Math.round(g.th * 0.9 + 4), hw = Math.max(2, Math.round(g.th * 0.28)), base = sy - g.th * 0.72 + 3;
      for (let j = 0; j < H; j++) { const w = Math.round(hw * (1 - j / H)); for (let i = -w - 1; i <= w + 1; i++) r.pset(sx + i + Math.round(j * 0.2), base - j, Math.abs(i) > w ? C.blue1 : i < 0 ? C.blue6 : i === 0 ? C.white : C.blue4); }
    }
    r.em = 0;
  };
  const ck = cx + cy;
  const back = segs.filter(g => g.x + g.y < ck).sort((a, b) => a.x + a.y - (b.x + b.y));
  const front = segs.filter(g => g.x + g.y >= ck).sort((a, b) => a.x + a.y - (b.x + b.y));
  B.add(ck - 0.5, () => { r.d = ck - 0.5; for (const g of back) outline(g); for (const g of back) drawSeg(g); spikes(back); });
  const head = segs[0];
  const [hx, hy] = iso.p(head.x + 0.2, head.y + 0.5, 16);
  B.add(ck + 0.5, () => {
    r.d = ck + 0.5;
    const fr = front.filter(g => g.k > 4);
    for (const g of fr) outline(g); for (const g of fr) drawSeg(g); spikes(fr);
    r.ellipse(hx, hy, 24, 17, C.blue0); for (let i = 0; i < 28; i++) { const hw = Math.round(12 - i * 0.22); r.hline(hx + 14 + i, hx + 14 + i, hy + 3 - hw + Math.round(i * 0.1), C.blue0); r.hline(hx + 14 + i, hx + 14 + i, hy + 3 + hw + Math.round(i * 0.1), C.blue0); }
    // the head: a long snout to the right, swept-back horns, a closed eye
    r.ellipse(hx, hy, 22, 15, (px, py, dx, dy) => (dy > 0.55 ? C.ghost1 : dy < -0.45 ? C.blue6 : dx < -0.3 ? C.blue5 : dx > 0.5 ? C.blue3 : C.blue4));
    for (let i = 0; i < 28; i++) { const hw = Math.round(10 - i * 0.22); for (let j = -hw; j <= hw; j++) r.pset(hx + 14 + i, hy + 3 + j + Math.round(i * 0.1), j > hw * 0.45 ? C.ghost1 : j < -hw * 0.5 ? C.blue6 : C.blue4); }
    r.rect(hx + 38, hy + 1, 2, 2, C.blue0); r.rect(hx + 37, hy + 5, 2, 2, C.blue0);          // nostrils
    for (let i = -7; i <= 4; i++) { r.pset(hx + 4 + i, hy - 4 + Math.round(Math.abs(i) * 0.3), C.blue0); r.pset(hx + 4 + i, hy - 5 + Math.round(Math.abs(i) * 0.3), C.ghost2); }   // a contented closed eye
    for (let i = 0; i < 5; i++) { r.pset(hx + 18 + i * 4, hy + 12, C.white); r.pset(hx + 18 + i * 4, hy + 13, C.white); }   // little fangs peeking out
    for (const [ox, len] of [[-12, 34], [-2, 28]]) for (let t = 0; t < len; t++) {
      const f = t / len, px = hx + ox - Math.round(t * 0.9), py = hy - 8 - Math.round(t * 0.55) + Math.round(f * f * 6);
      const th = Math.max(0, Math.round((1 - f) * 3.5));
      for (let q = -th; q <= th; q++) r.pset(px, py + q, q < 0 ? C.white : C.ghost2);
    }
  });
  B.anim(ck + 0.6, (rr, t) => {
    rr.d = ck + 0.6;
    const br = (t * 0.45) % 1;                                                             // a frosty snore
    for (let k = 0; k < 10; k++) {
      const f = (br + k * 0.04) % 1; if (f > 0.6) continue;
      rr.pset(hx + 42 + Math.round(f * 26 + Math.sin(k * 2) * 3), hy + 2 - Math.round(f * 10) + ((k & 1) ? 2 : -1), f < 0.3 ? C.white : C.ghost2);
    }
    const zp = (t * 0.25) % 1;
    const Z = ['###', '..#', '.#.', '#..', '###'];
    for (let q = 0; q < 2; q++) {
      const f = (zp + q * 0.5) % 1, s = f < 0.5 ? 1 : 2;
      const zx = hx - 6 + Math.round(f * 18), zy = hy - 26 - Math.round(f * 40);
      if (f > 0.85) continue;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (Z[j][i] === '#') rr.rect(zx + i * s, zy + j * s, s, s, C.ghost3);
    }
  });
}
