// Hearthollow - The Sleeping Griffin (tavern). A full explorable room:
// bar + kitchen pass, fireplace corner, dining tables, long feast table, bard's stage,
// main door, and an upstairs balcony with guest rooms reached by the staircase.

import { C } from '../palette.js';
import { fbm } from '../raster.js';
import { NO_DEPTH, hash2 } from '../raster.js';
import { EXT, ground, blend, house, houseWall, lampPost, well, pine, bush, fence, cart, streetBench } from '../exterior.js';
import {
  MAT, rugTex, table, stool, chair, bench, barrel, crate, chest, counterX, counterY, wallShelvesY,
  fireplaceX, windowOn, doorOn, sconce, pottedPlant, bed, stairsX, platform, railing, wallShield, wallSign,
  floorShadow, post, frac,
} from '../props.js';

const W = 18, D = 13, BAL_Z = 40;

export const TAVERN = {
  id: 'hh_tavern',
  name: 'The Sleeping Griffin',
  origin: [420, 178],
  // per-zone ambient light: 0 = inside the tavern, 1 = the moonlit street outside
  ambient: [[0.36, 0.32, 0.47], [0.27, 0.31, 0.5]],
  vignette: 0.75,
  size: [W, D],
  time: 'night',
  exterior: [1],                                     // lighting zones that follow the time of day + weather
  nav: { x0: 0.3, y0: 0.3, x1: W - 0.3, y1: D - 0.3 },   // characters walk inside the tavern
  focus: [8, 6],                                     // where idle characters face by default
  start: 'rug',                                      // where the heroes stand when a new campaign begins
  arrive: 'door',                                    // where the party appears when they travel here
  fx: [
    { type: 'dust', area: [0.5, 0.5, W - 0.5, D - 0.5], n: 46, zmax: 60 },
    { type: 'embers', at: [0.6, 4.05, 16], rate: 5 },
    { type: 'fireflies', area: [-3, 13.6, 12, 18], n: 10, col: 'fire4' },
    { type: 'fireflies', area: [18.6, 4, 24, 14], n: 8, col: 'grass6' },
  ],

  /** Lighting zone at (x, y): inside the walls = 0, outside = 1. */
  zoneAt(x, y) { return x >= 0 && y >= 0 && x <= W && y <= D ? 0 : 1; },

  /** Floor height for characters standing at (x, y). */
  heightAt(x, y) {
    if (x >= 12 && y < 5) return BAL_Z;                                  // balcony
    if (x >= 8 && x < 12 && y < 1.7) return Math.ceil(x - 8 + 0.001) * 10; // stairs
    if (x >= 14 && y >= 9) return 6;                                      // stage
    return 0;
  },

  /** Named spots the Dungeon Master can use and move characters between. */
  pois: {
    door:      { x: 1.2, y: 10.6, label: 'the front door (exit to Lantern Square)' },
    bar:       { x: 4.5, y: 3.3, label: 'the bar counter (Mabel serves drinks here)' },
    behind_bar:{ x: 4.5, y: 1.1, label: 'behind the bar' },
    fireplace: { x: 2.0, y: 4.2, label: 'the warm fireplace' },
    rug:       { x: 8.0, y: 5.2, label: 'the middle of the room' },
    table_fire:{ x: 3.6, y: 7.4, label: 'the small table by the fire' },
    table_mid: { x: 7.0, y: 10.3, label: 'the middle table' },
    table_win: { x: 10.6, y: 8.6, label: 'the table by the stage' },
    long_table:{ x: 3.9, y: 12.4, label: 'the long feast table' },
    stage:     { x: 16.0, y: 11.0, label: 'the bard stage' },
    stairs:    { x: 9.0, y: 2.6, label: 'the foot of the stairs' },
    balcony:   { x: 13.5, y: 3.4, label: 'the upstairs balcony' },
    room_1:    { x: 13.6, y: 0.8, label: 'guest room 1 door (upstairs)' },
    room_2:    { x: 16.6, y: 0.8, label: 'guest room 2 door (upstairs)' },
    corner:    { x: 16.8, y: 6.6, label: 'the shadowy corner under the balcony' },
  },

  build(B, iso) {
    // ---------- the street around the tavern (fills the screen) ----------
    buildStreet(B, iso);

    // ---------- floor ----------
    B.add(-2e5, () => iso.box(0, 0, -4, W, D, 4, { top: MAT.woodFloor }, -2e5));
    // rug in the middle of the room
    const rx0 = 5.8, ry0 = 3.6, rx1 = 10.2, ry1 = 6.8;
    B.add(-1.9e5, () => iso.box(rx0, ry0, 0, rx1 - rx0, ry1 - ry0, 0, { top: rugTex(rx0, ry0, rx1, ry1) }, -1.9e5));
    // small rug by the door
    B.add(-1.9e5, () => iso.box(0.4, 9.8, 0, 1.4, 1.8, 0, { top: rugTex(0.4, 9.8, 1.8, 11.6, ['blue2', 'cream', 'blue3', 'red2']) }, -1.9e5));

    // ---------- back walls ----------
    const cap = (wx, wy) => (hash2(Math.floor(wx * 3), Math.floor(wy * 3), 2) < 0.5 ? C.wood2 : C.wood1);   // cut-away timber
    B.add(-1.5e5, () => {
      iso.box(-0.35, -0.35, 0, 0.35, D + 0.35, 64, { top: cap, right: (u, z) => MAT.tavernWall(u, z) }, -1.5e5);
      iso.box(0, -0.35, 0, 12, 0.35, 64, { top: cap, left: (u, z) => MAT.tavernWall(u, z) }, -1.5e5);
      iso.box(12, -0.35, 0, W - 12, 0.35, 104, { top: cap, left: (u, z) => (z < BAL_Z - 6 ? MAT.tavernWall(u, z) : z < BAL_Z ? C.wood1 : MAT.tavernWall(u, z - BAL_Z)) }, -1.5e5);
    });

    // ---------- NW wall: fireplace, window, front door ----------
    fireplaceX(B, 2.9, 2.3);
    wallShield(B, 'x', 1.4, 42);
    windowOn(B, 'x', 6.9, 8.1, 22, 42);
    doorOn(B, 'x', 10.0, 11.3, 34);
    sconce(B, 'x', 9.4, 42);
    sconce(B, 'x', 12.1, 42);

    // ---------- the bar (back-right wall) ----------
    wallShelvesY(B, 1.2, 7.2, 22, 3, 11);
    wallSign(B, 'y', 4.2, 58, 2.2);
    counterX(B, 1.2, 7.3, 2.0, 0.7);
    counterY(B, 7.3, 0.25, 2.7, 0.7);
    barrel(B, 6.5, 0.7); barrel(B, 6.9, 1.5, 0, 0.9);
    // things on the counter
    B.add(10, () => {
      for (const [x, it] of [[2.0, 'mug'], [2.5, 'mug'], [3.6, 'bottle'], [5.2, 'mug'], [6.3, 'plate']]) {
        const [sx, sy] = iso.p(x, 2.35, 16);
        B.r.d = x + 2.4;
        if (it === 'mug') { B.r.rect(sx - 1, sy - 4, 3, 4, C.wood4); B.r.pset(sx - 1, sy - 4, C.cream); B.r.pset(sx, sy - 4, C.cream); }
        if (it === 'bottle') { B.r.rect(sx, sy - 6, 2, 6, C.grass2); B.r.pset(sx, sy - 7, C.wood2); }
        if (it === 'plate') { B.r.rect(sx - 2, sy - 1, 5, 2, C.cream); }
      }
    });
    B.light(3.0, 2.3, 26, 60, [0.95, 0.66, 0.32], 0.2);
    B.light(6.0, 2.3, 26, 60, [0.95, 0.66, 0.32], 0.2);
    sconce(B, 'y', 8.6, 44);

    // ---------- stairs up to the balcony ----------
    stairsX(B, 8, 0.05, 1.6, 4, BAL_Z);
    windowOn(B, 'y', 9.2, 10.5, 46, 60, false);

    // ---------- upstairs balcony + guest rooms ----------
    platform(B, 12, 0, W, 5, BAL_Z, MAT.woodFloor, MAT.balconyFront);
    for (const px of [12.0, 15.0, 17.8]) post(B, px, 5.0, BAL_Z, 0.2);
    // kitchen / cellar door set into the timber front under the balcony
    B.add(18.7, () => {
      B.r.d = 18.7;
      iso.wallQuad('y', 5.01, 12.9, 14.4, 0, 33, C.wood1);
      iso.wallQuad('y', 5.01, 13.05, 14.25, 0, 30, (sx, sy) => (((sx >> 1) + (sy >> 3)) % 4 === 0 ? C.wood2 : C.wood3));
      iso.wallQuad('y', 5.01, 13.05, 14.25, 8, 10, C.stone2);
      iso.wallQuad('y', 5.01, 13.05, 14.25, 21, 23, C.stone2);
      const [hx, hy] = iso.p(14.0, 5.01, 15); B.r.rect(hx - 1, hy - 1, 2, 2, C.gold2);
    });
    railing(B, 'x', 12, W, 5, BAL_Z);
    railing(B, 'y', 1.7, 5, 12, BAL_Z);
    doorOn(B, 'y', 13.0, 14.2, 30, 0.01, BAL_Z);
    doorOn(B, 'y', 16.0, 17.2, 30, 0.01, BAL_Z);
    sconce(B, 'y', 15.1, BAL_Z + 30);
    table(B, 14.3, 2.3, 1.0, 0.7, [{ type: 'candle', x: 14.8, y: 2.6 }, { type: 'map', x: 14.5, y: 2.5 }], BAL_Z);
    stool(B, 15.5, 2.5, BAL_Z);
    chest(B, 17.0, 1.2, BAL_Z);
    crate(B, 17.1, 3.6, BAL_Z, 0.6);
    // storage in front of the balcony
    barrel(B, 15.8, 5.6); barrel(B, 16.6, 5.7, 0, 0.9); crate(B, 17.2, 5.3, 0, 0.7); crate(B, 17.25, 5.35, 11, 0.5);

    // ---------- dining area ----------
    table(B, 3.0, 6.2, 1.2, 0.8, [{ type: 'candle', x: 3.6, y: 6.6 }, { type: 'mug', x: 3.2, y: 6.4 }, { type: 'bread', x: 3.9, y: 6.5 }]);
    stool(B, 2.4, 6.4); stool(B, 4.4, 6.4); stool(B, 3.4, 7.2);
    table(B, 6.3, 8.8, 1.4, 0.9, [{ type: 'candle', x: 7.0, y: 9.2 }, { type: 'mug', x: 6.6, y: 9.0 }, { type: 'mug', x: 7.4, y: 9.4 }, { type: 'plate', x: 6.8, y: 9.4 }]);
    chair(B, 5.7, 9.0, 'x'); chair(B, 7.9, 9.1, 'x'); stool(B, 6.9, 10.0);
    table(B, 10.0, 7.4, 1.2, 0.8, [{ type: 'candle', x: 10.6, y: 7.8 }, { type: 'book', x: 10.3, y: 7.6 }]);
    stool(B, 9.4, 7.6); stool(B, 11.4, 7.7);
    // long feast table
    table(B, 2.5, 11.0, 2.8, 0.8, [{ type: 'candle', x: 3.9, y: 11.4 }, { type: 'mug', x: 2.9, y: 11.3 }, { type: 'plate', x: 3.4, y: 11.5 }, { type: 'mug', x: 4.6, y: 11.2 }, { type: 'bread', x: 5.0, y: 11.5 }]);
    bench(B, 2.5, 10.3, 2.8, 0.4); bench(B, 2.5, 12.0, 2.8, 0.4);
    // table near the stage
    table(B, 10.3, 10.6, 1.2, 0.8, [{ type: 'candle', x: 10.9, y: 11.0 }, { type: 'coins', x: 10.6, y: 10.9 }, { type: 'mug', x: 11.2, y: 10.8 }]);
    stool(B, 9.7, 10.8); stool(B, 11.7, 10.9); stool(B, 10.7, 11.6);
    // grounding shadows under the furniture
    for (const [x, y, w, d] of [[3.0, 6.2, 1.2, 0.8], [6.3, 8.8, 1.4, 0.9], [10.0, 7.4, 1.2, 0.8], [2.5, 10.3, 2.8, 2.1], [10.3, 10.6, 1.2, 0.8], [1.2, 2.0, 6.1, 0.7], [7.3, 0.25, 0.7, 2.45]])
      floorShadow(B, x, y, w, d);
    // warm light from (off-screen) ceiling lanterns
    B.light(8.0, 5.2, 30, 150, [0.85, 0.6, 0.34], 0.08);
    B.light(5.2, 10.4, 30, 140, [0.8, 0.56, 0.32], 0.08);
    B.light(11.5, 10.5, 30, 130, [0.7, 0.5, 0.3], 0.08);
    // lantern glow in the nook under the balcony
    B.light(14.5, 5.6, 22, 100, [0.9, 0.62, 0.32], 0.15);

    // ---------- bard stage ----------
    platform(B, 14, 9, W, D, 6, MAT.woodFloor, MAT.balconyFront);
    stool(B, 16.4, 11.4, 6);
    B.add(30.6, () => { // lantern post on the stage
      iso.box(14.3, 9.3, 6, 0.12, 0.12, 30, { top: C.wood3, left: C.wood2, right: C.wood1 }, 23.7);
      const [sx, sy] = iso.p(14.36, 9.36, 38); B.r.d = 23.7; B.r.em = 1; B.r.rect(sx - 1, sy - 4, 3, 4, C.fire3); B.r.em = 0;
    });
    B.light(14.4, 9.4, 34, 130, [1.2, 0.8, 0.42], 0.15);
    B.light(16.0, 11.0, 30, 110, [0.9, 0.62, 0.55], 0.05);   // stage glow
    crate(B, 13.0, 12.1, 0, 0.6);
    pottedPlant(B, 17.4, 7.0);
    pottedPlant(B, 0.7, 12.5);
    pottedPlant(B, 0.6, 8.9);
  },
};

// ======================================================================
// The street outside: cobbles, neighbouring houses, lamps, a well, pines.
// Scenery behind the back walls is pushed earlier in the painter order.
// ======================================================================
function buildStreet(B, iso) {
  B.zone = 1;
  // ground: cobbled square with grassy verges far away
  const verge = (wx, wy) => fbm(wx * 0.18, wy * 0.18, 5) + (wy < -6 ? 0.18 : 0) + (wx > 24 ? 0.2 : 0) > 0.68;
  const street = blend(EXT.cobble, EXT.grass, verge);
  ground(B, -20, -22, 40, 34, street);
  // a strip of packed dirt along the tavern's front walls
  ground(B, -0.6, D, W + 0.6, D + 0.9, EXT.dirt, -2.9e5);
  ground(B, W, -0.6, W + 0.9, D + 0.9, EXT.dirt, -2.9e5);

  // ---- behind the back walls (drawn before the walls) ----
  B.keyOff = -2.6e5;
  house(B, -12, 2, 5, 6, { h: 50, R: 34, ridge: 'y', roof: ['stone3', 'stone2', 'stone4', 'stone1'], chimney: [-10.6, 3.2],
    windows: [{ face: 'right', u0: 3.2, u1: 4.2, z0: 18, z1: 30, lit: true, shutters: true }] });
  house(B, -11, -9, 6, 5, { h: 54, R: 30, ridge: 'x', roof: ['red2', 'red1', 'red3', 'red0'], chimney: [-6.5, -8.4],
    windows: [{ face: 'left', u0: -9.5, u1: -8.6, z0: 34, z1: 45, lit: true }, { face: 'right', u0: -7.6, u1: -6.6, z0: 34, z1: 45, lit: false }] });
  house(B, 1, -14, 7, 5, { h: 50, R: 32, ridge: 'x', roof: ['teal2', 'teal1', 'teal3', 'blue0'], wall: houseWall(['sand3', 'sand2', 'sand1'], ['wood2', 'wood1']), chimney: [2.2, -13.4],
    windows: [{ face: 'left', u0: 2.2, u1: 3.2, z0: 34, z1: 45, lit: true, box: true }, { face: 'left', u0: 5.5, u1: 6.5, z0: 34, z1: 45, lit: false }] });
  house(B, 10, -13, 6, 5, { h: 46, R: 28, ridge: 'y', roof: ['red2', 'red1', 'red3', 'red0'],
    windows: [{ face: 'right', u0: -11.5, u1: -10.5, z0: 30, z1: 40, lit: true }] });
  for (const [x, y, h, s] of [[-4.5, -5, 80, 1], [-6.5, -2.5, 66, 2], [8.5, -7.5, 70, 3], [17.5, -8.5, 84, 4], [20, -5.5, 72, 5], [-14, 9.5, 74, 6], [-6, 10, 62, 7], [-5.5, 13.2, 70, 8]])
    pine(B, x, y, h, s);
  bush(B, 14.5, -6.6, 1.2); bush(B, -5.2, 6.2, 1.0); bush(B, 5.5, -7.2, 1.1);
  lampPost(B, -5, 0.5, 52, 120);
  B.keyOff = 0;

  // ---- right of the tavern (x > W) ----
  house(B, 22, -3, 5, 6, { h: 50, R: 32, ridge: 'y', roof: ['stone3', 'stone2', 'stone4', 'stone1'], wall: houseWall(['cream', 'sand3', 'sand2'], ['wood1', 'wood0']),
    windows: [{ face: 'left', u0: 23, u1: 24, z0: 16, z1: 28, lit: true, shutters: true }, { face: 'left', u0: 25.2, u1: 26.2, z0: 16, z1: 28, lit: false, shutters: true }],
    door: { face: 'right', u0: 0.4, u1: 1.6 }, chimney: [23.0, -2.4] });
  lampPost(B, 19.6, 1.2, 52, 130);
  cart(B, 19.3, 4.2);
  barrelsAndCrates(B, 20.4, 9.0);
  streetBench(B, 19.2, 11.4, 1.3);
  pine(B, 24.5, 10.5, 76, 9); bush(B, 22.6, 7.5, 1.2); bush(B, 21.5, 13.6, 1.0);
  fence(B, 'y', 4.5, 9.5, 23.6);

  // ---- in front (y > D) ----
  lampPost(B, 0.4, 15.6, 52, 130);
  well(B, 7.2, 16.4);
  bush(B, -0.4, 15.8, 1.3); pine(B, -2.6, 17.6, 70, 10);
  streetBench(B, 10.0, 15.6, 1.4);
  barrelsAndCrates(B, 3.2, 15.4);
  fence(B, 'x', 15.5, 20.5, 16.8);

  // ---- the tavern's own cut-away front walls (low stubs so we can see inside) ----
  const stub = (u, z) => (z > 8.5 ? C.wood2 : MAT.stoneWall(u, z));
  for (let x = 0; x < W; x++) {
    const k = x + 0.5 + D + 0.17;
    B.add(k, () => iso.box(x, D, 0, Math.min(1, W - x), 0.35, 10, { top: (wx, wy) => (frac(wx * 1.5) < 0.1 ? C.wood1 : C.wood3), left: stub, right: stub }, k));
  }
  for (let y = 0; y < D + 0.35; y++) {
    const k = W + 0.17 + y + 0.5;
    B.add(k, () => iso.box(W, y, 0, 0.35, Math.min(1, D + 0.35 - y), 10, { top: (wx, wy) => (frac(wy * 1.5) < 0.1 ? C.wood1 : C.wood3), left: stub, right: stub }, k));
  }
  B.zone = 0;
}

function barrelsAndCrates(B, x, y) {
  barrel(B, x, y); barrel(B, x + 0.7, y + 0.2, 0, 0.9); crate(B, x + 0.2, y + 0.7, 0, 0.6);
}
