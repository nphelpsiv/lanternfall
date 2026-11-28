// Lanternfall - pixel-art overworld map of Aldermere (960x540, shown 2x).
// Terrain is generated from the region layout in data/world.js (continent shape, biomes,
// hill shading, coast foam, a river), then landmark icons are stamped on top in pixels.
// Labels and location pins are NOT baked in: the game draws them as an overlay so they can
// light up as places are discovered.

import { C } from './palette.js';
import { hash2, vnoise, fbm } from './raster.js';
import { REGIONS, ROADS, REGION_BY_ID } from '../data/world.js';

export const MAP_W = 960, MAP_H = 540;

export const BIOME_RAMP = {
  village:   ['grass2', 'grass3', 'grass4', 'grass5'],
  forest:    ['grass0', 'grass1', 'grass2', 'grass3'],
  fields:    ['moss', 'sand1', 'sand2', 'sand3'],
  port:      ['grass2', 'grass3', 'grass4', 'grass5'],
  desert:    ['sand1', 'sand2', 'sand3', 'cream'],
  mountains: ['stone2', 'stone3', 'stone4', 'stone5'],
  castle:    ['grass3', 'grass4', 'grass5', 'grass6'],
  shadow:    ['purp0', 'purp1', 'stone1', 'stone2'],
};

// extra land blobs so the continent is one connected, interesting shape
const BLOBS = [
  [600, 470, 190], [980, 470, 210], [1250, 600, 200], [700, 700, 170], [1150, 860, 170],
  [300, 560, 120], [1700, 560, 150], [1500, 220, 140], [1000, 330, 160], [350, 280, 110],
];
// bays carved out of the land (display coords, radius)
const SEAS = [[560, 1010, 150], [330, 960, 90], [760, 1010, 80]];

/** Region centres/sizes in map pixels. */
export function regionPts() {
  return REGIONS.map(rg => ({ id: rg.id, biome: rg.biome, x: rg.map.x / 2, y: rg.map.y / 2, s: rg.biome === 'mountains' ? 1.15 : rg.biome === 'desert' ? 1.2 : 1 }));
}

/** Continent field: >0.5 is land. */
export function landField(x, y) {
  let v = 0;
  for (const rg of REGIONS) { const dx = x - rg.map.x / 2, dy = y - rg.map.y / 2; v = Math.max(v, Math.exp(-(dx * dx + dy * dy) / (2 * 105 * 105))); }
  for (const [bx, by, s] of BLOBS) { const dx = x - bx / 2, dy = y - by / 2, ss = s / 2; v = Math.max(v, 0.85 * Math.exp(-(dx * dx + dy * dy) / (2 * ss * ss))); }
  for (const [bx, by, s] of SEAS) { const dx = x - bx / 2, dy = y - by / 2, ss = s / 2; v -= 0.9 * Math.exp(-(dx * dx + dy * dy) / (2 * ss * ss)); }
  v += (fbm(x / 70, y / 70, 3, 4) - 0.5) * 0.55 + (vnoise(x / 18, y / 18, 9) - 0.5) * 0.12;
  // keep a sea margin round the edges
  const ex = Math.min(x, MAP_W - x) / 70, ey = Math.min(y, MAP_H - y) / 55;
  return v * Math.min(1, ex, ey);
}

export function nearestRegions(pts, x, y) {
  const wx = x + (fbm(x / 45, y / 45, 41) - 0.5) * 90, wy = y + (fbm(x / 45, y / 45, 42) - 0.5) * 90;
  let a = null, b = null, da = 1e9, db = 1e9;
  for (const p of pts) {
    const d = Math.hypot(wx - p.x, wy - p.y) / p.s;
    if (d < da) { b = a; db = da; a = p; da = d; } else if (d < db) { b = p; db = d; }
  }
  return [a, b, db - da];
}

/** River polyline (map px) from the Frostfang peaks down through Whisperpine to the southern sea. */
export const RIVER = [[430, 140], [405, 175], [360, 200], [318, 240], [300, 285], [318, 330], [342, 372], [330, 410], [300, 445], [292, 490], [300, 540]];
export const LAKE = [470, 300, 22, 12];

function distToRiver(x, y) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
    const wob = Math.sin((ay + t * vy) * 0.18) * 3;
    best = Math.min(best, Math.hypot(x - (ax + t * vx + wob), y - (ay + t * vy)));
  }
  return best;
}

export function buildOverworld() {
  const W = MAP_W, H = MAP_H;
  const px = new Uint32Array(W * H);
  const land = new Float32Array(W * H);
  const pts = regionPts();
  const biomeIdx = new Uint8Array(W * H);
  const bidx = Object.keys(BIOME_RAMP);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) land[y * W + x] = landField(x, y);
  const L = (x, y) => land[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
  const height = (x, y) => fbm(x / 34, y / 34, 77, 4);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, v = land[i];
    const chk = (x + y) & 1;
    let c;
    if (v < 0.5) {
      // ---------------- sea ----------------
      const shadowCliff = L(x, y - 3) >= 0.5 && L(x, y - 6) >= 0.5;     // land casts a shadow south
      if (v > 0.47) c = chk ? C.blue4 : C.blue3;
      else if (v > 0.4) c = C.blue3;
      else if (v > 0.3) c = (v > 0.36 && chk) ? C.blue3 : C.blue2;
      else if (v > 0.18) c = (v > 0.27 && chk) ? C.blue2 : C.blue1;
      else c = (v > 0.15 && chk) ? C.blue1 : C.blue0;
      if (shadowCliff) c = v > 0.4 ? C.blue2 : C.blue1;
      // little wave dashes
      const wv = hash2(x >> 3, y >> 1, 5);
      if (v < 0.42 && wv < 0.05 && (x & 7) < 4 && (y & 1) === 0) c = v < 0.25 ? C.blue2 : C.blue4;
      if (v > 0.485 && v < 0.5 && hash2(x, y, 6) < 0.6) c = C.blue6;  // surf foam
    } else {
      // ---------------- land ----------------
      const [a, b, gap] = nearestRegions(pts, x, y);
      let rg = a;
      if (gap < 7 && chk && hash2(x, y, 3) < 0.6) rg = b;               // dithered biome borders
      biomeIdx[i] = bidx.indexOf(rg.biome);
      const ramp = BIOME_RAMP[rg.biome].map(k => C[k]);
      const h = height(x, y);
      const hs = (height(x - 2, y - 2) - height(x + 2, y + 2)) * 9;    // hill shading, light from upper-left
      let t = 1.5 + hs + (h - 0.5) * 2.2;
      if (v < 0.54) t = 2.4;                                            // beach / shore edge
      let ti = Math.round(t + (chk ? 0.25 : -0.25));
      ti = Math.max(0, Math.min(3, ti));
      c = ramp[ti];
      if (v < 0.53) {
        c = rg.biome === 'shadow' ? C.stone1 : rg.biome === 'mountains' ? C.stone3 : (chk ? C.sand3 : C.sand2);
      }
      // biome textures
      if (rg.biome === 'desert') { const rip = Math.sin(x * 0.35 + y * 0.9 + vnoise(x / 20, y / 20, 3) * 6); if (rip > 0.86) c = C.sand1; else if (rip < -0.92) c = C.cream; }
      if (rg.biome === 'fields' && v > 0.54) {
        const fx = Math.floor((x + y * 0.4) / 16), fy = Math.floor((y - x * 0.25) / 11), f = hash2(fx, fy, 8);
        const furrow = ((x + y * 0.4) | 0) % 3 === 0;
        c = f < 0.3 ? (furrow ? C.gold1 : C.gold2) : f < 0.55 ? (furrow ? C.sand1 : C.sand2) : f < 0.8 ? (furrow ? C.grass3 : C.grass4) : (furrow ? C.moss : C.grass3);
        if (hs > 0.12) c = c === C.gold2 ? C.gold3 : c === C.sand2 ? C.sand3 : c === C.grass4 ? C.grass5 : c;
        if (hs < -0.12) c = c === C.gold2 ? C.gold1 : c === C.grass4 ? C.grass3 : c;
      }
      if (rg.biome === 'mountains' && h > 0.57 && v > 0.55) c = h > 0.63 ? (chk ? C.white : C.ghost3) : (hs > 0 ? C.ghost3 : C.ghost2);
      if (rg.biome === 'shadow' && vnoise(x / 9, y / 9, 13) > 0.72) c = chk ? C.purp2 : C.purp1;       // creeping mist
      // river + lake
      const dr = distToRiver(x, y);
      const [lx, ly, lrx, lry] = LAKE;
      const inLake = ((x - lx) / lrx) ** 2 + ((y - ly) / lry) ** 2 < 1;
      if (dr < 2.2 || inLake) c = (dr < 1 || (inLake && chk)) ? C.blue4 : C.blue3;
      else if (dr < 3.2) c = C.grass1;
    }
    px[i] = c;
  }
  const map = { w: W, h: H, px, land, biomeIdx };
  stampScenery(map);
  stampRoads(map);
  stampLandmarks(map);
  stampFrame(map);
  return map;
}

// =========================== stamping helpers ===========================
function P(m, x, y, c) { x |= 0; y |= 0; if (c == null || x < 0 || y < 0 || x >= m.w || y >= m.h) return; m.px[y * m.w + x] = c; }
function R(m, x0, y0, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P(m, x0 + i, y0 + j, typeof c === 'function' ? c(i, j) : c); }
function biomeAt(m, x, y) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= m.w || y >= m.h || m.land[y * m.w + x] < 0.55) return null; return Object.keys(BIOME_RAMP)[m.biomeIdx[y * m.w + x]]; }

function pineIcon(m, x, y, s = 1, dark = false) {
  const h = Math.round(9 * s);
  for (let j = 0; j < h; j++) {
    const half = Math.round((j / h) * 3.5 * s);
    for (let i = -half; i <= half; i++) P(m, x + i, y - h + j, i < 0 ? (dark ? C.grass1 : C.grass2) : (dark ? C.grass0 : C.grass1));
  }
  P(m, x, y, C.wood1); P(m, x, y + 1, C.wood0);
  P(m, x + 2, y + 1, C.grass0); P(m, x + 3, y + 1, C.grass0);   // shadow
}
function mountainIcon(m, x, y, s = 1) {
  const h = Math.round(16 * s), half = Math.round(13 * s);
  for (let j = 0; j <= h; j++) {
    const w = Math.round((j / h) * half);
    for (let i = -w; i <= w; i++) {
      const snow = j < h * 0.35 + (hash2(i, j, 4) < 0.3 ? 1 : 0);
      let c = i < 0 ? (snow ? C.white : C.stone4) : (snow ? C.ghost2 : C.stone2);
      if (!snow && i < 0 && hash2(x + i, j, 2) < 0.15) c = C.stone3;
      P(m, x + i, y - h + j, c);
    }
  }
  for (let i = 0; i < half; i++) P(m, x + i + 2, y + 1, C.stone1);
}
function deadTree(m, x, y) {
  for (let j = 0; j < 7; j++) P(m, x, y - j, C.stone0);
  P(m, x - 1, y - 4, C.stone0); P(m, x - 2, y - 5, C.stone0); P(m, x + 1, y - 5, C.stone0); P(m, x + 2, y - 6, C.stone0);
}
function dune(m, x, y) {
  for (let i = -7; i <= 7; i++) { const hh = Math.round((1 - Math.abs(i) / 7) * 3); for (let j = 0; j <= hh; j++) P(m, x + i, y - j, i < 1 ? C.cream : C.sand1); }
}
function tuft(m, x, y) { P(m, x, y, C.grass5); P(m, x - 1, y + 1, C.grass4); P(m, x + 1, y + 1, C.grass4); }

function stampScenery(m) {
  // scatter biome scenery on a jittered grid, back to front
  const items = [];
  for (let gy = 0; gy < m.h; gy += 7) for (let gx = 0; gx < m.w; gx += 7) {
    const x = gx + Math.floor(hash2(gx, gy, 1) * 7), y = gy + Math.floor(hash2(gx, gy, 2) * 7);
    const b = biomeAt(m, x, y), r = hash2(gx, gy, 3);
    if (!b) continue;
    if (Math.hypot(...nearRegionOffset(x, y)) < 34) continue;   // keep region centres clear for landmarks
    if (b === 'forest' && r < 0.85) items.push([y, () => pineIcon(m, x, y, 0.9 + r * 0.5, r < 0.4)]);
    else if (b === 'mountains' && r < 0.22 && distToRiver(x, y) > 8) items.push([y, () => mountainIcon(m, x, y, 0.7 + r * 1.6)]);
    else if ((b === 'village' || b === 'castle' || b === 'port') && r < 0.12) items.push([y, () => pineIcon(m, x, y, 0.8, false)]);
    else if ((b === 'village' || b === 'castle') && r < 0.3) items.push([y, () => tuft(m, x, y)]);
    else if (b === 'desert' && r < 0.16) items.push([y, () => dune(m, x, y)]);
    else if (b === 'shadow' && r < 0.16) items.push([y, () => deadTree(m, x, y)]);
    else if (b === 'fields' && r < 0.05) items.push([y, () => pineIcon(m, x, y, 0.7)]);
  }
  items.sort((a, b) => a[0] - b[0]).forEach(it => it[1]());
}
function nearRegionOffset(x, y) {
  let best = [1e9, 1e9], bd = 1e9;
  for (const rg of REGIONS) { const dx = x - rg.map.x / 2, dy = y - rg.map.y / 2, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [dx, dy]; } }
  return best;
}

function stampRoads(m) {
  for (const [a, b] of ROADS) {
    const A = REGION_BY_ID[a].map, Bm = REGION_BY_ID[b].map;
    const ax = A.x / 2, ay = A.y / 2, bx = Bm.x / 2, by = Bm.y / 2;
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    const bend = (hash2(ax | 0, by | 0, 7) - 0.5) * 50;
    for (let t = 0; t <= 1; t += 1 / (len * 1.5)) {
      const k = Math.sin(t * Math.PI) * bend;
      const x = ax + (bx - ax) * t + nx * k, y = ay + (by - ay) * t + ny * k;
      const d = t * len;
      if (d < 20 || len - d < 20) continue;
      if ((Math.floor(d / 4) & 1) === 0) { P(m, x, y, C.wood4); P(m, x + 1, y, C.wood3); P(m, x, y + 1, C.wood2); }
    }
  }
}

// ---------------- landmarks (one per region, hand-drawn) ----------------
function house(m, x, y, roof = C.red3, roofD = C.red1, lit = true) {
  R(m, x, y - 5, 7, 5, (i) => (i < 4 ? C.cream : C.sand2));
  for (let j = 0; j < 4; j++) for (let i = -1 + j; i <= 7 - j; i++) P(m, x + i, y - 6 - j, i < 3 ? roof : roofD);
  if (lit) { P(m, x + 2, y - 3, C.fire3); P(m, x + 2, y - 2, C.fire2); }
  P(m, x + 5, y - 2, C.wood2); P(m, x + 5, y - 1, C.wood2);
}
function hearthollowMark(m, x, y) {
  house(m, x - 16, y - 2); house(m, x - 4, y - 7, C.stone4, C.stone2); house(m, x + 8, y - 1, C.red2, C.red0); house(m, x - 9, y + 9, C.teal3, C.teal1); house(m, x + 5, y + 11);
  // chapel with steeple
  R(m, x + 18, y - 4, 6, 8, (i) => (i < 3 ? C.stone5 : C.stone3)); for (let j = 0; j < 8; j++) P(m, x + 20, y - 5 - j, j < 6 ? C.stone4 : C.gold2); P(m, x + 21, y - 6, C.stone2);
  P(m, x + 20, y - 1, C.fire3);
  // festival lanterns strung across the square
  for (let i = 0; i < 14; i++) { const yy = y + 4 + Math.round(Math.sin(i / 13 * Math.PI) * 2); P(m, x - 10 + i * 2, yy, i % 3 ? C.stone1 : C.fire3); }
}
function whisperMark(m, x, y) {
  // the Grandmother Oak: a huge round tree
  for (let j = 0; j < 16; j++) R(m, x - 2, y - j, 5, 1, (i) => (i < 2 ? C.wood3 : C.wood1));
  const blob = [[0, -22, 13], [-9, -16, 9], [9, -16, 9], [-5, -27, 8], [6, -27, 8]];
  for (const [bx, by, r] of blob) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    if (i * i + j * j > r * r || hash2(x + bx + i, y + by + j, 3) < 0.05) continue;
    P(m, x + bx + i, y + by + j, i + j < -r * 0.6 ? C.grass4 : i + j > r * 0.5 ? C.grass1 : C.grass2);
  }
  P(m, x, y - 3, C.fire3);   // glowing door in the roots
  for (const [fx, fy] of [[-14, -10], [12, -6], [-6, -34], [16, -22]]) P(m, x + fx, y + fy, C.gold3);   // fireflies
}
function windmill(m, x, y) {
  for (let j = 0; j < 14; j++) { const w = 2 + Math.floor(j / 5); R(m, x - w, y - j, w * 2 + 1, 1, (i) => (i < w ? C.cream : C.sand2)); }
  R(m, x - 3, y - 17, 7, 3, (i) => (i < 3 ? C.red3 : C.red1));
  const cx = x, cy = y - 13;
  for (let k = -9; k <= 9; k++) { P(m, cx + k, cy + k, C.wood4); P(m, cx + k, cy - k, C.wood4); }
  P(m, cx, cy, C.wood1); P(m, x, y - 2, C.wood1); P(m, x, y - 1, C.wood1);
}
function goldmeadowMark(m, x, y) {
  windmill(m, x - 14, y);
  // standing stones ring
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI * 2, sx = x + 18 + Math.cos(a) * 8, sy = y - 16 + Math.sin(a) * 4; R(m, sx, sy - 4, 2, 5, (i) => (i ? C.stone2 : C.stone4)); }
  P(m, x + 18, y - 16, C.teal4); P(m, x + 19, y - 16, C.blue6);
  // crossroads campfire
  P(m, x + 10, y + 12, C.fire3); P(m, x + 10, y + 11, C.fire4); P(m, x + 9, y + 12, C.fire1); R(m, x + 4, y + 9, 4, 3, C.red3); P(m, x + 5, y + 8, C.red4);
}
function ship(m, x, y, sail = C.cream) {
  for (let i = -6; i <= 6; i++) { P(m, x + i, y, C.wood2); if (Math.abs(i) < 5) P(m, x + i, y + 1, C.wood1); }
  for (let j = 1; j < 10; j++) P(m, x, y - j, C.wood1);
  for (let j = 0; j < 7; j++) for (let i = 1; i <= Math.round(5 - j * 0.6); i++) P(m, x + i, y - 9 + j, i < 3 ? sail : C.stone5);
  for (let j = 0; j < 5; j++) for (let i = 1; i <= 3 - Math.floor(j / 2); i++) P(m, x - i, y - 7 + j, sail);
  P(m, x, y - 10, C.red3); P(m, x + 1, y - 10, C.red3);
}
function saltmereMark(m, x, y) {
  house(m, x - 10, y - 4, C.blue3, C.blue1); house(m, x, y - 8, C.red3, C.red1); house(m, x + 8, y - 3, C.teal3, C.teal1);
  R(m, x - 2, y + 3, 22, 2, (i, j) => (j ? C.wood1 : C.wood4));      // dock
  ship(m, x + 26, y + 12); ship(m, x - 18, y + 20, C.white);
  // lighthouse on the cliff (west)
  const lx = x - 30, ly = y - 2;
  for (let j = 0; j < 18; j++) { const w = 2 + Math.floor(j / 7); R(m, lx - w, ly - j, w * 2 + 1, 1, (i) => (Math.floor(j / 4) & 1 ? C.red3 : C.white)); }
  R(m, lx - 2, ly - 21, 5, 3, C.fire3); P(m, lx, ly - 22, C.fire4); R(m, lx - 2, ly - 23, 5, 1, C.stone1);
  for (let k = 3; k < 22; k++) { P(m, lx - 2 - k, ly - 20 - Math.floor(k / 4), C.fire4); if (k % 2) P(m, lx - 2 - k, ly - 19 - Math.floor(k / 4), C.fire3); }
}
function sunscarMark(m, x, y) {
  // pyramid tomb
  for (let j = 0; j < 18; j++) for (let i = -j; i <= j; i++) P(m, x + 14 + i, y - 18 + j, i < 0 ? ((j + i) % 4 === 0 ? C.sand2 : C.sand3) : ((j - i) % 4 === 0 ? C.sand1 : C.sand2));
  R(m, x + 13, y - 4, 3, 4, C.ink);
  // oasis with palms + bazaar tents
  for (let j = -3; j <= 3; j++) for (let i = -8; i <= 8; i++) if ((i * i) / 64 + (j * j) / 9 <= 1) P(m, x - 18 + i, y + 4 + j, (i + j) & 1 ? C.teal3 : C.teal4);
  for (const [px_, py_] of [[-26, 2], [-10, 0]]) { for (let j = 0; j < 9; j++) P(m, x + px_ + (j > 5 ? 1 : 0), y + py_ - j, C.wood3); for (const [dx, dy] of [[-3, -9], [-2, -10], [-1, -10], [1, -10], [2, -10], [3, -9], [-4, -8], [4, -8]]) P(m, x + px_ + dx, y + py_ + dy, C.grass3); }
  for (const [tx, col] of [[-22, C.red3], [-14, C.purp3], [-6, C.gold2]]) { for (let j = 0; j < 5; j++) R(m, x + tx - j, y + 12 + j, j * 2 + 1, 1, col); P(m, x + tx, y + 11, C.gold3); }
}
function frostfangMark(m, x, y) {
  mountainIcon(m, x - 16, y + 6, 1.6); mountainIcon(m, x + 14, y + 8, 1.3); mountainIcon(m, x, y + 2, 2.1);
  // the glowing dwarven gate carved into the peak
  R(m, x - 3, y - 6, 7, 8, C.stone1); R(m, x - 2, y - 5, 5, 7, C.fire1); R(m, x - 1, y - 4, 3, 6, C.fire3);
  R(m, x - 4, y - 7, 9, 1, C.stone4);
}
function tower(m, x, y, h, w = 5) {
  R(m, x, y - h, w, h, (i) => (i < 2 ? C.white : i < w - 1 ? C.stone6 : C.stone4));
  for (let j = 0; j < 5; j++) R(m, x - 1 + Math.floor(j / 2) + 0, y - h - 1 - j, w + 2 - Math.floor(j / 2) * 2, 1, (i) => (i < 3 ? C.blue3 : C.blue2));
  P(m, x + 1, y - h + 4, C.fire3);
}
function brightspireMark(m, x, y) {
  R(m, x - 18, y - 10, 36, 12, (i, j) => (j === 0 && i % 3 === 0 ? C.stone4 : i < 18 ? C.stone6 : C.stone5));   // walls
  tower(m, x - 20, y + 2, 18); tower(m, x + 15, y + 2, 18); tower(m, x - 9, y - 6, 16); tower(m, x + 4, y - 6, 16);
  // the tall central spire with the (dark) Dawnlantern
  R(m, x - 3, y - 40, 6, 34, (i) => (i < 3 ? C.white : C.stone5));
  for (let j = 0; j < 9; j++) R(m, x - 3 + Math.floor(j / 3), y - 41 - j, 6 - Math.floor(j / 3) * 2, 1, C.gold2);
  P(m, x - 1, y - 51, C.stone2); P(m, x, y - 51, C.stone2); P(m, x - 1, y - 52, C.stone3);
  R(m, x - 3, y - 2, 6, 4, C.wood1);   // gate
  for (const bx of [-17, 18]) { P(m, x + bx, y - 26, C.red3); P(m, x + bx + 1, y - 26, C.red3); P(m, x + bx + 1, y - 25, C.red3); }
}
function gloamMark(m, x, y) {
  // the Obsidian Spire: jagged black tower with violet glow
  for (let j = 0; j < 48; j++) {
    const w = Math.max(1, Math.round(7 - j / 8 + Math.sin(j * 0.9) * 1.2));
    for (let i = -w; i <= w; i++) P(m, x + i, y - j, i < -w / 2 ? C.dusk : i > w / 2 ? C.void : C.shadow);
    if (j % 9 === 4) { P(m, x - w - 1, y - j, C.shadow); P(m, x + w + 1, y - j - 1, C.void); }
  }
  for (const [dx, dy] of [[0, -50], [-1, -49], [1, -49], [0, -48], [0, -30], [-2, -18]]) P(m, x + dx, y + dy, C.purp4);
  P(m, x, y - 52, C.white);
  // ring of mist
  for (let k = 0; k < 60; k++) { const a = k / 60 * Math.PI * 2; P(m, x + Math.cos(a) * 20, y - 3 + Math.sin(a) * 6, k & 1 ? C.purp3 : C.purp2); }
  // floating lost lanterns in the Ashen Hush
  for (const [dx, dy] of [[-34, 10], [-28, 22], [-40, 30], [24, 18]]) { P(m, x + dx, y + dy, C.fire2); P(m, x + dx, y + dy - 1, C.fire3); }
}

export const LANDMARK = { hearthollow: hearthollowMark, whisperpine: whisperMark, goldmeadow: goldmeadowMark, saltmere: saltmereMark, sunscar: sunscarMark, frostfang: frostfangMark, brightspire: brightspireMark, gloamreach: gloamMark };

function stampLandmarks(m) {
  // small ground shadow + landmark at each region centre
  for (const rg of REGIONS) {
    const x = Math.round(rg.map.x / 2), y = Math.round(rg.map.y / 2);
    LANDMARK[rg.id]?.(m, x, y);
  }
  // compass rose (bottom-left sea) and a sea serpent
  const cx = 70, cy = 470;
  for (let k = -14; k <= 14; k++) { P(m, cx + k, cy, Math.abs(k) < 3 ? C.gold3 : C.gold1); P(m, cx, cy + k, Math.abs(k) < 3 ? C.gold3 : C.gold1); }
  for (let k = -7; k <= 7; k++) { P(m, cx + k, cy + k, C.stone5); P(m, cx + k, cy - k, C.stone5); }
  for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; P(m, cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, C.gold2); }
  for (const [dx, dy] of [[-1, -17], [0, -17], [1, -17], [-1, -18], [1, -18], [-1, -19], [0, -19], [1, -19]]) P(m, cx + dx, cy + dy, C.white);   // "N"
  const sx = 860, sy = 470;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 7; i++) { const yy = sy - Math.round(Math.sin(i / 6 * Math.PI) * 5); P(m, sx + k * 11 + i, yy, C.teal3); P(m, sx + k * 11 + i, yy + 1, C.teal1); }
  R(m, sx + 44, sy - 9, 4, 4, C.teal3); P(m, sx + 46, sy - 8, C.fire3); P(m, sx + 48, sy - 7, C.teal4);
}

function stampFrame(m) {
  // carved wooden frame with gold corner studs
  for (let x = 0; x < m.w; x++) for (let y = 0; y < m.h; y++) {
    const e = Math.min(x, y, m.w - 1 - x, m.h - 1 - y);
    if (e > 5) continue;
    const c = e === 0 ? C.ink : e === 1 ? C.wood1 : e === 2 ? C.wood4 : e === 3 ? C.wood3 : e === 4 ? C.wood2 : C.wood0;
    P(m, x, y, c);
  }
  for (const [x, y] of [[3, 3], [m.w - 6, 3], [3, m.h - 6], [m.w - 6, m.h - 6]]) R(m, x - 2, y - 2, 6, 6, (i, j) => (i + j < 4 ? C.gold3 : C.gold1));
}

/** Draw the baked map at 2x onto a 1920x1080 display canvas. */
export function drawOverworld(map, displayCtx) {
  const c = document.createElement('canvas');
  c.width = map.w; c.height = map.h;
  const cx = c.getContext('2d');
  const im = cx.createImageData(map.w, map.h);
  new Uint32Array(im.data.buffer).set(map.px);
  cx.putImageData(im, 0, 0);
  displayCtx.imageSmoothingEnabled = false;
  displayCtx.drawImage(c, 0, 0, 1920, 1080);
  return c;
}

/** Overlay: region labels and location pins (display coordinates, 1920x1080). */
export function drawMapOverlay(ctx, { discovered = null, current = null, labels = true, pins = true } = {}) {
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (pins) for (const rg of REGIONS) for (const loc of rg.locations) drawPin(ctx, rg, loc, discovered, current);
  for (const rg of REGIONS) {
    if (labels) {
      const lx = rg.map.x + rg.label[0], ly = rg.map.y + rg.label[1];
      ctx.font = '600 30px "LF Digits", "Pixelify Sans", "Courier New", monospace';
      ctx.lineWidth = 7; ctx.strokeStyle = '#16121b'; ctx.strokeText(rg.name, lx, ly);
      ctx.fillStyle = '#f2d46c'; ctx.fillText(rg.name, lx, ly);
    }
  }
  ctx.restore();
}

function drawPin(ctx, rg, loc, discovered, current) {
  const known = !discovered || discovered.has(loc.id);
  const x = rg.map.x + loc.pin[0], y = rg.map.y + loc.pin[1];
  ctx.fillStyle = '#16121b'; ctx.fillRect(x - 9, y - 9, 18, 18);
  ctx.fillStyle = known ? (loc.id === current ? '#fff0a4' : '#eea43c') : '#4d4a54';
  ctx.fillRect(x - 6, y - 6, 12, 12);
  if (known) { ctx.fillStyle = '#fff8ec'; ctx.fillRect(x - 6, y - 6, 4, 4); }
}

/** Location pin position in display coordinates (1920x1080). */
export function pinPos(regionId, locId) {
  const rg = REGION_BY_ID[regionId];
  const loc = rg.locations.find(l => l.id === locId);
  return [rg.map.x + loc.pin[0], rg.map.y + loc.pin[1]];
}
