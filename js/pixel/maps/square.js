// Hearthollow - Lantern Square. The village green: a cobbled plaza with a wishing fountain, strings
// of festival lanterns, market stalls, the notice board, the Sleeping Griffin's front door, the
// sewer grate down to the Underhollow, and roads leading out to the rest of Aldermere.

import { C } from '../palette.js';
import { fbm } from '../raster.js';
import { EXT, ground, house, houseWall, lampPost, pine, bush, fence, cart, streetBench, hangingSign } from '../exterior.js';
import { fountain, lanternString, marketStall, noticeBoard, oak, signpost, grate, planter, plazaRing } from '../village.js';
import { barrel, crate, post, sack } from '../props.js';

const OX = 480, OY = 100;
const CX = 8, CY = 8, PLAZA = 6.6;

/** Which ground is where. */
function groundAt(wx, wy) {
  const d = Math.hypot(wx - CX, wy - CY);
  const ring = plazaRing(CX, CY, PLAZA - 1.1, PLAZA)(wx, wy);
  if (ring != null) return ring;
  if (d < PLAZA) return EXT.cobble(wx, wy);
  const wob = (fbm(wx * 0.5, wy * 0.5, 4) - 0.5) * 0.9;
  const dr = Math.min(Math.abs(wy - CY), Math.abs(wx - CX)) - wob;
  if (dr < 1.5) {                                                   // packed dirt road with wheel ruts
    const along = Math.abs(wy - CY) < Math.abs(wx - CX) ? Math.abs(wy - CY) : Math.abs(wx - CX);
    if (Math.abs(along - 0.7) < 0.09) return C.wood1;
    return EXT.dirt(wx, wy);
  }
  if (dr < 1.9) return fbm(wx * 3, wy * 3, 2) > 0.45 ? EXT.dirt(wx, wy) : EXT.grass(wx, wy);
  return EXT.grass(wx, wy);
}

export const SQUARE = {
  id: 'hh_square',
  name: 'Lantern Square',
  origin: [OX, OY],
  ambient: [[0.42, 0.42, 0.62], [0.42, 0.42, 0.62]],
  vignette: 0.55,
  size: [16, 16],
  time: 'night',
  exterior: [0, 1],
  zoneAt: () => 0,
  heightAt: () => 0,
  // walk anywhere that's on screen (buildings and props block themselves)
  nav: { x0: -10, y0: -10, x1: 28, y1: 28 },
  walkable(x, y) { const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12; return sx > 40 && sx < 920 && sy > 70 && sy < 520; },
  focus: [CX, CY],
  start: 'center',
  arrive: 'center',
  pois: {
    center:       { x: 8.0, y: 12.6, label: 'the middle of the square, in front of the fountain' },
    fountain:     { x: 9.8, y: 10.2, label: 'the edge of the wishing fountain' },
    tavern_door:  { x: 13.6, y: 1.9, label: 'the front door of the Sleeping Griffin tavern' },
    notice_board: { x: 3.9, y: 4.0, label: 'the village notice board' },
    fruit_stall:  { x: 12.4, y: 6.0, label: 'the fruit stall' },
    bakery_stall: { x: 3.6, y: 13.6, label: 'the bakery stall' },
    sewer_grate:  { x: 13.4, y: 12.6, label: 'the iron sewer grate (down to the Underhollow)' },
    bench:        { x: 5.0, y: 11.0, label: 'a bench by the fountain' },
    north_road:   { x: -2.5, y: 8.0, label: 'the north road (to Whisperpine Wilds)' },
    east_road:    { x: 8.0, y: -2.6, label: 'the east road (to Goldmeadow Vale)' },
    south_road:   { x: 8.0, y: 19.5, label: 'the south road (to Saltmere Port)' },
    chapel_lane:  { x: 19.5, y: 8.0, label: 'the lane to the Chapel of Saint Wren' },
    garden:       { x: 15.0, y: 15.0, label: 'the little garden with the old oak' },
  },
  exits: ['the Sleeping Griffin (hh_tavern) through its front door', 'the chapel lane (hh_chapel)', 'the sewer grate down to the Underhollow (hh_sewers)', 'the north, east and south roads out of the village'],
  fx: [
    { type: 'fireflies', area: [12, 12, 22, 22], n: 14, col: 'grass6' },
    { type: 'fireflies', area: [-6, 12, 4, 22], n: 8, col: 'fire4' },
    { type: 'leaves', area: [-2, -2, 20, 20], rate: 1.2 },
    { type: 'motes', area: [-8, -8, 2, 4], rate: 0.6, cols: ['purp3', 'purp2', 'purp1'] },   // a hint of the Gloam at the edge of town
    { type: 'birds', area: [-10, 0, 0, 10] },
  ],

  build(B, iso) {
    B.zone = 0;
    ground(B, -16, -16, 34, 34, groundAt);

    // ---------- houses around the square ----------
    const W1 = houseWall(['cream', 'sand3', 'sand2'], ['wood2', 'wood1']);
    const W2 = houseWall(['sand3', 'sand2', 'sand1'], ['wood1', 'wood0']);
    const W3 = houseWall(['ghost3', 'ghost2', 'stone5'], ['wood2', 'wood1']);
    house(B, -5, -5, 6, 5, { h: 48, R: 30, ridge: 'x', wall: W1, roof: ['red2', 'red1', 'red3', 'red0'], chimney: [-3.5, -4.4],
      windows: [{ face: 'left', u0: -3.8, u1: -2.6, z0: 18, z1: 30, lit: true, shutters: true, box: true }, { face: 'left', u0: -0.6, u1: 0.4, z0: 18, z1: 30, lit: false, shutters: true },
        { face: 'right', u0: -3.5, u1: -2.5, z0: 18, z1: 30, lit: true }], door: { face: 'left', u0: -2.0, u1: -1.0 } });
    house(B, -11, -2, 5, 5, { h: 44, R: 28, ridge: 'y', wall: W2, roof: ['stone3', 'stone2', 'stone4', 'stone1'],
      windows: [{ face: 'right', u0: -0.8, u1: 0.3, z0: 16, z1: 28, lit: true, shutters: true, box: true }, { face: 'left', u0: -9.5, u1: -8.5, z0: 16, z1: 28, lit: false }], door: { face: 'right', u0: 1.0, u1: 2.0 } });
    // the Sleeping Griffin (front of the tavern)
    house(B, 11, -4.5, 7, 5, { h: 54, R: 34, ridge: 'x', wall: houseWall(['cream', 'sand3', 'sand2'], ['wood1', 'wood0']), roof: ['red1', 'red0', 'red2', 'ink'], chimney: [16.6, -4.0],
      windows: [{ face: 'left', u0: 11.5, u1: 12.6, z0: 16, z1: 28, lit: true, box: true }, { face: 'left', u0: 15.3, u1: 16.4, z0: 16, z1: 28, lit: true, box: true },
        { face: 'left', u0: 11.6, u1: 12.5, z0: 36, z1: 46, lit: true }, { face: 'left', u0: 15.4, u1: 16.3, z0: 36, z1: 46, lit: false, shutters: true },
        { face: 'right', u0: -3.5, u1: -2.4, z0: 16, z1: 28, lit: true }, { face: 'right', u0: -1.5, u1: -0.4, z0: 16, z1: 28, lit: true }],
      door: { face: 'left', u0: 13.3, u1: 14.5 } });
    hangingSign(B, 14.9, 0.55, 40, 'x', ['wood3', 'gold2']);
    B.light(13.9, 1.6, 30, 90, [1.0, 0.66, 0.32], 0.1);                      // light spilling from the door
    house(B, 9.5, -12, 5, 5, { h: 46, R: 30, ridge: 'y', wall: W3, roof: ['teal2', 'teal1', 'teal3', 'blue0'],
      windows: [{ face: 'left', u0: 10.2, u1: 11.2, z0: 16, z1: 28, lit: true, shutters: true }] });
    house(B, 18, 1.5, 5, 4, { h: 42, R: 26, ridge: 'y', wall: W2, roof: ['red2', 'red1', 'red3', 'red0'], chimney: [21.5, 2.2],
      windows: [{ face: 'left', u0: 18.6, u1: 19.6, z0: 15, z1: 26, lit: true, box: true }, { face: 'left', u0: 21.0, u1: 22.0, z0: 15, z1: 26, lit: false, shutters: true }], door: { face: 'left', u0: 20.0, u1: 20.8 } });
    house(B, -6, 11, 5, 5, { h: 46, R: 30, ridge: 'x', wall: W1, roof: ['teal2', 'teal1', 'teal3', 'blue0'], chimney: [-4.6, 11.6],
      windows: [{ face: 'right', u0: 11.6, u1: 12.6, z0: 16, z1: 28, lit: true, shutters: true, box: true }, { face: 'right', u0: 14.0, u1: 15.0, z0: 16, z1: 28, lit: false, shutters: true }, { face: 'left', u0: -4.5, u1: -3.5, z0: 16, z1: 28, lit: true }],
      door: { face: 'right', u0: 13.0, u1: 13.7 } });
    house(B, 0.5, 17, 5, 4.5, { h: 42, R: 28, ridge: 'y', wall: W3, roof: ['red2', 'red1', 'red3', 'red0'],
      windows: [{ face: 'right', u0: 17.8, u1: 18.8, z0: 15, z1: 26, lit: true, box: true }, { face: 'left', u0: 1.3, u1: 2.3, z0: 15, z1: 26, lit: false, shutters: true }] });

    // ---------- the fountain + festival lanterns ----------
    fountain(B, CX, CY, 1.8);
    const poles = [[2.6, 2.6], [13.4, 2.6], [2.6, 13.4], [13.4, 13.4]];
    for (const [px, py] of poles.slice(0, 3)) {   // no front pole: it would stand in front of the fountain
      post(B, px, py, 58, 0.16);
      B.add(px + py + 0.2, () => iso.box(px - 0.08, py - 0.08, 0, 0.32, 0.32, 4, { top: C.stone3, left: C.stone2, right: C.stone1 }, px + py + 0.2));
    }
    for (const [px, py] of [poles[1], poles[2]]) lanternString(B, [[px + 0.08, py + 0.08, 56], [CX, CY, 52]], 0.8, 2);   // side poles only: the front/back ones would run straight up the screen
    lanternString(B, [[2.68, 2.68, 56], [13.48, 2.68, 56]], 0.9, 3);
    lanternString(B, [[2.68, 13.48, 56], [2.68, 2.68, 56]], 0.9, 3);

    // ---------- market + village life ----------
    marketStall(B, 11.0, 3.7, 2.4, 1.1, { stripes: ['red3', 'cream'], goods: 'fruit' });
    marketStall(B, 2.0, 11.4, 2.4, 1.1, { stripes: ['blue3', 'cream'], goods: 'bread' });
    noticeBoard(B, 3.2, 3.2);
    streetBench(B, 4.6, 10.4, 1.4); streetBench(B, 10.4, 4.6, 1.4);
    grate(B, 12.9, 11.9, 1.0, 1.0);
    lampPost(B, 5.2, 0.6, 52, 130); lampPost(B, 0.6, 5.2, 52, 120); lampPost(B, 15.6, 10.6, 52, 130); lampPost(B, 10.6, 15.6, 52, 130);
    barrel(B, 10.6, 0.6); barrel(B, 11.2, 0.9, 0, 0.9); crate(B, 17.5, 0.2); sack(B, 13.4, 5.5, 'sand2'); sack(B, 1.6, 13.3, 'sand3');
    cart(B, 15.2, 5.6);
    signpost(B, 9.9, 16.6, [{ dir: 'l', z: 34 }, { dir: 'r', z: 27 }]);
    signpost(B, 16.6, 9.9, [{ dir: 'r', z: 33 }]);

    // ---------- front garden (keeps the bottom of the screen low) ----------
    planter(B, 11.4, 14.6, 1.6, 0.6); planter(B, 14.6, 11.4, 0.6, 1.6, ['purp4', 'gold3', 'white']);
    planter(B, 3.0, 15.4, 1.4, 0.6, ['gold3', 'red3', 'white']);
    oak(B, 18.5, 16.5, 70, 3); oak(B, 22, 10.5, 60, 5); oak(B, -3.5, 22.5, 66, 7);
    bush(B, 16.2, 18.6, 1.2); bush(B, 20.5, 13.6, 1.0); bush(B, 13.6, 20.4, 1.1); bush(B, -1.0, 19.0, 1.0); bush(B, 1.8, 22.6, 1.2);
    fence(B, 'x', 12.2, 16.2, 19.4, 12);
    fence(B, 'y', 12.2, 16.2, 19.4, 12);
    // trees beyond the houses
    pine(B, -9, -9, 78, 1); pine(B, -1, -11, 70, 2); pine(B, 4.5, -12, 74, 3); pine(B, -13, 4, 72, 4); pine(B, 16, -9, 70, 5); pine(B, -12, 10, 68, 6);
    bush(B, -6.6, 2.4, 1.1); bush(B, 6.8, -6.2, 1.0); bush(B, 17.4, -1.0, 0.9);
  },
};
