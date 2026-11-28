// Goldmeadow Vale - Tumbleweed Windmill Farm. A creaky stone windmill with turning sails, a farmhouse
// with lit windows, a big red barn, rippling wheat fields guarded by scarecrows (who only move when
// you're not looking), cabbage and pumpkin rows, haystacks, a well, wandering chickens, and three
// tracks: north-west to the bog, north to the Hum Stones, east down the road to the Crossroads.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { house, houseWall, well, cart, fence, bush } from '../exterior.js';
import { signpost } from '../village.js';
import { barrel, crate, sack } from '../props.js';
import { polyDist, pathDirt, tallGrass, rock } from '../forest.js';
import { meadowGround, wheatPlot, cropRows, haystack, hayBale, scarecrow, windmill, barn } from '../fields.js';

const OX = 480, OY = 100;
const WM = [1.5, 7.7];
const HOUSE = { x: 5.2, y: 0, w: 5, d: 4 };
const BARN = { x: 15, y: 0, w: 4, d: 4.6 };
const WHEAT = [[3, 12, 4, 5], [8.2, 16, 3.6, 5], [-4.6, 0.6, 4.4, 5.4], [11, -7, 5, 4.4], [-9, 12.6, 4, 5]];
const CROPS = [12, 13, 16, 16];
const ROADS = [
  polyDist([[9.5, 9.5], [15, 7.4], [20, 6.8], [28, 5.6]]),            // east road to the Crossroads
  polyDist([[9.5, 9.5], [5.5, 6.0], [2.5, 2.4], [-1, -3], [-4, -9]]),  // north track to the Hum Stones
  polyDist([[9.5, 9.5], [5, 10.2], [0.5, 11], [-6, 11.8], [-13, 13]]), // north-west to the bog
];
const roadD = (x, y) => Math.min(...ROADS.map(f => f(x, y)));
const meadow = meadowGround(4);
const inRect = (x, y, [x0, y0, w, d], m = 0) => x > x0 - m && x < x0 + w + m && y > y0 - m && y < y0 + d + m;

function groundAt(wx, wy) {
  const rd = roadD(wx, wy) + (fbm(wx, wy, 6) - 0.5) * 0.3;
  if (rd < 0.62) return pathDirt(wx, wy);
  const yd = Math.hypot((wx - 11) / 3.2, (wy - 8.6) / 2.4);                                // packed-earth farmyard
  if (yd < 1 + (fbm(wx * 0.7, wy * 0.7, 3) - 0.5) * 0.4) return hash2(Math.floor(wx * 12), Math.floor(wy * 12), 2) < 0.08 ? C.gold2 : pathDirt(wx, wy);
  if (WHEAT.some(r => inRect(wx, wy, r, 0.25)) || inRect(wx, wy, [CROPS[0], CROPS[1], CROPS[2] - CROPS[0], CROPS[3] - CROPS[1]], 0.2)) {
    return hash2(Math.floor(wx * 10), Math.floor(wy * 10), 4) < 0.4 ? C.wood2 : C.wood3;    // tilled soil
  }
  return meadow(wx, wy);
}

export const FARM = {
  id: 'gm_farm',
  name: 'Tumbleweed Windmill Farm',
  origin: [OX, OY],
  ambient: [[0.44, 0.44, 0.6]],
  vignette: 0.6,
  size: [20, 20],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -14, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 70 && sy < 525;
  },
  focus: [10, 9],
  start: 'yard',
  arrive: 'path_bog',
  pois: {
    yard:         { x: 11.0, y: 9.2, label: 'the middle of the farmyard' },
    well:         { x: 9.2, y: 8.4, label: 'the old stone well' },
    windmill:     { x: 3.2, y: 9.6, label: 'the windmill door (the sails creak overhead)' },
    farmhouse:    { x: 7.4, y: 5.0, label: 'the farmhouse door' },
    barn:         { x: 17.0, y: 5.6, label: 'the big red barn doors' },
    hayloft:      { x: 17.8, y: 5.3, label: 'under the hayloft door (a ladder could reach it)' },
    wheat:        { x: 7.6, y: 14.0, label: 'the lane through the wheat field' },
    scarecrow:    { x: 7.6, y: 15.2, label: 'the scarecrow in the wheat (was it facing the other way before?)' },
    crops:        { x: 14.0, y: 12.2, label: 'the cabbage and pumpkin rows' },
    haystacks:    { x: 19.6, y: 9.0, label: 'the haystacks by the road' },
    cart:         { x: 11.6, y: 6.2, label: 'the hay cart' },
    chickens:     { x: 12.8, y: 10.0, label: 'the chickens pecking in the yard' },
    path_bog:     { x: -2.8, y: 11.4, label: 'the track north-west (to the bog and Old Nettle\'s Cottage)' },
    path_stones:  { x: 0.6, y: -0.8, label: 'the hill track north (to the Hum Stones)' },
    road_east:    { x: 21.6, y: 6.6, label: 'the road east (to Wayfarer\'s Crossroads)' },
  },
  exits: [
    "the track north-west back to the bog and Old Nettle's Cottage (wp_cottage)",
    'the hill track north up to the Hum Stones (gm_stones)',
    "the road east to Wayfarer's Crossroads (gm_crossroads)",
    'into the windmill, the farmhouse or the barn (still this location - narrate the inside)',
  ],
  fx: [
    { type: 'fireflies', area: [-4, 10, 12, 22], n: 18, col: 'fire4' },
    { type: 'fireflies', area: [8, -8, 18, 0], n: 8, col: 'grass6' },
    { type: 'smoke', at: [6.3, 0.9, 130], rate: 2, cols: ['stone4', 'stone3', 'stone5'] },
    { type: 'leaves', area: [-6, -6, 26, 22], rate: 0.8, cols: ['gold2', 'gold3', 'sand2', 'grass5'] },
    { type: 'birds', area: [-4, -8, 20, 4] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3e5, () => iso.box(-20, -20, -4, 60, 60, 4, { top: groundAt }, -3e5));

    // ---------------- buildings ----------------
    windmill(B, WM[0], WM[1], 1.3, 100);
    house(B, HOUSE.x, HOUSE.y, HOUSE.w, HOUSE.d, {
      h: 44, R: 28, ridge: 'x', wall: houseWall(['cream', 'sand3', 'sand2'], ['wood2', 'wood1']), roof: ['gold1', 'wood2', 'gold2', 'wood1'], chimney: [6.0, 0.6],
      windows: [{ face: 'left', u0: 5.8, u1: 6.8, z0: 16, z1: 28, lit: true, shutters: true, box: true }, { face: 'left', u0: 8.8, u1: 9.8, z0: 16, z1: 28, lit: true, shutters: true },
        { face: 'right', u0: 1.2, u1: 2.4, z0: 16, z1: 28, lit: false, shutters: true }],
      door: { face: 'left', u0: 7.4, u1: 8.2 },
    });
    B.light(7.8, 5.0, 24, 80, [1.0, 0.66, 0.32], 0.06);
    barn(B, BARN.x, BARN.y, BARN.w, BARN.d, 46);
    B.light(17, 5.6, 40, 70, [0.9, 0.6, 0.3], 0.1);                                  // lamp over the barn doors
    B.add(BARN.x + 2 + BARN.y + BARN.d + 0.01, () => {
      const [sx, sy] = iso.p(17, BARN.y + BARN.d + 0.05, 36);
      B.r.d = BARN.x + 2 + BARN.y + BARN.d + 0.01;
      B.r.rect(sx - 1, sy - 8, 3, 2, C.stone1);
      B.r.em = 1; B.r.rect(sx - 2, sy - 6, 5, 6, C.fire3); B.r.pset(sx, sy - 4, C.white); B.r.em = 0;
    });

    // ---------------- fields ----------------
    for (const [x, y, w, d] of WHEAT) wheatPlot(B, x, y, w, d, 12);
    cropRows(B, CROPS[0], CROPS[1], CROPS[2], 14.4, 'cabbage');
    cropRows(B, CROPS[0], 14.6, CROPS[2], CROPS[3], 'pumpkin');
    fence(B, 'x', CROPS[0] - 0.2, CROPS[2] + 0.2, CROPS[3] + 0.2, 12);
    fence(B, 'y', CROPS[1] + 1.2, CROPS[3] + 0.2, CROPS[2] + 0.2, 12);
    scarecrow(B, 7.6, 14.6, 1, 'red2');
    scarecrow(B, -2.4, 6.6, 2, 'blue3');
    scarecrow(B, 13.6, -2.2, 3, 'purp2');

    // ---------------- farmyard ----------------
    well(B, 9.0, 7.4);
    cart(B, 11.0, 4.9);
    haystack(B, 20.0, 9.6, 1.1); haystack(B, 21.8, 8.6, 0.9); haystack(B, -6.4, 4.4, 1.0);
    hayBale(B, 19.4, 2.4); hayBale(B, 19.4, 3.2); hayBale(B, 19.4, 2.8, 12);
    hayBale(B, 4.2, 9.8, 0, 0.7);
    barrel(B, 10.6, 4.4, 0, 0.9); crate(B, 4.6, 4.2); sack(B, 4.2, 5.0, 'sand2'); sack(B, 3.9, 9.2, 'cream');
    signpost(B, 8.4, 11.0, [{ dir: 'l', z: 34 }, { dir: 'r', z: 28 }]);
    fence(B, 'x', 14.0, 19.0, 8.3, 12);
    rock(B, 1.0, 13.8, 0.7, 3, false); rock(B, 22.6, 12.4, 0.8, 5, false);

    // chickens wandering the yard
    for (let i = 0; i < 5; i++) {
      const cx0 = 10.6 + hash2(i, 1, 9) * 3.2, cy0 = 8.6 + hash2(i, 2, 9) * 2.4, ph = hash2(i, 3, 9) * 10, white = i % 3 !== 2;
      B.anim(cx0 + cy0 + 0.2, (rr, t) => {
        const tt = t * 0.25 + ph;
        const x = cx0 + Math.sin(tt) * 0.6 + Math.sin(tt * 2.3) * 0.2, y = cy0 + Math.cos(tt * 0.8) * 0.4;
        const dir = Math.cos(tt) > 0 ? 1 : -1, peck = Math.sin(t * 5 + ph * 3) > 0.7 ? 2 : 0;
        rr.d = x + y + 0.1;
        const [sx, sy] = iso.p(x, y, 0);
        const body = white ? C.cream : C.wood4, sh = white ? C.stone5 : C.wood3;
        rr.ellipse(sx, sy - 5, 4, 3, (a, b, dx, dy) => (dy > 0.3 ? sh : body));
        rr.rect(sx - dir * 4, sy - 8, 1, 3, sh);                                            // tail
        rr.rect(sx + dir * 3, sy - 9 + peck, 2, 3, body); rr.pset(sx + dir * 5, sy - 8 + peck, C.fire2);   // head + beak
        rr.pset(sx + dir * 3 + (dir > 0 ? 1 : 0), sy - 10 + peck, C.red3);                  // comb
        rr.pset(sx - 1, sy - 1, C.fire1); rr.pset(sx + 1, sy - 1, C.fire1);
      });
    }

    // ---------------- edges: hedges, oaks, brush ----------------
    const spots = [[-8, 0], [-11, 6], [-4, -6], [4, -9], [9, -10], [17, -8], [22, -4], [25, 1], [26, 9], [23, 15], [-12, 17], [-6, 19], [16, 20], [20, 19]];
    spots.forEach(([x, y], i) => {
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < -80 || sx > 1040 || sy < -40 || sy > 620) return;
      const front = x + y > 30;
      bush(B, x, y, front ? 1.2 : 1.5, ['grass1', 'grass2', 'grass3', 'grass4']);
    });
    for (let i = 0; i < 26; i++) {
      const x = -10 + hash2(i, 1, 31) * 34, y = -8 + hash2(i, 2, 31) * 30;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 20 || sx > 940 || sy < 40 || sy > 530) continue;
      if (roadD(x, y) < 1 || WHEAT.some(r => inRect(x, y, r, 0.6)) || Math.hypot(x - 11, y - 8.6) < 3.6 || inRect(x, y, [CROPS[0], CROPS[1], 4, 3], 0.6)) continue;
      if (inRect(x, y, [HOUSE.x, HOUSE.y, HOUSE.w, HOUSE.d], 0.8) || inRect(x, y, [BARN.x, BARN.y, BARN.w, BARN.d], 0.8) || Math.hypot(x - WM[0], y - WM[1]) < 2.2) continue;
      if (i % 2) tallGrass(B, x, y, 3, i, ['gold2', 'sand2', 'grass4', 'gold3']); else bush(B, x, y, 0.7 + hash2(i, 3, 31) * 0.4);
    }
  },
};
