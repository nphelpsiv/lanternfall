// Lanternfall - software pixel rasterizer + isometric geometry.
// Draws crisp, non-antialiased pixels into colour / depth / emissive buffers at 640x360.
// Depth lets moving characters walk behind tables, counters and railings correctly.

import { C } from './palette.js';

export const VW = 960, VH = 540;       // native resolution (scaled 2x to 1920x1080)
export const S = 1.5;                  // world scale: 1 world unit = 24px across, z in world px * S
export const NO_DEPTH = -1e9;
export const TILE_W = 32 * S, TILE_H = 16 * S;

// ---------- deterministic hash noise for textures ----------
export function hash2(x, y, s = 0) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function vnoise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, s = 0, oct = 3) {
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, y * f, s + i * 31); n += a; a *= 0.5; f *= 2; }
  return t / n;
}

export class Raster {
  constructor(w = VW, h = VH) {
    this.w = w; this.h = h;
    this.color = new Uint32Array(w * h);
    this.depth = new Float32Array(w * h);
    this.emit = new Uint8Array(w * h);
    this.zone = new Uint8Array(w * h);   // lighting zone (0 = interior, 1 = exterior, ...)
    this.zn = 0;
    this.d = NO_DEPTH;   // depth written by subsequent draws
    this.em = 0;         // emissive flag written by subsequent draws (glows, ignores darkness)
    this.test = false;   // depth-test mode (used for moving sprites)
    this.clear(C.void);
  }
  clear(c) { this.color.fill(c); this.depth.fill(NO_DEPTH); this.emit.fill(0); this.zone.fill(0); }
  copyFrom(o) { this.color.set(o.color); this.depth.set(o.depth); this.emit.set(o.emit); this.zone.set(o.zone); }

  pset(x, y, c) {
    if (c == null) return;
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (this.test && this.d < this.depth[i]) return;
    this.color[i] = c; this.depth[i] = this.d; this.emit[i] = this.em; this.zone[i] = this.zn;
  }
  get(x, y) { return this.color[(y | 0) * this.w + (x | 0)]; }

  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.pset(x + i, y + j, typeof c === 'function' ? c(x + i, y + j) : c);
  }
  hline(x0, x1, y, c) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.pset(x, y, c); }

  /** Bresenham line. */
  line(x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      this.pset(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** Scanline polygon fill. c: packed colour or fn(x, y) -> packed|null. */
  poly(pts, c) {
    let minY = Infinity, maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(this.h - 1, Math.ceil(maxY));
    const xs = [];
    const fn = typeof c === 'function';
    for (let y = minY; y <= maxY; y++) {
      const s = y + 0.5;
      xs.length = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
        if ((y0 <= s && y1 > s) || (y1 <= s && y0 > s)) xs.push(x0 + (s - y0) * (x1 - x0) / (y1 - y0));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        const xa = Math.ceil(xs[k] - 0.5), xb = Math.floor(xs[k + 1] - 0.5);
        for (let x = xa; x <= xb; x++) this.pset(x, y, fn ? c(x, y) : c);
      }
    }
  }

  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.pset(x, y, typeof c === 'function' ? c(x, y, dx, dy) : c);
      }
    }
  }

  /** Blit a sprite {w, h, data: Uint32Array (0 = transparent), emit?: Uint8Array}. (x,y) = top-left. */
  blit(spr, x, y, flip = false) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < spr.h; j++) for (let i = 0; i < spr.w; i++) {
      const c = spr.data[j * spr.w + (flip ? spr.w - 1 - i : i)];
      if (!c) continue;
      const em = this.em;
      if (spr.emit) this.em = spr.emit[j * spr.w + (flip ? spr.w - 1 - i : i)] || em;
      this.pset(x + i, y + j, c);
      this.em = em;
    }
  }
}

// ---------- isometric projection ----------
const HX = 16 * S, HY = 8 * S;
export class Iso {
  constructor(r, ox, oy) { this.r = r; this.ox = ox; this.oy = oy; }
  /** world (x, y, z) -> screen [sx, sy]. x runs down-right, y runs down-left, z is pixels up. */
  p(x, y, z = 0) { return [this.ox + (x - y) * HX, this.oy + (x + y) * HY - z * S]; }
  /** screen pixel -> world (x, y) on the horizontal plane at height z. */
  inv(sx, sy, z = 0) { const a = (sx - this.ox) / HX, b = (sy + z * S - this.oy) / HY; return [(a + b) / 2, (b - a) / 2]; }

  /**
   * Isometric box. mat: { top, left, right } each a packed colour or a texture fn:
   *   top(wx, wy), left(wx, wz) [the +y face, facing down-left], right(wy, wz) [the +x face, facing down-right]
   * key: painter/depth key (usually footprint centre x + y). edge: optional highlight colour for top edges.
   */
  box(x, y, z, w, d, h, mat, key, opt = {}) {
    const r = this.r;
    const prevD = r.d;
    r.d = key ?? (x + w / 2 + y + d / 2);
    const P = (a, b, c) => this.p(a, b, c);
    const X = x + w, Y = y + d;
    const tex = (m, f) => (typeof m === 'function' ? f : () => m);
    if (h > 0 && mat.right != null && !opt.noRight) {
      const m = mat.right;
      r.poly([P(X, y, z + h), P(X, Y, z + h), P(X, Y, z), P(X, y, z)], typeof m === 'function'
        ? (sx, sy) => { const wy = X - (sx + 0.5 - this.ox) / HX; const wz = (this.oy + (X + wy) * HY - (sy + 0.5)) / S; return m(wy, wz); }
        : m);
    }
    if (h > 0 && mat.left != null && !opt.noLeft) {
      const m = mat.left;
      r.poly([P(x, Y, z + h), P(X, Y, z + h), P(X, Y, z), P(x, Y, z)], typeof m === 'function'
        ? (sx, sy) => { const wx = (sx + 0.5 - this.ox) / HX + Y; const wz = (this.oy + (wx + Y) * HY - (sy + 0.5)) / S; return m(wx, wz); }
        : m);
    }
    if (mat.top != null && !opt.noTop) {
      const m = mat.top;
      const topD = opt.topKey;
      if (topD != null) r.d = topD;
      r.poly([P(x, y, z + h), P(X, y, z + h), P(X, Y, z + h), P(x, Y, z + h)], typeof m === 'function'
        ? (sx, sy) => { const [wx, wy] = this.inv(sx + 0.5, sy + 0.5, z + h); return m(wx, wy); }
        : m);
      r.d = key ?? (x + w / 2 + y + d / 2);
    }
    if (opt.edge != null) {
      const e = opt.edge;
      const a = P(x, Y, z + h), b = P(X, Y, z + h), c = P(X, y, z + h);
      r.line(a[0], a[1], b[0] - 1, b[1], e);
      r.line(b[0], b[1], c[0], c[1], e);
    }
    if (opt.outline != null) {
      const o = opt.outline;
      const a = P(X, Y, z + h), b = P(X, Y, z);
      r.line(a[0] - 1, a[1], b[0] - 1, b[1] - 1, o);
    }
    r.d = prevD;
  }

  /** Flat quad on a wall plane. plane 'x' = the x=const wall (faces down-right), 'y' = the y=const wall (faces down-left). */
  wallQuad(plane, k, u0, u1, z0, z1, c) {
    const P = (u, z) => plane === 'y' ? this.p(u, k, z) : this.p(k, u, z);
    this.r.poly([P(u0, z1), P(u1, z1), P(u1, z0), P(u0, z0)], c);
  }
}

/** Utility: a sprite object from a width/height and a draw callback using a tiny Raster. */
export function makeSprite(w, h, draw) {
  const r = new Raster(w, h);
  r.color.fill(0);
  draw(r);
  return { w, h, data: r.color, emit: r.emit };
}
