// Goldmeadow Vale - Wayfarer's Crossroads. Two rutted roads cross around a little grassy island with a
// many-armed signpost and a lantern waystone. Madame Orrin's striped pavilion glows behind a table with
// a crystal ball; painted caravans are parked under strings of lanterns; travellers' tents circle a
// crackling campfire with a bubbling pot; a pedlar's stall, a trough and a notice board wait by the road.

import { C } from '../palette.js';
import { fbm, hash2, S } from '../raster.js';
import { lampPost, bush, pine } from '../exterior.js';
import { signpost, lanternString, marketStall, noticeBoard } from '../village.js';
import { barrel, crate, sack, post, darken } from '../props.js';
import { log, stump, rock, tallGrass } from '../forest.js';
import { meadowGround, roadDirt, campfire, tent, pavilion, caravan, hayBale } from '../fields.js';
import { HUM } from '../megaliths.js';

const OX = 480, OY = 100;
const X0 = 9, Y0 = 9;                 // the crossing
const meadow = meadowGround(11);
const roadX = roadDirt('x', Y0), roadY = roadDirt('y', X0);

function groundAt(wx, wy) {
  const isle = Math.hypot(wx - X0, wy - Y0);
  if (isle < 1.15) return hash2(Math.floor(wx * 12), Math.floor(wy * 12), 2) < 0.06 ? C.gold3 : (fbm(wx * 2, wy * 2, 3) > 0.5 ? C.grass4 : C.grass3);
  const wob = (fbm(wx * 0.9, wy * 0.9, 5) - 0.5) * 0.4;
  if (isle < 2.1 + wob) return roadX(wx, wy);                                  // the worn turning circle
  if (Math.abs(wy - Y0) < 1.05 + wob) return roadX(wx, wy);
  if (Math.abs(wx - X0) < 1.05 + wob) return roadY(wx, wy);
  if (Math.hypot(wx - 4.4, wy - 13.6) < 2.4 + wob) return hash2(Math.floor(wx * 10), Math.floor(wy * 10), 7) < 0.3 ? C.wood2 : C.wood3;   // trampled camp
  return meadow(wx, wy);
}

/** Iron tripod with a bubbling pot. */
function tripodPot(B, x, y) {
  const { iso, r } = B;
  const key = x + y + 0.1;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (const [dx, dy] of [[-9, 3], [9, 3], [0, -4]]) r.line(sx + dx, sy + dy, sx, sy - 26, C.stone1);
    r.line(sx, sy - 26, sx, sy - 16, C.stone2);
    r.ellipse(sx, sy - 10, 7, 6, (a, b, dx, dy) => (dy < -0.6 ? null : dx < -0.4 ? C.stone2 : C.stone1));
    r.hline(sx - 7, sx + 7, sy - 15, C.stone3);
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const [sx, sy] = iso.p(x, y, 0);
    rr.hline(sx - 6, sx + 6, sy - 15, C.fire1);
    for (let k = 0; k < 3; k++) { const ph = frac2(t * 1.3 + k * 0.33); if (ph < 0.7) rr.pset(sx - 4 + k * 4, sy - 16 - Math.floor(ph * 4), ph < 0.4 ? C.fire2 : C.sand3); }
  });
}
const frac2 = v => v - Math.floor(v);

/** Little round table with a crystal ball that swirls with light. */
function crystalTable(B, x, y) {
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    r.rect(sx - 1, sy - 18, 3, 18, C.wood1);
    r.ellipse(sx, sy - 20, 13, 6, (a, b, dx, dy) => (dy > 0.5 ? C.purp1 : C.purp2));                  // cloth
    for (let i = -13; i <= 13; i += 2) r.line(sx + i, sy - 18 + Math.abs(i) * -0.15, sx + i * 1.05, sy - 12, i & 2 ? C.purp2 : C.purp1);
    for (let i = -12; i <= 12; i += 4) r.pset(sx + i, sy - 12, C.gold3);                              // tassels
    r.ellipse(sx, sy - 22, 4, 2, C.gold1);                                                            // stand
  });
  B.anim(key + 0.01, (rr, t) => {
    rr.d = key + 0.01;
    const [sx, sy] = iso.p(x, y, 0);
    const cx = sx, cy = sy - 29;
    rr.em = 1;
    rr.ellipse(cx, cy, 6, 6, (a, b, dx, dy) => {
      const ang = Math.atan2(dy, dx), rad = Math.hypot(dx, dy);
      const swirl = Math.sin(ang * 2 + rad * 5 - t * 3);
      if (dx < -0.3 && dy < -0.3 && rad < 0.75) return C.white;
      return swirl > 0.5 ? C.pink2 : swirl > -0.2 ? C.purp4 : C.purp3;
    });
    rr.em = 0;
  });
  B.light(x, y, 30, 70, [0.9, 0.5, 1.2], 0.25);
}

/** Lantern waystone: a stone pillar with a lit niche. */
function waystone(B, x, y) {
  B.block(x - 0.2, y - 0.2, 0.4, 0.4);
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    iso.box(x - 0.2, y - 0.2, 0, 0.4, 0.4, 34, { top: C.stone4, left: (u, z) => (hash2(Math.floor(u * 10), Math.floor(z / 4), 3) < 0.25 ? C.moss : C.stone3), right: C.stone2 }, key, { edge: C.stone5 });
    iso.box(x - 0.26, y - 0.26, 34, 0.52, 0.52, 4, { top: C.stone5, left: C.stone4, right: C.stone2 }, key);
    r.d = key; r.em = 1;
    iso.wallQuad('y', y + 0.21, x - 0.1, x + 0.1, 18, 28, (sx, sy) => ((sx + sy) & 1 ? C.fire3 : C.fire2));
    r.em = 0;
  });
  B.light(x, y + 0.6, 24, 90, [1.1, 0.75, 0.38], 0.15);
}

/** Wooden water trough with a hitching rail. */
function trough(B, x, y) {
  B.block(x, y, 1.4, 0.5);
  const { iso } = B;
  const key = x + 0.7 + y + 0.25;
  B.add(key, () => {
    iso.box(x, y, 0, 1.4, 0.5, 10, { top: (wx, wy) => (wx > x + 0.08 && wx < x + 1.32 && wy > y + 0.08 && wy < y + 0.42 ? ((Math.floor(wx * 9) + Math.floor(wy * 9)) & 1 ? C.blue3 : C.blue2) : C.wood3), left: (u, z) => (frac2(z / 3.3) < 0.2 ? C.wood1 : C.wood3), right: C.wood2 }, key, { edge: C.wood4 });
  });
  post(B, x - 0.1, y - 0.6, 20, 0.14); post(B, x + 1.4, y - 0.6, 20, 0.14);
  B.add(x + y - 0.4, () => iso.box(x - 0.1, y - 0.6, 18, 1.64, 0.1, 2, { top: C.wood4, left: C.wood3, right: C.wood2 }, x + y - 0.4));
}

export const CROSSROADS = {
  id: 'gm_crossroads',
  name: "Wayfarer's Crossroads",
  origin: [OX, OY],
  ambient: [[0.44, 0.44, 0.62]],
  vignette: 0.55,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -14, y0: -14, x1: 32, y1: 32 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 70 && sy < 525;
  },
  focus: [X0, Y0],
  start: 'crossing',
  arrive: 'road_farm',
  pois: {
    crossing:     { x: 10.6, y: 10.6, label: 'the middle of the crossroads' },
    signpost:     { x: 9.9, y: 9.9, label: 'the many-armed signpost' },
    waystone:     { x: 8.0, y: 9.9, label: 'the lantern waystone (travellers leave a coin for luck)' },
    fortune:      { x: 5.8, y: 7.0, label: "the doorway of Madame Orrin's fortune-telling pavilion" },
    crystal_ball: { x: 7.2, y: 7.2, label: 'the table with the swirling crystal ball' },
    caravans:     { x: 14.6, y: 4.0, label: 'the painted caravans' },
    caravan_door: { x: 20.4, y: 5.0, label: 'the steps up to the red caravan' },
    campfire:     { x: 5.6, y: 12.6, label: 'the campfire, among the travellers' },
    tents:        { x: 2.6, y: 12.6, label: "the travellers' tents" },
    stall:        { x: 13.6, y: 13.4, label: "the pedlar's stall of jars and oddments" },
    notice_board: { x: 11.6, y: 15.8, label: 'the notice board (wanted posters, lost cats, a reward)' },
    trough:       { x: 16.0, y: 11.4, label: 'the water trough and hitching rail' },
    road_farm:    { x: -2.0, y: 9.0, label: 'the road north-west (back into the vale: the farm and the Hum Stones)' },
    road_bright:  { x: 9.0, y: -2.6, label: 'the road north-east (to Brightspire)' },
    road_sunscar: { x: 21.4, y: 9.0, label: 'the road south-east (to the Sunscar Expanse)' },
    road_hearth:  { x: 9.0, y: 21.0, label: 'the road south-west (to Hearthollow)' },
  },
  exits: [
    'the north-west road back to Tumbleweed Windmill Farm (gm_farm) or up the hill to the Hum Stones (gm_stones)',
    'the north-east road to Brightspire, the castle city (bs_courtyard)',
    'the south-east road into the Sunscar Expanse desert (ss_bazaar)',
    'the south-west road home to Hearthollow (hh_square)',
    "inside the fortune-teller's pavilion or a caravan (still this location - narrate the inside)",
  ],
  fx: [
    { type: 'embers', at: [4.4, 13.6, 10], rate: 6 },
    { type: 'smoke', at: [4.4, 13.6, 30], rate: 2, cols: ['stone4', 'stone3', 'stone5'] },
    { type: 'smoke', at: [12.8, 2.2, 112], rate: 1.2, cols: ['stone4', 'stone3'] },
    { type: 'fireflies', area: [-6, -6, 24, 24], n: 22, col: 'fire4' },
    { type: 'motes', area: [3.4, 3.4, 6, 6], rate: 1.5, cols: ['pink2', 'purp4', 'gold3'] },
    { type: 'leaves', area: [-6, -6, 26, 24], rate: 0.6, cols: ['gold2', 'wood4', 'grass4'] },
  ],

  build(B, iso) {
    B.zone = 0;
    B.add(-3e5, () => iso.box(-20, -20, -4, 64, 64, 4, { top: groundAt }, -3e5));

    // ---------------- the crossing ----------------
    signpost(B, X0, Y0, [{ dir: 'l', z: 40 }, { dir: 'r', z: 34 }, { dir: 'l', z: 28 }]);
    waystone(B, X0 - 0.8, Y0 + 0.4);
    for (const [x, y, s] of [[X0 + 0.5, Y0 - 0.6, 1], [X0 - 0.5, Y0 - 0.7, 2]]) tallGrass(B, x, y, 3, s, ['grass4', 'grass5', 'gold3', 'grass3']);
    lampPost(B, 6.6, 10.9, 54, 150); lampPost(B, 11.0, 6.6, 54, 150);

    // ---------------- the fortune-teller ----------------
    pavilion(B, 4.4, 4.2, 1.7, 36, ['purp2', 'gold2'], [1.0, 0.5, 1.1]);
    crystalTable(B, 6.6, 6.4);
    post(B, 7.3, 4.6, 52, 0.14); post(B, 3.0, 7.4, 46, 0.14);
    lanternString(B, [[3.07, 7.47, 46], [4.4, 4.2, 70], [7.37, 4.67, 52]], 0.7, 2);
    crate(B, 2.4, 2.0); barrel(B, 6.9, 2.4);

    // ---------------- caravans ----------------
    caravan(B, 12.2, 0.8, ['red2', 'gold2', 'teal2']);
    caravan(B, 18.4, 2.8, ['teal2', 'gold3', 'red2']);
    post(B, 16.2, 1.6, 50, 0.14);
    lanternString(B, [[13.0, 0.9, 62], [16.27, 1.67, 50], [19.2, 2.9, 62]], 0.6, 2);
    tent(B, 14.6, -3.4, 1.6, 2.0, 26, ['red3', 'red2', 'cream']);
    hayBale(B, 14.2, 5.4); sack(B, 15.0, 6.0, 'sand2'); barrel(B, 20.4, 6.4);

    // ---------------- the camp ----------------
    campfire(B, 4.4, 13.6);
    tripodPot(B, 5.4, 14.6);
    log(B, 2.6, 12.0, 2.2, 'x', 0.3); log(B, 2.0, 13.4, 1.8, 'y', 0.3); stump(B, 6.4, 12.4, 0.35, 7);
    tent(B, -0.4, 10.6, 1.8, 2.2, 28, ['sand2', 'sand3', 'sand1']);
    tent(B, 0.4, 15.4, 1.6, 2.0, 26, ['blue3', 'blue2', 'blue4']);
    caravan(B, -2.8, 14.0, ['purp2', 'gold2', 'red2']);
    sack(B, 2.4, 16.4, 'cream'); crate(B, 6.6, 16.0);

    // ---------------- pedlar, notice board, trough ----------------
    marketStall(B, 12.8, 12.0, 2.4, 1.1, { stripes: ['teal3', 'cream'], goods: 'jars' });
    noticeBoard(B, 11.0, 15.2);
    trough(B, 15.4, 10.8);
    barrel(B, 15.6, 12.6); crate(B, 16.4, 13.0);

    // ---------------- pines behind, hedgerows in front ----------------
    for (const [x, y, h, s] of [[-4.6, 5.2, 84, 3], [-7.4, 9.6, 70, 6], [0.4, 1.2, 92, 9], [13.4, -5.6, 88, 2], [16.4, -4.2, 74, 12], [20.6, 0.4, 70, 5]]) pine(B, x, y, h, s);
    for (const [x, y, s] of [[18, 17.6, 1.6], [20.4, 16, 1.3], [-3, 21, 1.5], [-5.4, 19.6, 1.2], [22.6, 13.4, 1.3], [2.6, 21.6, 1.2]]) bush(B, x, y, s, ['grass1', 'grass2', 'grass3', 'grass4']);
    for (let i = 0; i < 40; i++) {
      const x = -10 + hash2(i, 1, 51) * 38, y = -10 + hash2(i, 2, 51) * 38;
      const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
      if (sx < 10 || sx > 950 || sy < 30 || sy > 530) continue;
      if (Math.abs(x - X0) < 2 || Math.abs(y - Y0) < 2) continue;
      const busy = [[4.4, 4.2, 3.2], [16, 3.2, 4.4], [3, 13.6, 4.4], [14, 12.6, 3.4], [11, 15.2, 1.4]];
      if (busy.some(([a, b, rr]) => Math.hypot(x - a, y - b) < rr)) continue;
      if (i % 3 === 0) bush(B, x, y, 0.7 + hash2(i, 3, 51) * 0.5); else tallGrass(B, x, y, 3, i, ['gold2', 'grass4', 'sand2', 'grass3']);
    }
    rock(B, 6.4, 18.6, 0.8, 3, false); rock(B, 19.6, 8.2, 0.7, 6, false);
  },
};
