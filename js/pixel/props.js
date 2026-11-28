// Lanternfall - isometric pixel-art materials + prop library.
// All props are built from isometric boxes and pixel details, registered on a Builder so they
// are painted back-to-front and write depth (for correct character occlusion).
// World sizes are in world units (x, y) and world pixels (z); hand-placed pixel details are
// sized for the 960x540 render (S = 1.5).

import { C } from './palette.js';
import { hash2, vnoise, fbm, NO_DEPTH, S } from './raster.js';

export const frac = v => v - Math.floor(v);

/** Darken a packed colour (for baked shadows). */
export function darken(c, k = 0.6, kb = k + 0.05) {
  const r = (c & 255) * k, g = ((c >>> 8) & 255) * k, b = ((c >>> 16) & 255) * kb;
  return (255 << 24 | b << 16 | g << 8 | r) >>> 0;
}

// =========================== Builder ===========================
export class Builder {
  constructor(iso) {
    this.iso = iso; this.r = iso.r;
    this.cmds = []; this.n = 0;
    this.lights = [];     // static + flickering point lights (screen space)
    this.anims = [];      // per-frame animated bits: { key, zone, draw(r, t) }
    this.zone = 0;        // lighting zone for subsequent adds (0 interior, 1 exterior)
    this.keyOff = 0;      // painter-order offset (e.g. to push scenery behind the room walls)
    this.blocks = [];     // footprints characters cannot walk through: [x, y, w, d, z]
  }
  add(key, fn) { this.cmds.push({ key: key + this.keyOff, n: this.n++, fn, zone: this.zone }); }
  /** Point light. radius in world px (scaled by S). Only lights pixels of `zone` (default: current zone). */
  light(x, y, z, radius, c, flicker = 0, zone = this.zone) {
    const [sx, sy] = this.iso.p(x, y, z);
    this.lights.push({ x: sx, y: sy, r: radius * S, c, flicker, seed: this.lights.length * 1.73, zone });
  }
  block(x, y, w, d, z = 0) { this.blocks.push([x, y, w, d, z]); }
  anim(key, draw) { this.anims.push({ key, draw, zone: this.zone }); }
  run() {
    this.cmds.sort((a, b) => a.key - b.key || a.n - b.n);
    for (const c of this.cmds) { this.r.zn = c.zone; c.fn(); }
    this.r.d = NO_DEPTH; this.r.zn = 0;
  }
}

// =========================== materials ===========================
const RAMP_WOOD = ['wood0', 'wood1', 'wood2', 'wood3', 'wood4', 'wood5', 'wood6'].map(k => C[k]);
const RAMP_STONE = ['stone0', 'stone1', 'stone2', 'stone3', 'stone4', 'stone5', 'stone6'].map(k => C[k]);
const clampI = (i, n) => (i < 0 ? 0 : i >= n ? n - 1 : i);
export const woodC = i => RAMP_WOOD[clampI(i, 7)];
export const stoneC = i => RAMP_STONE[clampI(i, 7)];

export const MAT = {
  /** Plank floor: planks along x, grain, nails at joints, worn paths. */
  woodFloor(wx, wy) {
    const row = Math.floor(wy * 3), fy = wy * 3 - row;
    if (fy < 0.09) return C.wood1;
    const off = hash2(row, 11) * 4, u = (wx + off) / 2.2, seg = Math.floor(u), fu = u - seg;
    if (fu < 0.015) return C.wood1;
    let t = 2 + Math.floor(hash2(row, seg, 5) * 2.4);                 // 2..3 (+ rare 4)
    if (fbm(wx * 0.45, wy * 0.45, 3) > 0.6) t += 1;                     // worn, lighter path
    const g = vnoise(wx * 9 + seg * 7, row * 5.3 + fy * 2.2, 9);
    if (g > 0.72) t -= 1;                                               // grain streak
    if (fy > 0.86) t += 1;                                              // board edge highlight
    if ((fu < 0.05 || fu > 0.955) && (Math.abs(fy - 0.33) < 0.08 || Math.abs(fy - 0.7) < 0.08)) return C.stone2; // nails
    if (hash2(Math.floor(wx * 20), Math.floor(wy * 20), 77) < 0.012) t -= 1;   // knots/scuffs
    return woodC(t);
  },
  stoneFloor(wx, wy) {
    const row = Math.floor(wy * 2), off = (row & 1) * 0.25, u = (wx + off) * 2, col = Math.floor(u);
    const fx = u - col, fy = wy * 2 - row;
    if (fx < 0.06 || fy < 0.1) return C.stone1;
    const v = hash2(col, row, 3);
    if (vnoise(wx * 8, wy * 8, 2) > 0.8) return C.stone2;
    if (fy > 0.86 || fx > 0.94) return C.stone5;
    return v < 0.3 ? C.stone3 : v < 0.85 ? C.stone4 : C.stone5;
  },
  hearth(wx, wy) {
    const u = Math.floor(wx * 3), v = Math.floor(wy * 3);
    if (frac(wx * 3) < 0.1 || frac(wy * 3) < 0.12) return C.stone0;
    return (u + v) & 1 ? C.stone2 : C.red2;
  },
  /** Timber-frame tavern wall: board wainscot, cracked plaster (bricks showing), dark posts + beam. */
  tavernWall(u, z) {
    if (z < 20) {
      if (z > 17.5) return z > 19.2 ? C.wood4 : C.wood2;                 // top rail
      if (z < 1.5) return C.wood0;                                       // skirting shadow
      const b = u * 4, f = frac(b);
      if (f < 0.1) return C.wood1;
      if (f < 0.2) return C.wood4;
      const t = hash2(Math.floor(b), 1) < 0.5 ? 2 : 3;
      return vnoise(u * 30, z / 3, 4) > 0.75 ? woodC(t - 1) : woodC(t);
    }
    const post = ((u % 3) + 3) % 3;
    if (post < 0.26) return post < 0.05 ? C.wood4 : post < 0.2 ? C.wood2 : C.wood1;
    if (z > 46 && z < 51.5) return z > 50.5 ? C.wood4 : z > 48 ? C.wood2 : C.wood1;
    if (z > 51.5 && z < 53) return C.sand1;                              // shadow under beam
    const n = fbm(u * 1.1, z / 18, 7);
    // patches where the plaster fell away and bricks show
    const bp = fbm(u * 0.9 + 3, z / 15, 21);
    if (bp > 0.66 && z > 24) {
      if (bp < 0.68) return C.sand1;
      const row = Math.floor(z / 4), bu = (u + (row & 1) * 0.12) * 4.2;
      if (frac(z / 4) < 0.25 || frac(bu) < 0.12) return C.stone2;
      return hash2(Math.floor(bu), row, 5) < 0.5 ? C.red2 : C.rust;
    }
    if (z < 24 + n * 5) return C.sand2;                                  // grime above the wainscot
    if (Math.abs(fbm(u * 2.2, z / 9, 31) - 0.5) < 0.012) return C.sand1;  // hairline cracks
    if (hash2(Math.floor(u * 24), Math.floor(z / 1.5), 13) < 0.025) return C.sand2;
    return n > 0.6 ? C.sand3 : C.cream;
  },
  stoneWall(u, z) {
    const bh = 8, row = Math.floor(z / bh), fz = z / bh - row;
    const bw = 0.7, off = (row & 1) * 0.35, s = (u + off) / bw, seg = Math.floor(s), fu = s - seg;
    if (fz < 0.13 || fu < 0.05) return C.stone0;
    const v = hash2(seg, row, 21);
    if (fz > 0.84 || fu > 0.95) return C.stone5;
    if (vnoise(u * 12, z / 2, 3) > 0.78) return C.stone2;
    return v < 0.35 ? C.stone2 : v < 0.85 ? C.stone3 : C.stone4;
  },
  earth(u, z) {
    const v = hash2(Math.floor(u * 4), Math.floor(z / 3), 4);
    return v < 0.2 ? C.stone1 : v < 0.7 ? C.wood1 : C.shadow;
  },
  balconyFront(u, z) {
    if (z > 34) return z > 38.5 ? C.wood5 : z > 36 ? C.wood3 : C.wood1;
    if (frac(u / 2) < 0.06) return C.wood1;
    if (frac(u / 2) < 0.1) return C.wood4;
    const row = Math.floor(z / 4.5);
    if (frac(z / 4.5) < 0.18) return C.wood1;
    if (frac(z / 4.5) > 0.85) return C.wood4;
    return hash2(row, Math.floor(u * 2), 8) < 0.5 ? C.wood2 : C.wood3;
  },
  panel(u, z) {
    const f = frac(u * 1.25);
    if (f < 0.06 || z < 2 || z > 14.5) return C.wood1;
    if (f < 0.12) return C.wood4;
    if (z > 5 && z < 12 && f > 0.25 && f < 0.85) return (f < 0.3 || z > 11) ? C.wood1 : (f > 0.8 || z < 6) ? C.wood4 : C.wood3;
    return C.wood2;
  },
};

/** Rectangular patterned rug texture bounded to [x0,x1]x[y0,y1]. */
export function rugTex(x0, y0, x1, y1, cols = ['red2', 'gold2', 'red3', 'blue2']) {
  const [base, trim, inner, accent] = cols.map(k => C[k]);
  return (wx, wy) => {
    const ex = Math.min(wx - x0, x1 - wx), ey = Math.min(wy - y0, y1 - wy), e = Math.min(ex, ey);
    if (e < 0.05) return hash2(Math.floor(wx * 14), Math.floor(wy * 14), 2) < 0.5 ? trim : null; // fringe
    if (e < 0.14) return (Math.floor(wx * 7) + Math.floor(wy * 7)) & 1 ? trim : base;
    if (e < 0.2) return accent;
    if (e < 0.34) return base;
    if (e < 0.38) return trim;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const d = Math.abs(wx - cx) / (x1 - x0) + Math.abs(wy - cy) / (y1 - y0);
    if (d < 0.07) return trim;
    if (d < 0.13) return accent;
    if (d < 0.16) return trim;
    const m = (Math.floor(wx * 5) + Math.floor(wy * 5)) % 4;
    if (m === 0 && d > 0.22) return inner;
    if (vnoise(wx * 6, wy * 6, 8) > 0.8) return darken(base, 0.8);    // worn
    return base;
  };
}

// =========================== props ===========================
const woodBox = { top: C.wood4, left: C.wood2, right: C.wood1 };
export const plankTop = (wx, wy) => (frac(wy * 4) < 0.12 ? C.wood3 : vnoise(wx * 10, wy * 4, 3) > 0.7 ? C.wood4 : C.wood5);

export function table(B, x, y, w = 1.2, d = 0.8, items = [], z = 0) {
  B.block(x, y, w, d, z);
  const { iso, r } = B;
  const key = x + w / 2 + y + d / 2;
  B.add(key, () => {
    for (const [lx, ly] of [[x + 0.06, y + 0.06], [x + w - 0.18, y + 0.06], [x + 0.06, y + d - 0.18], [x + w - 0.18, y + d - 0.18]])
      iso.box(lx, ly, z, 0.12, 0.12, 10, { top: C.wood2, left: C.wood3, right: C.wood1 }, key);
    iso.box(x + 0.1, y + 0.1, z + 7, w - 0.2, d - 0.2, 1.5, { left: C.wood2, right: C.wood1 }, key);   // stretcher
    iso.box(x, y, z + 10, w, d, 3, { top: plankTop, left: C.wood3, right: C.wood2 }, key, { edge: C.wood6 });
    r.d = key;
    for (const it of items) drawItem(B, { ...it, z: (it.z ?? 13) + z }, key);
  });
  for (const it of items) if (it.type === 'candle') {
    B.light(it.x, it.y, 22 + z, 62, [1.1, 0.72, 0.36], 0.25);
    candleFlame(B, it.x, it.y, 17 + z, key);
  }
}

export function drawItem(B, it, key) {
  const { iso, r } = B;
  const [sx, sy] = iso.p(it.x, it.y, it.z ?? 13);
  switch (it.type) {
    case 'mug':
      r.rect(sx - 2, sy - 5, 4, 5, C.wood4); r.rect(sx + 1, sy - 5, 1, 5, C.wood2); r.rect(sx - 2, sy - 3, 4, 1, C.stone3);
      r.hline(sx - 2, sx + 1, sy - 6, C.cream); r.pset(sx - 1, sy - 7, C.white);
      r.pset(sx + 2, sy - 4, C.wood2); r.pset(sx + 3, sy - 3, C.wood2); r.pset(sx + 2, sy - 2, C.wood2);
      break;
    case 'plate':
      r.ellipse(sx + 0.5, sy - 1, 4, 2, C.stone5); r.ellipse(sx + 0.5, sy - 1.2, 2.6, 1.2, C.cream);
      r.pset(sx, sy - 2, C.fire1); r.pset(sx + 1, sy - 2, C.wood5);
      break;
    case 'bottle':
      r.rect(sx - 1, sy - 7, 3, 7, C[it.c || 'grass2']); r.rect(sx, sy - 10, 1, 3, C[it.c || 'grass2']);
      r.pset(sx, sy - 11, C.wood3); r.pset(sx - 1, sy - 6, C.grass5); r.pset(sx - 1, sy - 5, C.grass4); r.rect(sx - 1, sy - 4, 3, 2, C.cream);
      break;
    case 'candle':
      r.rect(sx, sy - 5, 2, 5, C.cream); r.pset(sx + 1, sy - 5, C.sand3); r.pset(sx - 1, sy, C.stone3); r.pset(sx + 2, sy, C.stone3); r.pset(sx, sy - 2, C.white);
      break;
    case 'book':
      r.rect(sx - 3, sy - 3, 6, 3, C[it.c || 'red2']); r.hline(sx - 3, sx + 2, sy - 3, C.cream); r.hline(sx - 2, sx + 2, sy - 2, C.white);
      r.pset(sx, sy - 3, C.gold2);
      break;
    case 'bread':
      r.ellipse(sx + 0.5, sy - 2, 3.5, 2, C.wood5); r.pset(sx - 1, sy - 3, C.wood6); r.pset(sx + 1, sy - 3, C.wood6); r.hline(sx - 2, sx + 2, sy - 1, C.wood3);
      break;
    case 'map':
      r.rect(sx - 4, sy - 2, 9, 3, C.sand3); r.pset(sx - 4, sy - 2, C.sand2); r.pset(sx + 4, sy, C.sand2);
      r.pset(sx - 1, sy - 1, C.red3); r.pset(sx + 1, sy - 1, C.wood2); r.pset(sx + 2, sy, C.wood2); r.pset(sx - 2, sy, C.blue3);
      break;
    case 'coins':
      for (const [a, b, c] of [[0, -1, C.gold3], [2, -1, C.gold2], [1, -2, C.gold3], [-1, 0, C.gold2], [1, 0, C.gold1]]) r.pset(sx + a, sy + b, c);
      break;
    case 'skull':
      r.rect(sx - 2, sy - 4, 4, 4, C.stone6); r.pset(sx - 1, sy - 2, C.ink); r.pset(sx + 1, sy - 2, C.ink);
      break;
  }
}

/** Animated candle flame (emissive), z in world px. */
export function candleFlame(B, x, y, z, key) {
  const seed = hash2(Math.floor(x * 10), Math.floor(y * 10)) * 10;
  B.anim(key + 0.01, (r, t) => {
    const [sx, sy] = B.iso.p(x, y, z);
    const ph = Math.floor(t * 8 + seed) % 3;
    r.em = 1;
    r.pset(sx, sy - 1, C.fire2); r.pset(sx + 1, sy - 1, C.fire3);
    r.pset(sx, sy - 2, C.fire4); r.pset(sx + 1, sy - 2, ph === 0 ? C.fire4 : C.fire3);
    r.pset(sx + (ph === 1 ? 1 : 0), sy - 3, C.fire3);
    if (ph !== 2) r.pset(sx + (ph === 0 ? 0 : 1), sy - 4, C.fire2);
    r.em = 0;
  });
}

export function stool(B, x, y, z = 0) {
  const key = x + y + 0.36;
  B.add(key, () => {
    for (const [a, b] of [[0.04, 0.04], [0.24, 0.04], [0.04, 0.24], [0.24, 0.24]]) B.iso.box(x + a, y + b, z, 0.07, 0.07, 6, woodBox, key);
    B.iso.box(x, y, z + 6, 0.36, 0.36, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, key, { edge: C.wood5 });
  });
}

export function chair(B, x, y, facing = 'x') {
  const key = x + y + 0.4;
  B.add(key, () => {
    for (const [lx, ly] of [[x, y], [x + 0.32, y], [x, y + 0.32], [x + 0.32, y + 0.32]]) B.iso.box(lx, ly, 0, 0.08, 0.08, 7, woodBox, key);
    B.iso.box(x, y, 7, 0.4, 0.4, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, key, { edge: C.wood5 });
    if (facing === 'x') { B.iso.box(x, y, 9, 0.08, 0.08, 10, woodBox, key); B.iso.box(x, y + 0.32, 9, 0.08, 0.08, 10, woodBox, key); B.iso.box(x, y, 15, 0.08, 0.4, 4, woodBox, key, { edge: C.wood5 }); }
    else { B.iso.box(x, y, 9, 0.08, 0.08, 10, woodBox, key); B.iso.box(x + 0.32, y, 9, 0.08, 0.08, 10, woodBox, key); B.iso.box(x, y, 15, 0.4, 0.08, 4, woodBox, key, { edge: C.wood5 }); }
  });
}

export function bench(B, x, y, w, d) {
  B.block(x, y, w, d);
  const key = x + w / 2 + y + d / 2;
  B.add(key, () => {
    B.iso.box(x + 0.1, y + 0.05, 0, 0.12, d - 0.1, 6, woodBox, key);
    B.iso.box(x + w - 0.22, y + 0.05, 0, 0.12, d - 0.1, 6, woodBox, key);
    B.iso.box(x, y, 6, w, d, 2, { top: plankTop, left: C.wood2, right: C.wood1 }, key, { edge: C.wood5 });
  });
}

export function barrel(B, x, y, z = 0, scale = 1) {
  B.block(x - 0.3 * scale, y - 0.3 * scale, 0.6 * scale, 0.6 * scale, z);
  const key = x + y;
  B.add(key, () => {
    const { r } = B; r.d = key;
    const [sx, sy] = B.iso.p(x, y, z);
    const w = Math.round(6 * scale * S), h = Math.round(15 * scale * S);
    for (let j = 0; j < h; j++) {
      const bulge = Math.round(Math.sin((j / (h - 1)) * Math.PI) * 1.6 * S);
      const W = w + bulge;
      for (let i = -W; i <= W; i++) {
        const t = (i + W) / (2 * W);
        let k = t < 0.15 ? 4 : t < 0.5 ? 3 : t < 0.8 ? 2 : 1;
        if (frac(t * 7) < 0.12 && t > 0.05 && t < 0.95) k -= 1;          // stave seams
        let c = woodC(k);
        const h1 = Math.round(h * 0.12), h2 = Math.round(h * 0.78);
        if ((j >= h1 && j < h1 + 2) || (j >= h2 && j < h2 + 2)) c = t < 0.3 ? C.stone4 : t < 0.75 ? C.stone2 : C.stone1;   // iron hoops
        r.pset(sx + i, sy - j, c);
      }
    }
    r.ellipse(sx + 0.5, sy - h + 0.5, w + 0.8, 3.2 * S * scale, (a, b, dx, dy) => {
      if (dx * dx + dy * dy > 0.6) return C.stone2;
      return frac((a - sx) / 3) < 0.34 ? C.wood3 : C.wood4;
    });
    r.pset(sx - 1, sy - h, C.wood1); r.pset(sx + 1, sy - h, C.wood1);   // bung
  });
}

export function crate(B, x, y, z = 0, s = 0.7) {
  B.block(x, y, s, s, z);
  const key = x + y + s;
  const H = s * 16;
  const plank = (u, zz) => {
    const lz = zz - z;
    if (lz < 1.3 || lz > H - 1.3) return C.wood2;                        // frame
    if (Math.abs(frac(u / s) - lz / H) < 0.07) return C.wood2;           // diagonal brace
    return frac(lz / 3.7) < 0.2 ? C.wood1 : hash2(Math.floor(lz / 3.7), Math.floor(u * 3), 3) < 0.5 ? C.wood3 : C.wood4;
  };
  const dim = c => (c === C.wood4 ? C.wood3 : c === C.wood3 ? C.wood2 : c === C.wood2 ? C.wood1 : c);
  B.add(key, () => B.iso.box(x, y, z, s, s, H, {
    top: (wx, wy) => (frac(wx * 4) < 0.2 ? C.wood2 : C.wood4),
    left: plank,
    right: (u, zz) => dim(plank(u, zz)),
  }, key, { edge: C.wood5 }));
}

export function chest(B, x, y, z = 0) {
  B.block(x, y, 0.8, 0.5, z);
  const key = x + y + 0.6;
  B.add(key, () => {
    const band = u => (frac(u * 2.5) < 0.12 ? C.stone4 : null);
    B.iso.box(x, y, z, 0.8, 0.5, 8, { top: C.wood3, left: u => band(u) || C.wood3, right: u => band(u) || C.wood2 }, key);
    B.iso.box(x, y, z + 8, 0.8, 0.5, 4, { top: wx => (frac(wx * 2.5) < 0.12 ? C.stone4 : C.red3), left: C.red2, right: C.red1 }, key, { edge: C.gold2 });
    const [sx, sy] = B.iso.p(x + 0.4, y + 0.5, z + 8);
    B.r.rect(sx - 1, sy - 2, 3, 4, C.gold2); B.r.pset(sx, sy - 1, C.ink); B.r.pset(sx - 1, sy - 2, C.gold3);
  });
}

/** Bar counter running along x from x0 to x1 at y..y+d. */
export function counterX(B, x0, x1, y, d = 0.7) {
  B.block(x0, y, x1 - x0, d);
  const top = (wx, wy) => (frac(wx * 2) < 0.04 ? C.wood3 : wy > y + d - 0.08 ? C.wood6 : vnoise(wx * 8, wy * 6, 2) > 0.7 ? C.wood4 : C.wood5);
  for (let x = x0; x < x1; x += 1) {
    const w = Math.min(1, x1 - x), key = x + w / 2 + y + d / 2;
    B.add(key, () => B.iso.box(x, y, 0, w, d, 16, { top, left: MAT.panel, right: C.wood2 }, key, { edge: C.wood6 }));
  }
}
/** Bar counter running along y. */
export function counterY(B, x, y0, y1, w = 0.7) {
  B.block(x, y0, w, y1 - y0);
  for (let y = y0; y < y1; y += 1) {
    const d = Math.min(1, y1 - y), key = x + w / 2 + y + d / 2;
    B.add(key, () => B.iso.box(x, y, 0, w, d, 16, { top: C.wood5, left: C.wood2, right: (u, z) => { const c = MAT.panel(u, z); return c === C.wood3 ? C.wood2 : c === C.wood4 ? C.wood3 : c; } }, key, { edge: C.wood6 }));
  }
}

/** Shelves with bottles on the y=0 back wall, x0..x1, starting at height z0. */
export function wallShelvesY(B, x0, x1, z0, rows = 3, gap = 12) {
  const bottleCols = ['grass3', 'red3', 'blue3', 'gold2', 'purp3', 'teal3', 'wood4', 'cream', 'grass2', 'red2'];
  for (let k = 0; k < rows; k++) {
    const z = z0 + k * gap;
    const key = x0 + 0.1 + k * 0.001;
    B.add(key, () => {
      B.iso.box(x0, 0, z, x1 - x0, 0.32, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, key, { edge: C.wood5 });
      for (let bx = x0 + 0.5; bx < x1; bx += 1.5) {                      // brackets
        const [sx, sy] = B.iso.p(bx, 0.3, z);
        B.r.rect(sx, sy, 1, 3, C.wood1); B.r.pset(sx - 1, sy, C.wood1);
      }
      let x = x0 + 0.15, i = 0;
      while (x < x1 - 0.15) {
        const [sx, sy] = B.iso.p(x, 0.18, z + 2);
        const v = hash2(i, k, 41);
        const c = C[bottleCols[Math.floor(v * bottleCols.length)]];
        if (v < 0.7) {
          const bh = 6 + Math.floor(hash2(i, k, 7) * 4);
          B.r.rect(sx - 1, sy - bh, 3, bh, c); B.r.rect(sx, sy - bh - 2, 1, 2, c); B.r.pset(sx, sy - bh - 3, C.wood2);
          B.r.pset(sx - 1, sy - bh + 1, C.white); B.r.pset(sx - 1, sy - bh + 2, C.white);
          if (hash2(i, k, 3) < 0.5) B.r.rect(sx - 1, sy - Math.floor(bh / 2) - 1, 3, 2, C.cream);
        } else if (v < 0.85) {
          B.r.rect(sx - 2, sy - 6, 5, 6, C.wood4); B.r.rect(sx - 1, sy - 7, 3, 1, C.wood3); B.r.pset(sx, sy - 8, C.wood2); B.r.pset(sx + 2, sy - 5, C.wood2); // jug
          B.r.rect(sx - 2, sy - 3, 5, 1, C.wood2);
        } else {
          B.r.rect(sx - 2, sy - 3, 5, 3, C.stone4); B.r.hline(sx - 2, sx + 2, sy - 3, C.stone6);   // stacked bowls
        }
        x += 0.18 + hash2(i, k, 9) * 0.1; i++;
      }
    });
  }
}

/** Fireplace built into the x=0 wall, spanning y0..y0+w. Animated fire + strong flicker light. */
export function fireplaceX(B, y0, w = 2.2) {
  B.block(0, y0, 0.8, w);
  const { iso, r } = B;
  const key = 0.4 + y0 + w / 2 - 1.2;
  const sm = { top: C.stone4, left: MAT.stoneWall, right: MAT.stoneWall };
  B.add(key, () => {
    iso.box(0, y0, 0, 0.75, w, 40, sm, key);
    iso.box(0, y0 - 0.15, 34, 0.95, w + 0.3, 4, { top: plankTop, left: C.wood2, right: C.wood1 }, key, { edge: C.wood6 });
    iso.box(0, y0 + 0.3, 38, 0.55, w - 0.6, 40, sm, key);
    // firebox opening on the +x face, with soot
    r.d = key;
    iso.wallQuad('x', 0.75, y0 + 0.35, y0 + w - 0.35, 0, 22, C.stone1);
    iso.wallQuad('x', 0.75, y0 + 0.45, y0 + w - 0.45, 0, 20, C.ink);
    iso.wallQuad('x', 0.75, y0 + 0.6, y0 + w - 0.6, 20, 23, C.ink);
    iso.wallQuad('x', 0.75, y0 + 0.45, y0 + w - 0.45, 0, 4, C.void);
    // logs
    iso.box(0.25, y0 + 0.55, 0, 0.35, w - 1.1, 3, { top: C.wood3, left: C.wood1, right: C.wood2 }, key);
    iso.box(0.4, y0 + 0.7, 2, 0.3, w - 1.4, 3, { top: C.wood2, left: C.wood1, right: C.wood1 }, key);
    // mantel decorations: a teal vase, a red jar, a little clock
    const [mx, my] = iso.p(0.5, y0 + 0.35, 38); r.rect(mx - 1, my - 6, 3, 6, C.teal3); r.pset(mx - 1, my - 5, C.teal4); r.rect(mx - 2, my - 7, 5, 1, C.teal2);
    const [nx, ny] = iso.p(0.5, y0 + w - 0.45, 38); r.rect(nx - 2, ny - 4, 4, 4, C.red3); r.hline(nx - 2, nx + 1, ny - 5, C.wood2);
    const [cx, cy] = iso.p(0.45, y0 + w / 2, 38); r.rect(cx - 2, cy - 7, 5, 7, C.wood2); r.rect(cx - 1, cy - 6, 3, 3, C.cream); r.pset(cx, cy - 5, C.ink);
  });
  // hearth stones on the floor in front
  B.add(-1e5 + 2, () => iso.box(0.75, y0 - 0.1, 0, 0.9, w + 0.2, 1, { top: MAT.hearth, left: C.stone1, right: C.stone1 }, NO_DEPTH));
  // fire
  B.anim(key + 0.5, (rr, t) => {
    const [fx, fy] = iso.p(0.45, y0 + w / 2, 4);
    rr.em = 1;
    for (let i = -9; i <= 9; i++) {
      const hgt = Math.max(1, Math.round(13 - Math.abs(i) * 1.15 + Math.sin(t * 11 + i * 1.7) * 3 + Math.sin(t * 5.3 + i) * 2));
      for (let j = 0; j < hgt; j++) {
        const f = j / hgt;
        rr.pset(fx + i, fy - j, f < 0.25 ? C.fire4 : f < 0.55 ? C.fire3 : f < 0.85 ? C.fire2 : C.fire1);
      }
    }
    for (let k = 0; k < 5; k++) {
      const ph = (t * 0.7 + k * 0.21) % 1;
      rr.pset(fx + Math.round(Math.sin(k * 3 + t * 2) * 5), fy - 15 - Math.round(ph * 16), ph < 0.7 ? C.fire3 : C.fire1);
    }
    rr.em = 0;
  });
  B.light(0.9, y0 + w / 2, 8, 210, [1.45, 0.82, 0.38], 0.22);
}

/** Window on a wall plane. plane 'x' (x=0 wall) or 'y' (y=0 wall). */
export function windowOn(B, plane, u0, u1, z0, z1, moon = true) {
  const { iso, r } = B;
  B.add(-1e5 + 5, () => {
    r.d = NO_DEPTH;
    iso.wallQuad(plane, 0.01, u0 - 0.14, u1 + 0.14, z0 - 3, z1 + 3, C.wood1);
    iso.wallQuad(plane, 0.01, u0 - 0.1, u1 + 0.1, z0 - 2, z1 + 2, C.wood3);
    r.em = 1;
    iso.wallQuad(plane, 0.01, u0, u1, z0, z1, (sx, sy) => {
      const n = hash2(sx, sy, 3);
      if (n < 0.012) return C.white;                                     // stars
      if (n < 0.05) return C.blue5;
      return (sx + sy) & 1 ? C.blue2 : (sy % 7) < 3 ? C.blue3 : C.blue2;
    });
    r.em = 0;
    const um = (u0 + u1) / 2, zm = (z0 + z1) / 2;
    iso.wallQuad(plane, 0.01, um - 0.04, um + 0.04, z0, z1, C.wood2);
    iso.wallQuad(plane, 0.01, u0, u1, zm - 0.7, zm + 0.7, C.wood2);
    iso.wallQuad(plane, 0.01, u0 - 0.2, u1 + 0.2, z0 - 5, z0 - 2.5, C.wood4);   // sill
    iso.wallQuad(plane, 0.01, u0 - 0.2, u1 + 0.2, z0 - 6, z0 - 5, C.wood1);
  });
  const mid = (u0 + u1) / 2;
  if (moon) {
    if (plane === 'x') B.light(1.6, mid + 0.8, 0, 110, [0.32, 0.42, 0.75]);
    else B.light(mid + 0.8, 1.6, 0, 110, [0.32, 0.42, 0.75]);
  }
}

/** Wooden door on a wall plane. key: painter key (defaults to 'baked into the back wall'). */
export function doorOn(B, plane, u0, u1, h = 34, k = 0.01, z0 = 0, key = -1e5 + 6) {
  const { iso, r } = B;
  B.add(key, () => {
    r.d = key < -1e4 ? NO_DEPTH : key;
    iso.wallQuad(plane, k, u0 - 0.15, u1 + 0.15, z0, z0 + h + 4, C.wood1);
    iso.wallQuad(plane, k, u0 - 0.1, u1 + 0.1, z0, z0 + h + 2.5, C.wood4);
    iso.wallQuad(plane, k, u0, u1, z0, z0 + h, (sx, sy) => {
      // board pattern from the screen-x position along the wall
      const u = plane === 'x' ? k - (sx - iso.ox) / 24 : (sx - iso.ox) / 24 + k;
      const f = frac((u - u0) * 4);
      return f < 0.12 ? C.wood1 : f > 0.85 ? C.wood4 : hash2(Math.floor((u - u0) * 4), 2, 7) < 0.5 ? C.wood2 : C.wood3;
    });
    for (const zz of [h * 0.22, h * 0.72]) {
      iso.wallQuad(plane, k, u0, u1, z0 + zz, z0 + zz + 2, C.stone2);
      iso.wallQuad(plane, k, u0, u1, z0 + zz + 1.4, z0 + zz + 2, C.stone4);
    }
    const [hx, hy] = plane === 'x' ? iso.p(k, u1 - 0.22, z0 + h * 0.45) : iso.p(u1 - 0.22, k, z0 + h * 0.45);
    r.ellipse(hx, hy, 2.4, 2.8, (a, b, dx, dy) => (dx * dx + dy * dy > 0.35 ? C.gold2 : null));
    r.pset(hx, hy - 3, C.gold3);
  });
}

/** Wall sconce lantern (emissive + flicker light). */
export function sconce(B, plane, u, z) {
  const { iso, r } = B;
  const pos = plane === 'x' ? [0.12, u, z] : [u, 0.12, z];
  B.add(-1e5 + 7, () => {
    const [sx, sy] = iso.p(...pos);
    r.d = NO_DEPTH;
    r.rect(sx - 1, sy + 1, 3, 3, C.stone1); r.pset(sx, sy + 4, C.stone1);   // bracket
    r.rect(sx - 2, sy - 6, 5, 7, C.stone1);                               // cage
    r.em = 1; r.rect(sx - 1, sy - 5, 3, 5, C.fire3); r.pset(sx, sy - 4, C.fire4); r.pset(sx, sy - 3, C.white); r.em = 0;
    r.hline(sx - 2, sx + 2, sy - 7, C.stone2); r.pset(sx, sy - 8, C.stone2);
  });
  B.light(pos[0] + 0.4, pos[1] + 0.4, z - 6, 70, [1.0, 0.68, 0.34], 0.15);
}

export function pottedPlant(B, x, y) {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const key = x + y;
  B.add(key, () => {
    const { r } = B; r.d = key;
    const [sx, sy] = B.iso.p(x, y, 0);
    for (let j = 0; j < 9; j++) { const hw = 4 + (j > 6 ? 1 : 0); for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - j, i < -hw + 2 ? C.red3 : i > hw - 3 ? C.red1 : C.rust); }
    r.hline(sx - 5, sx + 5, sy - 9, C.red3); r.hline(sx - 4, sx + 4, sy - 10, C.wood1);
    for (let i = 0; i < 60; i++) {
      const a = hash2(i, 1, 5) * Math.PI * 2, d = Math.sqrt(hash2(i, 2, 5)) * 9;
      const lx = sx + Math.round(Math.cos(a) * d), ly = sy - 17 + Math.round(Math.sin(a) * d * 0.75);
      const up = Math.sin(a) < 0;
      r.pset(lx, ly, up ? (hash2(i, 3, 5) < 0.5 ? C.grass5 : C.grass4) : C.grass3);
      r.pset(lx + 1, ly, up ? C.grass4 : C.grass2);
      r.pset(lx, ly + 1, C.grass2);
    }
  });
}

export function bed(B, x, y) {
  B.block(x, y, 1.6, 0.9);
  const key = x + y + 1.2;
  B.add(key, () => {
    const { iso } = B;
    iso.box(x, y, 0, 1.6, 0.9, 6, { top: C.wood3, left: C.wood2, right: C.wood1 }, key);
    iso.box(x + 0.05, y + 0.05, 6, 1.5, 0.8, 3, { top: C.cream, left: C.stone5, right: C.stone4 }, key);
    iso.box(x + 0.4, y + 0.05, 9, 1.15, 0.8, 1, { top: (wx, wy) => ((Math.floor(wx * 4) + Math.floor(wy * 4)) & 1 ? C.red2 : C.red3), left: C.red1, right: C.red1 }, key);
    iso.box(x + 0.08, y + 0.15, 9, 0.3, 0.6, 2, { top: C.white, left: C.stone5, right: C.stone4 }, key);
    iso.box(x, y, 0, 0.12, 0.9, 16, { top: C.wood4, left: C.wood3, right: C.wood2 }, key);
  });
}

/** Staircase rising along +x from (x0,y0), `steps` steps up to height `top`, with a banister. */
export function stairsX(B, x0, y0, d, steps, top) {
  const stepH = top / steps, run = 1;
  for (let i = 0; i < steps; i++) {
    const x = x0 + i * run, key = x + run / 2 + y0 + d / 2;
    const h = stepH * (i + 1);
    B.add(key, () => {
      B.iso.box(x, y0, 0, run, d, h,
        { top: (wx, wy) => (frac(wy * 3) < 0.12 ? C.wood2 : wx - x > run - 0.08 ? C.wood6 : C.wood4), left: (u, z) => (z > h - 3 ? C.wood4 : MAT.balconyFront(u, z)), right: C.wood2 }, key, { edge: C.wood5, topKey: key - 1.2 });
      // banister post + rail segment on the open (+y) side
      B.iso.box(x + 0.45, y0 + d - 0.1, h, 0.08, 0.08, 14, { top: C.wood4, left: C.wood3, right: C.wood2 }, key + 0.3);
      B.iso.box(x, y0 + d - 0.1, h + 13, run, 0.08, 2, { top: C.wood5, left: C.wood3, right: C.wood2 }, key + 0.3);
    });
  }
}

/** Raised platform (balcony / stage) made of per-cell blocks so depth sorts correctly. */
export function platform(B, x0, y0, x1, y1, h, topMat, sideMat, slab = 0) {
  const zb = slab ? h - slab : 0, hh = slab || h;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const w = Math.min(1, x1 - x), d = Math.min(1, y1 - y), key = x + w / 2 + y + d / 2;
    B.add(key, () => B.iso.box(x, y, zb, w, d, hh, { top: topMat, left: sideMat, right: sideMat }, key, { topKey: key - 1.5 }));
  }
}

/** Railing along an edge: dir 'x' (runs along x at fixed y) or 'y'. Balusters + handrail. */
export function railing(B, dir, a0, a1, fixed, z) {
  for (let a = a0; a < a1 - 0.01; a += 1) {
    const b = Math.min(a + 1, a1);
    const [x, y, w, d] = dir === 'x' ? [a, fixed - 0.1, b - a, 0.1] : [fixed - 0.1, a, 0.1, b - a];
    const key = x + w / 2 + y + d / 2 + 0.3;
    B.add(key, () => {
      B.iso.box(x, y, z, 0.1, 0.1, 15, { top: C.wood5, left: C.wood4, right: C.wood2 }, key);
      for (const f of [0.25, 0.5, 0.75]) {
        const [bx, by] = dir === 'x' ? [x + f * w, y + 0.02] : [x + 0.02, y + f * d];
        B.iso.box(bx, by, z, 0.05, 0.05, 13, { top: C.wood3, left: C.wood3, right: C.wood2 }, key);
      }
      B.iso.box(x, y, z + 13, w, d, 2, { top: C.wood5, left: C.wood4, right: C.wood2 }, key, { edge: C.wood6 });
    });
  }
}

/** Mounted shield with crossed swords on a wall plane. */
export function wallShield(B, plane, u, z, cols = ['red2', 'gold2']) {
  const { iso, r } = B;
  B.add(-1e5 + 8, () => {
    r.d = NO_DEPTH;
    const [sx, sy] = plane === 'x' ? iso.p(0.02, u, z) : iso.p(u, 0.02, z);
    const [a, b] = cols.map(k => C[k]);
    r.line(sx - 9, sy - 10, sx + 9, sy + 6, C.stone5); r.line(sx + 9, sy - 10, sx - 9, sy + 6, C.stone5);
    r.line(sx - 8, sy - 10, sx + 10, sy + 6, C.stone3); r.line(sx + 10, sy - 10, sx - 8, sy + 6, C.stone3);
    for (let j = 0; j < 14; j++) {
      const hw = j < 8 ? 6 : Math.round(6 - (j - 7) * 0.9);
      for (let i = -hw; i <= hw; i++) r.pset(sx + i, sy - 8 + j, Math.abs(i) === hw || j === 0 ? C.gold1 : i < 0 ? a : darken(a, 0.75));
    }
    r.rect(sx, sy - 7, 1, 13, b); r.rect(sx - 5, sy - 3, 11, 1, b);
    r.pset(sx - 3, sy - 6, C.white);
  });
}

/** Painted tavern sign on a wall plane. */
export function wallSign(B, plane, u, z, w = 1.4) {
  const { iso, r } = B;
  B.add(-1e5 + 8, () => {
    r.d = NO_DEPTH;
    iso.wallQuad(plane, 0.02, u - w / 2, u + w / 2, z, z + 13, C.wood1);
    iso.wallQuad(plane, 0.02, u - w / 2 + 0.07, u + w / 2 - 0.07, z + 1.5, z + 11.5, C.wood3);
    iso.wallQuad(plane, 0.02, u - w / 2 + 0.07, u + w / 2 - 0.07, z + 10.5, z + 11.5, C.wood4);
    const [sx, sy] = plane === 'x' ? iso.p(0.02, u - w / 4, z + 6) : iso.p(u - w / 4, 0.02, z + 6);
    r.em = 1;
    r.ellipse(sx, sy, 4, 4, C.gold3); r.ellipse(sx + 2, sy - 1, 3.2, 3.2, C.wood3);   // crescent moon
    r.em = 0;
    for (let k = 0; k < 7; k++) r.pset(sx + 8 + k * 3, sy - 1 + (k & 1), C.gold2);       // lettering
    for (let k = 0; k < 6; k++) r.pset(sx + 9 + k * 3, sy + 3, C.gold1);
  });
}

/** Soft contact shadow on the floor under a prop footprint (baked into the floor layer). */
export function floorShadow(B, x, y, w, d, k = 0.6, z = 0, key = -1.85e5) {
  const { iso, r } = B;
  B.add(key, () => {
    const g = 0.18;
    const P = (a, b) => iso.p(a, b, z);
    const prev = r.d; r.d = key < -1e4 ? -2e5 : key;
    r.poly([P(x - g * 0.3, y - g * 0.3), P(x + w + g, y - g * 0.3), P(x + w + g, y + d + g), P(x - g * 0.3, y + d + g)], (sx, sy) => darken(r.get(sx, sy), k));
    r.d = prev;
  });
}

/** Wooden support post. */
export function post(B, x, y, h, s = 0.18) {
  B.block(x, y, s, s);
  const key = x + y + s;
  B.add(key, () => B.iso.box(x, y, 0, s, s, h, { top: C.wood3, left: (u, z) => (frac(z / 12) < 0.08 ? C.wood2 : C.wood3), right: C.wood1 }, key, { edge: C.wood4 }));
}

/** Grain sack. */
export function sack(B, x, y, col = 'sand2') {
  B.block(x - 0.25, y - 0.25, 0.5, 0.5);
  const key = x + y + 0.2;
  B.add(key, () => {
    const { r } = B; r.d = key;
    const [sx, sy] = B.iso.p(x, y, 0);
    r.ellipse(sx, sy - 6, 6, 6.5, (a, b, dx) => (dx < -0.4 ? C.sand3 : dx > 0.45 ? C.sand1 : C[col]));
    r.rect(sx - 2, sy - 14, 4, 3, C.sand1); r.hline(sx - 2, sx + 1, sy - 12, C.wood2);
  });
}
