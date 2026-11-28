// Lanternfall - forest / wilds prop kit: forest floor, water areas (brooks, ponds, bogs) with flowing
// animation, ferns, logs, stumps, rocks, rune-stones, swaying grass and reeds, mushroom rings,
// hanging lanterns, berry bushes, boardwalks and a bubbling cauldron.

import { C } from './palette.js';
import { hash2, vnoise, fbm, NO_DEPTH, S } from './raster.js';
import { frac, darken } from './props.js';
import { bush } from './exterior.js';

// ---------------------------------------------------------------- helpers
/** Distance from (x, y) to a polyline. */
export function polyDist(pts) {
  return (x, y) => {
    let best = Infinity;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d < best) best = d;
    }
    return best;
  };
}

/** Forest floor: dark grass, moss, pine needles and leaf litter. `lush` 0..1 = how grassy. */
export function forestFloor(lush = 0.5, seed = 1) {
  return (wx, wy) => {
    const n = fbm(wx * 0.4, wy * 0.4, seed);
    const h = hash2(Math.floor(wx * 14), Math.floor(wy * 14), seed + 3);
    if (n < 0.5 - lush * 0.3) {                                      // needle / leaf litter
      if (h < 0.04) return C.rust;
      if (h < 0.07) return C.gold1;
      if (h < 0.1) return C.grass2;
      const m = vnoise(wx * 3, wy * 3, seed + 5);
      return m > 0.6 ? C.wood2 : m > 0.35 ? C.wood1 : C.wood0;
    }
    if (n > 0.66 && vnoise(wx * 2, wy * 2, seed + 7) > 0.5) return h < 0.3 ? C.moss : h < 0.6 ? C.grass3 : C.grass2;   // moss
    const b = hash2(Math.floor(wx * 16), Math.floor(wy * 9), seed + 8);
    if (b < 0.003) return C.gold3;
    if (b < 0.006) return C.white;
    if (b < 0.008) return C.purp4;
    let t = n > 0.6 ? 3 : n > 0.45 ? 2 : 1;
    if (b > 0.86) t += 1; else if (b < 0.2) t -= 1;
    return [C.grass0, C.grass1, C.grass2, C.grass3, C.grass4][Math.max(0, Math.min(4, t))];
  };
}

/** Packed dirt path with stones and roots. */
export function pathDirt(wx, wy) {
  const n = fbm(wx * 1.4, wy * 1.4, 21);
  const h = hash2(Math.floor(wx * 12), Math.floor(wy * 12), 22);
  if (h < 0.025) return C.stone3;
  if (h < 0.035) return C.stone5;
  return n > 0.62 ? C.wood4 : n > 0.42 ? C.wood3 : C.wood2;
}

// ---------------------------------------------------------------- water
const FLOW = (() => {
  const w = 128, h = 128, a = new Float32Array(w * h);
  const f = (i, j) => fbm(i / 16 * 1.3, j / 16 * 1.3, 91) * 0.7 + vnoise(i / 16 * 5, j / 16 * 5, 92) * 0.3;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {      // blend with wrapped copies so the texture tiles seamlessly
    const s = i / w, t = j / h;
    a[j * w + i] = f(i, j) * (1 - s) * (1 - t) + f(i - w, j) * s * (1 - t) + f(i, j - h) * (1 - s) * t + f(i - w, j - h) * s * t;
  }
  return { w, h, a };
})();

/**
 * Flat water at ground level wherever inside(wx, wy) is true (within the box x0..x1, y0..y1).
 * The ground drawn over it must return null there. opts: { flow:[dx,dy] (units/s), cols:{deep,mid,hi,glint}, glow, key }
 */
export function waterArea(B, inside, x0, y0, x1, y1, opts = {}) {
  const { iso } = B;
  const WD = opts.key ?? -3.05e5, Z = opts.z ?? 0;
  const col = { deep: 'blue1', mid: 'blue2', hi: 'blue3', glint: 'blue5', shore: 'teal2', ...(opts.cols || {}) };
  const [deep, mid, hi, glint, shore] = ['deep', 'mid', 'hi', 'glint', 'shore'].map(k => C[col[k]]);
  const [fx, fy] = opts.flow || [0, 0];
  B.add(WD, () => iso.box(x0, y0, Z, x1 - x0, y1 - y0, 0, { top: (wx, wy) => (inside(wx, wy) ? deep : null) }, WD));
  let idx = null, iu, iv, edge, cache = null, frame = -1;
  const T = FLOW;
  const code = T.code || (T.code = Uint8Array.from(T.a, n => (n <= 0.47 ? 0 : n <= 0.5 ? 1 : n <= 0.67 ? 2 : n <= 0.72 ? 3 : 4)));
  const pal = [deep, mid, mid, hi, hi];
  B.anim(WD, (rr, t) => {
    if (!idx) {      // find this water's pixels once (the baked depth buffer never changes)
      const list = [];
      for (let i = 0; i < rr.depth.length; i++) if (rr.depth[i] === WD) list.push(i);
      idx = Int32Array.from(list); iu = new Int32Array(idx.length); iv = new Int32Array(idx.length); edge = new Uint8Array(idx.length);
      cache = new Uint32Array(idx.length);
      for (let k = 0; k < idx.length; k++) {
        const sx = idx[k] % rr.w, sy = (idx[k] / rr.w) | 0;
        const [wx, wy] = iso.inv(sx + 0.5, sy + 0.5, Z);
        iu[k] = Math.floor(wx * 16); iv[k] = Math.floor(wy * 16);
        edge[k] = (!inside(wx + 0.12, wy) || !inside(wx - 0.12, wy) || !inside(wx, wy + 0.12) || !inside(wx, wy - 0.12)) ? 1 : 0;
      }
    }
    const col32 = rr.color, em = rr.emit, glow = opts.glow ? 1 : 0, n = idx.length;
    const f = Math.floor(t * 12);                    // the water animates at 12 fps; other frames reuse the cache
    if (f !== frame) {
      frame = f; t = f / 12;
      const still = !fx && !fy;
      const su = Math.floor(still ? Math.sin(t * 0.4) * 6 + t * 0.6 : -fx * t * 16), sv = Math.floor(still ? Math.cos(t * 0.3) * 6 : -fy * t * 16);
      for (let k = 0; k < n; k++) {
        const c = code[((iv[k] + sv) & 127) * 128 + ((iu[k] + su) & 127)];
        cache[k] = edge[k] ? (c >= 2 ? hi : shore) : c === 4 && ((k + f) % 5) === 0 ? glint : pal[c];
      }
    }
    for (let k = 0; k < n; k++) { col32[idx[k]] = cache[k]; em[idx[k]] = glow; }
  });
}

/** Lily pads (some with flowers) floating on water. */
export function lilyPads(B, x, y, n = 5, rad = 1, seed = 1) {
  const { iso, r } = B;
  B.add(-2.95e5, () => {
    r.d = -2.95e5;
    for (let i = 0; i < n; i++) {
      const [sx, sy] = iso.p(x + (hash2(i, 1, seed) - 0.5) * rad * 2, y + (hash2(i, 2, seed) - 0.5) * rad * 2, 0);
      const s = 3 + hash2(i, 3, seed) * 3;
      r.ellipse(sx, sy, s, s * 0.5, (a, b, dx, dy) => (dx > 0.1 && Math.abs(dy) < 0.25 ? null : dx + dy < -0.3 ? C.grass4 : C.grass3));
      if (hash2(i, 4, seed) < 0.35) { r.pset(sx - 1, sy - 1, C.pink2); r.pset(sx, sy - 2, C.white); r.pset(sx + 1, sy - 1, C.pink2); r.pset(sx, sy - 1, C.gold3); }
    }
  });
}

// ---------------------------------------------------------------- plants
/** A fern: arching fronds with leaflets. */
export function fern(B, x, y, s = 1, seed = 1) {
  const { iso, r } = B;
  const key = x + y + 0.05;
  B.add(key, () => {
    r.d = key;
    const [bx, by] = iso.p(x, y, 0);
    const nf = 7;
    for (let f = 0; f < nf; f++) {
      const a = -Math.PI + 0.35 + (f / (nf - 1)) * (Math.PI - 0.7) + (hash2(f, 1, seed) - 0.5) * 0.3;
      const L = (10 + hash2(f, 2, seed) * 6) * s;
      const back = Math.sin(a) > -0.75 && f % 2 === 0;
      for (let k = 0; k <= L; k++) {
        const tt = k / L;
        const px = bx + Math.cos(a) * k, py = by + Math.sin(a) * k * 0.75 + tt * tt * L * 0.55;
        const lit = Math.cos(a) < 0.2;
        r.pset(px, py, back ? C.grass1 : lit ? C.grass3 : C.grass2);
        if (k > 2 && k % 2 === 0) {
          const lw = Math.round((1 - tt) * 3 * s);
          for (let q = 1; q <= lw; q++) { r.pset(px - Math.sin(a) * q * 0.6, py + q * 0.5, back ? C.grass1 : lit ? C.grass4 : C.grass2); r.pset(px + Math.sin(a) * q * 0.6, py + q * 0.5, back ? C.grass0 : C.grass2); }
        }
      }
    }
  });
}

/** Swaying tufts of tall grass (animated). */
export function tallGrass(B, x, y, n = 4, seed = 1, cols = ['grass3', 'grass4', 'grass2', 'grass5']) {
  const { iso } = B;
  const cs = cols.map(k => C[k]);
  const blades = [];
  for (let i = 0; i < n * 6; i++) blades.push([x + (hash2(i, 1, seed) - 0.5) * 1.2, y + (hash2(i, 2, seed) - 0.5) * 1.2, 5 + hash2(i, 3, seed) * 8, cs[i % cs.length], hash2(i, 4, seed) * 6]);
  blades.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  B.anim(x + y + 0.2, (rr, t) => {
    for (const [bx, by, h, c, ph] of blades) {
      const [sx, sy] = iso.p(bx, by, 0);
      rr.d = bx + by;
      const sway = Math.sin(t * 1.6 + ph + bx * 0.4) * 2.2;
      for (let j = 0; j < h; j++) { const f = j / h; rr.pset(sx + Math.round(sway * f * f), sy - j, f > 0.7 ? darken(c, 1.15, 1.1) : c); }
    }
  });
}

/** Reeds / cattails (animated sway). */
export function reeds(B, x, y, n = 8, seed = 1) {
  const { iso } = B;
  const stalks = [];
  for (let i = 0; i < n; i++) stalks.push([x + (hash2(i, 1, seed) - 0.5) * 1.0, y + (hash2(i, 2, seed) - 0.5) * 1.0, 12 + hash2(i, 3, seed) * 10, hash2(i, 4, seed) * 6, hash2(i, 5, seed) < 0.5]);
  stalks.sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  B.anim(x + y + 0.2, (rr, t) => {
    for (const [bx, by, h, ph, cat] of stalks) {
      const [sx, sy] = iso.p(bx, by, 0);
      rr.d = bx + by;
      const sway = Math.sin(t * 1.1 + ph) * 2;
      for (let j = 0; j < h; j++) { const f = j / h; rr.pset(sx + Math.round(sway * f * f), sy - j, j < 3 ? C.grass1 : f > 0.85 ? C.grass4 : C.grass3); }
      if (cat) { const tx = sx + Math.round(sway); rr.rect(tx, sy - h - 4, 2, 5, C.wood2); rr.pset(tx, sy - h - 4, C.wood3); rr.pset(tx, sy - h - 5, C.grass3); }
    }
  });
}

/** Ring of red-capped mushrooms (a fairy ring). */
export function mushroomRing(B, cx, cy, R = 1.2, n = 12, seed = 1) {
  const { iso, r } = B;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hash2(i, 1, seed) * 0.3;
    const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R, key = x + y;
    const h = 3 + Math.floor(hash2(i, 2, seed) * 4), big = hash2(i, 3, seed) < 0.3;
    B.add(key, () => {
      r.d = key;
      const [sx, sy] = iso.p(x, y, 0);
      r.rect(sx, sy - h, 2, h, C.cream); r.pset(sx + 1, sy - h, C.stone5);
      const cw = big ? 4 : 3;
      for (let j = 0; j < 3; j++) r.hline(sx - cw + j + 1, sx + cw - j, sy - h - j, j === 2 ? C.red4 : j === 1 ? C.red3 : C.red2);
      r.pset(sx - 1, sy - h - 1, C.white); r.pset(sx + 2, sy - h, C.white); if (big) r.pset(sx + 1, sy - h - 2, C.white);
    });
  }
}

/** Bush with berries. */
export function berryBush(B, x, y, size = 1, berry = 'red3', seed = 1) {
  bush(B, x, y, size);
  const { iso, r } = B;
  B.add(x + y + 0.11, () => {
    r.d = x + y + 0.11;
    const [sx, sy] = iso.p(x, y, 0);
    for (let i = 0; i < 16; i++) {
      const bx = sx + (hash2(i, 1, seed) - 0.5) * 16 * size, by = sy - 7 * size + (hash2(i, 2, seed) - 0.5) * 10 * size;
      r.pset(bx, by, C[berry]); r.pset(bx - 1, by - 1, C.white);
    }
  });
}

// ---------------------------------------------------------------- wood + stone
/** Fallen mossy log along x (dir 'x') or y. hollow: the visible end is a dark hole. */
export function log(B, x, y, len = 3, dir = 'x', rad = 0.35, hollow = false) {
  const { iso } = B;
  const H = rad * 30;
  const bark = (u, z) => (frac(z / 3) < 0.25 ? C.wood1 : hash2(Math.floor(u * 6), Math.floor(z / 3), 5) < 0.5 ? C.wood2 : C.wood3);
  const mossTop = (wx, wy) => (fbm(wx * 3, wy * 3, 8) > 0.45 ? (hash2(Math.floor(wx * 20), Math.floor(wy * 20), 2) < 0.5 ? C.moss : C.grass3) : C.wood3);
  const ring = (a, z) => {
    if (hollow) { const d = Math.hypot((a - (dir === 'x' ? y + rad : x + rad)) / rad, (z - H / 2) / (H / 2)); return d < 0.7 ? C.void : d < 0.82 ? C.wood1 : C.wood4; }
    const d = Math.hypot((a - (dir === 'x' ? y + rad : x + rad)) / rad, (z - H / 2) / (H / 2));
    return frac(d * 4) < 0.25 ? C.wood3 : C.wood5;
  };
  if (dir === 'x') B.block(x, y, len, rad * 2); else B.block(x, y, rad * 2, len);
  for (let a = 0; a < len - 0.01; a += 1) {
    const L = Math.min(1, len - a), last = a + L >= len - 0.001;
    const [bx, by, w, d] = dir === 'x' ? [x + a, y, L, rad * 2] : [x, y + a, rad * 2, L];
    const key = bx + w / 2 + by + d / 2;
    B.add(key, () => {
      const m = dir === 'x' ? { top: mossTop, left: bark, right: last ? ring : bark } : { top: mossTop, right: bark, left: last ? ring : bark };
      iso.box(bx, by, 0, w, d, H, m, key, { edge: C.wood4 });
    });
  }
}

/** Tree stump with growth rings (optionally a carved face). */
export function stump(B, x, y, rad = 0.45, h = 10, face = false) {
  B.block(x - rad, y - rad, rad * 2, rad * 2);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = rad * 34, ry = rad * 17, H = h * S;
    for (let i = -rx; i <= rx; i++) {
      const f = i / rx, yb = Math.sqrt(Math.max(0, 1 - f * f)) * ry;
      for (let j = 0; j < H + yb; j++) r.pset(sx + i, sy + yb - j, f < -0.4 ? C.wood3 : f > 0.5 ? C.wood1 : (hash2(Math.round(i / 2), Math.floor(j / 3), 4) < 0.25 ? C.wood1 : C.wood2));
    }
    r.ellipse(sx, sy - H, rx, ry, (a, b, dx, dy) => (frac(Math.hypot(dx, dy) * 3.5) < 0.22 ? C.wood3 : C.wood5));
    for (let i = -rx; i <= rx; i += 3) r.pset(sx + i, sy + Math.sqrt(Math.max(0, 1 - (i / rx) ** 2)) * ry - 1, C.moss);
    if (face) {
      r.rect(sx - 4, sy - H + ry + 3, 2, 3, C.ink); r.rect(sx + 3, sy - H + ry + 3, 2, 3, C.ink);
      r.hline(sx - 2, sx + 3, sy - H + ry + 9, C.ink); r.pset(sx - 3, sy - H + ry + 8, C.ink); r.pset(sx + 4, sy - H + ry + 8, C.ink);
    }
  });
}

/** Boulder (optionally mossy). */
export function rock(B, x, y, s = 1, seed = 1, mossy = true) {
  B.block(x - 0.4 * s, y - 0.4 * s, 0.8 * s, 0.8 * s);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let k = 0; k < 4; k++) {
      const ox = (hash2(k, 1, seed) - 0.5) * 14 * s, oy = (hash2(k, 2, seed) - 0.5) * 4 * s, rx = (8 + hash2(k, 3, seed) * 6) * s, ry = (6 + hash2(k, 4, seed) * 4) * s;
      r.ellipse(sx + ox, sy - ry * 0.8 + oy, rx, ry, (px, py, dx, dy) => {
        const n = hash2(px, py, seed);
        if (mossy && dy < -0.35 && n < 0.7) return n < 0.3 ? C.grass3 : C.moss;
        const l = -dx * 0.6 - dy;
        return l > 0.5 ? C.stone4 : l > -0.2 ? (n < 0.1 ? C.stone2 : C.stone3) : C.stone1;
      });
    }
  });
}

/** Tall standing rune-stone; its runes glow and pulse. */
export function runeStone(B, x, y, h = 48, glow = ['teal4', 'blue6', 'teal3'], light = [0.4, 0.95, 0.9]) {
  B.block(x - 0.4, y - 0.25, 0.8, 0.5);
  const { iso, r } = B;
  const key = x + y;
  const H = Math.round(h * S);
  const runes = [];
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let j = 0; j < H; j++) {
      const f = j / H, hw = Math.round(11 - f * 4 - (f > 0.88 ? (f - 0.88) * 40 : 0));
      for (let i = -hw; i <= hw; i++) {
        let c = i < -hw * 0.45 ? C.stone4 : i > hw * 0.4 ? C.stone1 : (hash2(i, j, 3) < 0.12 ? C.stone2 : C.stone3);
        if (j < 8 && hash2(i, j, 5) < 0.6 - j * 0.07) c = (i + j) & 1 ? C.moss : C.grass2;
        if (hash2(i >> 1, j >> 1, 9) < 0.04) c = C.moss;
        r.pset(sx + i, sy - j, c);
      }
    }
    // carve the rune glyphs (remembered for the glow animation)
    const glyphs = [[[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 1], [2, 2]], [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4], [2, 0], [2, 4]], [[0, 2], [1, 1], [1, 2], [1, 3], [2, 2], [1, 0], [1, 4]], [[0, 0], [0, 4], [1, 2], [2, 0], [2, 4], [0, 2], [2, 2]]];
    for (let g = 0; g < 4; g++) for (const [a, b] of glyphs[g]) { const px = sx - 1 + a, py = sy - H + 18 + g * 13 + b * 2; runes.push([px, py], [px, py + 1]); r.pset(px, py, C.ink); r.pset(px, py + 1, C.ink); }
  });
  const cols = glow.map(k => C[k]);
  B.anim(key + 0.01, (rr, t) => {
    const p = (Math.sin(t * 1.4) + 1) / 2;
    rr.em = 1;
    for (let i = 0; i < runes.length; i++) rr.pset(runes[i][0], runes[i][1], p > 0.66 ? cols[1] : p > 0.25 ? cols[0] : cols[2]);
    rr.em = 0;
  });
  B.light(x + 0.3, y + 0.3, h * 0.6, 150, light, 0.18);
}

/** Lantern hanging on a rope from high above (branch); sways gently. */
export function hangingLantern(B, x, y, z, ropeTop = 160, col = [1.2, 0.8, 0.4], glass = 'fire2') {
  const { iso } = B;
  const g = C[glass];
  B.anim(x + y + 0.3, (rr, t) => {
    rr.d = x + y + 0.3;
    const [tx, ty] = iso.p(x, y, ropeTop), [lx0, ly] = iso.p(x, y, z);
    const sw = Math.sin(t * 0.9 + x) * 3;
    const lx = Math.round(lx0 + sw);
    rr.line(tx, ty, lx, ly - 11, C.wood1);
    rr.rect(lx - 3, ly - 11, 7, 1, C.stone1); rr.rect(lx - 3, ly, 7, 1, C.stone1);
    rr.em = 1; rr.rect(lx - 2, ly - 10, 5, 10, g); rr.rect(lx - 1, ly - 8, 3, 5, C.fire3); rr.pset(lx, ly - 6, C.white); rr.em = 0;
    rr.rect(lx, ly - 10, 1, 10, C.stone1);
  });
  B.light(x, y, z - 4, 110, col, 0.12);
}

/** Wooden boardwalk deck (x0..x1, y0..y1) on little posts, planks across the long direction. */
export function boardwalk(B, x0, y0, x1, y1, z = 1) {
  const alongX = x1 - x0 >= y1 - y0;
  const top = (wx, wy) => {
    const v = alongX ? wx : wy, f = frac(v * 3.2), id = Math.floor(v * 3.2);
    if (f < 0.12) return C.wood0;
    if (hash2(id, 3, 7) < 0.08) return null;                         // a missing plank
    return hash2(id, 1, 7) < 0.4 ? C.wood2 : hash2(id, 2, 7) < 0.5 ? C.wood3 : C.wood4;
  };
  for (let y = y0; y < y1 - 0.01; y += 1) for (let x = x0; x < x1 - 0.01; x += 1) {
    const w = Math.min(1, x1 - x), d = Math.min(1, y1 - y), key = x + w / 2 + y + d / 2 - 1.2;
    B.add(key, () => {
      B.iso.box(x, y, z - 1.5, w, d, 1.5, { top, left: C.wood1, right: C.wood0 }, key);
      if (frac(x) < 0.01) for (const [px, py] of [[x, y], [x, y + d - 0.1]]) B.iso.box(px, py, -4, 0.1, 0.1, z + 2.5, { top: C.wood2, left: C.wood2, right: C.wood1 }, key);
    });
  }
}

/** Witch's cauldron over a fire, bubbling glowing green. */
export function cauldron(B, x, y, brew = ['grass6', 'grass5', 'grass4']) {
  B.block(x - 0.5, y - 0.5, 1.0, 1.0);
  const { iso, r } = B;
  const key = x + y;
  const [b0, b1, b2] = brew.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (const [a, b] of [[-14, 4], [13, 3], [-2, 8]]) r.line(sx + a, sy + b - 2, sx - a * 0.3, sy - 2, C.wood2);   // logs
    for (let j = 0; j < 20; j++) {
      const f = j / 20, hw = Math.round(16 * Math.sqrt(Math.max(0, 1 - ((f - 0.45) / 0.6) ** 2)));
      for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - 4 - j, i < -hw * 0.5 ? C.stone2 : i > hw * 0.5 ? C.ink : C.stone1);
    }
    r.ellipse(sx, sy - 24, 15, 5, C.stone2);
    r.ellipse(sx, sy - 24, 13, 4, b2);
    r.line(sx - 15, sy - 14, sx - 18, sy - 18, C.stone2); r.line(sx + 15, sy - 14, sx + 18, sy - 18, C.stone1);
  });
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(x, y, 0);
    rr.em = 1;
    rr.ellipse(sx, sy - 24, 12.5, 3.6, (px, py, dx, dy) => { const w = Math.sin(dx * 6 + t * 3) + Math.cos(dy * 7 - t * 2.4); return w > 1.2 ? b0 : w > 0 ? b1 : b2; });
    for (let k = 0; k < 4; k++) { const ph = (t * 0.8 + k * 0.25) % 1; const bx = sx + Math.round(Math.sin(k * 2.3) * 8); const rad = ph < 0.8 ? 1 + ph * 2 : 0; if (rad) rr.ellipse(bx, sy - 25, rad, rad * 0.7, (a, b, dx, dy) => (dx * dx + dy * dy > 0.5 ? b0 : null)); }
    for (let i = -8; i <= 8; i++) { const hgt = Math.max(0, Math.round(5 - Math.abs(i) * 0.5 + Math.sin(t * 12 + i) * 2)); for (let j = 0; j < hgt; j++) rr.pset(sx + i, sy - 2 - j, j < 2 ? C.fire3 : C.fire1); }
    rr.em = 0;
  });
  B.light(x, y, 30, 140, [0.45, 1.25, 0.45], 0.2);
  B.light(x, y, 4, 70, [1.2, 0.6, 0.3], 0.3);
}

/** Drying rack: two posts and a pole hung with herbs and roots. */
export function dryingRack(B, x, y, len = 1.8) {
  B.block(x, y - 0.1, len, 0.2);
  const { iso, r } = B;
  const key = x + len / 2 + y;
  B.add(key, () => {
    iso.box(x, y, 0, 0.12, 0.12, 36, { top: C.wood3, left: C.wood3, right: C.wood1 }, key);
    iso.box(x + len - 0.12, y, 0, 0.12, 0.12, 36, { top: C.wood3, left: C.wood3, right: C.wood1 }, key);
    iso.box(x, y, 34, len, 0.1, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, key);
    r.d = key;
    const cols = [C.grass3, C.purp3, C.gold2, C.grass4, C.wood4, C.red3, C.moss];
    for (let i = 0; i < 8; i++) {
      const [sx, sy] = iso.p(x + 0.15 + i * (len - 0.3) / 7, y + 0.05, 34);
      const c = cols[i % cols.length], L = 8 + (i * 7) % 6;
      r.pset(sx, sy + 1, C.wood1);
      for (let j = 0; j < L; j++) { const hw = j < 2 ? 0 : Math.min(2, j >> 2); for (let k = -hw; k <= hw; k++) if (hash2(k, j, i) < 0.8) r.pset(sx + k, sy + 2 + j, (k + j) & 1 ? c : darken(c, 0.75)); }
    }
  });
}

/** A giant pumpkin. */
export function pumpkin(B, x, y, s = 1) {
  B.block(x - 0.3 * s, y - 0.3 * s, 0.6 * s, 0.6 * s);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const rx = 11 * s, ry = 8 * s;
    r.ellipse(sx, sy - ry, rx, ry, (px, py, dx, dy) => (frac((dx + 1) * 2.5) < 0.18 ? C.rust : dx < -0.4 || dy < -0.6 ? C.fire2 : dx > 0.5 ? C.red3 : C.fire1));
    r.rect(sx - 1, sy - ry * 2 - 3, 2, 4, C.grass2); r.pset(sx + 2, sy - ry * 2 - 2, C.grass3);
  });
}

/** Gnarled bare tree (dead or wintry): a twisting trunk with forking branches. */
export function bareTree(B, x, y, h = 70, seed = 1, cols = ['wood1', 'wood2', 'wood0'], W = 4) {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const { iso, r } = B;
  const key = x + y + 0.2;
  const [cm, cl, cd] = cols.map(k => C[k]);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    const limb = (x0, y0, ang, len, w, depth) => {
      let px = x0, py = y0;
      for (let k = 0; k < len; k++) {
        ang += (hash2(k, depth, seed) - 0.5) * 0.25;
        px += Math.cos(ang); py += Math.sin(ang);
        const ww = Math.max(0, Math.round(w * (1 - k / len)));
        for (let i = -ww; i <= ww; i++) r.pset(px + i, py, i < 0 ? cl : i > 0 ? cd : cm);
        if (depth < 3 && k > len * 0.35 && hash2(k, depth + 7, seed) < 0.09) limb(px, py, ang + (hash2(k, depth + 9, seed) < 0.5 ? -0.7 : 0.7), len * 0.55, ww * 0.7, depth + 1);
      }
      if (depth < 3) { limb(px, py, ang - 0.5, len * 0.5, w * 0.45, depth + 1); limb(px, py, ang + 0.45, len * 0.45, w * 0.4, depth + 1); }
    };
    for (let i = -6; i <= 6; i += 3) r.line(sx, sy - 2, sx + i * 1.6, sy + 1, cd);           // roots
    limb(sx, sy, -Math.PI / 2 + (hash2(1, 1, seed) - 0.5) * 0.3, h * S * 0.55, W, 0);
  });
}
