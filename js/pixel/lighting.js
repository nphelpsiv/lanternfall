// Lanternfall - lighting + final composite.
// albedo x (ambient + sum of point lights), emissive pixels stay bright, then palette-quantized.
//
// Two paths:
//  - composite(): one-off, computes every light per pixel (used for previews).
//  - LightField: real-time. Bakes ambient + vignette + all lights at their average brightness
//    once, keeps a per-pixel falloff map for each flickering light, and per frame only adds the
//    flicker deltas plus a few dynamic lights (spells, glowing characters).

import { quantize } from './palette.js';

let LR, LG, LB, FR, FG, FB;
function ensure(n) {
  if (!LR || LR.length !== n) {
    LR = new Float32Array(n); LG = new Float32Array(n); LB = new Float32Array(n);
    FR = new Float32Array(n); FG = new Float32Array(n); FB = new Float32Array(n);
  }
}

export function flickerK(L, t) {
  if (!L.flicker) return 1;
  const s = L.seed || 0;
  return 1 - L.flicker * (0.5 + 0.25 * Math.sin(t * 9.1 + s) + 0.15 * Math.sin(t * 23.7 + s * 2.1) + 0.1 * Math.sin(t * 3.3 + s * 0.7));
}

function fillAmbient(w, h, zone, ambient, vignette) {
  const n = w * h;
  if (Array.isArray(ambient[0])) {
    for (let i = 0; i < n; i++) { const a = ambient[zone[i]] || ambient[0]; LR[i] = a[0]; LG[i] = a[1]; LB[i] = a[2]; }
  } else { LR.fill(ambient[0]); LG.fill(ambient[1]); LB.fill(ambient[2]); }
  if (vignette) {
    for (let y = 0; y < h; y++) {
      const dy = (y - h * 0.48) / (h * 0.62);
      for (let x = 0; x < w; x++) {
        const dx = (x - w / 2) / (w * 0.6);
        const f = 1 - Math.min(1, Math.max(0, (dx * dx + dy * dy - 0.35) * vignette));
        const i = y * w + x;
        LR[i] *= f; LG[i] *= f; LB[i] *= f;
      }
    }
  }
}

/** Add one light (scaled by k) into LR/LG/LB. */
function addLight(L, k, w, h, zone) {
  const R = L.r;
  const cr = L.c[0] * k, cg = L.c[1] * k, cb = L.c[2] * k;
  const x0 = Math.max(0, Math.floor(L.x - R)), x1 = Math.min(w - 1, Math.ceil(L.x + R));
  const y0 = Math.max(0, Math.floor(L.y - R / 2)), y1 = Math.min(h - 1, Math.ceil(L.y + R / 2));
  const inv = 1 / R, zl = L.zone;
  for (let y = y0; y <= y1; y++) {
    const dy = (y - L.y) * 2;
    for (let x = x0; x <= x1; x++) {
      const dx = x - L.x;
      const d = Math.sqrt(dx * dx + dy * dy) * inv;
      if (d >= 1) continue;
      const i = y * w + x;
      if (zl != null && zone[i] !== zl) continue;
      const f = (1 - d) * (1 - d);
      LR[i] += f * cr; LG[i] += f * cg; LB[i] += f * cb;
    }
  }
}

function shadeAndQuantize(raster, out, dither) {
  const { color, emit } = raster;
  const n = raster.w * raster.h;
  for (let i = 0; i < n; i++) {
    const c = color[i];
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
    if (emit[i]) { FR[i] = r * 1.05; FG[i] = g * 1.05; FB[i] = b * 1.05; }
    else { FR[i] = r * LR[i]; FG[i] = g * LG[i]; FB[i] = b * LB[i]; }
  }
  quantize(FR, FG, FB, out, raster.w, raster.h, dither);
}

/**
 * lights: [{ x, y, r, c:[r,g,b] (0..~2 intensity), flicker?: 0..1, seed?, zone? }]
 * ambient: [r, g, b] or per-zone [[r,g,b], ...]
 * out: Uint32Array view of an ImageData of the same size.
 */
export function composite(raster, lights, ambient, out, t = 0, opts = {}) {
  const { w, h, zone } = raster;
  ensure(w * h);
  fillAmbient(w, h, zone, ambient, opts.vignette);
  for (const L of lights) addLight(L, flickerK(L, t), w, h, zone);
  shadeAndQuantize(raster, out, opts.dither ?? 14);
}

/** Real-time lighting for one location. Rebuild when ambient/time-of-day changes. */
export class LightField {
  constructor(baseRaster, lights, ambient, opts = {}) {
    const { w, h, zone } = baseRaster;
    this.w = w; this.h = h; this.zone = zone; this.opts = opts;
    ensure(w * h);
    fillAmbient(w, h, zone, ambient, opts.vignette);
    this.flick = [];
    for (const L of lights) {
      if (L.flicker) {
        const avg = 1 - L.flicker * 0.5;
        addLight(L, avg, w, h, zone);
        // per-light falloff map over its bounding box, for cheap per-frame deltas
        const R = L.r;
        const x0 = Math.max(0, Math.floor(L.x - R)), x1 = Math.min(w - 1, Math.ceil(L.x + R));
        const y0 = Math.max(0, Math.floor(L.y - R / 2)), y1 = Math.min(h - 1, Math.ceil(L.y + R / 2));
        const idx = [], fal = [];
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const dx = x - L.x, dy = (y - L.y) * 2, d = Math.sqrt(dx * dx + dy * dy) / R;
          if (d >= 1) continue;
          const i = y * w + x;
          if (L.zone != null && zone[i] !== L.zone) continue;
          const f = (1 - d) * (1 - d);
          if (f < 0.01) continue;
          idx.push(i); fal.push(f);
        }
        this.flick.push({ L, avg, idx: Int32Array.from(idx), fal: Float32Array.from(fal) });
      } else addLight(L, 1, w, h, zone);
    }
    this.BR = LR.slice(); this.BG = LG.slice(); this.BB = LB.slice();
  }
  /** Shade `raster` (same size) at time t with extra dynamic lights, into `out` (Uint32Array). */
  render(raster, out, t, dynLights = []) {
    LR.set(this.BR); LG.set(this.BG); LB.set(this.BB);
    for (const F of this.flick) {
      const d = flickerK(F.L, t) - F.avg;
      if (Math.abs(d) < 0.01) continue;
      const cr = F.L.c[0] * d, cg = F.L.c[1] * d, cb = F.L.c[2] * d;
      const { idx, fal } = F;
      for (let k = 0; k < idx.length; k++) { const i = idx[k], f = fal[k]; LR[i] += f * cr; LG[i] += f * cg; LB[i] += f * cb; }
    }
    for (const L of dynLights) addLight(L, flickerK(L, t), this.w, this.h, this.zone);
    shadeAndQuantize(raster, out, this.opts.dither ?? 14);
  }
}
