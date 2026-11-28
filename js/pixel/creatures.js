// Lanternfall - non-humanoid creature sprites (animals, monsters). Pixel-drawn, shaded from
// the upper left, sel-out outlined like the heroes. Each sprite sets its own feet anchor.

import { C } from './palette.js';
import { makeSprite } from './raster.js';

function mix(a, b, t) {
  const ch = (c, s) => (c >>> s) & 255;
  const m = s => Math.round(ch(a, s) * (1 - t) + ch(b, s) * t);
  return (255 << 24 | m(16) << 16 | m(8) << 8 | m(0)) >>> 0;
}
function selOut(r) {
  const { w, h, color } = r;
  const src = color.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (src[y * w + x]) continue;
    const n = (y < h - 1 && src[(y + 1) * w + x]) || (x > 0 && src[y * w + x - 1]) || (x < w - 1 && src[y * w + x + 1]) || (y > 0 && src[(y - 1) * w + x]);
    if (n) color[y * w + x] = mix(n, C.ink, 0.78);
  }
}
/** shaded ellipse helper: light upper-left, dark lower-right */
function blob(r, cx, cy, rx, ry, [l, m, d], skip) {
  r.ellipse(cx, cy, rx, ry, (x, y, dx, dy) => (skip && skip(x, y, dx, dy) ? null : dx + dy < -0.6 ? l : dx + dy > 0.55 ? d : m));
}
const sprite = (w, h, ax, ay, draw) => { const s = makeSprite(w, h, r => { draw(r); selOut(r); }); s.ax = ax; s.ay = ay; return s; };

export const CREATURES = {
  rat: (f = 0) => sprite(26, 16, 12, 14, r => {
    blob(r, 12, 9, 7, 4, [C.stone4, C.stone3, C.stone2]);
    blob(r, 5, 8, 3.5, 3, [C.stone4, C.stone3, C.stone2]);
    r.pset(2, 8, C.pink2); r.pset(4, 7, C.ink); r.pset(5, 4, C.pink1); r.pset(6, 4, C.stone3);
    for (let i = 0; i < 7; i++) r.pset(19 + i, 9 - Math.round(Math.sin(i / 2 + f) * 2), C.pink1);
    for (const x of [8, 11, 14, 17]) r.pset(x + (f % 2), 13, C.pink1);
  }),
  wolf: (f = 0) => sprite(40, 30, 20, 27, r => {
    const fur = [C.stone5, C.stone4, C.stone2];
    blob(r, 21, 15, 11, 6, fur);
    for (const [x, o] of [[13, 0], [17, 1], [25, 0], [29, 1]]) { const lift = (f + o) % 2; r.rect(x, 18, 3, 8 - lift, x < 20 ? C.stone4 : C.stone3); r.rect(x, 26 - lift, 4, 1, C.stone1); }
    blob(r, 9, 11, 6, 5, fur); r.rect(2, 12, 6, 3, C.stone4); r.pset(2, 12, C.ink);
    r.pset(6, 4, C.stone4); r.pset(7, 5, C.stone4); r.pset(6, 5, C.stone4); r.pset(11, 4, C.stone3); r.pset(11, 5, C.stone3); r.pset(12, 5, C.stone3);
    r.pset(7, 9, C.fire3); r.pset(8, 9, C.ink); r.hline(3, 7, 15, C.stone2); r.pset(4, 14, C.white);
    for (let i = 0; i < 8; i++) r.pset(32 + i * 0.8, 12 - i * 0.6 + Math.sin(f) * 1, C.stone4);
    r.hline(14, 28, 11, C.stone5);
  }),
  slime: (f = 0) => sprite(28, 22, 14, 20, r => {
    const sq = f % 2 ? 1 : 0;
    blob(r, 14, 13 + sq, 11 + sq, 7 - sq, [C.grass6, C.grass4, C.grass2], (x, y, dx, dy) => dy > 0.6 && Math.abs(dx) > 0.7);
    r.rect(7, 18, 15, 2, C.grass3);
    r.em = 1; r.pset(6, 9 + sq, C.white); r.pset(7, 9 + sq, C.white); r.em = 0;
    r.rect(10, 12 + sq, 2, 3, C.ink); r.rect(16, 12 + sq, 2, 3, C.ink); r.pset(10, 12 + sq, C.white); r.pset(16, 12 + sq, C.white);
    r.hline(12, 15, 17 + sq, C.grass1);
  }),
  spider: (f = 0) => sprite(40, 26, 20, 23, r => {
    for (let k = 0; k < 4; k++) {
      const yy = 11 + k * 2, sp = f % 2 ? (k % 2 ? 1 : -1) : 0;
      r.line(14, yy, 5 - k, yy - 6 + sp, C.shadow); r.line(5 - k, yy - 6 + sp, 2 - k, yy + 9, C.shadow);
      r.line(26, yy, 35 + k, yy - 6 - sp, C.shadow); r.line(35 + k, yy - 6 - sp, 38 + k, yy + 9, C.shadow);
    }
    blob(r, 24, 12, 8, 7, [C.purp2, C.purp1, C.purp0]);
    blob(r, 14, 14, 6, 5, [C.purp2, C.purp1, C.purp0]);
    r.em = 1; for (const [x, y] of [[11, 13], [13, 12], [15, 12], [17, 13]]) r.pset(x, y, C.red4); r.em = 0;
    r.pset(22, 9, C.red3); r.pset(25, 9, C.red3); r.pset(23, 11, C.red3); r.pset(24, 11, C.red3);
  }),
  bat: (f = 0) => sprite(32, 30, 16, 28, r => {
    const up = f % 2 ? -4 : 3;
    for (let i = 0; i < 11; i++) { const y = 8 + Math.round(Math.abs(i - 5) * 0.2) + Math.round(up * (i / 10)); r.rect(15 - i - 1, y - 2, 1, 5 - Math.floor(i / 4), C.shadow); r.rect(16 + i, y - 2, 1, 5 - Math.floor(i / 4), C.shadow); }
    blob(r, 16, 9, 4, 5, [C.dusk, C.shadow, C.ink]);
    r.pset(14, 4, C.dusk); r.pset(18, 4, C.dusk);
    r.em = 1; r.pset(14, 8, C.red4); r.pset(17, 8, C.red4); r.em = 0;
    r.pset(15, 11, C.white); r.pset(17, 11, C.white);
  }),
  crow: (f = 0) => sprite(22, 18, 11, 16, r => {
    blob(r, 11, 9, 6, 4, [C.dusk, C.shadow, C.ink]);
    blob(r, 5, 6, 3, 3, [C.dusk, C.shadow, C.ink]);
    r.pset(1, 6, C.gold2); r.pset(2, 6, C.gold2); r.pset(4, 5, C.white);
    for (let i = 0; i < 5; i++) r.pset(16 + i, 8 + Math.floor(i / 2), C.shadow);
    r.pset(9, 13, C.gold1); r.pset(9, 14, C.gold1); r.pset(12, 13, C.gold1); r.pset(12, 14, C.gold1);
  }),
  dog: (f = 0) => sprite(32, 24, 16, 22, r => {
    const fur = [C.wood5, C.wood4, C.wood3];
    blob(r, 17, 12, 8, 5, fur);
    for (const [x, o] of [[11, 0], [14, 1], [20, 0], [23, 1]]) r.rect(x, 15, 2, 6 - (f + o) % 2, C.wood3);
    blob(r, 7, 9, 5, 4, fur); r.rect(2, 10, 3, 3, C.wood4); r.pset(1, 10, C.ink);
    r.rect(8, 5, 2, 4, C.wood2); r.pset(5, 8, C.ink); r.pset(3, 13, C.pink2);
    for (let i = 0; i < 5; i++) r.pset(25 + i, 9 - i + (f % 2), C.wood4);
  }),
  crab: (f = 0) => sprite(30, 20, 15, 18, r => {
    blob(r, 15, 11, 9, 5, [C.red4, C.red3, C.red2]);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) r.line(15 + s * 6, 13, 15 + s * (11 + k), 17, C.red2); r.ellipse(15 + s * 11, 6 - (f % 2), 3, 2.5, C.red4); r.pset(15 + s * 12, 5 - (f % 2), C.red1); }
    r.rect(12, 4, 1, 3, C.red2); r.rect(18, 4, 1, 3, C.red2); r.pset(12, 3, C.ink); r.pset(18, 3, C.ink);
  }),
  scarab: (f = 0) => sprite(26, 18, 13, 16, r => {
    blob(r, 13, 9, 8, 6, [C.teal4, C.teal3, C.teal1]);
    r.line(13, 4, 13, 15, C.teal1); r.em = 1; r.pset(10, 7, C.gold3); r.pset(16, 7, C.gold3); r.em = 0;
    for (let k = 0; k < 3; k++) { r.line(6, 8 + k * 2, 2, 10 + k * 3 + (f % 2), C.ink); r.line(20, 8 + k * 2, 24, 10 + k * 3 - (f % 2), C.ink); }
    r.rect(11, 1, 5, 3, C.teal2);
  }),
  wisp: (f = 0) => sprite(20, 30, 10, 28, r => {
    r.em = 1;
    blob(r, 10, 10 - (f % 2), 6, 6, [C.white, C.blue6, C.blue5]);
    for (let j = 0; j < 12; j++) if ((j + f) % 2 === 0) r.pset(10 + Math.round(Math.sin(j * 0.7 + f) * 2), 16 + j, j < 6 ? C.blue5 : C.blue4);
    r.pset(8, 9, C.blue3); r.pset(12, 9, C.blue3);
    r.em = 0;
  }),
  gloam_hound: (f = 0) => sprite(44, 30, 22, 27, r => {
    const sh = [C.purp1, C.purp0, C.void];
    blob(r, 23, 15, 12, 6, sh, (x, y) => (y > 18 && (x + y + f) % 3 === 0));
    for (const [x, o] of [[14, 0], [18, 1], [27, 0], [31, 1]]) for (let j = 0; j < 8 - (f + o) % 2; j++) if ((x + j) % 4) r.rect(x, 18 + j, 3, 1, C.purp0);
    blob(r, 10, 12, 6, 5, sh); r.rect(3, 13, 6, 3, C.purp0);
    r.pset(7, 5, C.purp1); r.pset(8, 6, C.purp1); r.pset(13, 5, C.purp1); r.pset(13, 6, C.purp1);
    r.em = 1; r.pset(7, 10, C.purp4); r.pset(8, 10, C.white); r.pset(11, 10, C.purp4); r.em = 0;
    for (let i = 0; i < 12; i++) if ((i + f) % 2) r.pset(16 + i * 1.5, 8 - (i % 3), C.purp2);   // smoky mane
  }),
  boar: (f = 0) => sprite(40, 28, 20, 25, r => {
    const fur = [C.wood3, C.wood2, C.wood1];
    blob(r, 21, 14, 11, 7, fur);
    for (const [x, o] of [[13, 0], [17, 1], [25, 0], [29, 1]]) r.rect(x, 19, 3, 5 - (f + o) % 2, C.wood1);
    blob(r, 9, 14, 6, 5, fur); r.rect(2, 14, 4, 4, C.pink1); r.pset(3, 15, C.ink);
    r.pset(5, 18, C.cream); r.pset(5, 17, C.cream); r.pset(4, 16, C.white); r.pset(9, 11, C.ink);
    for (let i = 0; i < 9; i++) r.pset(14 + i * 2, 7 + (i % 2), C.wood0);
  }),
  dragonling: (f = 0) => sprite(48, 44, 24, 41, r => {
    const sc = [C.red4, C.red3, C.red1];
    const up = f % 2 ? -3 : 2;
    for (let i = 0; i < 12; i++) { r.rect(17 - i, 12 + up * i / 11 + i * 0.4, 1, 8 - i * 0.5, C.red2); r.rect(31 + i, 12 + up * i / 11 + i * 0.4, 1, 8 - i * 0.5, C.red2); }
    blob(r, 24, 26, 9, 8, sc); blob(r, 24, 14, 6, 5, sc);
    r.rect(21, 18, 6, 12, C.sand3); r.rect(18, 33, 4, 7, C.red2); r.rect(27, 33, 4, 7, C.red2);
    r.pset(21, 13, C.gold3); r.pset(26, 13, C.gold3); r.pset(20, 9, C.cream); r.pset(28, 9, C.cream); r.pset(19, 8, C.cream); r.pset(29, 8, C.cream);
    for (let i = 0; i < 10; i++) r.pset(33 + i, 33 + Math.round(Math.sin(i / 2 + f) * 2), C.red3);
  }),
};

export const CREATURE_KINDS = Object.keys(CREATURES);
