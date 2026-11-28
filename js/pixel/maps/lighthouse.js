// Saltmere Port - Gull's Rest Lighthouse. A windswept headland high above the sea: the striped
// lighthouse (its great lamp gone dark) on the point, the keeper's cottage and oil shed, a crooked
// fence along the cliff edge, steps cut down the cliff face to a little jetty with a rowboat, and
// sea stacks crowned with gulls out in the surf.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { house, houseWall, fence, pine, bush } from '../exterior.js';
import { signpost } from '../village.js';
import { barrel, crate, darken } from '../props.js';
import { waterArea, polyDist, pathDirt, rock, tallGrass } from '../forest.js';
import { meadowGround } from '../fields.js';
import { SEA, pier, boat, gull, cliff, lighthouse, ropeCoil } from '../coast.js';

const OX = 480, OY = 100;
const ZS = -56;                                         // sea level, far below the clifftop
// the cliff edge in screen-ish coordinates (u = x - y, v = x + y), left to right
const EDGE_UV = [[-23, 14], [-17, 15], [-12, 17], [-7, 20.5], [-3, 23], [1, 22.5], [4, 19.5], [6, 17], [10, 14], [14, 10], [19, 7], [25, 5.5]];
const edgeV = u => {
  for (let i = 0; i + 1 < EDGE_UV.length; i++) {
    const [u0, v0] = EDGE_UV[i], [u1, v1] = EDGE_UV[i + 1];
    if (u >= u0 && u <= u1) return v0 + (v1 - v0) * (u - u0) / (u1 - u0);
  }
  return 10;
};
const isLand = (x, y) => x + y < edgeV(x - y) + (fbm(x * 0.9, y * 0.9, 8) - 0.5) * 0.0;
const EDGE = EDGE_UV.map(([u, v]) => [(u + v) / 2, (v - u) / 2]);
const LH = [7.5, 10.5];
const STAIR = { x: 12.05, y0: -1.6, n: 20, dy: 0.36 };
const PATH = polyDist([[-8, 2], [-2, 5], [2, 7.6], [5.6, 9.6], [LH[0] + 1.2, LH[1] + 1.4]]);
const PATH2 = polyDist([[3.6, 8.4], [8, 4.6], [11.4, -1.6]]);
const turf = meadowGround(13, ['pink2', 'white', 'pink2', 'gold3']);

function groundAt(wx, wy) {
  if (!isLand(wx, wy)) return null;
  const pd = Math.min(PATH(wx, wy), PATH2(wx, wy)) + (fbm(wx, wy, 6) - 0.5) * 0.3;
  if (pd < 0.45) return pathDirt(wx, wy);
  const n = fbm(wx * 1.4, wy * 1.4, 9);
  if (n > 0.72 && hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.6) return hash2(Math.floor(wx * 9), Math.floor(wy * 9), 3) < 0.5 ? C.stone3 : C.stone2;   // bare rock
  return turf(wx, wy);
}

/** A sea stack: a pillar of layered rock standing in the surf. */
function seaStack(B, x, y, w, d, top, seed) {
  const { iso } = B;
  const key = x + w / 2 + y + d / 2;
  const rockF = (u, z) => {
    const band = Math.floor((z + vnoise2(u, seed) * 8) / 6), n = hash2(Math.floor(u * 9), band, seed);
    if (z < ZS + 5) return C.teal1;
    let c = band & 1 ? C.stone3 : C.stone2; if (n < 0.15) c = C.stone1; if (n > 0.9) c = C.ghost1;
    return c;
  };
  const topF = (wx, wy) => (hash2(Math.floor(wx * 8), Math.floor(wy * 8), seed) < 0.35 ? C.grass2 : hash2(Math.floor(wx * 8), Math.floor(wy * 8), seed + 1) < 0.2 ? C.white : C.stone4);
  B.add(key, () => {
    iso.box(x - 0.15, y - 0.15, ZS, w + 0.3, d + 0.3, 10, { top: topF, left: rockF, right: (u, z) => darken(rockF(u, z), 0.72) }, key);
    iso.box(x, y, ZS, w, d, top - ZS - 12, { top: topF, left: rockF, right: (u, z) => darken(rockF(u, z), 0.72) }, key, { edge: C.stone4 });
    iso.box(x + w * 0.2, y + d * 0.15, top - 12, w * 0.6, d * 0.65, 12, { top: topF, left: rockF, right: (u, z) => darken(rockF(u, z), 0.72) }, key, { edge: C.stone4 });
  });
  B.anim(key + 0.01, (rr, t) => {                                                    // surf breaking round the foot
    rr.d = key + 0.01;
    const n = Math.floor((w + d) * 30);
    for (let i = 0; i < n; i++) {
      const f = i / n, onX = f < w / (w + d);
      const px = onX ? x + f * (w + d) : x + w, py = onX ? y + d : y + (f * (w + d) - w);
      const lift = Math.max(0, Math.sin(t * 2.2 + i * 0.35 + seed)) * 4;
      const [sx, sy] = iso.p(px + 0.05, py + 0.05, ZS + lift * 0.6);
      rr.pset(sx, sy, lift > 2.5 ? C.white : C.ghost2); if (lift > 1.5) rr.pset(sx, sy - 1, C.ghost3);
    }
  });
}
const vnoise2 = (u, s) => fbm(u * 1.5, s, s + 3);

export const LIGHTHOUSE = {
  id: 'sm_lighthouse',
  name: "Gull's Rest Lighthouse",
  origin: [OX, OY],
  ambient: [[0.42, 0.46, 0.66]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => {
    if (x > STAIR.x - 0.05 && x < STAIR.x + 0.95 && y > STAIR.y0 && y < STAIR.y0 + STAIR.n * STAIR.dy) return -Math.floor((y - STAIR.y0) / STAIR.dy) * (-ZS - 4) / STAIR.n;
    if (x > 12.9 && x < 17 && y > 5.4 && y < 6.6) return ZS + 4;
    return 0;
  },
  nav: { x0: -14, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 110 || sy > 525) return false;
    if (x > STAIR.x - 0.05 && x < STAIR.x + 0.95 && y > STAIR.y0 - 0.2 && y < STAIR.y0 + STAIR.n * STAIR.dy + 0.2) return true;
    if (x > 12.9 && x < 17 && y > 5.4 && y < 6.6) return true;
    return isLand(x, y) && x + y < edgeV(x - y) - 0.6;
  },
  focus: LH,
  start: 'lighthouse_door',
  arrive: 'path_docks',
  pois: {
    lighthouse_door: { x: 8.9, y: 11.9, label: 'the lighthouse door' },
    cliff_edge:      { x: 3.4, y: 12.0, label: 'the very edge of the cliff (the sea crashes far below)' },
    cottage:         { x: 2.6, y: 7.2, label: "the keeper's cottage door" },
    oil_shed:        { x: 0.0, y: 9.6, label: 'the lamp-oil shed (its door is hanging open)' },
    bench:           { x: 5.6, y: 6.8, label: 'the weathered bench looking out to sea' },
    stairs_top:      { x: 11.4, y: -1.8, label: 'the top of the steps cut down the cliff' },
    jetty:           { x: 14.6, y: 6.0, label: 'the little jetty at the foot of the cliff' },
    rowboat:         { x: 16.4, y: 6.0, label: 'the rowboat at the jetty (it could reach the sea caves)' },
    sea_stacks:      { x: 5.0, y: 12.0, label: 'a view of the sea stacks and their gulls' },
    path_docks:      { x: -4.6, y: 3.6, label: 'the path back east to Barnacle Docks' },
  },
  exits: [
    'the cliff path back to Barnacle Docks (sm_docks)',
    "down the cliff steps and out by rowboat to the Smuggler's Grotto (sm_grotto)",
    'into the lighthouse and up the spiral stair to the dark lamp room (still this location - narrate the inside)',
  ],
  fx: [
    { type: 'birds', area: [-2, -6, 24, 16] },
    { type: 'motes', area: [10, 14, 24, 26], rate: 2, cols: ['ghost3', 'ghost2', 'white'] },
    { type: 'leaves', area: [-6, -4, 16, 18], rate: 0.6, cols: ['grass4', 'pink2', 'white'] },
    { type: 'smoke', at: [3.8, 6.0, 108], rate: 1.2, cols: ['stone4', 'stone3'] },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, (x, y) => !isLand(x, y), -10, -12, 34, 34, { z: ZS, flow: [0.06, 0.1], cols: SEA });
    B.add(-3e5, () => iso.box(-20, -20, -4, 60, 60, 4, { top: groundAt }, -3e5));
    cliff(B, EDGE.slice().reverse(), 0, ZS, -2.5e5, 5);
    B.light(12, 16, 160, 380, [0.3, 0.36, 0.62], 0);                               // moonlight on the sea

    // ---------------- the lighthouse ----------------
    lighthouse(B, LH[0], LH[1], 1.35, 150, { lit: false, windowsLit: true });
    fence(B, 'x', 2.0, 6.6, 12.6, 12);
    fence(B, 'y', 10.4, 12.6, 1.8, 12);

    // ---------------- the keeper's cottage + oil shed ----------------
    house(B, 0.2, 2.4, 4.2, 4.0, {
      h: 42, R: 26, ridge: 'x', wall: houseWall(['white', 'ghost3', 'ghost2'], ['blue1', 'blue0']), roof: ['red2', 'red1', 'red3', 'red0'], chimney: [1.5, 2.9],
      windows: [{ face: 'left', u0: 0.6, u1: 1.4, z0: 15, z1: 26, lit: true, shutters: true, box: true }, { face: 'right', u0: 3.0, u1: 4.0, z0: 15, z1: 26, lit: false, shutters: true }],
      door: { face: 'left', u0: 2.2, u1: 3.0 },
    });
    house(B, -2.4, 8.6, 2.0, 1.8, { h: 26, R: 12, ridge: 'y', wall: houseWall(['wood3', 'wood2', 'wood4'], ['wood1', 'wood0']), roof: ['stone3', 'stone2', 'stone4', 'stone1'], door: { face: 'right', u0: 9.0, u1: 9.8 } });
    barrel(B, -0.1, 10.8); barrel(B, 0.4, 11.3, 0, 0.9); barrel(B, -0.4, 11.6, 0, 0.8);          // empty oil barrels
    crate(B, 4.9, 3.2, 0, 0.6); ropeCoil(B, 9.6, 6.6);
    // washing line
    B.add(2.0 + 7.9, () => {
      const r = B.r; r.d = 9.9;
      const [ax, ay] = iso.p(1.0, 7.9, 0), [bx, by] = iso.p(3.0, 7.9, 0);
      r.rect(ax - 1, ay - 30, 2, 30, C.wood2); r.rect(bx - 1, by - 30, 2, 30, C.wood2);
      for (let i = 0; i <= bx - ax; i++) { const f = i / (bx - ax), sag = Math.sin(f * Math.PI) * 4; r.pset(ax + i, ay - 28 + (by - ay) * f + sag, C.stone4); }
      for (const [f, c, w, h] of [[0.2, C.blue4, 6, 9], [0.45, C.white, 7, 7], [0.7, C.red3, 5, 10]]) { const px = ax + (bx - ax) * f, py = ay - 28 + (by - ay) * f + Math.sin(f * Math.PI) * 4; r.rect(px - w / 2, py + 1, w, h, c); }
    });
    // bench facing the sea
    B.add(11.6, () => { iso.box(5.0, 6.0, 6, 1.2, 0.4, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, 11.6); iso.box(5.0, 6.0, 8, 1.2, 0.08, 9, { top: C.wood4, left: C.wood3, right: C.wood2 }, 11.2); for (const px of [5.05, 6.05]) iso.box(px, 6.1, 0, 0.1, 0.25, 6, { top: C.wood2, left: C.wood2, right: C.wood1 }, 11.6); });
    signpost(B, -2.6, 4.4, [{ dir: 'r', z: 34 }]);

    // ---------------- steps down the cliff + jetty ----------------
    for (let i = 0; i < STAIR.n; i++) {
      const y = STAIR.y0 + i * STAIR.dy, zt = -i * (-ZS - 4) / STAIR.n, key = STAIR.x + 0.4 + y + 0.17;
      const stone = (u, z) => (Math.floor((z - ZS) / 6) & 1 ? C.stone3 : C.stone2);
      B.add(key, () => iso.box(STAIR.x, y, ZS, 0.9, STAIR.dy, zt - ZS, { top: (wx, wy) => (frac2(wy / STAIR.dy) < 0.15 ? C.stone2 : C.stone4), left: stone, right: (u, z) => darken(stone(u, z), 0.72) }, key, { edge: C.stone5 }));
    }
    pier(B, 12.9, 5.4, 17.0, 6.6, ZS + 4, ZS);
    boat(B, 16.0, 6.8, 2.3, { W: 0.9, fb: 9, zw: ZS, hull: ['teal2', 'teal1', 'white'], lantern: false, seed: 6 });
    gull(B, 16.8, 5.5, ZS + 4, 2);

    // ---------------- sea stacks ----------------
    seaStack(B, 11.0, 15.0, 1.6, 1.4, -14, 3); seaStack(B, 17.4, 10.4, 1.1, 1.0, -28, 7); seaStack(B, 15.6, 16.6, 1.8, 1.5, -20, 9);
    gull(B, 11.7, 15.7, -14, 1); gull(B, 12.3, 15.4, -14, 4); gull(B, 16.4, 17.2, -20, 5);

    // ---------------- windswept clifftop ----------------
    for (const [x, y, h, s] of [[-8.4, 7.6, 66, 2], [-10.4, 11.0, 58, 7], [7.6, -4.6, 70, 4], [10.4, -6.6, 62, 9]]) pine(B, x, y, h, s);
    for (let i = 0; i < 46; i++) {
      const x = -8 + hash2(i, 1, 61) * 26, y = -6 + hash2(i, 2, 61) * 26;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 10 || sx > 950 || sy < 40 || sy > 530) continue;
      if (!isLand(x, y) || x + y > edgeV(x - y) - 1 || PATH(x, y) < 0.9 || PATH2(x, y) < 0.9) continue;
      if (Math.hypot(x - LH[0], y - LH[1]) < 2.4 || (x > -0.4 && x < 5.4 && y > 1.6 && y < 8.4) || (x > -3 && x < 1 && y > 8 && y < 12.2)) continue;
      if (i % 3 === 0) rock(B, x, y, 0.6 + hash2(i, 3, 61) * 0.5, i, true);
      else if (i % 3 === 1) tallGrass(B, x, y, 3, i, ['grass3', 'grass4', 'sand2', 'grass5']);
      else bush(B, x, y, 0.6 + hash2(i, 4, 61) * 0.4, ['grass1', 'grass2', 'grass3', 'pink1']);
    }
  },
};
const frac2 = v => v - Math.floor(v);
