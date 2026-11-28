// Lanternfall - location scene: bakes the static isometric map once, then renders frames with
// animated bits (fire, candles), characters (depth-tested so they walk behind furniture),
// lighting and palette quantization. Output is 960x540, shown 2x on a 1920x1080 canvas.

import { Raster, Iso, VW, VH, S } from './raster.js';
import { Builder } from './props.js';
import { composite } from './lighting.js';
import { ANCHOR_X, ANCHOR_Y } from './sprites.js';

export function buildLocation(def) {
  const r = new Raster(def.w || VW, def.h || VH);
  const iso = new Iso(r, def.origin[0], def.origin[1]);
  const B = new Builder(iso);
  def.build(B, iso);
  B.run();
  return { def, iso, base: r, lights: B.lights, anims: B.anims.sort((a, b) => a.key - b.key), ambient: def.ambient, blocks: B.blocks };
}

/**
 * entities: [{ sprite, x, y, z?, flip?, light?: {r, c} }]
 * Renders into `out` (an ImageData of the location size) at time t (seconds).
 */
export function renderLocation(loc, entities, t, out, work) {
  work.copyFrom(loc.base);
  work.test = true;
  for (const a of loc.anims) { work.d = a.key; work.zn = a.zone || 0; a.draw(work, t); }

  const lights = loc.lights.slice();
  const ents = entities.slice().sort((a, b) => (a.x + a.y) - (b.x + b.y));
  for (const e of ents) {
    const z = e.z ?? loc.def.heightAt?.(e.x, e.y) ?? 0;
    const zone = loc.def.zoneAt?.(e.x, e.y) ?? 0;
    const key = e.x + e.y + (z > 0 ? 0.6 : 0);
    const [sx, sy] = loc.iso.p(e.x, e.y, z);
    // soft contact shadow (darkens whatever is beneath, if not in front of the character)
    const rx = 6 * S, ry = 2.2 * S;
    for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) for (let i = -Math.ceil(rx); i <= Math.ceil(rx); i++) {
      const q = (i * i) / (rx * rx) + (j * j) / (ry * ry);
      if (q > 1) continue;
      const px = Math.round(sx + i), py = Math.round(sy + j);
      if (px < 0 || py < 0 || px >= work.w || py >= work.h) continue;
      const idx = py * work.w + px;
      if (work.depth[idx] > key) continue;
      const k = q > 0.6 ? 0.75 : 0.55;
      const c = work.color[idx];
      const rr = (c & 255) * k, gg = ((c >>> 8) & 255) * k, bb = ((c >>> 16) & 255) * (k + 0.05);
      work.color[idx] = (255 << 24 | bb << 16 | gg << 8 | rr) >>> 0;
    }
    work.d = key; work.zn = zone;
    work.blit(e.sprite, sx - (e.sprite.ax ?? ANCHOR_X), sy - (e.sprite.ay ?? ANCHOR_Y), e.flip);
    if (e.light) lights.push({ x: sx, y: sy - 18 * S, r: e.light.r * S, c: e.light.c, flicker: e.light.flicker || 0, seed: e.x * 3, zone });
  }
  work.test = false; work.zn = 0;
  composite(work, lights, loc.ambient, new Uint32Array(out.data.buffer), t, { vignette: loc.def.vignette ?? 0.9, dither: loc.def.dither ?? 12 });
}
