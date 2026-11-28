// Saltmere Port - Barnacle Docks. A harbour basin between two stone quays: plank piers on stilts, a
// fishing cog being loaded by a creaking crane, rowboats bobbing, a sailboat coming in with its sail
// full, buoys blinking in the dark water, a warehouse, the harbour master's house, a fish market of
// nets, pots and drying racks, gulls on every bollard.

import { C } from '../palette.js';
import { hash2 } from '../raster.js';
import { EXT, house, houseWall, lampPost, hangingSign } from '../exterior.js';
import { marketStall } from '../village.js';
import { barrel, crate, sack, post } from '../props.js';
import { waterArea } from '../forest.js';
import { SEA, quayWall, pier, bollard, ropeCoil, lobsterPots, netRack, fishRack, gull, buoy, boat, crane } from '../coast.js';

const OX = 480, OY = 100;
const QX = 7, QY = 7, ZW = -14;                // quay lines and the water level
const isSea = (x, y) => x > QX && y > QY;
const PIERS = [[QX, 13, 13.2, 14.6], [13, QY, 14.6, 11.6]];
const onPier = (x, y) => PIERS.some(([a, b, c, d]) => x > a && x < c && y > b && y < d);

function groundAt(wx, wy) {
  if (isSea(wx, wy)) return null;
  const qd = Math.min(wx < QX && wy > QY ? QX - wx : 99, wy < QY && wx > QX ? QY - wy : 99, Math.hypot(QX - wx, QY - wy));
  if (qd < 0.35) return Math.floor((wx + wy) * 2.2) & 1 ? C.stone4 : C.stone5;              // quay coping
  return EXT.cobble(wx, wy);
}

export const DOCKS = {
  id: 'sm_docks',
  name: 'Barnacle Docks',
  origin: [OX, OY],
  ambient: [[0.4, 0.44, 0.64]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -12, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 120 || sy > 525) return false;
    return !isSea(x, y) || onPier(x, y);
  },
  focus: [9, 9],
  start: 'quay',
  arrive: 'road_town',
  pois: {
    quay:          { x: 5.4, y: 5.4, label: 'the corner of the quay' },
    pier_left:     { x: 12.4, y: 13.8, label: 'the end of the west pier' },
    pier_right:    { x: 13.8, y: 10.8, label: 'the end of the east pier' },
    cog:           { x: 15.6, y: 9.4, label: 'beside the fishing cog, the Merry Herring' },
    rowboat:       { x: 12.4, y: 9.4, label: 'the rowboat tied at the east pier (it could row to the sea caves)' },
    crane:         { x: 15.4, y: 5.4, label: 'the dockside crane' },
    warehouse:     { x: 11.6, y: 4.8, label: 'the big warehouse door' },
    harbour_master:{ x: 3.2, y: 8.4, label: "the harbour master's door (he's very loud)" },
    fish_market:   { x: 4.4, y: 12.8, label: 'the fish market stall' },
    nets:          { x: 3.6, y: 17.6, label: 'the nets drying by the water' },
    crates:        { x: 14.2, y: 5.6, label: 'the stacked cargo crates' },
    road_town:     { x: 2.4, y: 2.4, label: 'the road up into Saltmere town' },
    path_light:    { x: 1.6, y: 19.6, label: "the cliff path west (to Gull's Rest Lighthouse)" },
  },
  exits: [
    "the cliff path west to Gull's Rest Lighthouse (sm_lighthouse)",
    "by rowboat, out along the cliffs to the Smuggler's Grotto (sm_grotto)",
    'up the road into town and inland toward Hearthollow (hh_square) or the Whisperpine Wilds (wp_glade)',
    "into the warehouse or the harbour master's house (still this location - narrate the inside)",
  ],
  fx: [
    { type: 'birds', area: [-4, -6, 22, 10] },
    { type: 'smoke', at: [0.2, 7.4, 120], rate: 1.5, cols: ['stone4', 'stone3'] },
    { type: 'motes', area: [8, 8, 22, 22], rate: 0.8, cols: ['ghost2', 'blue6'] },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, isSea, QX, QY, 34, 34, { z: ZW, flow: [0.05, 0.08], cols: SEA });
    B.add(-3e5, () => iso.box(-20, -20, -4, 60, 60, 4, { top: groundAt }, -3e5));
    quayWall(B, 'x', QX, QY, 34, ZW, 0);
    quayWall(B, 'y', QY, QX, 34, ZW, 0);
    B.light(12, 12, 140, 340, [0.28, 0.34, 0.6], 0);                              // moonlight on the basin

    // ---------------- piers, boats, buoys ----------------
    pier(B, ...PIERS[0], 0, ZW);
    pier(B, ...PIERS[1], 0, ZW);
    boat(B, 16.6, 7.4, 4.6, { W: 1.7, fb: 16, zw: ZW, hull: ['red2', 'red0', 'cream'], mast: 120, sail: 'furled', flag: 'blue4', lantern: true, seed: 1 });
    boat(B, 11.6, 7.8, 2.4, { W: 0.9, fb: 9, zw: ZW, hull: ['teal2', 'teal1', 'white'], seed: 2 });
    boat(B, 10.2, 15.0, 2.2, { W: 0.85, fb: 9, zw: ZW, hull: ['wood3', 'wood1', 'gold2'], seed: 3 });
    boat(B, 21.2, 8.8, 3.6, { W: 1.3, fb: 13, zw: ZW, hull: ['blue3', 'blue1', 'white'], mast: 84, sail: 'set', sailCols: ['cream', 'red3'], flag: 'gold3', seed: 4 });
    buoy(B, 17.4, 17.6, ZW, 'red3', 1); buoy(B, 12.4, 19.4, ZW, 'white', 2); buoy(B, 19.6, 15.2, ZW, 'red3', 3);
    for (const [x, y] of [[13.1, 11.4], [14.4, 11.4], [12.9, 13.1], [12.9, 14.4]]) post(B, x, y, 14, 0.14);
    gull(B, 13.17, 11.47, 14, 1); gull(B, 12.97, 14.47, 14, 2);

    // ---------------- quayside ----------------
    for (const y of [8.4, 10.6, 16.4, 18.6]) bollard(B, QX - 0.35, y);
    for (const x of [8.6, 10.6, 15.6, 18.6]) bollard(B, x, QY - 0.35);
    gull(B, QX - 0.35, 16.4, 10, 3); gull(B, 18.6, QY - 0.35, 10, 4);
    ropeCoil(B, 6.2, 11.2); ropeCoil(B, 9.6, 6.3);
    lampPost(B, 6.2, 6.2, 56, 160); lampPost(B, 6.3, 14.8, 52, 130); lampPost(B, 14.8, 6.3, 52, 130);

    // ---------------- the warehouse + crane ----------------
    house(B, 9.4, 0.0, 4.6, 4.2, {
      h: 50, R: 24, ridge: 'x', wall: houseWall(['stone4', 'stone3', 'stone5'], ['wood1', 'wood0']), roof: ['stone3', 'stone2', 'stone4', 'stone1'],
      windows: [{ face: 'left', u0: 9.9, u1: 10.7, z0: 30, z1: 40, lit: false }, { face: 'left', u0: 12.8, u1: 13.6, z0: 30, z1: 40, lit: true }, { face: 'right', u0: 1.0, u1: 2.0, z0: 20, z1: 30, lit: false }],
      door: { face: 'left', u0: 11.1, u1: 12.3 },
    });
    hangingSign(B, 12.8, 4.5, 38, 'x', ['wood3', 'teal3']);
    crane(B, 16.6, 5.4, 96, 2.8);
    crate(B, 14.2, 4.4); crate(B, 14.9, 4.5); crate(B, 14.5, 4.5, 11); crate(B, 13.6, 5.4, 0, 0.6);
    barrel(B, 8.4, 4.8); barrel(B, 8.9, 5.3); barrel(B, 8.5, 5.5, 0, 0.9); sack(B, 10.0, 5.6, 'sand2'); sack(B, 10.5, 5.8, 'cream');

    // ---------------- harbour master's house ----------------
    house(B, -1.6, 6.4, 4.0, 4.6, {
      h: 52, R: 28, ridge: 'y', wall: houseWall(['ghost3', 'ghost2', 'stone5'], ['blue1', 'blue0']), roof: ['blue2', 'blue1', 'blue3', 'blue0'], chimney: [0.0, 7.1],
      windows: [{ face: 'right', u0: 6.8, u1: 7.7, z0: 18, z1: 30, lit: true, shutters: true }, { face: 'right', u0: 9.6, u1: 10.5, z0: 18, z1: 30, lit: true, shutters: true, box: true },
        { face: 'right', u0: 7.0, u1: 7.8, z0: 38, z1: 47, lit: true }, { face: 'left', u0: -0.8, u1: 0.2, z0: 18, z1: 30, lit: false, shutters: true }],
      door: { face: 'right', u0: 8.2, u1: 9.1 },
    });
    hangingSign(B, 2.8, 9.9, 40, 'y', ['wood3', 'gold2']);
    B.light(3.4, 8.6, 24, 70, [1.0, 0.66, 0.32], 0.06);

    // ---------------- the town crowding down to the water ----------------
    const WB = houseWall(['sand3', 'sand2', 'sand1'], ['wood1', 'wood0']), WW = houseWall(['cream', 'sand3', 'sand2'], ['wood2', 'wood1']);
    house(B, 0.4, 0.2, 4.6, 4.0, {                                                   // the Salty Barnacle
      h: 52, R: 28, ridge: 'x', wall: WW, roof: ['red2', 'red1', 'red3', 'red0'], chimney: [1.2, 0.8],
      windows: [{ face: 'left', u0: 0.9, u1: 1.9, z0: 16, z1: 28, lit: true, box: true }, { face: 'left', u0: 3.6, u1: 4.6, z0: 16, z1: 28, lit: true, box: true },
        { face: 'left', u0: 1.0, u1: 1.8, z0: 36, z1: 46, lit: true }, { face: 'right', u0: 1.4, u1: 2.4, z0: 16, z1: 28, lit: true }],
      door: { face: 'left', u0: 2.4, u1: 3.2 },
    });
    hangingSign(B, 3.6, 4.5, 40, 'x', ['wood3', 'red3']);
    house(B, 5.6, -4.4, 3.4, 4.0, { h: 46, R: 24, ridge: 'y', wall: WB, roof: ['teal2', 'teal1', 'teal3', 'blue0'], windows: [{ face: 'left', u0: 6.2, u1: 7.0, z0: 16, z1: 27, lit: false, shutters: true }, { face: 'right', u0: -3.4, u1: -2.5, z0: 16, z1: 27, lit: true }] });
    house(B, -5.6, 2.6, 4.0, 3.4, { h: 44, R: 26, ridge: 'x', wall: WB, roof: ['stone3', 'stone2', 'stone4', 'stone1'], chimney: [-4.6, 3.0], windows: [{ face: 'right', u0: 3.2, u1: 4.0, z0: 16, z1: 27, lit: true, shutters: true }, { face: 'left', u0: -4.4, u1: -3.4, z0: 16, z1: 27, lit: false }] });
    house(B, -6.4, 12.4, 3.6, 4.4, { h: 42, R: 24, ridge: 'y', wall: WW, roof: ['red2', 'red1', 'red3', 'red0'], windows: [{ face: 'right', u0: 13.2, u1: 14.1, z0: 15, z1: 26, lit: true, box: true }] });
    house(B, 18.6, 0.4, 3.8, 3.2, { h: 34, R: 20, ridge: 'x', wall: houseWall(['wood3', 'wood2', 'wood4'], ['wood1', 'wood0']), roof: ['stone3', 'stone2', 'stone4', 'stone1'], door: { face: 'left', u0: 19.6, u1: 20.8 } });   // boat shed
    lampPost(B, 5.4, 4.8, 54, 130);
    barrel(B, -1.6, 4.9); crate(B, -2.3, 5.1); netRack(B, 17.6, 4.2, 1.4);

    // ---------------- fish market on the west quay ----------------
    marketStall(B, 2.6, 12.0, 2.4, 1.1, { stripes: ['blue3', 'cream'], goods: 'jars' });
    fishRack(B, 1.8, 15.0, 1.6); lobsterPots(B, 5.4, 16.6); lobsterPots(B, 4.6, 10.4, 2);
    netRack(B, 2.0, 18.4, 1.8);
    barrel(B, 5.4, 13.6); barrel(B, 5.8, 14.2, 0, 0.9); crate(B, 1.4, 12.2, 0, 0.6);
    gull(B, 5.4, 13.6, 20, 5);
  },
};
