// Lanternfall - The Gloamreach: The Ashen Hush. Where the Gloam began. A silent grey wasteland under
// falling ash: the old Lantern Road lined with dead lamp posts, a huge dead tree hung with lost
// lanterns, the ruins of a forgotten village, travellers who stood still so long they turned to
// grey stone, a pool of purple mist that makes you forget, black obsidian spikes - and somewhere, a
// small camp that looks a lot like Pip's.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { crate, sack, barrel, frac } from '../props.js';
import { waterArea, bareTree, rock } from '../forest.js';
import { statue } from '../chapel.js';
import { crystals } from '../cave.js';
import { tent } from '../fields.js';
import { signpost } from '../village.js';
import { ashGround, lanternRoad, deadLamp, lostLanterns, lanternTree, ruinWall, chimney, moths, gloamFire } from '../gloam.js';

const OX = 480, OY = 64;
const ROAD = [10.4, 12.0];
const POOL = [17.6, 15.6, 2.6, 1.7];
const inPool = (x, y) => Math.hypot((x - POOL[0]) / POOL[2], (y - POOL[1]) / POOL[3]) + (fbm(x * 0.9, y * 0.9, 3) - 0.5) * 0.35 < 1;
const ash = ashGround(7);
const road = lanternRoad(ROAD[0], ROAD[1], 5);

function groundAt(wx, wy) {
  if (inPool(wx, wy)) return null;
  const pr = Math.hypot((wx - POOL[0]) / POOL[2], (wy - POOL[1]) / POOL[3]);
  if (pr < 1.25) return hash2(Math.floor(wx * 10), Math.floor(wy * 10), 2) < 0.4 ? C.purp1 : C.stone1;     // stained ground round the pool
  const r = road(wx, wy);
  if (r) return r;
  if (wx > 1.2 && wx < 5.6 && wy > 11.4 && wy < 15.8) {                                   // the floor of the ruined house
    const fu = frac(wx * 1.6), fv = frac(wy * 1.6);
    if (fbm(wx, wy, 9) > 0.58) return ash(wx, wy);
    return fu < 0.08 || fv < 0.08 ? C.ink : hash2(Math.floor(wx * 1.6), Math.floor(wy * 1.6), 4) < 0.5 ? C.wood0 : C.stone1;
  }
  return ash(wx, wy);
}

export const WASTES = {
  id: 'gr_wastes',
  name: 'The Ashen Hush',
  origin: [OX, OY],
  ambient: [[0.44, 0.4, 0.55]],
  vignette: 0.7,
  size: [18, 18],
  time: 'night',
  weather: 'ash',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: () => 0,
  nav: { x0: -4, y0: -4, x1: 28, y1: 28 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    return sx > 30 && sx < 930 && sy > 40 && sy < 525 && !inPool(x, y);
  },
  focus: [10, 10],
  start: 'road',
  arrive: 'road_in',
  pois: {
    road_in:     { x: 11.2, y: 22.0, label: 'where the old Lantern Road comes in from the living lands' },
    road:        { x: 11.2, y: 12.0, label: 'on the old Lantern Road, between the dead lamp posts' },
    road_out:    { x: 11.2, y: 1.0, label: 'where the road climbs on toward the Obsidian Spire' },
    signpost:    { x: 13.2, y: 7.2, label: 'a leaning signpost; most of the words have been scratched out' },
    tree:        { x: 6.2, y: 8.0, label: 'beneath the Lantern Tree, hung with lost lanterns' },
    ruins:       { x: 3.4, y: 13.6, label: 'the ruins of a forgotten house (only the chimney still stands)' },
    statues:     { x: 15.0, y: 11.0, label: 'a group of travellers who stood still so long they turned to grey stone' },
    pool:        { x: 15.0, y: 15.0, label: 'the edge of the Forgetting Pool (purple mist; do not drink)' },
    obsidian:    { x: 16.6, y: 4.6, label: 'a cluster of black obsidian spikes humming with Gloam' },
    camp:        { x: 4.4, y: 19.8, label: 'a little abandoned camp (a tiny tent, a goblin-sized backpack)' },
    gloam_fire:  { x: 8.0, y: 4.0, label: 'a ring of cold stones round a purple fire that gives no warmth' },
  },
  exits: [
    'back down the Lantern Road toward Brightspire and the living lands (bs_courtyard)',
    'on up the road to the Gate of the Obsidian Spire (gr_gate)',
  ],
  fx: [
    { type: 'motes', area: [15, 13.5, 20.2, 17.6], rate: 2.2, cols: ['purp3', 'purp4', 'pink2'] },
    { type: 'motes', area: [15.2, 2.8, 18.6, 6.0], rate: 1.2, cols: ['purp3', 'purp2'] },
    { type: 'dust', area: [-2, -2, 24, 24], n: 30, zmax: 90, col: 'stone4' },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, inPool, POOL[0] - POOL[2] - 1, POOL[1] - POOL[3] - 1, POOL[0] + POOL[2] + 1, POOL[1] + POOL[3] + 1,
      { flow: [0.1, 0.05], cols: { deep: 'purp0', mid: 'purp1', hi: 'purp2', glint: 'purp4', shore: 'stone1' } });
    B.add(-3e5, () => iso.box(-24, -24, -4, 72, 72, 4, { top: groundAt }, -3e5));
    B.light(POOL[0], POOL[1], 4, 170, [0.7, 0.38, 1.0], 0.12);

    // ---------------- the old Lantern Road ----------------
    for (const [y, side, tilt] of [[-2, 0, 0], [2, 1, 0], [6, 0, 0.12], [10, 1, 0], [14, 0, 0], [18, 1, -0.15], [22, 0, 0]]) {
      deadLamp(B, side ? ROAD[1] + 0.4 : ROAD[0] - 0.5, y, 62, Math.round(y + 3), tilt);
    }
    signpost(B, 12.8, 7.0, [{ dir: 'r', z: 34 }, { dir: 'l', z: 27 }]);

    // ---------------- the Lantern Tree ----------------
    lanternTree(B, 6.2, 6.8, 160, 4);
    lostLanterns(B, [
      { x: 4.4, y: 9.4, z: 70 }, { x: 8.6, y: 4.6, z: 96 }, { x: 7.8, y: 9.8, z: 58 }, { x: 3.0, y: 6.0, z: 110 },
      { x: 13.8, y: 10.0, z: 80 }, { x: 9.4, y: 14.4, z: 64 }, { x: 15.0, y: 7.6, z: 120 }, { x: 2.6, y: 17.0, z: 76 },
      { x: 19.6, y: 9.6, z: 90 }, { x: 13.2, y: 18.4, z: 52, s: 0.8 },
    ], 2);
    moths(B, 6.4, 7.2, 92, 1.2, 7, 3);

    // ---------------- dead trees ----------------
    for (const [x, y, h, s] of [[1.4, 3.0, 96, 1], [0.6, 9.4, 80, 2], [15.4, 1.0, 88, 5], [20.6, 4.0, 70, 6], [7.6, 20.2, 84, 7], [2.2, 22.6, 66, 8], [21.4, 13.6, 76, 9], [14.0, 21.6, 60, 10]]) {
      bareTree(B, x, y, h, s, ['stone1', 'stone2', 'stone0'], 5);
    }
    for (const [x, y, s] of [[9.0, 11.0, 0.5], [19.0, 19.0, 0.8], [5.0, 3.4, 0.6], [22.0, 8.0, 0.7]]) rock(B, x, y, s, Math.round(x * 5), false);

    // ---------------- the forgotten house ----------------
    ruinWall(B, 'x', 1.2, 5.6, 11.2, 46, 3);
    ruinWall(B, 'y', 11.2, 15.8, 1.0, 40, 4);
    ruinWall(B, 'x', 1.2, 3.0, 15.8, 22, 6);
    chimney(B, 1.2, 11.4, 92, 2);
    crate(B, 4.6, 14.6, 0, 0.6); barrel(B, 2.4, 13.0, 0, 0.8);
    B.add(3.6 + 13.6, () => {                                                          // a little ash-grey rocking horse left behind
      const [sx, sy] = iso.p(3.6, 13.6, 0); B.r.d = 17.2;
      B.r.ellipse(sx, sy, 6, 2, (a, b, dx, dy) => (dy > 0.2 ? C.stone2 : null));
      B.r.rect(sx - 4, sy - 9, 9, 4, C.stone4); B.r.rect(sx + 3, sy - 13, 3, 5, C.stone4); B.r.pset(sx + 5, sy - 12, C.ink);
      B.r.line(sx - 3, sy - 5, sx - 4, sy - 1, C.stone3); B.r.line(sx + 3, sy - 5, sx + 4, sy - 1, C.stone3); B.r.line(sx - 4, sy - 9, sx - 6, sy - 6, C.stone3);
    });

    // ---------------- the stone travellers ----------------
    statue(B, 14.6, 9.6, { race: 'human', hair: 'white', hairStyle: 'long', outfit: { main: 'stone4', cape: 'stone3', hat: 'hood' } }, { ped: 3, scale: 1.25 });
    statue(B, 15.8, 10.4, { race: 'dwarf', outfit: { main: 'stone4', weapon: 'hammer' } }, { ped: 3, scale: 1.25 });
    statue(B, 15.0, 11.4, { race: 'elf', hairStyle: 'long', outfit: { main: 'stone4', robe: true } }, { ped: 3, scale: 1.1 });
    moths(B, 15.2, 10.4, 50, 0.8, 4, 6);

    // ---------------- the obsidian spikes ----------------
    crystals(B, 17.0, 3.2, 9, 12, ['ink', 'purp1', 'purp3'], [0.6, 0.3, 0.9], 2.0);
    crystals(B, 19.4, 5.6, 5, 13, ['ink', 'purp1', 'purp2'], [0.5, 0.25, 0.8], 1.3);
    crystals(B, 21.0, 1.8, 4, 14, ['ink', 'purp0', 'purp2'], [0.4, 0.2, 0.7], 1.1);

    // ---------------- the gloam fire ----------------
    gloamFire(B, 8.0, 3.2);
    for (const [x, y] of [[7.0, 2.2], [9.2, 2.6]]) rock(B, x, y, 0.4, Math.round(x * 7), false);

    // ---------------- Pip's camp? ----------------
    tent(B, 3.2, 18.6, 1.1, 1.3, 18, ['red2', 'red3', 'red1']);
    sack(B, 5.0, 19.0, 'wood3'); crate(B, 4.6, 20.4, 0, 0.5);
    B.add(5.0 + 20.0, () => {                                                          // a dead campfire, still a bit warm
      const [sx, sy] = iso.p(5.4, 20.0, 0); B.r.d = 25.4;
      for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; B.r.rect(sx + Math.round(Math.cos(a) * 7) - 1, sy + Math.round(Math.sin(a) * 3.5) - 1, 3, 2, C.stone3); }
      B.r.line(sx - 4, sy, sx + 4, sy - 1, C.wood1); B.r.line(sx - 3, sy - 2, sx + 3, sy + 1, C.wood0);
      B.r.em = 1; B.r.pset(sx, sy - 1, C.red3); B.r.pset(sx + 1, sy, C.fire1); B.r.em = 0;
    });
    B.light(5.4, 20.0, 4, 40, [0.9, 0.4, 0.2], 0.4);
  },
};
