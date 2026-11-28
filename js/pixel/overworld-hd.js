// Lanternfall - the detailed world map of Aldermere (3840x2160 pixel art, 2 pixels per screen pixel
// on the 1920x1080 stage). Same continent as the small map (overworld.js) but painted at 4x with
// much more on it: forests of individual trees, mountain ranges, field patchworks with hedgerows,
// dunes, region borders, rivers with bridges, roads and paths to every place, and a little picture
// of every location (the tavern, the chapel, the windmill, the lighthouse, the pyramid...).
// It is slow to paint (a few seconds), so tools/bake-map.ps1 bakes it into assets/map/aldermere.png
// and the game just loads that picture.

import { C, PAL, RGB } from './palette.js';
import { hash2, vnoise } from './raster.js';
import { REGIONS, ROADS, REGION_BY_ID } from '../data/world.js';
import { landField, nearestRegions, regionPts, RIVER, LAKE, BIOME_RAMP } from './overworld.js';

export const HD_W = 3840, HD_H = 2160;
const W = HD_W, H = HD_H, FW = 1920, FH = 1080;   // fields are worked out at 1920x1080, then smoothed up

// ---------------------------------------------------------------- colours
const ALL = Object.keys(PAL).map(k => ({ c: C[k], rgb: RGB[k] }));
function nearest(r, g, b, not) {
  let best = null, bd = 1e9;
  for (const p of ALL) { if (p.c === not) continue; const d = (p.rgb[0] - r) ** 2 + (p.rgb[1] - g) ** 2 + (p.rgb[2] - b) ** 2; if (d < bd) { bd = d; best = p.c; } }
  return best;
}
const DARK = new Map(), LIGHT = new Map();
for (const p of ALL) {
  DARK.set(p.c, nearest(p.rgb[0] * 0.68, p.rgb[1] * 0.68, p.rgb[2] * 0.72, p.c));
  LIGHT.set(p.c, nearest(p.rgb[0] * 1.18 + 18, p.rgb[1] * 1.18 + 18, p.rgb[2] * 1.15 + 18, p.c));
}
const dk = c => DARK.get(c) ?? c, lt = c => LIGHT.get(c) ?? c;
const RAMP = Object.fromEntries(Object.entries(BIOME_RAMP).map(([k, v]) => [k, v.map(n => C[n])]));
const { void: VOID, ink, shadow: SHD, dusk, wood0, wood1, wood2, wood3, wood4, wood5, wood6, stone0, stone1, stone2, stone3, stone4, stone5, stone6,
  grass0, grass1, grass2, grass3, grass4, grass5, grass6, blue0, blue1, blue2, blue3, blue4, blue5, blue6, teal1, teal2, teal3, teal4,
  red0, red1, red2, red3, red4, fire1, fire2, fire3, fire4, white, purp0, purp1, purp2, purp3, purp4, sand1, sand2, sand3, gold1, gold2, gold3,
  orc2, orc3, ghost1, ghost2, ghost3, pink1, pink2, rust, moss, cream, skin2 } = C;

// ---------------------------------------------------------------- canvas helpers
let px, TYPE, OCC;   // pixels; 0 sea / 1 land / 2 fresh water; occupied bits (1 road, 2 water, 4 place, 8 building)
const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
function P(x, y, c) { x = Math.round(x); y = Math.round(y); if (c == null || !inb(x, y)) return; px[y * W + x] = c; }
function get(x, y) { x = Math.round(x); y = Math.round(y); return inb(x, y) ? px[y * W + x] : 0; }
function R(x0, y0, w, h, c) { x0 = Math.round(x0); y0 = Math.round(y0); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(x0 + i, y0 + j, typeof c === 'function' ? c(i, j) : c); }
function ell(cx, cy, rx, ry, c) {
  for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) {
    if ((i / rx) ** 2 + (j / ry) ** 2 > 1) continue;
    P(cx + i, cy + j, typeof c === 'function' ? c(i, j) : c);
  }
}
function shade(cx, cy, rx, ry) {    // darken what's already there (soft shadows)
  for (let j = Math.floor(-ry); j <= ry; j++) for (let i = Math.floor(-rx); i <= rx; i++) {
    if ((i / rx) ** 2 + (j / ry) ** 2 > 1) continue;
    const x = Math.round(cx + i), y = Math.round(cy + j); if (inb(x, y)) px[y * W + x] = dk(px[y * W + x]);
  }
}
function line(x0, y0, x1, y1, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) P(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, typeof c === 'function' ? c(k / n) : c);
}
function tri(ax, ay, bx, by, cx, cy, c) {
  const x0 = Math.floor(Math.min(ax, bx, cx)), x1 = Math.ceil(Math.max(ax, bx, cx)), y0 = Math.floor(Math.min(ay, by, cy)), y1 = Math.ceil(Math.max(ay, by, cy));
  const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (!d) return;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const u = ((bx - x) * (cy - y) - (cx - x) * (by - y)) / d, v = ((cx - x) * (ay - y) - (ax - x) * (cy - y)) / d, w = 1 - u - v;
    if (u >= -0.01 && v >= -0.01 && w >= -0.01) P(x, y, typeof c === 'function' ? c(x, y) : c);
  }
}
/** A shaded ball (tree crowns, bushes, rocks): light from the upper left. ramp = [dark, mid, light, highlight]. */
function blob(cx, cy, r, ramp, seed = 0) {
  ell(cx, cy, r, r * 0.92, (i, j) => {
    const s = (i + j) / r + (hash2(cx + i, cy + j, seed) - 0.5) * 0.5;
    return s < -0.9 ? ramp[3] : s < -0.15 ? ramp[2] : s < 0.75 ? ramp[1] : ramp[0];
  });
}
const occ = (x, y) => { x = Math.round(x); y = Math.round(y); return inb(x, y) ? OCC[y * W + x] : 255; };
function mark(cx, cy, r, bit) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) { const x = Math.round(cx + i), y = Math.round(cy + j); if (inb(x, y)) OCC[y * W + x] |= bit; }
}
const freeAt = (x, y, bits = 15) => !(occ(x, y) & bits) && TYPE[Math.round(y) * W + Math.round(x)] === 1;

// ---------------------------------------------------------------- fields (1920x1080)
let FL, FHt, FS, FA, FB, FG, PTS;
function buildFields() {
  PTS = regionPts(); PTS.forEach((p, i) => { p.i = i; });
  FL = new Float32Array(FW * FH); FHt = new Float32Array(FW * FH); FS = new Float32Array(FW * FH);
  FA = new Uint8Array(FW * FH); FB = new Uint8Array(FW * FH); FG = new Float32Array(FW * FH);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const ox = x / 2 + 0.25, oy = y / 2 + 0.25, i = y * FW + x;
    const v = FL[i] = landField(ox, oy);
    FHt[i] = fbmH(ox, oy);
    if (v > 0.4) { const [a, b, gap] = nearestRegions(PTS, ox, oy); FA[i] = a.i; FB[i] = b.i; FG[i] = gap; } else FG[i] = 99;
  }
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const a = FHt[Math.max(0, y - 4) * FW + Math.max(0, x - 4)], b = FHt[Math.min(FH - 1, y + 4) * FW + Math.min(FW - 1, x + 4)];
    FS[y * FW + x] = (a - b) * 9;
  }
}
function fbmH(x, y) {   // same as the small map's height (fbm(x/34, y/34, 77, 4))
  let t = 0, a = 0.5, f = 1, n = 0;
  for (let k = 0; k < 4; k++) { t += a * vnoise(x / 34 * f, y / 34 * f, 77 + k * 31); n += a; a *= 0.5; f *= 2; }
  return t / n;
}
function bil(A, fx, fy) {
  fx = Math.max(0, Math.min(FW - 1.001, fx)); fy = Math.max(0, Math.min(FH - 1.001, fy));
  const x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0, i = y0 * FW + x0;
  const a = A[i], b = A[i + 1], c = A[i + FW], d = A[i + FW + 1];
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const landAt = (X, Y) => bil(FL, (X + 0.5) / 2 - 0.5, (Y + 0.5) / 2 - 0.5);
function biomeAt(X, Y) {
  const gx = Math.max(0, Math.min(FW - 1, X >> 1)), gy = Math.max(0, Math.min(FH - 1, Y >> 1)), gi = gy * FW + gx;
  return FL[gi] < 0.53 ? null : PTS[FA[gi]].biome;
}
const heightAt = (X, Y) => bil(FHt, (X + 0.5) / 2 - 0.5, (Y + 0.5) / 2 - 0.5);

// lake (out px)
const LX = LAKE[0] * 4, LY = LAKE[1] * 4, LRX = LAKE[2] * 4, LRY = LAKE[3] * 4;

// ---------------------------------------------------------------- terrain
function paintTerrain() {
  for (let Y = 0; Y < H; Y++) {
    const fy = (Y + 0.5) / 2 - 0.5;
    for (let X = 0; X < W; X++) {
      const fx = (X + 0.5) / 2 - 0.5, i = Y * W + X;
      let v = bil(FL, fx, fy);
      if (v > 0.4 && v < 0.62) v += (vnoise(X / 7, Y / 7, 901) - 0.5) * 0.03;
      const chk = ((X >> 1) + (Y >> 1)) & 1, r1 = hash2(X, Y, 17);
      let c, type = 1;
      if (v < 0.5) {
        type = 0;
        // ------------- sea: depth bands, contour ripples, foam, cliff shadows, glints
        if (v > 0.47) c = chk ? blue4 : blue3;
        else if (v > 0.4) c = blue3;
        else if (v > 0.3) c = (v > 0.36 && chk) ? blue3 : blue2;
        else if (v > 0.18) c = (v > 0.27 && chk) ? blue2 : blue1;
        else c = (v > 0.15 && chk) ? blue1 : blue0;
        const band = v * 28 + (vnoise(X / 50, Y / 50, 7) - 0.5) * 0.35, fr = band - Math.floor(band);
        if (v > 0.16 && v < 0.455 && fr < 0.06 && hash2(X >> 4, Y >> 4, 9) > 0.2) c = lt(c);
        if (landAt(X, Y - 14) >= 0.5 && landAt(X, Y - 26) >= 0.5) c = dk(c);              // land casts a shadow south
        if (v > 0.487) c = r1 < 0.55 ? blue6 : (r1 < 0.75 ? white : blue5);               // surf
        else if (v > 0.474 && v < 0.479 && r1 < 0.6) c = blue5;                            // second foam line
        if (v > 0.3 && v < 0.45 && hash2(X >> 1, Y >> 1, 11) < 0.0008) c = blue5;                     // glints
      } else {
        // ------------- land
        const gx = X >> 1, gy = Y >> 1, gi = Math.min(FH - 1, gy) * FW + Math.min(FW - 1, gx);
        let ri = FA[gi];
        if (FG[gi] < 5 && chk && hash2(gx, gy, 3) < 0.6) ri = FB[gi];
        const bio = PTS[ri].biome, ramp = RAMP[bio];
        const h = bil(FHt, fx, fy), hs = bil(FS, fx, fy);
        const t = 1.5 + hs + (h - 0.5) * 2.2 + (vnoise(X / 9, Y / 9, 23) - 0.5) * 0.7;
        const ti = Math.max(0, Math.min(3, Math.round(t + (chk ? 0.25 : -0.25))));
        c = ramp[ti];
        if (bio === 'village' || bio === 'castle' || bio === 'port') {
          if (r1 < 0.05) c = r1 < 0.025 ? lt(c) : dk(c);
          if (r1 > 0.996) c = [fire3, pink2, white, gold3, blue5][(r1 * 5000 | 0) % 5];                 // flowers
        } else if (bio === 'forest') {
          if (vnoise(X / 14, Y / 14, 61) > 0.62) c = dk(c);
          if (r1 > 0.997) c = red4;                                                                   // mushrooms
        } else if (bio === 'fields' && v > 0.54) {
          const u = (X + Y * 0.4) / 64, w = (Y - X * 0.25) / 44, fu = Math.floor(u), fw = Math.floor(w), f = hash2(fu, fw, 8);
          const along = f < 0.5 ? (X + Y * 0.4) : (Y - X * 0.25), row = ((along | 0) % 6) < 2;
          c = f < 0.28 ? (row ? gold1 : gold2) : f < 0.5 ? (row ? sand1 : sand2) : f < 0.72 ? (row ? grass3 : grass4) : f < 0.86 ? (row ? moss : grass3) : (row ? grass4 : grass5);
          if (hs > 0.12) c = lt(c); else if (hs < -0.14) c = dk(c);
          const eu = Math.min(u - fu, fu + 1 - u) * 64, ew = Math.min(w - fw, fw + 1 - w) * 44;
          if (eu < 1.6 || ew < 1.6) c = (eu < 0.8 || ew < 0.8) ? grass2 : dk(c);                   // hedgerows
        } else if (bio === 'desert') {
          const rip = Math.sin(X * 0.09 + Y * 0.23 + vnoise(X / 80, Y / 80, 3) * 6);
          if (rip > 0.93 && hash2(X >> 2, Y >> 2, 6) < 0.7) c = sand1; else if (rip < -0.95) c = cream;
          if (r1 < 0.004) c = stone4;
        } else if (bio === 'mountains') {
          if (hash2(X >> 2, Y, 19) < 0.06) c = dk(c);                                                 // strata
          const hh = h + (vnoise(X / 6, Y / 6, 29) - 0.5) * 0.025;
          if (hh > 0.57 && v > 0.55) c = hh > 0.63 ? (chk ? white : ghost3) : (hs > 0 ? ghost3 : ghost2);
        } else if (bio === 'shadow') {
          if (vnoise(X / 36, Y / 36, 13) > 0.72) c = chk ? purp2 : purp1;                             // creeping mist
          const vein = Math.abs(vnoise(X / 34, Y / 34, 55) - 0.5);
          if (vein < 0.01) c = r1 < 0.15 ? purp4 : purp3;                                              // glowing cracks
          else if (r1 < 0.01) c = stone0;
        }
        if (v < 0.53) {                                                                                // beach / rocky shore
          if (bio === 'shadow') c = chk ? stone1 : stone2;
          else if (bio === 'mountains') c = chk ? stone3 : stone2;
          else c = v < 0.506 ? sand2 : (chk ? sand3 : sand2);
          if (r1 < 0.02) c = stone4;
        }
        if (FG[gi] < 0.8 && v > 0.55 && ((X + Y) >> 3) & 1) c = dk(c);                                // region borders
        // the lake
        const lx = (X - LX) / LRX, ly = (Y - LY) / LRY, ld = lx * lx + ly * ly + (vnoise(X / 12, Y / 12, 77) - 0.5) * 0.4;
        if (ld < 1) { type = 2; c = ld < 0.45 ? (chk ? blue3 : blue2) : ld < 0.85 ? blue3 : (chk ? blue4 : blue3); if (ld > 0.92) c = blue5; if (r1 < 0.002) c = blue6; }
        else if (ld < 1.25) c = ld < 1.1 ? sand2 : (chk ? sand3 : grass3);
      }
      px[i] = c; TYPE[i] = type;
    }
  }
}

// ---------------------------------------------------------------- rivers
function spline(pts, step = 2) {     // Catmull-Rom through points (out px), sampled every ~step px
  const out = [];
  for (let k = 0; k < pts.length - 1; k++) {
    const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let s = 0; s < n; s++) {
      const t = s / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts.at(-1));
  return out;
}
const RIVERS = [
  { pts: RIVER, w0: 3, w1: 8 },
  { pts: [[468, 165], [478, 198], [466, 232], [474, 262], [470, 290]], w0: 2, w1: 4 },
  { pts: [[468, 311], [458, 345], [466, 382], [452, 420], [460, 462], [452, 500], [450, 540]], w0: 4, w1: 7 },
  { pts: [[385, 205], [372, 222], [362, 236]], w0: 1.5, w1: 2.5 },
];
function paintRivers() {
  for (const rv of RIVERS) {
    const pts = spline(rv.pts.map(([x, y]) => [x * 4, y * 4]));
    const n = pts.length;
    const at = k => { const [x, y] = pts[k], wob = (vnoise(k / 30, 3, 88) - 0.5) * 10; const [nx, ny] = norm(pts, k); return [x + nx * wob, y + ny * wob, rv.w0 + (rv.w1 - rv.w0) * (k / n)]; };
    for (let k = 0; k < n; k++) { const [x, y, w] = at(k); landDisk(x, y, w + 3, (X, Y) => (biomeAt(X, Y) === 'desert' ? sand1 : biomeAt(X, Y) === 'mountains' ? stone2 : grass1)); }
    for (let k = 0; k < n; k++) {
      const [x, y, w] = at(k);
      landDisk(x, y, w, (X, Y) => { const r = hash2(X, Y, 5); TYPE[Y * W + X] = 2; return r < 0.04 ? blue5 : (((X >> 1) + (Y >> 1)) & 1 && r < 0.5) ? blue4 : blue3; }, true);
      mark(x, y, Math.ceil(w + 4), 2);
    }
  }
}
function norm(pts, k) {
  const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  return [-dy / l, dx / l];
}
function landDisk(cx, cy, r, colorFn, water = false) {
  for (let j = Math.floor(-r); j <= r; j++) for (let i = Math.floor(-r); i <= r; i++) {
    if (i * i + j * j > r * r) continue;
    const X = Math.round(cx + i), Y = Math.round(cy + j); if (!inb(X, Y)) continue;
    const t = TYPE[Y * W + X]; if (t === 0 || (!water && t === 2)) continue;
    px[Y * W + X] = colorFn(X, Y);
  }
}

// ---------------------------------------------------------------- roads & paths
const ROAD_COL = { desert: [sand1, sand3, cream], mountains: [stone2, stone4, stone5], shadow: [stone0, stone2, stone3], fields: [wood2, wood5, sand2] };
const roadCol = (X, Y) => ROAD_COL[biomeAt(X, Y)] || [wood1, wood4, wood5];
const hubOf = rg => [rg.map.x * 2, rg.map.y * 2];
const pinOf = (rg, loc) => [(rg.map.x + loc.pin[0]) * 2, (rg.map.y + loc.pin[1]) * 2];
function curve(ax, ay, bx, by, bend) {
  const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len, cx = (ax + bx) / 2 + nx * bend, cy = (ay + by) / 2 + ny * bend;
  const pts = [], n = Math.ceil(len / 1.5);
  for (let k = 0; k <= n; k++) {
    const t = k / n, q = (a, c, b) => (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b, wob = (vnoise(t * len / 40, ax, 91) - 0.5) * 8 * Math.sin(t * Math.PI);
    pts.push([q(ax, cx, bx) + nx * wob, q(ay, cy, by) + ny * wob]);
  }
  return pts;
}
function paintRoads() {
  const all = [];
  for (const [a, b] of ROADS) {
    const [ax, ay] = hubOf(REGION_BY_ID[a]), [bx, by] = hubOf(REGION_BY_ID[b]);
    all.push({ pts: curve(ax, ay, bx, by, (hash2(ax | 0, by | 0, 7) - 0.5) * 200), w: 4.5 });
  }
  for (const rg of REGIONS) for (const loc of rg.locations) {
    const [ax, ay] = hubOf(rg), [bx, by] = pinOf(rg, loc);
    if (Math.hypot(bx - ax, by - ay) < 10) continue;
    all.push({ pts: curve(ax, ay, bx, by, (hash2(bx | 0, by | 0, 12) - 0.5) * 60), w: 3 });
  }
  for (const pass of [0, 1]) for (const rd of all) rd.pts.forEach(([x, y], k) => {
    const r = pass ? rd.w - 1.3 : rd.w;
    for (let j = Math.floor(-r); j <= r; j++) for (let i = Math.floor(-r); i <= r; i++) {
      if (i * i + j * j > r * r) continue;
      const X = Math.round(x + i), Y = Math.round(y + j); if (!inb(X, Y)) continue;
      const t = TYPE[Y * W + X]; if (t === 0) continue;
      const [edge, fill, speck] = roadCol(X, Y);
      if (t === 2) px[Y * W + X] = pass ? ((k >> 1) & 1 ? wood4 : wood3) : wood1;                     // bridge planks
      else px[Y * W + X] = pass ? (hash2(X, Y, 4) < 0.08 ? speck : fill) : edge;
      OCC[Y * W + X] |= 1;
    }
  });
}

// ---------------------------------------------------------------- scenery sprites
function pine(x, y, s, tone = 0) {
  const g = tone === 1 ? [grass0, grass0, grass1, grass2] : tone === 2 ? [stone1, grass1, grass2, ghost3] : [grass0, grass1, grass2, grass3];
  const Ht = Math.max(7, Math.round(17 * s)), Wd = 5.5 * s, trunk = Math.max(2, Math.round(3 * s));
  shade(x + 3 * s, y, 5 * s, 2 * s);
  R(x - 1, y - trunk, 2, trunk + 1, wood1);
  const top = y - trunk - Ht;
  for (let j = 0; j < Ht; j++) {
    const f = j / Ht, tier = Math.min(2, Math.floor(f * 3)), tp = f * 3 - tier;
    const half = Math.round(Wd * (tier + 1) / 3 * (0.45 + 0.55 * tp));
    for (let i = -half; i <= half; i++) {
      let c = i < -half * 0.25 ? g[2] : i > half * 0.35 ? g[0] : g[1];
      if (tp > 0.82) c = dk(c);
      if (i === -half + 1 && tp > 0.4 && tp < 0.8) c = g[3];
      if (tone === 2 && i < 0 && tp < 0.35) c = ghost3;
      P(x + i, top + j, c);
    }
  }
  P(x, top - 1, g[1]);
}
function leafy(x, y, s, autumn = false) {
  const ramp = autumn ? [rust, fire1, fire2, fire3] : [grass1, grass2, grass3, grass4];
  shade(x + 4 * s, y, 7 * s, 2.5 * s);
  R(x - 1, y - 6 * s, 3, 6 * s + 1, wood2);
  blob(x - 3.5 * s, y - 8 * s, 4.5 * s, ramp, 3);
  blob(x + 3.5 * s, y - 8 * s, 4.5 * s, ramp, 4);
  blob(x, y - 11.5 * s, 5.5 * s, ramp, 5);
}
function bush(x, y, s = 1) { shade(x + 2, y + 1, 4 * s, 1.5 * s); blob(x, y - 2 * s, 3.2 * s, [grass1, grass2, grass3, grass4], 9); if (hash2(x, y, 1) < 0.3) P(x - 1, y - 3 * s, red4); }
function rock(x, y, s = 1, ramp = [stone1, stone2, stone4, stone5]) { shade(x + 2 * s, y + 1, 4 * s, 1.5 * s); ell(x, y - 2 * s, 4 * s, 3 * s, (i, j) => (i + j < -2 * s ? ramp[3] : i + j < 1 ? ramp[2] : j > 1.5 * s ? ramp[0] : ramp[1])); }
function peak(x, y, s, snow = 0.4, wide = 1) {
  const Ht = Math.round(34 * s), Wd = 28 * s * wide;
  shade(x + Wd * 0.45, y + 1, Wd * 0.8, 4 * s);
  for (let j = 0; j <= Ht; j++) {
    const f = j / Ht, jl = Math.round((vnoise(j / 4, x, 5) - 0.5) * 5 * s), jr = Math.round((vnoise(j / 4, x, 6) - 0.5) * 5 * s);
    const xl = Math.round(x - Wd * f + jl * f), xr = Math.round(x + Wd * 0.85 * f + jr * f), ridge = x + Math.round(Math.sin(j * 0.25 + x) * 1.5 * s + f * Wd * 0.12);
    const sl = snow + (vnoise(j / 3, x, 7) - 0.5) * 0.12;
    for (let X = xl; X <= xr; X++) {
      const lit = X < ridge, sn = f < sl + (hash2(X >> 1, j >> 1, x) < 0.25 ? 0.05 : 0);
      let c = sn ? (lit ? white : ghost2) : lit ? (hash2(X, j, 3) < 0.12 ? stone5 : stone4) : (hash2(X, j, 4) < 0.1 ? stone3 : stone2);
      if (!sn && ((X - x + j * 0.7) | 0) % 9 === 0 && lit) c = stone3;                 // gullies
      if (!sn && ((X - x - j * 0.6) | 0) % 11 === 0 && !lit) c = stone1;
      if (X === xl || X === xr || j === Ht) c = sn ? ghost1 : stone1;
      P(X, y - Ht + j, c);
    }
  }
}
function dune(x, y, s) {
  const Wd = 16 * s, D = 6 * s;
  shade(x + Wd * 0.3, y + 1, Wd * 0.8, 2 * s);
  for (let i = Math.round(-Wd); i <= Wd; i++) {
    const hh = Math.round((1 - (i / Wd) ** 2) * D);
    for (let j = 0; j <= hh; j++) P(x + i, y - j, i < Wd * 0.2 ? (j === hh ? cream : sand3) : (j === hh ? sand2 : sand1));
  }
}
function deadTree(x, y, s = 1) {
  shade(x + 3, y + 1, 4 * s, 1.5);
  const c = hash2(x, y, 2) < 0.5 ? stone0 : purp0;
  line(x, y, x, y - 12 * s, c); line(x + 1, y, x + 1, y - 9 * s, c);
  line(x, y - 6 * s, x - 5 * s, y - 11 * s, c); line(x - 3 * s, y - 9 * s, x - 4 * s, y - 13 * s, c);
  line(x + 1, y - 8 * s, x + 5 * s, y - 12 * s, c); line(x + 4 * s, y - 11 * s, x + 7 * s, y - 12 * s, c);
}
function crystal(x, y, h, lit = purp4, mid = purp3, dkc = purp1) {
  for (let j = 0; j < h; j++) { const half = Math.max(0, Math.round((j / h) * 2.5)); for (let i = -half; i <= half; i++) P(x + i, y - h + j, i < 0 ? lit : i === 0 ? mid : dkc); }
}
function floatLantern(x, y) { P(x, y - 1, fire4); P(x, y, fire3); P(x - 1, y, fire2); P(x + 1, y, fire2); P(x, y + 1, fire1); P(x - 2, y - 1, purp3); P(x + 2, y + 1, purp3); }
function haystack(x, y) { shade(x + 3, y + 1, 5, 1.5); ell(x, y - 3, 5, 4, (i, j) => (j > 2 ? gold1 : i + j < -1 ? gold3 : i < 2 ? gold2 : gold1)); }
function palm(x, y, s = 1) {
  shade(x + 4 * s, y + 1, 6 * s, 1.5 * s);
  const top = [x + 4 * s, y - 16 * s];
  for (let k = 0; k <= 16 * s; k++) { const t = k / (16 * s); P(x + t * t * 4 * s, y - k, k % 3 ? wood3 : wood2); P(x + t * t * 4 * s + 1, y - k, wood2); }
  for (const [dx, dy, c] of [[-8, 3, grass2], [8, 3, grass2], [-7, -2, grass3], [7, -2, grass3], [-3, -5, grass4], [4, -5, grass3], [0, 5, grass2]]) {
    line(top[0], top[1], top[0] + dx * s, top[1] + dy * s, c);
    line(top[0], top[1] + 1, top[0] + dx * s, top[1] + dy * s + 1, dk(c));
  }
}
function cactus(x, y) { R(x, y - 9, 2, 9, (i) => (i ? grass2 : grass3)); R(x - 3, y - 6, 1, 3, grass3); R(x - 3, y - 4, 3, 1, grass3); R(x + 3, y - 7, 1, 3, grass2); R(x + 2, y - 5, 2, 1, grass2); }
function smoke(x, y, n = 4) { for (let k = 0; k < n; k++) ell(x + k * 2 + Math.sin(k) * 2, y - k * 5, 2 + k * 0.6, 2 + k * 0.5, k < 2 ? stone5 : stone6); }
function flame(x, y) { P(x, y - 3, fire4); R(x - 1, y - 2, 3, 2, fire3); R(x - 1, y, 3, 1, fire1); P(x, y - 1, fire4); }

// ---------------------------------------------------------------- buildings
function house(x, y, o = {}) {           // x,y = bottom-left corner of the front wall
  const w = o.w || 14, h = o.h || 9, side = o.side ?? Math.round(w * 0.45), roof = o.roof || red3, roofD = o.roofD || dk(o.roof || red3);
  const wall = o.wall || cream, wallD = o.wallD || sand2;
  shade(x + w + side * 0.6, y + 1, side + 4, 3);
  R(x, y - h + 1, w, h, (i, j) => (hash2(x + i, y + j, 7) < 0.06 ? dk(wall) : wall));               // front
  for (let i = 0; i < side; i++) for (let j = 0; j < h; j++) P(x + w + i, y - j - Math.floor(i / 2), wallD);   // side wall
  const rh = Math.ceil(w / 2) + 1;
  for (let j = 0; j < rh; j++) for (let i = j - 1; i <= w - j; i++) P(x + i, y - h - j, j === 0 ? dk(roofD) : i < w / 2 ? roof : roofD);   // front gable
  for (let i = 0; i < side + 1; i++) for (let j = 0; j < rh; j++) {                                    // side roof slope
    const yy = y - h - j - Math.floor(i / 2), xx = x + w - j + i + 1;
    P(xx, yy, j === 0 ? dk(roofD) : (i + j) % 4 === 0 ? dk(roofD) : roofD);
  }
  R(x + Math.floor(w / 2) - 1, y - 3, 3, 4, wood1);                                                    // door
  if (o.lit !== false) { R(x + 2, y - h + 3, 2, 2, fire3); R(x + w - 4, y - h + 3, 2, 2, fire3); } else { R(x + 2, y - h + 3, 2, 2, stone1); R(x + w - 4, y - h + 3, 2, 2, stone1); }
  if (o.chimney !== false) { R(x + w - 3 + side / 2, y - h - rh - 3, 2, 5, stone3); if (o.smoke) smoke(x + w - 2 + side / 2, y - h - rh - 6, 3); }
}
function tower(x, y, w, h, o = {}) {      // round-ish tower, x = left edge
  const body = o.body || [white, stone6, stone5, stone3], cone = o.cone || [blue4, blue3, blue2];
  shade(x + w, y + 1, w, 2.5);
  R(x, y - h, w, h, (i, j) => (i < w * 0.3 ? body[0] : i < w * 0.65 ? body[1] : i < w - 1 ? body[2] : body[3]));
  for (let i = 0; i < w; i += 3) P(x + i, y - h - 1, body[1]);
  const ch = Math.round(w * 1.3);
  for (let j = 0; j < ch; j++) { const half = (w / 2 + 1) * (j / ch); for (let i = Math.round(-half); i <= half; i++) P(x + w / 2 + i, y - h - ch + j, i < -half * 0.2 ? cone[0] : i < half * 0.4 ? cone[1] : cone[2]); }
  if (o.window !== false) R(x + Math.floor(w / 2) - 1, y - h + 4, 2, 3, o.dark ? stone1 : fire3);
  if (o.flag) { line(x + w / 2, y - h - ch - 1, x + w / 2, y - h - ch - 6, wood1); R(x + w / 2 + 1, y - h - ch - 6, 4, 2, o.flag); }
}
function tent(x, y, w, h, col, stripe) {
  shade(x + w * 0.6, y + 1, w * 0.7, 2);
  for (let j = 0; j < h; j++) { const half = Math.round((w / 2) * (j / h)); for (let i = -half; i <= half; i++) P(x + i, y - h + j, (Math.abs(i) % 4 < 2 && stripe) ? stripe : i > 0 ? dk(col) : col); }
  R(x - 1, y - 3, 3, 3, ink); P(x, y - h - 1, gold3);
}
function wall(x0, y0, x1, y1, h, col = [stone6, stone5, stone3]) {
  const n = Math.max(Math.abs(x1 - x0), 1);
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n;
    for (let j = 0; j < h; j++) P(x, y - j, j === h - 1 ? col[0] : j % 4 === 0 ? col[2] : col[1]);
    if (k % 4 < 2) P(x, y - h, col[1]);
  }
}

// ---------------------------------------------------------------- the places, one picture each
function nearestSea(x, y, maxD = 220) {
  let best = null;
  for (let a = 0; a < 32; a++) {
    const ang = a / 32 * Math.PI * 2, dx = Math.cos(ang), dy = Math.sin(ang);
    for (let d = 6; d < maxD; d += 3) {
      const X = Math.round(x + dx * d), Y = Math.round(y + dy * d); if (!inb(X, Y)) break;
      if (TYPE[Y * W + X] === 0) { if (!best || d < best.d) best = { d, dx, dy }; break; }
    }
  }
  return best;
}
function boat(x, y, sail = cream) {
  for (let i = -7; i <= 7; i++) { P(x + i, y, wood2); if (Math.abs(i) < 6) P(x + i, y + 1, wood1); if (Math.abs(i) < 4) P(x + i, y + 2, wood0); }
  line(x, y - 1, x, y - 12, wood1);
  for (let j = 0; j < 9; j++) for (let i = 1; i <= Math.round(6 - j * 0.6); i++) P(x + i, y - 11 + j, i < 3 ? sail : dk(sail));
  for (let j = 0; j < 6; j++) for (let i = 1; i <= 3 - Math.floor(j / 2); i++) P(x - i, y - 9 + j, sail);
  R(x, y - 13, 3, 1, red3);
}
const PLACES = {
  hh_square(x, y) {
    ell(x, y - 6, 30, 13, (i, j) => (hash2(i, j, 4) < 0.5 ? grass4 : grass5));
    house(x - 40, y - 16, { w: 13, roof: red3 }); house(x + 16, y - 18, { w: 14, roof: stone4, roofD: stone2 }); house(x - 8, y - 22, { w: 12, roof: teal3 });
    ell(x, y - 6, 5, 3, stone3); ell(x, y - 7, 3, 1.5, blue2); R(x - 4, y - 14, 1, 7, wood1); R(x + 4, y - 14, 1, 7, wood1); R(x - 5, y - 15, 11, 2, red3);   // wishing well
    for (const [ax, bx] of [[-28, 0], [0, 28]]) for (let k = 0; k <= 14; k++) { const t = k / 14, xx = x + ax + (bx - ax) * t, yy = y - 18 + Math.sin(t * Math.PI) * 4; P(xx, yy, k % 3 ? stone1 : fire3); }
    R(x - 29, y - 19, 1, 14, wood1); R(x + 28, y - 19, 1, 14, wood1);
  },
  hh_tavern(x, y) {
    house(x - 14, y - 2, { w: 24, h: 15, roof: red2, roofD: red1, smoke: true });
    R(x - 12, y - 10, 20, 1, wood2);                                                                    // upper floor beam
    line(x + 12, y - 12, x + 16, y - 12, wood1); R(x + 15, y - 11, 4, 4, gold2); P(x + 16, y - 10, red3);   // the sign
    for (const dx of [-20, 18]) { R(x + dx, y - 3, 3, 3, wood3); P(x + dx + 1, y - 4, wood4); }        // barrels
  },
  hh_chapel(x, y) {
    house(x - 10, y - 2, { w: 18, h: 12, wall: stone6, wallD: stone4, roof: stone3, roofD: stone2, chimney: false });
    R(x - 18, y - 30, 7, 28, (i) => (i < 3 ? stone6 : i < 6 ? stone5 : stone3));                         // steeple
    for (let j = 0; j < 12; j++) { const hf = Math.round(4 * j / 12); for (let i = -hf; i <= hf; i++) P(x - 15 + i, y - 42 + j, i < 0 ? stone3 : stone2); }
    P(x - 15, y - 44, gold3); P(x - 15, y - 43, gold3); P(x - 16, y - 43, gold3); P(x - 14, y - 43, gold3);
    R(x - 16, y - 24, 3, 4, fire3);
    ell(x - 1, y - 9, 2.5, 2.5, (i, j) => ((i + j) & 1 ? blue4 : pink2));                               // stained glass
    for (const dx of [16, 22, 28]) { R(x + dx, y - 5, 1, 5, stone4); R(x + dx - 1, y - 4, 3, 1, stone4); }   // little graveyard
  },
  hh_sewers(x, y) {
    ell(x, y - 2, 16, 6, (i, j) => (j < 0 ? grass2 : grass1));
    ell(x, y - 6, 9, 9, (i, j) => (j > 3 ? null : Math.hypot(i, j) > 6 ? (i < 0 ? stone5 : stone3) : ink));
    for (let i = -5; i <= 5; i += 2) line(x + i, y - 12, x + i, y - 3, stone2);
    for (let k = 0; k < 18; k++) P(x + Math.sin(k * 0.6) * 2, y - 2 + k, k % 3 ? teal3 : teal4);
  },
  wp_glade(x, y) {
    ell(x, y - 6, 34, 15, (i, j) => (hash2(i, j, 8) < 0.01 ? gold3 : hash2(i, j, 9) < 0.5 ? grass4 : grass5));
    shade(x + 4, y - 2, 6, 2);
    R(x - 3, y - 20, 7, 18, (i, j) => (i < 3 ? stone5 : stone3)); R(x - 2, y - 22, 5, 2, stone4);
    for (const [dx, dy] of [[0, -16], [0, -12], [-1, -14], [1, -9]]) P(x + dx, y + dy, teal4);
    for (const [dx, dy] of [[-20, -4], [-14, 2], [18, -2], [24, -8], [12, 4]]) { R(x + dx - 1, y + dy - 2, 3, 1, red4); P(x + dx, y + dy - 3, red4); P(x + dx, y + dy - 1, cream); P(x + dx, y + dy - 2, white); }
    for (const [dx, dy] of [[-26, -18], [22, -22], [-10, -28], [30, -14]]) P(x + dx, y + dy, gold3);
  },
  wp_oak(x, y) {
    shade(x + 14, y + 2, 34, 6);
    R(x - 6, y - 30, 12, 32, (i) => (i < 4 ? wood4 : i < 8 ? wood3 : wood1));
    for (const [dx, len] of [[-12, 8], [10, 9], [-17, 5], [15, 5]]) line(x + Math.sign(dx) * 4, y - 6, x + dx, y + 1, wood2);
    R(x - 2, y - 8, 5, 8, ink); R(x - 1, y - 7, 3, 6, fire2); P(x, y - 6, fire4);
    for (const [bx, by, r] of [[-20, -38, 14], [20, -38, 14], [0, -36, 15], [-12, -54, 14], [12, -54, 14], [0, -66, 12], [-26, -50, 9], [26, -50, 9]]) blob(x + bx, y + by, r, [grass1, grass2, grass3, grass4], 12);
    for (const [dx, dy] of [[-34, -20], [30, -14], [-8, -80], [36, -60], [-38, -60]]) P(x + dx, y + dy, gold3);
  },
  wp_cottage(x, y) {
    ell(x, y + 2, 30, 10, (i, j) => (vnoise(i / 5, j / 3, 4) > 0.5 ? teal1 : teal2));
    for (const dx of [-8, -2, 5, 10]) line(x + dx, y, x + dx + (dx > 0 ? 1 : -1), y - 8, wood1);
    house(x - 10, y - 8, { w: 16, h: 9, wall: wood3, wallD: wood2, roof: purp2, roofD: purp1, chimney: true });
    smoke(x + 12, y - 30, 4); for (let k = 0; k < 4; k++) P(x + 13 + k, y - 32 - k * 4, orc3);
    for (const dx of [-22, 20]) { line(x + dx, y + 2, x + dx, y - 6, moss); P(x + dx, y - 7, sand1); }
  },
  gm_farm(x, y) {
    house(x + 4, y - 2, { w: 18, h: 10, wall: red3, wallD: red1, roof: wood2, roofD: wood1, chimney: false });
    R(x + 11, y - 7, 5, 7, wood1);
    const mx = x - 16, my = y - 2;
    for (let j = 0; j < 22; j++) { const w = 2 + Math.floor(j / 6); R(mx - w, my - j, w * 2 + 1, 1, (i) => (i < w ? cream : sand2)); }
    R(mx - 4, my - 26, 9, 4, (i) => (i < 4 ? red3 : red1));
    for (let k = -13; k <= 13; k++) { P(mx + k, my - 22 + k, wood4); P(mx + k, my - 22 - k, wood4); if (Math.abs(k) > 4) { P(mx + k + 1, my - 22 + k, cream); P(mx + k + 1, my - 22 - k, cream); } }
    P(mx, my - 22, wood1); R(mx - 1, my - 4, 3, 4, wood1);
    for (const [dx, dy] of [[28, 4], [34, -2], [24, -8]]) haystack(x + dx, y + dy);
    for (let k = 0; k < 40; k += 3) P(x - 30 + k, y + 8, wood3);
  },
  gm_stones(x, y) {
    ell(x, y - 4, 30, 13, (i, j) => (hash2(i, j, 2) < 0.5 ? grass3 : grass4));
    const ring = [];
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; ring.push([x + Math.cos(a) * 22, y - 4 + Math.sin(a) * 9]); }
    ring.sort((a, b) => a[1] - b[1]).forEach(([sx, sy]) => { shade(sx + 3, sy + 1, 3, 1); R(sx - 2, sy - 10, 4, 10, (i) => (i < 2 ? stone5 : stone3)); R(sx - 2, sy - 11, 4, 1, stone4); P(sx - 1, sy - 6, teal4); });
    ell(x, y - 5, 5, 2, stone4); for (const [dx, dy] of [[0, -9], [0, -13], [-1, -11], [1, -16]]) P(x + dx, y + dy, teal4);
  },
  gm_crossroads(x, y) {
    R(x - 1, y - 18, 2, 18, wood2); R(x - 9, y - 16, 10, 3, wood4); R(x, y - 12, 10, 3, wood4); P(x - 9, y - 15, wood5); P(x + 9, y - 11, wood5);
    for (const [dx, dy] of [[-4, 0], [4, 0], [0, 2]]) line(x + 14 + dx, y + 6 + dy, x + 14 - dx, y + 6 - dy, wood1);
    flame(x + 14, y + 4); P(x + 14, y - 1, fire4);
    for (const [dx, col] of [[-22, cream], [26, sand3]]) { R(x + dx - 6, y - 7, 13, 4, wood3); ell(x + dx, y - 9, 6, 5, (i, j) => (j > 0 ? null : i < 0 ? col : dk(col))); ell(x + dx - 4, y - 3, 2, 2, wood1); ell(x + dx + 4, y - 3, 2, 2, wood1); }
    tent(x + 6, y - 14, 12, 10, purp3, gold2);
  },
  sm_docks(x, y) {
    const sea = nearestSea(x, y);
    if (sea) {
      const sx = x + sea.dx * (sea.d - 10), sy = y + sea.dy * (sea.d - 10);
      for (let k = 0; k < 60; k++) for (let w = -3; w <= 3; w++) { const X = sx + sea.dx * k - sea.dy * w, Y = sy + sea.dy * k + sea.dx * w; P(X, Y, Math.abs(w) === 3 ? wood1 : (k & 3) ? wood4 : wood3); }
      boat(sx + sea.dx * 40 - sea.dy * 14, sy + sea.dy * 40 + sea.dx * 14); boat(sx + sea.dx * 54 + sea.dy * 14, sy + sea.dy * 54 - sea.dx * 14, white);
    }
    house(x - 22, y - 6, { w: 12, roof: blue3, roofD: blue2 }); house(x - 4, y - 10, { w: 13, roof: red3 }); house(x + 14, y - 4, { w: 11, roof: teal3, roofD: teal2 });
    for (const [dx, dy] of [[-8, 2], [6, 4]]) { R(x + dx, y + dy - 4, 5, 4, wood3); R(x + dx, y + dy - 4, 5, 1, wood5); }
  },
  sm_lighthouse(x, y) {
    ell(x, y, 20, 8, (i, j) => (j < -2 ? stone4 : i < 0 ? stone3 : stone2));
    shade(x + 10, y - 2, 8, 2);
    for (let j = 0; j < 44; j++) { const w = 4 + Math.floor(j / 12); R(x - w, y - 4 - (43 - j), w * 2 + 1, 1, (i) => (Math.floor(j / 7) & 1 ? (i < w ? red3 : red1) : (i < w ? white : stone5))); }
    R(x - 4, y - 54, 9, 6, (i) => (i % 3 === 0 ? stone1 : blue2));          // the lamp room - its light has gone dark
    R(x - 5, y - 55, 11, 1, stone1); for (let j = 0; j < 4; j++) R(x - 4 + j, y - 59 + j, 9 - j * 2, 1, red2);
    R(x - 1, y - 9, 3, 5, wood1);
  },
  sm_grotto(x, y) {
    ell(x, y - 8, 26, 16, (i, j) => { const s = (i + j) / 26 + (hash2(i, j, 5) - 0.5) * 0.4; return s < -0.5 ? stone5 : s < 0.1 ? stone4 : s < 0.6 ? stone3 : stone2; });
    ell(x + 2, y - 4, 9, 9, (i, j) => (j > 4 ? null : Math.hypot(i, j) > 7 ? stone1 : ink));
    R(x - 6, y + 1, 16, 3, (i) => (i & 1 ? teal3 : teal2));
    for (const [dx, dy] of [[-2, -4], [4, -3], [1, -6], [6, -5]]) P(x + dx, y + dy, gold3);
    P(x + 3, y - 2, fire4); line(x + 18, y - 22, x + 18, y - 32, wood1); R(x + 19, y - 32, 6, 4, ink); P(x + 21, y - 31, white);   // a pirate flag
  },
  ss_bazaar(x, y) {
    ell(x - 4, y + 6, 18, 7, (i, j) => (Math.hypot(i / 18, j / 7) > 0.8 ? teal4 : ((i + j) & 1 ? teal3 : teal4)));
    for (const [dx, dy] of [[-26, 2], [16, 0], [-20, 14], [12, 14]]) palm(x + dx, y + dy, 1.1);
    for (const [dx, col, st] of [[-14, red3, gold2], [0, purp3, null], [14, gold2, red3], [-6, teal3, cream]]) tent(x + dx, y - 6 - (dx === -6 ? 8 : 0), 13, 11, col, st);
    ell(x + 26, y - 6, 5, 3, sand1); R(x + 22, y - 6, 1, 5, sand1); R(x + 29, y - 6, 1, 5, sand1); R(x + 30, y - 12, 2, 6, sand1); R(x + 30, y - 13, 4, 2, sand1);   // a camel
  },
  ss_dunes(x, y) {
    for (const [dx, dy, s] of [[-24, -8, 1.6], [20, -14, 1.9], [0, 4, 2.2]]) dune(x + dx, y + dy, s);
    ell(x + 6, y - 14, 8, 9, (i, j) => (j > 5 ? null : i < -1 ? sand3 : i < 3 ? sand2 : sand1));    // half-buried giant head
    R(x + 2, y - 18, 3, 2, ink); R(x + 9, y - 18, 3, 2, ink); R(x + 5, y - 14, 3, 3, sand1); R(x + 3, y - 10, 7, 1, sand1);
    R(x - 22, y - 30, 5, 22, (i) => (i < 2 ? cream : sand2)); R(x - 23, y - 31, 7, 2, sand1);
  },
  ss_tomb(x, y) {
    shade(x + 26, y, 34, 4);
    for (let j = 0; j < 44; j++) for (let i = -j; i <= j; i++) P(x + i, y - 44 + j, Math.abs(i) === j ? wood2 : i < 0 ? (j % 5 === 0 ? gold1 : gold3) : (j % 5 === 0 ? wood3 : (i > j * 0.7 ? wood4 : gold1)));
    P(x, y - 45, gold3); P(x, y - 44, fire4);
    R(x - 4, y - 10, 8, 10, ink); R(x - 5, y - 11, 10, 1, sand1);
    for (const dx of [-9, 8]) { R(x + dx, y - 6, 1, 6, wood1); flame(x + dx, y - 7); }
    R(x - 34, y - 28, 4, 26, (i) => (i < 2 ? sand3 : sand1)); for (let j = 0; j < 3; j++) R(x - 34 + j, y - 29 - j, 4 - j * 2 + 1, 1, gold2);
  },
  ff_hold(x, y) {
    peak(x + 2, y - 4, 1.9, 0.35);
    R(x - 10, y - 26, 21, 24, (i, j) => (i === 0 || i === 20 || j === 0 ? stone1 : stone2));
    R(x - 6, y - 20, 13, 18, stone1); R(x - 5, y - 19, 11, 17, fire1); R(x - 3, y - 17, 7, 15, fire2); R(x - 1, y - 15, 3, 13, fire3);
    for (const dx of [-16, 14]) { R(x + dx, y - 16, 4, 14, (i) => (i < 2 ? stone5 : stone3)); ell(x + dx + 2, y - 18, 2.5, 2.5, stone4); }
    for (const dx of [-22, 22]) { R(x + dx - 1, y - 5, 3, 5, stone1); flame(x + dx, y - 6); }
    smoke(x + 18, y - 64, 4);
  },
  ff_pass(x, y) {
    peak(x - 24, y, 1.5, 0.45); peak(x + 24, y + 2, 1.4, 0.45);
    for (let k = 0; k <= 30; k++) { const t = k / 30, yy = y - 26 + Math.sin(t * Math.PI) * 6; P(x - 15 + k, yy, k % 2 ? wood4 : wood3); P(x - 15 + k, yy - 4, wood1); if (k % 5 === 0) line(x - 15 + k, yy - 4, x - 15 + k, yy, wood1); }
    for (const [dx, dy] of [[-6, -40], [10, -46], [2, -34], [-14, -50], [16, -38]]) { P(x + dx, y + dy, white); P(x + dx + 1, y + dy + 1, ghost3); }
  },
  ff_caverns(x, y) {
    ell(x, y - 10, 26, 18, (i, j) => { const s = (i + j) / 26 + (hash2(i, j, 6) - 0.5) * 0.4; return j < -12 + Math.abs(i) * 0.3 && s < 0.2 ? ghost3 : s < -0.4 ? stone5 : s < 0.2 ? stone4 : s < 0.6 ? stone3 : stone2; });
    ell(x, y - 5, 10, 10, (i, j) => (j > 4 ? null : Math.hypot(i, j) > 8 ? stone1 : blue0));
    for (const [dx, h] of [[-6, 7], [-2, 10], [3, 8], [6, 5], [-14, 9], [15, 11], [19, 7]]) crystal(x + dx, y - (Math.abs(dx) > 10 ? 2 : 0), h, white, blue5, blue3);
    for (let i = -7; i <= 7; i += 2) line(x + i, y - 14, x + i, y - 14 + 2 + (i & 3), ghost2);
  },
  bs_courtyard(x, y) {
    wall(x - 34, y - 12, x + 34, y - 12, 12);
    tower(x - 38, y - 10, 9, 22, { flag: red3 }); tower(x + 30, y - 10, 9, 22, { flag: red3 });
    R(x - 6, y - 22, 13, 12, stone1); R(x - 5, y - 21, 11, 11, wood2); for (let i = -4; i <= 4; i += 2) line(x + i, y - 21, x + i, y - 11, stone2);   // portcullis
    ell(x, y - 2, 10, 4, stone4); ell(x, y - 3, 8, 3, blue3); R(x - 1, y - 12, 3, 9, stone5); P(x, y - 13, stone6); P(x - 2, y - 8, blue5); P(x + 2, y - 7, blue5);   // fountain + statue
    for (const dx of [-20, 18]) { R(x + dx, y - 22, 3, 10, red3); P(x + dx + 1, y - 13, gold3); }
  },
  bs_throne(x, y) {
    wall(x - 40, y - 4, x + 40, y - 4, 16); wall(x - 30, y - 22, x + 30, y - 22, 14, [stone6, stone5, stone4]);
    tower(x - 46, y - 2, 11, 30, { flag: red3 }); tower(x + 36, y - 2, 11, 30, { flag: red3 });
    tower(x - 26, y - 20, 10, 26); tower(x + 16, y - 20, 10, 26);
    R(x - 9, y - 70, 18, 60, (i) => (i < 6 ? white : i < 12 ? stone6 : i < 17 ? stone5 : stone3));                // the keep
    for (let j = 0; j < 40; j++) { const hf = Math.round(4 * (1 - j / 40)) + 1; for (let i = -hf; i <= hf; i++) P(x + i, y - 110 + j, i < 0 ? white : stone5); }   // the spire
    for (let j = 0; j < 12; j++) R(x - 6 + Math.floor(j / 3), y - 82 - j, 12 - Math.floor(j / 3) * 2, 1, gold2);
    ell(x, y - 118, 4, 4, (i, j) => (Math.hypot(i, j) > 3 ? gold1 : stone1));                            // the dark, empty Dawnlantern
    for (const [dx, dy] of [[-1, -40], [3, -40], [-1, -54], [3, -54]]) R(x + dx, y + dy, 2, 4, fire3);
    R(x - 4, y - 14, 8, 12, wood1); R(x - 3, y - 13, 6, 11, wood2);
  },
  bs_dungeon(x, y) {
    R(x - 12, y - 24, 24, 24, (i, j) => (i < 8 ? stone3 : i < 18 ? stone2 : stone1));
    for (let i = -12; i < 12; i += 4) R(x + i, y - 27, 2, 3, stone2);
    for (const dx of [-7, 3]) { R(x + dx, y - 18, 4, 5, ink); for (let i = 0; i < 4; i += 2) line(x + dx + i, y - 18, x + dx + i, y - 14, stone4); }
    R(x - 4, y - 8, 8, 8, ink); for (let k = 0; k < 4; k++) R(x - 4 + k, y - 2 + k, 8 - k * 2, 1, stone2);
    for (let k = 0; k < 6; k++) P(x + 14 + k * 2, y - 2 - (k & 1), stone2);   // chain
  },
  gr_wastes(x, y) {
    ell(x, y - 2, 32, 12, (i, j) => (hash2(i, j, 7) < 0.5 ? stone1 : stone2));
    for (const [dx, dy, s] of [[-20, -2, 1.3], [-4, -8, 1.6], [16, 2, 1.2], [26, -6, 1], [-28, 6, 0.9]]) deadTree(x + dx, y + dy, s);
    for (const [dx, dy] of [[-12, -26], [8, -34], [22, -24], [-26, -18], [0, -20]]) floatLantern(x + dx, y + dy);
  },
  gr_gate(x, y) {
    shade(x + 16, y + 2, 30, 4);
    for (const dx of [-20, 12]) { R(x + dx, y - 40, 9, 40, (i) => (i < 2 ? dusk : i < 6 ? SHD : VOID)); for (let j = 0; j < 5; j++) R(x + dx + j, y - 44 - j * 2, 9 - j * 2, 2, SHD); }
    ell(x, y - 26, 11, 14, (i, j) => (j > 10 ? null : Math.hypot(i / 11, j / 14) > 0.8 ? SHD : (hash2(i, j, 3) < 0.3 ? purp4 : purp3)));
    R(x - 11, y - 14, 23, 14, (i, j) => (i === 11 ? VOID : purp2)); for (let j = 0; j < 14; j += 3) R(x - 11, y - 14 + j, 23, 1, SHD);
    for (const dx of [-28, 26]) { R(x + dx, y - 12, 3, 12, SHD); for (const s of [-1, 1]) ell(x + dx + 1 + s * 4, y - 14, 4, 3, s < 0 ? purp3 : purp2); P(x + dx + 1, y - 15, purp4); }   // moth knights
  },
  gr_heart(x, y) {
    shade(x + 16, y + 2, 26, 4);
    for (let j = 0; j < 120; j++) {
      const w = Math.max(1, Math.round(13 - j / 10 + Math.sin(j * 0.7) * 2));
      for (let i = -w; i <= w; i++) P(x + i, y - j, i < -w / 2 ? dusk : i > w / 2 ? VOID : SHD);
      if (j % 14 === 6) { P(x - w - 1, y - j, SHD); P(x - w - 2, y - j + 1, SHD); P(x + w + 1, y - j - 1, VOID); }
      if (j % 17 === 3) P(x - 1, y - j, purp4);
    }
    ell(x, y - 124, 7, 7, (i, j) => (Math.hypot(i, j) > 5.5 ? purp3 : (i + j) & 1 ? fire3 : white));
    for (const [dx, dy] of [[-12, -128], [10, -134], [14, -118], [-9, -140], [0, -146]]) { P(x + dx, y + dy, fire3); P(x + dx, y + dy - 1, fire4); }
    for (let k = 0; k < 90; k++) { const a = k / 90 * Math.PI * 2; P(x + Math.cos(a) * 30, y - 4 + Math.sin(a) * 9, k & 1 ? purp3 : purp2); }
  },
};

// small towns round the region hubs
const TOWNS = { hearthollow: { n: 16, r: 120, roofs: [red3, red2, teal3, stone4, wood3] }, saltmere: { n: 10, r: 90, roofs: [blue3, teal3, red3, cream] }, brightspire: { n: 14, r: 120, roofs: [blue3, blue4, red3, stone4] } };

// ---------------------------------------------------------------- sea decorations
function compass(cx, cy) {
  for (let k = 0; k < 160; k++) { const a = k / 160 * Math.PI * 2; for (const r of [50, 54]) P(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 1, gold2); if (k % 10 === 0) line(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54, cx + Math.cos(a) * 60, cy + Math.sin(a) * 60, gold1); }
  const point = (ang, len, wd, lit, dkc) => {
    const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len, lx = cx + Math.cos(ang - Math.PI / 2) * wd, ly = cy + Math.sin(ang - Math.PI / 2) * wd, rx = cx + Math.cos(ang + Math.PI / 2) * wd, ry = cy + Math.sin(ang + Math.PI / 2) * wd;
    tri(cx, cy, ex, ey, lx, ly, lit); tri(cx, cy, ex, ey, rx, ry, dkc);
  };
  for (let k = 0; k < 4; k++) point(k * Math.PI / 2 + Math.PI / 4, 40, 8, stone5, stone3);
  for (let k = 0; k < 4; k++) point(k * Math.PI / 2 - Math.PI / 2, 74, 12, gold3, gold1);
  ell(cx, cy, 6, 6, (i, j) => (Math.hypot(i, j) > 4 ? gold1 : red3));
  const N = ['1..1', '11.1', '1.11', '1..1'];
  N.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '1') R(cx - 8 + i * 4, cy - 102 + j * 4, 4, 4, white); }));
}
function serpent(sx, sy) {
  for (let k = 0; k < 4; k++) {
    const hx = sx + k * 30;
    for (let i = 0; i <= 20; i++) { const yy = sy - Math.round(Math.sin(i / 20 * Math.PI) * 12); for (let t = 0; t < 5; t++) P(hx + i, yy + t, t < 2 ? teal4 : t < 4 ? teal3 : teal1); if (i % 4 === 2) P(hx + i, yy - 1, red4); }
    for (let i = -2; i <= 22; i++) P(hx + i, sy + 5, blue5);
  }
  const hx = sx + 124, hy = sy - 22;
  ell(hx, hy, 9, 7, (i, j) => (i + j < -3 ? teal4 : j > 3 ? teal1 : teal3)); R(hx - 4, hy + 4, 5, 18, (i) => (i < 2 ? teal4 : teal3));
  P(hx + 3, hy - 2, fire3); P(hx + 4, hy - 2, ink); for (let k = 0; k < 5; k++) P(hx - 8 - k, hy - 4 + k, red4);
  R(hx + 8, hy + 2, 4, 1, red3);
}
function whale(x, y) {
  ell(x, y, 22, 6, (i, j) => (j < -2 ? blue3 : j > 2 ? blue1 : blue2)); R(x - 26, y - 6, 4, 6, blue2); R(x - 28, y - 8, 3, 3, blue2);
  for (let k = 0; k < 5; k++) { P(x + 10 - k, y - 9 - k * 3, blue6); P(x + 10 + k, y - 9 - k * 3, blue6); }
  for (let i = -24; i <= 24; i += 3) P(x + i, y + 7, blue5);
}
function waves() {
  for (let gy = 40; gy < H - 40; gy += 30) for (let gx = 40; gx < W - 40; gx += 34) {
    const x = gx + Math.floor(hash2(gx, gy, 51) * 24), y = gy + Math.floor(hash2(gx, gy, 52) * 20);
    if (TYPE[y * W + x] !== 0 || hash2(gx, gy, 53) > 0.3) continue;
    const v = landAt(x, y); if (v > 0.42) continue;
    for (let i = 0; i < 9; i++) { const yy = y - Math.round(Math.sin(i / 8 * Math.PI) * 2.5); P(x + i, yy, lt(get(x + i, yy))); }
  }
}

function frame() {
  const B = 22;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = Math.min(x, y, W - 1 - x, H - 1 - y); if (e >= B) { if (x > B) x = W - 1 - B; continue; }
    const c = e === 0 || e === B - 1 ? ink : e < 3 ? wood1 : e < 7 ? wood4 : e < 11 ? (((x + y) >> 2) & 1 ? wood3 : wood4) : e < 15 ? wood2 : e < 17 ? gold1 : e < 19 ? wood1 : wood0;
    px[y * W + x] = c;
  }
  for (const [x, y] of [[11, 11], [W - 12, 11], [11, H - 12], [W - 12, H - 12]]) tri(x - 14, y, x, y - 14, x + 14, y, gold3), tri(x - 14, y, x, y + 14, x + 14, y, gold1), ell(x, y, 4, 4, red3);
}

// ---------------------------------------------------------------- put it all together
export function buildOverworldHD() {
  px = new Uint32Array(W * H); TYPE = new Uint8Array(W * H); OCC = new Uint8Array(W * H);
  buildFields();
  paintTerrain();
  paintRivers();
  paintRoads();
  const pins = [];
  for (const rg of REGIONS) for (const loc of rg.locations) { const [x, y] = pinOf(rg, loc); pins.push({ x, y, id: loc.id, wild: loc.wild }); mark(x, y - 20, loc.wild ? 18 : 58, 4); }
  const items = [];
  // towns
  for (const [id, t] of Object.entries(TOWNS)) {
    const [hx, hy] = hubOf(REGION_BY_ID[id]);
    let placed = 0;
    for (let k = 0; k < 400 && placed < t.n; k++) {
      const a = hash2(k, 1, id.length) * Math.PI * 2, d = 26 + hash2(k, 2, id.length) * t.r, x = Math.round(hx + Math.cos(a) * d), y = Math.round(hy + Math.sin(a) * d * 0.7);
      if (!freeAt(x, y) || !freeAt(x + 16, y) || !freeAt(x, y - 14) || !freeAt(x + 16, y - 14)) continue;
      mark(x + 8, y - 6, 14, 8); placed++;
      const roof = t.roofs[k % t.roofs.length], w = 10 + (k % 3) * 2;
      items.push([y, () => { house(x, y, { w, h: 7 + (k % 2) * 2, roof, roofD: dk(roof), smoke: k % 4 === 0 }); if (k % 3 === 0) { for (let i = 0; i < 18; i += 2) P(x - 2 + i, y + 4, wood3); } }]);
    }
  }
  // the places
  for (const p of pins) if (PLACES[p.id]) items.push([p.y - 12, () => PLACES[p.id](p.x, p.y - 12)]);   // the picture sits just above its pin
  // nature, on a jittered grid
  for (let gy = 30; gy < H - 20; gy += 9) for (let gx = 30; gx < W - 30; gx += 9) {
    const x = gx + Math.floor(hash2(gx, gy, 1) * 9), y = gy + Math.floor(hash2(gx, gy, 2) * 9), r = hash2(gx, gy, 3);
    const b = biomeAt(x, y); if (!b || !freeAt(x, y)) continue;
    const h = heightAt(x, y);
    if (b === 'forest') { if (r < 0.62) items.push([y, () => (r < 0.12 ? leafy(x, y, 0.8 + r * 2) : pine(x, y, 0.8 + r * 0.7, r < 0.3 ? 1 : 0))]); }
    else if (b === 'mountains') {
      const nearPlace = pins.some(p => !p.wild && Math.abs(p.x - x) < 130 && y - p.y > -30 && y - p.y < 120);
      if (gx % 90 < 9 && gy % 54 < 9 && r < 0.75 && !nearPlace) items.push([y, () => peak(x, y, 0.6 + h * 1.6 + r * 0.6, h > 0.5 ? 0.45 : 0.3, 0.75 + hash2(gx, gy, 9) * 0.6)]);
      else if (gx % 45 < 9 && gy % 36 < 9 && r < 0.3 && !nearPlace) items.push([y, () => peak(x, y, 0.35 + r, 0.2, 0.8 + r)]);
      else if (r < 0.1) items.push([y, () => pine(x, y, 0.8, 2)]);
      else if (r < 0.14) items.push([y, () => rock(x, y)]);
    }
    else if (b === 'village' || b === 'castle' || b === 'port') { if (r < 0.06) items.push([y, () => leafy(x, y, 0.7 + r * 4, b === 'village' && r < 0.012)]); else if (r < 0.1) items.push([y, () => bush(x, y)]); else if (r < 0.11) items.push([y, () => pine(x, y, 0.8)]); }
    else if (b === 'fields') { if (r < 0.025) items.push([y, () => leafy(x, y, 0.7)]); else if (r < 0.04) items.push([y, () => haystack(x, y)]); }
    else if (b === 'desert') { if (gx % 27 < 9 && gy % 18 < 9 && r < 0.45) items.push([y, () => dune(x, y, 0.8 + r * 1.6)]); else if (r < 0.012) items.push([y, () => cactus(x, y)]); else if (r < 0.02) items.push([y, () => rock(x, y, 0.8, [sand1, sand1, sand2, sand3])]); }
    else if (b === 'shadow') { if (r < 0.06) items.push([y, () => deadTree(x, y, 0.8 + r * 4)]); else if (r < 0.075) items.push([y, () => crystal(x, y, 6 + (r * 100 | 0) % 6)]); else if (r < 0.08) items.push([y, () => floatLantern(x, y - 14)]); else if (r < 0.1) items.push([y, () => rock(x, y, 1, [stone0, stone0, stone1, stone2])]); }
  }
  items.sort((a, b) => a[0] - b[0]).forEach(it => it[1]());
  // the sea
  waves();
  compass(300, 1860);
  serpent(3390, 1890);
  whale(3500, 260);
  for (const [x, y, s] of [[1150, 2020, cream], [2700, 2060, white], [180, 1200, cream], [3660, 1240, red4]]) if (TYPE[y * W + x] === 0) boat(x, y, s);
  frame();
  return { w: W, h: H, px };
}

/** Paint the HD map into a canvas (for the bake tool). */
export function overworldHDCanvas() {
  const m = buildOverworldHD();
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h;
  const cx = c.getContext('2d'), im = cx.createImageData(m.w, m.h);
  new Uint32Array(im.data.buffer).set(m.px); cx.putImageData(im, 0, 0);
  return c;
}
