// Hearthollow - the Chapel of Saint Wren. A candlelit stone chapel: an altar on a raised dais under a
// glowing rose window, pews, stained-glass bird windows, a pipe organ, a votive rack, Sister Maple's
// little infirmary (cots, herbs, a warm brazier), the blessed font, a statue of Saint Wren, an old
// trapdoor down to the Underhollow, and a quiet churchyard garden outside with a bell-cote above.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { EXT, ground, lampPost, pine, bush, fence, streetBench } from '../exterior.js';
import { MAT, rugTex, table, stool, bench, bed, crate, sack, sconce, platform, floorShadow, frac } from '../props.js';
import {
  chapelWall, chapelFloor, lancet, roseWindow, banner, pew, altar, candelabra, votives, organ, font, lectern,
  statue, brazier, herbBundles, bellCote, oldStone, birdbath, skep,
} from '../chapel.js';
import { oak, planter } from '../village.js';

const W = 16, D = 14, WALL = 84;
const OX = 452, OY = 150;
const DOOR0 = 7, DOOR1 = 9;

/** Churchyard ground: grass, a flagstone path from the doors, gravel round the walls. */
function groundAt(wx, wy) {
  if (wy > D && Math.abs(wx - 8 - (wy - D) * 0.25) < 0.95 + (fbm(wx, wy, 3) - 0.5) * 0.3) {   // flagstone path
    const u = Math.floor(wy * 1.6), f = frac(wy * 1.6), g = frac((wx + (u & 1) * 0.3) * 1.4);
    if (f < 0.14 || g < 0.1) return hash2(Math.floor(wx * 8), u, 2) < 0.5 ? C.grass1 : C.wood1;
    return hash2(Math.floor((wx + (u & 1) * 0.3) * 1.4), u, 3) < 0.5 ? C.stone3 : C.stone4;
  }
  const edge = (wy > D - 0.5 && wy < D + 0.9 && wx > -0.6 && wx < W + 0.9) || (wx > W - 0.5 && wx < W + 0.9 && wy > -0.6 && wy < D + 0.9);
  if (edge) return EXT.dirt(wx, wy);
  return EXT.grass(wx, wy);
}

export const CHAPEL = {
  id: 'hh_chapel',
  name: 'Chapel of Saint Wren',
  origin: [OX, OY],
  ambient: [[0.38, 0.36, 0.54], [0.27, 0.31, 0.5]],
  vignette: 0.7,
  size: [W, D],
  time: 'night',
  exterior: [1],
  nav: { x0: -6, y0: -2, x1: 26, y1: 24 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy > 528) return false;
    if (x >= 0.3 && x <= W - 0.3 && y >= 0.3 && y <= D - 0.3) return true;          // inside the chapel
    if (x > DOOR0 + 0.2 && x < DOOR1 - 0.2 && y > D - 0.5 && y < D + 1) return true;   // through the doors
    return (y > D + 0.65 && x > -1) || (x > W + 0.65 && y > -0.5);                // churchyard
  },
  focus: [8, 3],
  start: 'aisle',
  arrive: 'door',
  zoneAt(x, y) { return x >= 0 && y >= 0 && x <= W && y <= D ? 0 : 1; },
  heightAt(x, y) { return x >= 5 && x < 11 && y < 2.6 ? 6 : 0; },

  pois: {
    door:       { x: 8.0, y: 12.9, label: 'just inside the chapel doors' },
    aisle:      { x: 8.0, y: 8.6, label: 'the middle of the aisle' },
    altar:      { x: 8.0, y: 3.1, label: 'in front of the altar (the golden lantern relic sits on it)' },
    dais:       { x: 10.3, y: 1.6, label: 'up on the altar dais' },
    pews_left:  { x: 3.2, y: 4.9, label: 'the left pews' },
    pews_right: { x: 12.4, y: 6.4, label: 'the right pews' },
    organ:      { x: 1.6, y: 2.0, label: 'the old pipe organ' },
    candles:    { x: 13.1, y: 1.4, label: 'the rack of little red prayer candles' },
    trapdoor:   { x: 15.0, y: 3.2, label: 'an old wooden trapdoor in the floor (stairs down to the Underhollow)' },
    infirmary:  { x: 3.0, y: 10.4, label: "Sister Maple's healing cots" },
    brazier:    { x: 5.2, y: 11.3, label: 'the warm brazier by the cots' },
    herb_table: { x: 3.6, y: 12.0, label: 'the herb and potion table' },
    font:       { x: 10.6, y: 12.6, label: 'the font of glowing blessed water' },
    lectern:    { x: 12.4, y: 9.6, label: 'the lectern with the Book of Saint Wren' },
    statue:     { x: 13.6, y: 11.6, label: 'the stone statue of Saint Wren with her golden bird' },
    churchyard: { x: 9.6, y: 17.2, label: 'the churchyard path outside' },
    birdbath:   { x: 4.6, y: 16.8, label: 'the bird bath in the churchyard' },
    old_stones: { x: 13.0, y: 17.4, label: 'the old mossy stones in the churchyard' },
    herb_garden:{ x: 18.2, y: 7.0, label: "Sister Maple's herb garden and bee skeps" },
  },
  exits: ['Lantern Square (hh_square) out through the chapel doors and down the lane', 'the old trapdoor down into the Underhollow (hh_sewers)'],
  fx: [
    { type: 'dust', area: [0.5, 0.5, W - 0.5, D - 0.5], n: 50, zmax: 80 },
    { type: 'motes', area: [6.5, 0.4, 9.5, 2.4], rate: 0.8, cols: ['gold3', 'fire4', 'cream'] },
    { type: 'embers', at: [4.6, 10.6, 30], rate: 3 },
    { type: 'fireflies', area: [0, 15, 14, 20], n: 10, col: 'grass6' },
    { type: 'fireflies', area: [17.5, 1.5, 21.5, 5], n: 6, col: 'gold3' },   // sleepy bees
    { type: 'birds', area: [-6, -6, 6, 6] },
  ],

  build(B, iso) {
    // ---------------- outside ----------------
    B.zone = 1;
    ground(B, -16, -16, 34, 34, groundAt);
    B.keyOff = -2.6e5;   // scenery behind the back walls
    for (const [x, y, h, s] of [[-3, 1.2, 82, 1], [-4.6, 4.8, 70, 2], [-2.6, 8.4, 78, 3], [-4.2, 12, 66, 4], [-2.4, 15.4, 72, 11], [1.6, -3.2, 80, 5], [5, -4.6, 70, 6], [11.2, -3.6, 84, 7], [14.6, -4.2, 72, 8], [18.6, -2.2, 78, 9], [-6.5, -2, 86, 10]])
      pine(B, x, y, h, s);
    bush(B, -1.5, 3, 1.1); bush(B, 3.5, -1.6, 1.0); bush(B, 16.8, -1.4, 1.2);
    B.keyOff = 0;
    // herb garden + bees (x > W)
    planter(B, 17.4, 1.6, 1.6, 0.6, ['grass5', 'purp3', 'grass4', 'white']);
    planter(B, 17.4, 3.4, 1.6, 0.6, ['purp4', 'grass5', 'gold3', 'grass6']);
    planter(B, 17.4, 5.2, 1.6, 0.6, ['red3', 'grass5', 'pink2', 'grass4']);
    skep(B, 20.0, 2.6); skep(B, 20.6, 3.8);
    oak(B, 21.4, 9.2, 72, 4);
    streetBench(B, 17.6, 10.4, 1.4);
    lampPost(B, 22.0, 6.5, 52, 130);
    bush(B, 19.2, 13.6, 1.2); bush(B, 22, 5.6, 1.0);
    // churchyard (y > D)
    birdbath(B, 4.6, 16.0);
    oldStone(B, 12.0, 16.0, 15, 1); oldStone(B, 13.4, 15.6, 13, 2); oldStone(B, 13.2, 17.0, 16, 3); oldStone(B, 11.4, 17.6, 12, 4);
    lampPost(B, 2.4, 18.4, 52, 130);
    bush(B, 1.2, 15.4, 1.3); bush(B, 6.6, 18.4, 1.1); bush(B, 15.4, 16.4, 1.0);
    fence(B, 'x', 0, 5.6, 18.6); fence(B, 'y', 14.8, 18.6, 15.8);
    B.light(8.0, 15.0, 10, 90, [0.9, 0.62, 0.32], 0.1, 1);                     // candlelight spilling out of the doors

    // ---------------- inside ----------------
    B.zone = 0;
    B.add(-2e5, () => iso.box(0, 0, -4, W, D, 4, { top: chapelFloor }, -2e5));
    B.add(-1.9e5, () => iso.box(7.2, 2.6, 0, 1.6, D - 2.6, 0, { top: rugTex(7.2, 2.6, 8.8, D, ['red2', 'gold2', 'red3', 'red1']) }, -1.9e5));
    // trapdoor
    B.add(-1.88e5, () => {
      iso.box(14.5, 1.6, 0, 1.0, 1.0, 0, { top: (wx, wy) => (frac(wx * 4) < 0.12 || wx < 14.56 || wx > 15.44 || wy < 1.66 || wy > 2.54 ? C.wood1 : Math.abs(wy - 1.85) < 0.05 || Math.abs(wy - 2.35) < 0.05 ? C.stone2 : C.wood3) }, -1.88e5);
      const [sx, sy] = iso.p(15.0, 2.1, 0);
      B.r.ellipse(sx, sy, 3, 1.6, (a, b, dx, dy) => (dx * dx + dy * dy > 0.4 ? C.stone4 : null));
    });

    // back walls
    const wall = chapelWall(WALL);
    const cap = (wx, wy) => (hash2(Math.floor(wx * 3), Math.floor(wy * 3), 2) < 0.5 ? C.stone3 : C.stone2);
    B.add(-1.5e5, () => {
      iso.box(-0.4, -0.4, 0, 0.4, D + 0.4, WALL, { top: cap, right: wall }, -1.5e5);
      iso.box(0, -0.4, 0, W, 0.4, WALL, { top: cap, left: wall }, -1.5e5);
    });
    bellCote(B, 8, WALL);

    // windows, banners, wall lights
    roseWindow(B, 8, 58, 1.15);
    lancet(B, 'y', 2.4, 3.5, 34, 72, 'teal', 'gold3');
    lancet(B, 'y', 12.6, 13.7, 34, 72, 'red', 'white', true);
    lancet(B, 'x', 5.1, 6.2, 34, 72, 'blue', 'gold3', true);
    lancet(B, 'x', 9.6, 10.7, 34, 72, 'violet', 'cream', true);
    banner(B, 'x', 7.9, 74, ['blue2', 'blue3', 'gold2'], 38);
    banner(B, 'y', 5.2, 74, ['red2', 'red3', 'gold2'], 30);
    banner(B, 'y', 10.8, 74, ['red2', 'red3', 'gold2'], 30);
    sconce(B, 'x', 12.8, 46); sconce(B, 'y', 1.2, 46); sconce(B, 'y', 15.0, 46);
    herbBundles(B, 'x', 8.5, 12.4, 30);
    // coloured light pooling from the glass
    B.light(8.0, 3.2, 6, 105, [0.75, 0.42, 0.62], 0.04);
    B.light(3.0, 2.0, 0, 85, [0.3, 0.62, 0.6], 0.04);
    B.light(13.2, 2.0, 0, 85, [0.75, 0.38, 0.28], 0.04);
    B.light(2.0, 5.6, 0, 90, [0.32, 0.45, 0.9], 0.04);
    B.light(2.0, 10.2, 0, 90, [0.55, 0.38, 0.8], 0.04);
    B.light(8.0, 7.5, 60, 220, [0.34, 0.3, 0.32], 0);                          // soft fill
    B.light(9.0, 11.5, 40, 150, [0.8, 0.56, 0.34], 0.06);                       // hanging lamp over the front of the nave
    B.light(13.8, 11.8, 30, 80, [0.9, 0.7, 0.45], 0.08);                        // candles at Saint Wren's feet

    // the dais + altar
    platform(B, 5, 0, 11, 2.6, 6, chapelFloor, (u, z) => (z > 4.5 ? C.stone5 : C.stone2));
    altar(B, 6.6, 0.45, 6);
    candelabra(B, 5.6, 1.9, 6); candelabra(B, 10.4, 1.9, 6);
    votives(B, 12.0, 0.1, 1.8);
    organ(B, 0.3, 3.5);
    bench(B, 1.25, 1.0, 0.4, 1.6);

    // pews
    for (const y of [4.0, 5.5, 7.0]) { pew(B, 1.4, 6.2, y); pew(B, 9.8, 14.6, y); }
    for (const y of [4.0, 5.5, 7.0]) { floorShadow(B, 1.4, y, 4.8, 0.62, 0.7); floorShadow(B, 9.8, y, 4.8, 0.62, 0.7); }

    // Sister Maple's infirmary (front left)
    bed(B, 0.3, 8.6); bed(B, 0.3, 10.2); bed(B, 0.3, 11.8);
    for (const y of [8.6, 10.2, 11.8]) floorShadow(B, 0.3, y, 1.6, 0.9, 0.65);
    stool(B, 2.2, 9.7);
    brazier(B, 4.6, 10.6);
    table(B, 2.6, 12.6, 1.4, 0.7, [{ type: 'bottle', x: 2.9, y: 12.9, c: 'grass3' }, { type: 'bottle', x: 3.2, y: 12.8, c: 'purp3' }, { type: 'candle', x: 3.6, y: 13.0 }, { type: 'book', x: 3.9, y: 12.9, c: 'blue3' }]);
    floorShadow(B, 2.6, 12.6, 1.4, 0.7);
    sack(B, 4.5, 13.3, 'sand2'); crate(B, 0.4, 13.0, 0, 0.6);

    // front right: font, lectern, Saint Wren
    font(B, 10.4, 12.0);
    lectern(B, 12.2, 9.0);
    statue(B, 14.4, 11.0, { race: 'human', hair: 'white', hairStyle: 'long', outfit: { main: 'stone3', robe: true, trim: 'stone5', weapon: 'staff' } }, { bird: 'gold3', moss: true });

    // cut-away front walls (low stubs) with the doorway
    const stub = (u, z) => (z > 10.5 ? C.stone4 : MAT.stoneWall(u, z));
    for (let x = 0; x < W; x += 1) {
      if (x >= DOOR0 && x < DOOR1) continue;
      const k = x + 0.5 + D + 0.17;
      B.block(x, D, 1, 0.35);
      B.add(k, () => iso.box(x, D, 0, Math.min(1, W - x), 0.35, 12, { top: C.stone4, left: stub, right: stub }, k));
    }
    for (let y = 0; y < D + 0.35; y += 1) {
      const k = W + 0.17 + y + 0.5;
      B.block(W, y, 0.35, Math.min(1, D + 0.35 - y));
      B.add(k, () => iso.box(W, y, 0, 0.35, Math.min(1, D + 0.35 - y), 12, { top: C.stone4, left: stub, right: stub }, k));
    }
    for (const px of [DOOR0 - 0.3, DOOR1]) {
      const k = px + 0.15 + D + 0.2;
      B.block(px, D - 0.05, 0.3, 0.45);
      B.add(k, () => iso.box(px, D - 0.05, 0, 0.3, 0.45, 24, { top: C.stone5, left: stub, right: stub }, k, { edge: C.stone6 }));
    }
    B.add(-1.89e5, () => iso.box(DOOR0, D, 0, DOOR1 - DOOR0, 0.35, 1, { top: (wx, wy) => (frac(wx * 2) < 0.06 ? C.stone2 : C.stone4), left: C.stone2, right: C.stone2 }, -1.89e5));
  },
};
