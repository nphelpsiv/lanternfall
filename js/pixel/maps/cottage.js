// Whisperpine Wilds - Old Nettle's Cottage. A crooked witch's hut standing on two great scaly chicken
// legs in a misty bog: a creaky porch and stairs, a bubbling green cauldron, a herb drying rack, a
// crooked pole with a green lantern, a little island of giant pumpkins, rickety boardwalks, reeds, lily
// pads, bare twisted trees, and will-o'-wisps drifting over the dark water.

import { C } from '../palette.js';
import { fbm, hash2, S } from '../raster.js';
import { pine, bush, gableRoof } from '../exterior.js';
import { MAT, platform, railing, post, barrel, crate, frac, darken } from '../props.js';
import {
  forestFloor, waterArea, lilyPads, fern, tallGrass, reeds, rock, stump, boardwalk, cauldron, dryingRack, pumpkin,
  hangingLantern, bareTree, mushroomRing,
} from '../forest.js';
import { mushrooms } from '../underground.js';

const OX = 480, OY = 110;
const HUT = { x0: 6.6, y0: 4.0, x1: 10.4, y1: 7.4, z: 42, h: 38 };
const PORCH = { y1: 8.8 };
const ST = { x0: 8.0, x1: 9.0, y0: 8.8, y1: 12.0, n: 5 };
const WALKS = [[3.6, 10.2, 4.6, 13.6], [1.0, 15.6, 2.0, 23], [13.0, 5.6, 22, 6.6], [-6, 3.0, 2.2, 4.0]];
const ISLES = [[8.6, 8.0, 6.0, 5.0], [2.6, 14.6, 2.0, 1.8], [14.8, 14.2, 1.3, 1.1], [16.0, 2.6, 1.5, 1.3], [4.0, 1.6, 1.6, 1.2]];
const onWalk = (x, y) => WALKS.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
function isLand(x, y) {
  if (x + y < 2.5 + (fbm(x * 0.4, y * 0.4, 2) - 0.5) * 3) return true;                      // the forest edge at the back
  const w = (fbm(x * 0.7, y * 0.7, 5) - 0.5) * 0.5;
  for (const [cx, cy, rx, ry] of ISLES) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1 + w) return true;
  return fbm(x * 0.9, y * 0.9, 8) > 0.79;                                                  // tussocks
}
const isWater = (x, y) => !isLand(x, y);
const floor = forestFloor(0.55, 13);
function groundAt(wx, wy) {
  if (isWater(wx, wy)) return null;
  const n = fbm(wx * 1.2, wy * 1.2, 17);
  if (!isLand(wx + 0.25, wy) || !isLand(wx, wy + 0.25) || !isLand(wx - 0.25, wy) || !isLand(wx, wy - 0.25)) return n > 0.5 ? C.wood1 : C.wood0;   // mud at the water's edge
  if (n < 0.38) return hash2(Math.floor(wx * 14), Math.floor(wy * 14), 3) < 0.15 ? C.moss : C.wood1;   // muddy patches
  return floor(wx, wy);
}
const stairZ = y => Math.round(HUT.z * (ST.n - Math.floor((y - ST.y0) / ((ST.y1 - ST.y0) / ST.n))) / (ST.n + 1));

/** A great scaly chicken leg holding up the hut (toes tap now and then). */
function chickenLeg(B, x, y, side, seed) {
  const { iso, r } = B;
  const key = x + y - 2;
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  B.add(key, () => {
    r.d = key;
    const [hx, hy] = iso.p(x, y, HUT.z), [kx, ky] = iso.p(x + 0.35 * side, y + 0.35, 15), [ax, ay] = iso.p(x, y, 3);
    // feathery thigh
    for (let t = 0; t <= 1; t += 0.04) {
      const px = hx + (kx - hx) * t, py = hy + (ky - hy) * t, w = 9 - t * 4;
      for (let i = -w; i <= w; i++) r.pset(px + i, py, hash2(Math.round(i), Math.round(py), seed) < 0.2 ? C.wood3 : i < -w * 0.3 ? C.wood2 : C.wood1);
    }
    // scaly shin
    for (let t = 0; t <= 1; t += 0.03) {
      const px = kx + (ax - kx) * t, py = ky + (ay - ky) * t;
      for (let i = -3; i <= 3; i++) r.pset(px + i, py, frac(py / 3) < 0.3 ? C.fire1 : i < -1 ? C.gold3 : i > 1 ? C.rust : C.gold2);
    }
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key;
    const [ax, ay] = iso.p(x, y, 3);
    const lift = (t + seed * 2.7) % 9 < 0.6 ? 2 : 0;
    for (const [dx, dy] of [[-9, 4], [0, 6], [9, 4], [3, -3]]) {
      const ex = ax + dx, ey = ay + dy - (dx === 9 ? lift : 0);
      rr.line(ax, ay, ex, ey, C.fire1); rr.line(ax, ay - 1, ex, ey - 1, C.gold2);
      rr.pset(ex + Math.sign(dx || 1), ey + 1, C.stone5);                                // claw
    }
  });
}

function witchHut(B, iso) {
  const { r } = B;
  const { x0, y0, x1, y1, z, h } = HUT;
  B.block(x0, y0, x1 - x0, y1 - y0);
  const planks = dim => (u, zz) => {
    const f = frac(u * 3.4), id = Math.floor(u * 3.4);
    if (f < 0.12) return C.wood0;
    if (hash2(id, Math.floor((zz - z) / 9), 3) < 0.07) return darken(C.purp2, dim);       // a patch nailed over a hole
    if (zz - z < 3) return C.wood0;
    const c = hash2(id, 1, 5) < 0.4 ? C.wood1 : hash2(id, 2, 5) < 0.6 ? C.wood2 : C.wood3;
    return dim === 1 ? c : darken(c, dim);
  };
  const key = (x0 + x1) / 2 + (y0 + y1) / 2;
  B.add(key, () => iso.box(x0, y0, z, x1 - x0, y1 - y0, h, { left: planks(1), right: planks(0.78) }, key));
  // windows (warm green-gold), the door and a round window
  B.add(key + 0.002, () => {
    r.d = key;
    const quadL = (u0, u1, z0, z1, c) => iso.wallQuad('y', y1 + 0.01, u0, u1, z0, z1, c);
    const quadR = (u0, u1, z0, z1, c) => iso.wallQuad('x', x1 + 0.01, u0, u1, z0, z1, c);
    quadL(7.0, 8.0, z + 13, z + 27, C.wood0);
    r.em = 1; quadL(7.1, 7.9, z + 14, z + 26, (sx, sy) => ((sx + sy) & 1 ? C.grass5 : C.gold3)); r.em = 0;
    quadL(7.46, 7.54, z + 14, z + 26, C.wood0); quadL(7.1, 7.9, z + 19.5, z + 20.5, C.wood0);
    quadL(8.6, 9.7, z, z + 31, C.wood0);
    quadL(8.7, 9.6, z, z + 29, (sx, sy) => ((sx >> 1) % 3 === 0 ? C.wood1 : C.purp2));
    quadL(8.7, 9.6, z + 8, z + 9.5, C.stone2); quadL(8.7, 9.6, z + 21, z + 22.5, C.stone2);
    const [kx, ky] = iso.p(9.45, y1 + 0.02, z + 14); r.pset(kx, ky, C.gold3); r.pset(kx, ky + 1, C.gold1);
    r.em = 1; quadR(5.0, 6.2, z + 15, z + 27, (sx, sy) => ((sx + sy) & 1 ? C.grass5 : C.gold3)); r.em = 0;
    quadR(5.56, 5.64, z + 15, z + 27, C.wood0);
  });
  B.light(8.0, y1 + 1.0, z + 18, 80, [0.6, 1.0, 0.45], 0.1);
  B.light(x1 + 1.0, 5.6, z + 18, 70, [0.6, 1.0, 0.45], 0.1);
  // crooked mossy roof + a leaning chimney puffing green smoke
  gableRoof(B, x0 - 0.1, y0 - 0.1, x1 - x0 + 0.2, y1 - y0 + 0.2, z + h, 30, 'y', ['grass2', 'grass1', 'moss', 'grass0'], key + 1, 0.4);
  const ck = key + 1.5;
  B.add(ck, () => {
    for (let k = 0; k < 6; k++) {
      const cx = 7.2 + Math.sin(k * 0.9) * 0.12, cy = 4.6 - k * 0.05;
      iso.box(cx, cy, z + h + 4 + k * 8, 0.55, 0.55, 8, { top: C.stone0, left: (u, zz) => (frac(zz / 4) < 0.25 ? C.stone1 : C.stone3), right: (u, zz) => (frac(zz / 4) < 0.25 ? C.stone0 : C.stone2) }, ck);
    }
  });
  chickenLeg(B, 9.7, 4.6, 1, 1);
  chickenLeg(B, 9.9, 6.6, 1, 2);
  for (const [px, py] of [[6.8, 4.2], [6.8, 7.1]]) post(B, px, py, HUT.z, 0.16);   // plain stilts on the far side
  // porch + stairs
  const deck = (wx, wy) => (frac(wx * 3) < 0.12 ? C.wood0 : hash2(Math.floor(wx * 3), 2, 6) < 0.15 ? null : hash2(Math.floor(wx * 3), 1, 6) < 0.5 ? C.wood2 : C.wood3);
  platform(B, x0, y1, x1, PORCH.y1, z, deck, MAT.balconyFront, 4);
  for (const px of [x0 + 0.05, x1 - 0.2]) post(B, px, PORCH.y1 - 0.2, z - 4, 0.16);
  railing(B, 'x', x0, ST.x0, PORCH.y1, z); railing(B, 'x', ST.x1, x1, PORCH.y1, z);
  const stepD = (ST.y1 - ST.y0) / ST.n;
  for (let k = 0; k < ST.n; k++) {
    const y = ST.y0 + k * stepD, sh = stairZ(y + 0.01), sk = ST.x0 + 0.5 + y + stepD / 2;
    B.add(sk, () => iso.box(ST.x0, y, sh - 3, ST.x1 - ST.x0, stepD, 3, { top: (wx, wy) => (wy - y < 0.08 ? C.wood4 : C.wood2), left: C.wood1, right: C.wood0 }, sk, { edge: C.wood4, topKey: sk - 1 }));
  }
  B.add(ST.x0 + ST.y1 + 0.3, () => {                                                     // stair stringers
    const [a, b] = iso.p(ST.x0, ST.y0, HUT.z - 4), [c, d] = iso.p(ST.x0, ST.y1, 0);
    r.d = ST.x0 + ST.y1 + 0.3; r.line(a, b, c, d, C.wood1); r.line(a, b + 1, c, d + 1, C.wood2);
  });
  barrel(B, 10.0, 7.9, z, 0.7); crate(B, 6.75, 7.5, z, 0.55);
  B.add(7.3 + 8.4 + 0.5, () => {                                                        // jars on the porch rail
    r.d = 16.2;
    for (let i = 0; i < 4; i++) { const [sx, sy] = iso.p(6.9 + i * 0.25, 8.75, z + 15); r.rect(sx - 1, sy - 4, 3, 4, [C.grass4, C.purp3, C.teal3, C.red3][i]); r.pset(sx, sy - 5, C.wood2); r.em = 1; r.pset(sx, sy - 3, C.white); r.em = 0; }
  });
}

export const COTTAGE = {
  id: 'wp_cottage',
  name: "Old Nettle's Cottage",
  origin: [OX, OY],
  ambient: [[0.38, 0.44, 0.5]],
  vignette: 0.75,
  size: [16, 16],
  time: 'night',
  weather: 'mist',
  exterior: [0],
  zoneAt: () => 0,
  heightAt(x, y) {
    if (x >= HUT.x0 && x < HUT.x1 && y >= HUT.y1 && y < PORCH.y1) return HUT.z;
    if (x >= ST.x0 && x < ST.x1 && y >= ST.y0 && y < ST.y1) return stairZ(y);
    return onWalk(x, y) && isWater(x, y) ? 1 : 0;
  },
  nav: { x0: -12, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 60 || sy > 525) return false;
    return onWalk(x, y) || !isWater(x, y);
  },
  focus: [8.6, 8.4],
  start: 'yard',
  arrive: 'path_glade',
  pois: {
    yard:        { x: 10.4, y: 10.0, label: 'the muddy yard in front of the hut' },
    cauldron:    { x: 11.6, y: 12.0, label: 'beside the bubbling green cauldron' },
    stairs:      { x: 8.5, y: 11.8, label: 'the foot of the creaky porch stairs' },
    porch:       { x: 9.8, y: 8.1, label: 'up on the creaky porch' },
    door:        { x: 9.15, y: 7.8, label: "Old Nettle's crooked front door (on the porch)" },
    legs:        { x: 6.4, y: 9.2, label: "beside the hut's great scaly chicken legs" },
    drying_rack: { x: 4.4, y: 8.0, label: 'the herb drying rack' },
    lantern:     { x: 5.8, y: 11.4, label: 'the crooked pole with the green lantern' },
    pumpkins:    { x: 3.6, y: 13.8, label: 'the giant pumpkin patch on the little island' },
    boardwalk:   { x: 4.1, y: 12.2, label: 'the rickety boardwalk over the bog' },
    bog_edge:    { x: 13.2, y: 11.4, label: 'the edge of the murky bog (things glimmer under the water)' },
    path_glade:  { x: 17.0, y: 6.1, label: 'the boardwalk east (back to Mossheart Glade)' },
    path_south:  { x: 1.5, y: 20.0, label: 'the boardwalk south, out of the bog' },
  },
  exits: [
    'the boardwalk east back to Mossheart Glade (wp_glade)',
    'the boardwalk south out of the bog toward Goldmeadow Vale (gm_farm)',
    "up the stairs and in through the door of Old Nettle's hut (still this location - narrate the inside)",
  ],
  fx: [
    { type: 'motes', area: [-2, 8, 20, 22], rate: 2.5, cols: ['ghost3', 'teal4', 'ghost2'] },     // will-o'-wisps
    { type: 'fireflies', area: [0, 2, 18, 18], n: 16, col: 'grass6' },
    { type: 'smoke', at: [7.45, 4.6, HUT.z + HUT.h + 52], rate: 3, cols: ['grass4', 'grass3', 'teal3', 'stone3'] },
    { type: 'bubbles', at: [12.2, 10.8, 18], rate: 4 },
    { type: 'leaves', area: [-4, -4, 20, 20], rate: 0.6, cols: ['wood3', 'gold1', 'rust'] },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, isWater, -14, -14, 34, 34, { flow: [0.04, 0.02], cols: { deep: 'blue0', mid: 'teal1', hi: 'teal2', glint: 'grass5', shore: 'wood0' } });
    B.add(-3e5, () => iso.box(-16, -16, -4, 50, 50, 4, { top: groundAt }, -3e5));

    // the dark wood at the back
    for (const [x, y, h, s] of [[-3, 1, 96, 1], [0, -2.5, 104, 2], [3.5, -4.5, 92, 3], [8, -6, 110, 4], [12.5, -5.5, 96, 5], [17, -5, 88, 6], [20, -2, 84, 7], [-6, 4.5, 88, 8], [-8, 0, 100, 9], [-2.5, -6, 90, 10]])
      pine(B, x, y, h, s);
    for (const [x, y, h, s] of [[4.2, 1.6, 64, 3], [16.4, 2.4, 70, 5], [15.0, 14.0, 56, 7], [-1.5, 9.5, 60, 9], [13.6, 1.0, 50, 11], [-3.4, 14.6, 66, 13]]) bareTree(B, x, y, h, s);

    witchHut(B, iso);
    cauldron(B, 12.2, 10.8);
    dryingRack(B, 3.6, 7.2, 1.8);
    post(B, 5.2, 10.6, 52, 0.16);
    B.add(5.2 + 10.6 + 0.2, () => iso.box(5.2, 10.6, 50, 0.6, 0.1, 2, { top: C.wood3, left: C.wood2, right: C.wood1 }, 16));
    hangingLantern(B, 5.7, 10.65, 36, 50, [0.45, 1.1, 0.45], 'grass5');
    for (const [x, y, s] of [[2.0, 14.0, 1.2], [3.2, 15.2, 1.0], [1.7, 15.5, 0.7], [3.4, 13.6, 0.8]]) pumpkin(B, x, y, s);
    mushroomRing(B, 10.4, 4.4, 0.6, 7, 9);
    mushrooms(B, 5.0, 4.8, 5, 4, ['purp4', 'teal4'], [0.5, 0.6, 0.9]);
    stump(B, 12.6, 6.8, 0.4, 8); rock(B, 4.6, 5.8, 0.7, 4);
    for (const [x, y] of [[11.4, 3.8], [4.6, 9.8], [13.2, 8.8]]) tallGrass(B, x, y, 3, Math.round(x * 13 + y), ['moss', 'grass2', 'grass3', 'wood3']);
    fern(B, 3.2, 4.6, 1); fern(B, 12.8, 3.2, 0.9);

    // boardwalks over the water
    for (const [a, b, c, d] of WALKS) boardwalk(B, a, b, c, d, 1.5);

    // the bog: reeds and lily pads
    for (const [x, y, n, s] of [[1.6, 10.2, 9, 1], [14.6, 8.4, 8, 2], [6.6, 14.0, 10, 3], [11.2, 15.4, 8, 4], [-1, 13, 9, 5], [17.4, 9.6, 7, 6], [0.2, 6.8, 6, 7]]) reeds(B, x, y, n, s);
    for (const [x, y, n, s] of [[6.2, 13.4, 5, 1], [10.4, 14.6, 6, 2], [15.8, 10.8, 5, 3], [-0.8, 11.4, 4, 4], [8.6, 17.4, 6, 5]]) lilyPads(B, x, y, n, 0.9, s);
    // a frog on a lily pad (blinks, croaks)
    B.anim(-2.9e5, (rr, t) => {
      const [sx, sy] = iso.p(6.2, 13.4, 0);
      rr.d = -2.9e5;
      const croak = (t % 5) < 0.4;
      rr.ellipse(sx, sy - 3, 4, 3, C.grass4); rr.pset(sx - 2, sy - 6, C.grass5); rr.pset(sx + 2, sy - 6, C.grass5);
      if ((t % 3.7) > 0.15) { rr.pset(sx - 2, sy - 6, C.ink); rr.pset(sx + 2, sy - 6, C.ink); }
      if (croak) rr.ellipse(sx, sy - 1, 3, 2, C.sand3);
      rr.pset(sx - 4, sy - 1, C.grass3); rr.pset(sx + 4, sy - 1, C.grass3);
    });
    B.light(8.6, 9.4, 60, 220, [0.3, 0.42, 0.4], 0);                                      // soft fill over the yard
  },
};
