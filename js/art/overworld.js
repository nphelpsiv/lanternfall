// Lanternfall - overworld map of Aldermere (1920x1080).
// A watercolour-on-parchment fantasy map: inked coastline, ripple lines, biome washes,
// hand-drawn icons for every region, roads, rivers and labels.

import {
  W, H, rng, rr, pick, makeNoise, hex, mix, rgba, shade, css, glow, texture, drawSoft,
  strokes, blobPath, clamp, smooth, label, makeCanvas, grain,
} from './paint.js';
import { REGIONS, ROADS, REGION_BY_ID } from '../data/world.js';

const INK = '#3a2716';
const PAPER = '#e6d5ad';
const BIOME_COL = {
  village: '#a9b97a', forest: '#4d7748', fields: '#d9c46c', port: '#9db88e',
  desert: '#e2b16e', mountains: '#c4cbd2', castle: '#b9c78c', shadow: '#5b4b6c',
};
const SEA_DEEP = '#2e5a6b', SEA_SHALLOW = '#7aa9a3';

// ---------- land shape ----------
function makeLand(N) {
  const gauss = (x, y, cx, cy, s, k) => k * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  return function land(x, y) {
    let base = 1 - (((x - 1010) / 860) ** 2 + ((y - 520) / 445) ** 2);
    base += gauss(x, y, 1840, 360, 250, 0.6);      // land runs off the east edge (the Gloamreach)
    base += gauss(x, y, 545, 800, 120, 0.35);      // Saltmere headland
    base -= gauss(x, y, 330, 1045, 200, 0.95);     // Saltmere bay
    base -= gauss(x, y, 120, 220, 170, 0.5);       // north-west sea inlet
    base += gauss(x, y, 170, 330, 90, 0.45);       // western peninsula
    base -= gauss(x, y, 1060, 90, 130, 0.55);      // Frostfang fjord (north bay)
    base -= gauss(x, y, 1190, 1020, 150, 0.6);     // Sunscar gulf (south bay)
    base += gauss(x, y, 1450, 840, 170, 0.3);      // desert heartland
    base += gauss(x, y, 1660, 975, 90, 0.45);      // south-east cape
    base -= gauss(x, y, 1910, 720, 190, 0.6);      // eastern sea notch
    base += gauss(x, y, 215, 690, 40, 0.75);       // little island
    base += gauss(x, y, 160, 770, 26, 0.6);        // tiny island
    base += gauss(x, y, 1330, 60, 34, 0.7);        // northern islet
    base += gauss(x, y, 840, 1010, 70, 0.4);       // southern cape
    const edge = 1 - smooth(0.08, 0.45, base);
    const n = (N.fbm(x / 240, y / 240, 5) - 0.5) * 0.85 + (N.fbm(x / 60, y / 60, 3) - 0.5) * 0.2;
    return base + n * edge;
  };
}

// ---------- marching squares contour ----------
function contour(ctx, grid, gw, gh, cs, iso) {
  ctx.beginPath();
  const v = (i, j) => grid[j * gw + i] - iso;
  for (let j = 0; j < gh - 1; j++) {
    for (let i = 0; i < gw - 1; i++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
      const idx = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (c > 0 ? 2 : 0) | (d > 0 ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const x = i * cs, y = j * cs;
      const top = [x + cs * (a / (a - b)), y];
      const right = [x + cs, y + cs * (b / (b - c))];
      const bottom = [x + cs * (d / (d - c)), y + cs];
      const left = [x, y + cs * (a / (a - d))];
      const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
      switch (idx) {
        case 1: case 14: seg(left, bottom); break;
        case 2: case 13: seg(bottom, right); break;
        case 3: case 12: seg(left, right); break;
        case 4: case 11: seg(top, right); break;
        case 5: seg(left, top); seg(bottom, right); break;
        case 6: case 9: seg(top, bottom); break;
        case 7: case 8: seg(left, top); break;
        case 10: seg(top, right); seg(left, bottom); break;
      }
    }
  }
}

// ---------- ink icons ----------
function inkStyle(ctx, w = 2) { ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }

function mountain(ctx, x, y, s, r, palette = { lit: '#eee8db', dark: '#8f99a5', snow: true }) {
  const px = x + rr(r, -s * 0.2, s * 0.2), py = y - s * rr(r, 1.1, 1.5);
  ctx.fillStyle = palette.lit;
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(px, py); ctx.lineTo(x + s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = palette.dark;
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(px, py); ctx.lineTo(px + s * 0.15, y); ctx.closePath(); ctx.fill();
  if (palette.snow) {
    ctx.fillStyle = '#fbfaf6';
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - s * 0.38, py + s * 0.5); ctx.lineTo(px - s * 0.15, py + s * 0.38);
    ctx.lineTo(px + s * 0.02, py + s * 0.55); ctx.lineTo(px + s * 0.2, py + s * 0.36);
    ctx.lineTo(px + s * 0.4, py + s * 0.48); ctx.closePath(); ctx.fill();
  }
  inkStyle(ctx, Math.max(1.4, s * 0.06));
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(px, py); ctx.lineTo(x + s, y); ctx.stroke();
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 4; k++) {
    const t = 0.35 + k * 0.15;
    ctx.beginPath();
    ctx.moveTo(px + (x - s - px) * t, py + (y - py) * t);
    ctx.lineTo(px + (x - s - px) * t + s * 0.18, py + (y - py) * t + s * 0.12);
    ctx.stroke();
  }
}

function pineIcon(ctx, x, y, s, col = '#3c6a44') {
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - s * 0.25, 2, s * 0.3);
  for (let k = 0; k < 2; k++) {
    const by = y - s * 0.2 - k * s * 0.42, tw = s * (0.45 - k * 0.12);
    ctx.fillStyle = k ? css(shade(col, 0.12)) : css(col);
    ctx.beginPath(); ctx.moveTo(x - tw, by); ctx.lineTo(x, by - s * 0.65); ctx.lineTo(x + tw, by); ctx.closePath(); ctx.fill();
    inkStyle(ctx, 1.2); ctx.stroke();
  }
}

function deadTree(ctx, x, y, s) {
  inkStyle(ctx, 2);
  ctx.strokeStyle = '#24192c';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s);
  ctx.moveTo(x, y - s * 0.55); ctx.lineTo(x - s * 0.35, y - s * 0.9);
  ctx.moveTo(x, y - s * 0.7); ctx.lineTo(x + s * 0.3, y - s * 1.05);
  ctx.moveTo(x - s * 0.2, y - s * 0.75); ctx.lineTo(x - s * 0.3, y - s * 1.0);
  ctx.stroke();
}

function house(ctx, x, y, s, roof = '#a5452f') {
  ctx.fillStyle = '#efe2c4';
  ctx.fillRect(x - s * 0.5, y - s * 0.55, s, s * 0.55);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - s * 0.65, y - s * 0.5); ctx.lineTo(x, y - s * 1.05); ctx.lineTo(x + s * 0.65, y - s * 0.5); ctx.closePath(); ctx.fill();
  inkStyle(ctx, 1.4);
  ctx.strokeRect(x - s * 0.5, y - s * 0.55, s, s * 0.55);
  ctx.beginPath(); ctx.moveTo(x - s * 0.65, y - s * 0.5); ctx.lineTo(x, y - s * 1.05); ctx.lineTo(x + s * 0.65, y - s * 0.5); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#f2b84a'; ctx.fillRect(x - s * 0.12, y - s * 0.38, s * 0.24, s * 0.2);
}

function castle(ctx, x, y, s) {
  const stone = '#e4ddcc', dark = '#a9a191', roof = '#3f5f8f';
  const tower = (tx, ty, tw, th, roofH) => {
    ctx.fillStyle = stone; ctx.fillRect(tx - tw / 2, ty - th, tw, th);
    ctx.fillStyle = dark; ctx.fillRect(tx - tw / 2, ty - th, tw * 0.3, th);
    ctx.fillStyle = roof;
    ctx.beginPath(); ctx.moveTo(tx - tw * 0.65, ty - th); ctx.lineTo(tx, ty - th - roofH); ctx.lineTo(tx + tw * 0.65, ty - th); ctx.closePath(); ctx.fill();
    inkStyle(ctx, 1.6);
    ctx.strokeRect(tx - tw / 2, ty - th, tw, th);
    ctx.beginPath(); ctx.moveTo(tx - tw * 0.65, ty - th); ctx.lineTo(tx, ty - th - roofH); ctx.lineTo(tx + tw * 0.65, ty - th); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx, ty - th - roofH); ctx.lineTo(tx, ty - th - roofH - s * 0.18); ctx.stroke();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.moveTo(tx, ty - th - roofH - s * 0.18); ctx.lineTo(tx + s * 0.14, ty - th - roofH - s * 0.13); ctx.lineTo(tx, ty - th - roofH - s * 0.08); ctx.fill();
    ctx.fillStyle = '#2a1d10'; ctx.fillRect(tx - tw * 0.1, ty - th * 0.7, tw * 0.2, th * 0.15);
  };
  // curtain wall
  ctx.fillStyle = stone; ctx.fillRect(x - s * 0.9, y - s * 0.45, s * 1.8, s * 0.45);
  inkStyle(ctx, 1.6); ctx.strokeRect(x - s * 0.9, y - s * 0.45, s * 1.8, s * 0.45);
  for (let k = -8; k < 8; k += 2) ctx.strokeRect(x + k * s * 0.11, y - s * 0.52, s * 0.11, s * 0.07);
  ctx.fillStyle = '#2a1d10';
  ctx.beginPath(); ctx.moveTo(x - s * 0.14, y); ctx.lineTo(x - s * 0.14, y - s * 0.2); ctx.arc(x, y - s * 0.2, s * 0.14, Math.PI, 0); ctx.lineTo(x + s * 0.14, y); ctx.fill();
  tower(x - s * 0.9, y, s * 0.3, s * 0.75, s * 0.35);
  tower(x + s * 0.9, y, s * 0.3, s * 0.75, s * 0.35);
  tower(x - s * 0.35, y - s * 0.3, s * 0.32, s * 0.85, s * 0.4);
  tower(x + s * 0.35, y - s * 0.3, s * 0.32, s * 0.85, s * 0.4);
  tower(x, y - s * 0.45, s * 0.28, s * 1.25, s * 0.55); // the spire of the Dawnlantern
  // the (now dim) Dawnlantern
  glow(ctx, x, y - s * 2.35, s * 0.6, '#ffd77a', 0.35, 'source-over');
}

function obsidianSpire(ctx, x, y, s, r) {
  glow(ctx, x, y - s * 1.2, s * 1.6, '#9b5cff', 0.35, 'source-over');
  ctx.fillStyle = '#1d1426';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y);
  ctx.lineTo(x - s * 0.32, y - s * 0.9); ctx.lineTo(x - s * 0.45, y - s * 1.1);
  ctx.lineTo(x - s * 0.18, y - s * 1.6); ctx.lineTo(x - s * 0.28, y - s * 1.75);
  ctx.lineTo(x, y - s * 2.6);
  ctx.lineTo(x + s * 0.26, y - s * 1.8); ctx.lineTo(x + s * 0.16, y - s * 1.6);
  ctx.lineTo(x + s * 0.42, y - s * 1.05); ctx.lineTo(x + s * 0.3, y - s * 0.85);
  ctx.lineTo(x + s * 0.5, y);
  ctx.closePath(); ctx.fill();
  inkStyle(ctx, 2); ctx.strokeStyle = '#0d0812'; ctx.stroke();
  ctx.fillStyle = '#c79bff';
  for (const [dx, dy] of [[0, -1.9], [-0.1, -1.3], [0.12, -0.8]]) { ctx.fillRect(x + dx * s - 3, y + dy * s - 5, 6, 10); }
  glow(ctx, x, y - s * 2.6, s * 0.5, '#d9b8ff', 0.6);
}

function windmill(ctx, x, y, s) {
  ctx.fillStyle = '#e8dcc0';
  ctx.beginPath(); ctx.moveTo(x - s * 0.3, y); ctx.lineTo(x - s * 0.18, y - s); ctx.lineTo(x + s * 0.18, y - s); ctx.lineTo(x + s * 0.3, y); ctx.closePath(); ctx.fill();
  inkStyle(ctx, 1.5); ctx.stroke();
  ctx.fillStyle = '#9a4a32';
  ctx.beginPath(); ctx.moveTo(x - s * 0.24, y - s); ctx.lineTo(x, y - s * 1.25); ctx.lineTo(x + s * 0.24, y - s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(x, y - s * 0.95); ctx.rotate(0.35);
  for (let k = 0; k < 4; k++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#f5eedb'; ctx.fillRect(2, -s * 0.07, s * 0.62, s * 0.14);
    ctx.strokeRect(2, -s * 0.07, s * 0.62, s * 0.14);
  }
  ctx.restore();
}

function stones(ctx, x, y, s) {
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2;
    const sx = x + Math.cos(a) * s, sy = y + Math.sin(a) * s * 0.45;
    ctx.fillStyle = '#b8b4a6'; ctx.fillRect(sx - 3, sy - 12, 7, 12);
    inkStyle(ctx, 1.1); ctx.strokeRect(sx - 3, sy - 12, 7, 12);
  }
  glow(ctx, x, y - 4, s * 1.2, '#9ff0d8', 0.35, 'source-over');
}

function pyramid(ctx, x, y, s) {
  ctx.fillStyle = '#f0cf92';
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - s * 0.9); ctx.lineTo(x + s, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b98a50';
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - s * 0.9); ctx.lineTo(x - s * 0.1, y); ctx.closePath(); ctx.fill();
  inkStyle(ctx, 1.6);
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y - s * 0.9); ctx.lineTo(x + s, y); ctx.stroke();
  ctx.lineWidth = 1;
  for (let k = 1; k < 4; k++) { const t = k / 4; ctx.beginPath(); ctx.moveTo(x - s * t, y - s * 0.9 * (1 - t)); ctx.lineTo(x + s * t, y - s * 0.9 * (1 - t)); ctx.stroke(); }
  ctx.fillStyle = '#2a1d10'; ctx.fillRect(x - s * 0.08, y - s * 0.22, s * 0.16, s * 0.22);
}

function palm(ctx, x, y, s) {
  inkStyle(ctx, 2.2); ctx.strokeStyle = '#6b4a2a';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + s * 0.15, y - s * 0.5, x + s * 0.05, y - s); ctx.stroke();
  ctx.strokeStyle = '#3f7a3a'; ctx.lineWidth = 3;
  for (const a of [-2.6, -2.0, -1.2, -0.5, 0.1]) {
    ctx.beginPath(); ctx.moveTo(x + s * 0.05, y - s);
    ctx.quadraticCurveTo(x + s * 0.05 + Math.cos(a) * s * 0.4, y - s + Math.sin(a) * s * 0.35 - 6, x + s * 0.05 + Math.cos(a) * s * 0.55, y - s + Math.sin(a) * s * 0.2 + 8);
    ctx.stroke();
  }
}

function ship(ctx, x, y, s, flip = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.fillStyle = '#6b4526';
  ctx.beginPath(); ctx.moveTo(-s, -s * 0.15); ctx.lineTo(s, -s * 0.15); ctx.lineTo(s * 0.7, s * 0.2); ctx.lineTo(-s * 0.75, s * 0.2); ctx.closePath(); ctx.fill();
  inkStyle(ctx, 1.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -s * 0.15); ctx.lineTo(0, -s * 1.2); ctx.stroke();
  ctx.fillStyle = '#f3ead2';
  ctx.beginPath(); ctx.moveTo(4, -s * 1.1); ctx.quadraticCurveTo(s * 0.7, -s * 0.7, 4, -s * 0.25); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-4, -s * 0.95); ctx.quadraticCurveTo(-s * 0.5, -s * 0.6, -4, -s * 0.3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-s * 1.3, s * 0.32); ctx.quadraticCurveTo(-s, s * 0.22, -s * 0.7, s * 0.32); ctx.stroke();
  ctx.restore();
}

function lighthouse(ctx, x, y, s) {
  ctx.fillStyle = '#f2ead8';
  ctx.beginPath(); ctx.moveTo(x - s * 0.22, y); ctx.lineTo(x - s * 0.13, y - s); ctx.lineTo(x + s * 0.13, y - s); ctx.lineTo(x + s * 0.22, y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b23a2e';
  for (const t of [0.15, 0.55]) ctx.fillRect(x - s * 0.2 + t * s * 0.06, y - s * (t + 0.2), s * 0.4 - t * s * 0.12, s * 0.18);
  inkStyle(ctx, 1.4);
  ctx.beginPath(); ctx.moveTo(x - s * 0.22, y); ctx.lineTo(x - s * 0.13, y - s); ctx.lineTo(x + s * 0.13, y - s); ctx.lineTo(x + s * 0.22, y); ctx.stroke();
  ctx.fillStyle = '#3a2716'; ctx.fillRect(x - s * 0.16, y - s * 1.22, s * 0.32, s * 0.22);
  ctx.fillStyle = '#5a5a5a'; ctx.fillRect(x - s * 0.1, y - s * 1.18, s * 0.2, s * 0.14);
}

function seaSerpent(ctx, x, y, s) {
  ctx.fillStyle = '#3f7a6a';
  inkStyle(ctx, 1.6);
  for (let k = 0; k < 3; k++) {
    const cx = x + k * s * 0.8;
    ctx.beginPath(); ctx.arc(cx, y, s * 0.32, Math.PI, 0); ctx.lineTo(cx + s * 0.18, y); ctx.arc(cx, y, s * 0.14, 0, Math.PI, true); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(x - s * 0.3, y);
  ctx.quadraticCurveTo(x - s * 0.55, y - s * 0.7, x - s * 0.25, y - s * 0.85);
  ctx.quadraticCurveTo(x - s * 0.05, y - s * 0.9, x + s * 0.05, y - s * 0.75);
  ctx.lineTo(x - s * 0.18, y - s * 0.65);
  ctx.quadraticCurveTo(x - s * 0.3, y - s * 0.4, x - s * 0.12, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - s * 0.2, y - s * 0.78, 3, 0, Math.PI * 2); ctx.fill();
}

function compass(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(230,213,173,0.6)';
  ctx.beginPath(); ctx.arc(0, 0, s * 1.05, 0, Math.PI * 2); ctx.fill();
  inkStyle(ctx, 1.5);
  ctx.beginPath(); ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, s * 0.82, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 - Math.PI / 2;
    const L = k % 2 ? s * 0.55 : s * 0.9;
    for (const side of [-1, 1]) {
      ctx.fillStyle = side > 0 ? '#3a2716' : '#d9c79a';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L);
      ctx.lineTo(Math.cos(a + side * 0.4) * L * 0.25, Math.sin(a + side * 0.4) * L * 0.25);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  }
  label(ctx, 'N', 0, -s * 1.25, { font: '700 28px "Palatino Linotype", Georgia, serif', color: INK });
  ctx.restore();
}

// ---------- main painter ----------
/**
 * opts.pins: draw location pins + names (true for the preview; in-game the map UI draws live pins)
 */
export function paintOverworld(ctx, opts = {}) {
  const r = rng(9001);
  const N = makeNoise(1234);
  const N2 = makeNoise(555);
  const land = makeLand(N);

  // sample land field on a 4px grid
  const cs = 4, gw = W / cs + 1, gh = H / cs + 1;
  const grid = new Float32Array(gw * gh);
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) grid[j * gw + i] = land(i * cs, j * cs);
  const at = (x, y) => grid[clamp(Math.round(y / cs), 0, gh - 1) * gw + clamp(Math.round(x / cs), 0, gw - 1)];
  const isLand = (x, y) => at(x, y) > 0.02;

  // --- parchment ---
  ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
  const paper = texture(240, 135, (u, v) => {
    const n = N2.fbm(u * 8, v * 5, 5);
    const c = mix('#c9b183', '#f1e4c2', n);
    return [c[0], c[1], c[2], 0.85];
  });
  drawSoft(ctx, paper, 0, 0, W, H);

  // --- sea + land watercolour washes (sampled at 480x270 then upscaled) ---
  const regionList = REGIONS.map(rg => ({ ...rg.map, col: hex(BIOME_COL[rg.biome]), id: rg.id }));
  const wash = texture(480, 270, (u, v) => {
    const x = u * W, y = v * H;
    const h = land(x, y);
    const n = N2.fbm(u * 14, v * 9, 4);
    if (h <= 0) {
      const depth = clamp(-h / 0.35);
      const c = mix(SEA_SHALLOW, SEA_DEEP, Math.pow(depth, 0.6));
      const k = 0.88 + n * 0.22;
      return [c[0] * k, c[1] * k, c[2] * k, 0.82];
    }
    // biome blend with warped distance
    const wx = x + (N.fbm(u * 6, v * 6, 3) - 0.5) * 260;
    const wy = y + (N.fbm(u * 6 + 9, v * 6 + 9, 3) - 0.5) * 200;
    let tw = 0, cr = 0, cg = 0, cb = 0;
    for (const rg of regionList) {
      const d2 = (wx - rg.x) ** 2 + ((wy - rg.y) * 1.25) ** 2;
      const w = Math.exp(-d2 / (2 * 150 * 150)) + 1e-6;
      tw += w; cr += rg.col[0] * w; cg += rg.col[1] * w; cb += rg.col[2] * w;
    }
    let c = [cr / tw, cg / tw, cb / tw];
    // relief shading from the north-west
    const hs = (land(x - 8, y - 8) - land(x + 8, y + 8)) * 9;
    const k = 0.9 + n * 0.18 + clamp(hs, -0.15, 0.15);
    // lighter near the coast like pooled watercolour
    const coast = 1 - smooth(0, 0.08, h);
    c = mix(c.map(q => q * k), '#efe2c0', coast * 0.35);
    return [c[0], c[1], c[2], 0.9];
  });
  drawSoft(ctx, wash, 0, 0, W, H);

  // --- ripple lines + coastline ---
  ctx.save();
  ctx.lineCap = 'round';
  [[-0.035, 0.5, 1.4], [-0.08, 0.35, 1.2], [-0.14, 0.22, 1.0]].forEach(([iso, a, w]) => {
    ctx.strokeStyle = rgba('#1f3d48', a); ctx.lineWidth = w;
    contour(ctx, grid, gw, gh, cs, iso); ctx.stroke();
  });
  ctx.strokeStyle = rgba(INK, 0.9); ctx.lineWidth = 3.2;
  contour(ctx, grid, gw, gh, cs, 0.02); ctx.stroke();
  ctx.restore();

  // little wave marks out at sea
  for (let i = 0; i < 90; i++) {
    const x = rr(r, 40, W - 40), y = rr(r, 40, H - 40);
    if (at(x, y) > -0.12) continue;
    ctx.strokeStyle = rgba('#e8f1ea', 0.55); ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(x, y, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + 16, y, 9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  }

  // --- rivers ---
  function river(pts, w0, w1) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.strokeStyle = pass ? '#6f9fb0' : rgba(INK, 0.7);
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        const t = i / (pts.length - 1);
        ctx.lineWidth = (w0 + (w1 - w0) * t) + (pass ? 0 : 2.4);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        const mx = (x0 + x1) / 2 + (N.n2(i * 3.1, 7) - 0.5) * 50, my = (y0 + y1) / 2 + (N.n2(i * 2.3, 3) - 0.5) * 50;
        ctx.quadraticCurveTo(mx, my, x1, y1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  river([[870, 300], [830, 380], [800, 450], [760, 500], [705, 600], [660, 690], [600, 760], [560, 830], [500, 905]], 2, 7);
  river([[930, 290], [1010, 330], [1090, 360], [1180, 410]], 2, 4);

  // lake in Whisperpine
  ctx.save();
  blobPath(ctx, 300, 470, 70, 36, r, 0.25, 12);
  ctx.fillStyle = '#6f9fb0'; ctx.fill();
  inkStyle(ctx, 2.4); ctx.stroke();
  ctx.restore();

  // --- region icons ---
  const R = REGION_BY_ID;
  const scatter = (cx, cy, rx, ry, n, minD, fn, avoid = []) => {
    const pts = [];
    for (let t = 0; t < n * 12 && pts.length < n; t++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      if (!isLand(x, y) || at(x, y) < 0.06) continue;
      if (pts.some(p => Math.hypot(p[0] - x, p[1] - y) < minD)) continue;
      if (avoid.some(([ax, ay, ar]) => Math.hypot(ax - x, ay - y) < ar)) continue;
      pts.push([x, y]);
    }
    pts.sort((a, b) => a[1] - b[1]).forEach(p => fn(p[0], p[1]));
  };
  // keep icons out from under the region names
  const labelZones = REGIONS.flatMap(rg => {
    const [ox, oy] = rg.label || [0, 0];
    return [-150, -100, -50, 0, 50, 100, 150].map(dx => [rg.map.x + ox + dx, rg.map.y + oy + 8, 34]);
  });

  // Frostfang mountains
  scatter(R.frostfang.map.x, R.frostfang.map.y - 10, 330, 135, 34, 42, (x, y) => {
    const d = Math.hypot((x - R.frostfang.map.x) / 330, (y - R.frostfang.map.y) / 135);
    mountain(ctx, x, y, rr(r, 26, 44) * (1.25 - d * 0.6), r);
  }, labelZones);
  // foothills between peaks and castle
  scatter(1060, 300, 120, 60, 8, 36, (x, y) => mountain(ctx, x, y, rr(r, 16, 24), r, { lit: '#d9d2bf', dark: '#9a9483', snow: false }), labelZones);

  // Whisperpine forest
  scatter(R.whisperpine.map.x, R.whisperpine.map.y + 10, 250, 190, 150, 15, (x, y) => {
    pineIcon(ctx, x, y, rr(r, 20, 28), pick(r, ['#2f5f3c', '#3c6a44', '#2a5236']));
  }, [...labelZones, [300, 470, 90]]);
  // scattered woods elsewhere
  scatter(1000, 470, 130, 60, 22, 16, (x, y) => pineIcon(ctx, x, y, rr(r, 16, 20), '#4a7548'), labelZones);

  // Goldmeadow fields patchwork
  scatter(R.goldmeadow.map.x, R.goldmeadow.map.y + 10, 200, 110, 34, 34, (x, y) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rr(r, -0.4, 0.4));
    ctx.fillStyle = pick(r, ['#e8cf6e', '#c9b45a', '#b9c46e', '#d8a85a']);
    ctx.fillRect(-18, -12, 36, 24);
    ctx.strokeStyle = rgba(INK, 0.5); ctx.lineWidth = 1;
    for (let k = -14; k < 18; k += 6) { ctx.beginPath(); ctx.moveTo(k, -12); ctx.lineTo(k, 12); ctx.stroke(); }
    ctx.strokeStyle = rgba(INK, 0.8); ctx.strokeRect(-18, -12, 36, 24);
    ctx.restore();
  }, labelZones);
  windmill(ctx, R.goldmeadow.map.x - 80, R.goldmeadow.map.y - 10, 42);
  stones(ctx, R.goldmeadow.map.x + 60, R.goldmeadow.map.y - 50, 26);

  // Sunscar desert dunes, pyramid tomb, oasis
  scatter(R.sunscar.map.x, R.sunscar.map.y, 240, 120, 30, 34, (x, y) => {
    ctx.strokeStyle = rgba('#8a5a2a', 0.8); ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.quadraticCurveTo(x - 4, y - 14, x + 18, y - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y + 6); ctx.quadraticCurveTo(x + 8, y - 4, x + 26, y + 6); ctx.stroke();
  }, labelZones);
  pyramid(ctx, R.sunscar.map.x + 85, R.sunscar.map.y + 45, 46);
  pyramid(ctx, R.sunscar.map.x + 140, R.sunscar.map.y + 55, 28);
  palm(ctx, R.sunscar.map.x - 110, R.sunscar.map.y - 20, 40);
  palm(ctx, R.sunscar.map.x - 80, R.sunscar.map.y - 14, 32);
  ctx.save(); blobPath(ctx, R.sunscar.map.x - 95, R.sunscar.map.y + 2, 30, 10, r, 0.2, 10); ctx.fillStyle = '#6fb0b0'; ctx.fill(); inkStyle(ctx, 1.4); ctx.stroke(); ctx.restore();

  // Hearthollow village
  const hh = R.hearthollow.map;
  [[-50, -30], [-20, -44], [10, -34], [44, -22], [-62, 4], [56, 12], [-30, 24], [20, 30]].forEach(([dx, dy]) => house(ctx, hh.x + dx, hh.y + dy, 24, pick(r, ['#a5452f', '#8a5a2a', '#9a3a3a'])));
  glow(ctx, hh.x, hh.y - 10, 80, '#ffc86a', 0.25, 'source-over');

  // Saltmere port: houses, ships, lighthouse
  const sm = R.saltmere.map;
  [[-30, -50], [0, -62], [30, -46], [-10, -26], [40, -20]].forEach(([dx, dy]) => house(ctx, sm.x + dx, sm.y + dy, 22, '#4a6a8a'));
  // find water near the port for ships
  const ships = [];
  for (let t = 0; t < 400 && ships.length < 3; t++) {
    const x = sm.x + rr(r, -220, 120), y = sm.y + rr(r, -20, 160);
    if (at(x, y) < -0.06 && ships.every(s => Math.hypot(s[0] - x, s[1] - y) > 70)) ships.push([x, y]);
  }
  ships.forEach(([x, y], i) => ship(ctx, x, y, 22, i % 2 ? -1 : 1));
  lighthouse(ctx, sm.x - 85, sm.y + 10, 44);
  glow(ctx, sm.x - 85, sm.y - 38, 30, '#ffe7a0', 0.2, 'source-over');

  // Brightspire castle
  castle(ctx, R.brightspire.map.x, R.brightspire.map.y - 18, 58);

  // The Gloamreach: creeping shadow mist, dead trees, the Obsidian Spire
  const gr = R.gloamreach.map;
  const fog = texture(240, 135, (u, v) => {
    const x = u * W, y = v * H;
    const d = Math.hypot((x - (gr.x + 60)) / 380, (y - gr.y) / 300);
    const n = N2.fbm(u * 10, v * 7, 5);
    const a = clamp((1.15 - d) * 1.4) * (0.45 + n * 0.6);
    return [40, 26, 58, clamp(a) * 0.85];
  });
  drawSoft(ctx, fog, 0, 0, W, H);
  scatter(gr.x, gr.y + 20, 220, 160, 26, 30, (x, y) => deadTree(ctx, x, y, rr(r, 18, 28)), labelZones);
  scatter(gr.x + 20, gr.y - 40, 200, 90, 8, 50, (x, y) => mountain(ctx, x, y, rr(r, 20, 32), r, { lit: '#5e5070', dark: '#2a2136', snow: false }), labelZones);
  obsidianSpire(ctx, gr.x + 70, gr.y + 10, 52, r);
  // wisps of shadow creeping west toward the realm
  ctx.save();
  ctx.strokeStyle = rgba('#3a2550', 0.5); ctx.lineWidth = 3;
  for (let k = 0; k < 6; k++) {
    const y0 = gr.y - 120 + k * 50;
    ctx.beginPath(); ctx.moveTo(gr.x - 80, y0);
    ctx.bezierCurveTo(gr.x - 160, y0 - 30, gr.x - 200, y0 + 40, gr.x - 270 - k * 10, y0 + 10);
    ctx.stroke();
  }
  ctx.restore();

  // sea decoration
  seaSerpent(ctx, 120, 470, 46);
  ship(ctx, 1500, 1030, 26, -1);

  // --- roads ---
  ctx.save();
  ctx.setLineDash([10, 9]);
  ctx.lineCap = 'round';
  for (const [a, b] of ROADS) {
    const p = R[a].map, q = R[b].map;
    const mx = (p.x + q.x) / 2 + (q.y - p.y) * 0.12, my = (p.y + q.y) / 2 - (q.x - p.x) * 0.12;
    ctx.strokeStyle = rgba('#f4e8c8', 0.8); ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, q.x, q.y); ctx.stroke();
    ctx.strokeStyle = '#7a3a22'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.quadraticCurveTo(mx, my, q.x, q.y); ctx.stroke();
  }
  ctx.restore();

  // --- region labels (placed first; location labels avoid them) ---
  const taken = [];
  const overlaps = (b) => taken.some(t => b.x < t.x + t.w && b.x + b.w > t.x && b.y < t.y + t.h && b.y + b.h > t.y);
  for (const rg of REGIONS) {
    const dark = rg.biome === 'shadow';
    const [ox, oy] = rg.label || [0, 0];
    const lx = rg.map.x + ox, ly = rg.map.y + oy;
    ctx.save();
    ctx.font = '700 30px "Palatino Linotype", "Book Antiqua", Georgia, serif';
    ctx.letterSpacing = '5px';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(rg.name.toUpperCase()).width;
    taken.push({ x: lx - tw / 2 - 6, y: ly - 20, w: tw + 12, h: 40 });
    ctx.lineWidth = 7; ctx.strokeStyle = dark ? 'rgba(20,10,30,0.85)' : 'rgba(241,228,194,0.92)';
    ctx.strokeText(rg.name.toUpperCase(), lx, ly);
    ctx.fillStyle = dark ? '#e8d8ff' : '#3a2010';
    ctx.fillText(rg.name.toUpperCase(), lx, ly);
    ctx.restore();
  }

  // --- location pins + names (preview; in-game the map UI draws live pins) ---
  if (opts.pins) {
    for (const rg of REGIONS) {
      for (const loc of rg.locations) {
        const x = rg.map.x + loc.pin[0], y = rg.map.y + loc.pin[1];
        taken.push({ x: x - 10, y: y - 10, w: 20, h: 20 });
      }
    }
    for (const rg of REGIONS) {
      const dark = rg.biome === 'shadow';
      for (const loc of rg.locations) {
        const x = rg.map.x + loc.pin[0], y = rg.map.y + loc.pin[1];
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(x + 2, y + 2, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = dark ? '#b48cff' : '#f4d26a';
        ctx.beginPath(); ctx.arc(x, y, 7.5, 0, Math.PI * 2); ctx.fill();
        inkStyle(ctx, 2); ctx.stroke();
        ctx.font = 'italic 600 17px "Palatino Linotype", "Book Antiqua", Georgia, serif';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(loc.name).width;
        // try below, above, right, left, then further out
        const cands = [
          [x - tw / 2, y + 12], [x - tw / 2, y - 32], [x + 13, y - 10], [x - tw - 13, y - 10],
          [x - tw / 2, y + 30], [x - tw / 2, y - 50], [x + 13, y + 8], [x - tw - 13, y + 8],
        ];
        let spot = cands[0];
        for (const c of cands) { if (!overlaps({ x: c[0], y: c[1], w: tw, h: 20 })) { spot = c; break; } }
        taken.push({ x: spot[0], y: spot[1], w: tw, h: 20 });
        ctx.textAlign = 'left';
        ctx.lineWidth = 5; ctx.strokeStyle = rgba(dark ? '#1a1024' : '#f1e4c2', 0.92);
        ctx.strokeText(loc.name, spot[0], spot[1] + 10);
        ctx.fillStyle = dark ? '#e6d6ff' : '#2b1d10';
        ctx.fillText(loc.name, spot[0], spot[1] + 10);
        ctx.restore();
      }
    }
  }

  // --- title cartouche ---
  ctx.save();
  ctx.translate(250, 110);
  ctx.fillStyle = '#efe2c0';
  ctx.beginPath(); ctx.moveTo(-200, -46); ctx.lineTo(200, -46); ctx.lineTo(230, 0); ctx.lineTo(200, 46); ctx.lineTo(-200, 46); ctx.lineTo(-230, 0); ctx.closePath(); ctx.fill();
  inkStyle(ctx, 3); ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-190, -38); ctx.lineTo(190, -38); ctx.lineTo(216, 0); ctx.lineTo(190, 38); ctx.lineTo(-190, 38); ctx.lineTo(-216, 0); ctx.closePath(); ctx.stroke();
  label(ctx, 'THE REALM OF', 0, -16, { font: '600 18px "Palatino Linotype", Georgia, serif', color: '#5a3a1a', spacing: 6 });
  label(ctx, 'ALDERMERE', 0, 14, { font: '700 40px "Palatino Linotype", Georgia, serif', color: '#3a2010', spacing: 8 });
  ctx.restore();

  compass(ctx, 1790, 960, 62);

  // --- aged edges + frame ---
  const edge = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 1.02);
  edge.addColorStop(0, 'rgba(90,55,20,0)');
  edge.addColorStop(1, 'rgba(90,55,20,0.55)');
  ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  ctx.save();
  inkStyle(ctx, 4); ctx.strokeRect(18, 18, W - 36, H - 36);
  ctx.lineWidth = 1.5; ctx.strokeRect(28, 28, W - 56, H - 56);
  for (const [cx, cy] of [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]) {
    ctx.fillStyle = '#e6d5ad'; ctx.beginPath(); ctx.arc(cx, cy, 14, 0, Math.PI * 2); ctx.fill();
    ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
  }
  ctx.restore();
  grain(ctx, 16, 21);
}
