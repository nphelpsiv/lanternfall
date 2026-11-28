// Lanternfall - The Gloamreach: The Lantern Heart. The very top of the Obsidian Spire, open to a sky full
// of stars: a round floor of black glass inlaid with a golden sun, its broken edge falling away into the
// void, chunks of stone drifting past. In the middle stands the Dawnlantern - huge, golden, its glass
// shattered, the shards slowly circling it, one tiny ember still glowing inside. Four sockets wait for the
// four Ember Shards. And in a corner, a worn little chair, a cot, and a pile of letters never sent:
// where Vesper, the forgotten keeper, has sat alone for a very long time.

import { C } from '../palette.js';
import { fbm, hash2 } from '../raster.js';
import { table, chair, frac } from '../props.js';
import { bedroll } from '../underground.js';
import { cliff } from '../coast.js';
import { lostLanterns, moths, starVoid, abyssFade } from '../gloam.js';

const OX = 480, OY = -34, CX = 12, CY = 12;
const RIM = (a) => 11.6 + 0.55 * Math.sin(a * 3 + 0.4) + 0.25 * Math.sin(a * 7 + 1) + 0.15 * Math.sin(a * 13);
const polar = (x, y) => [Math.hypot(x - CX, y - CY), Math.atan2(y - CY, x - CX)];
const onTop = (x, y) => { const [r, a] = polar(x, y); return r < RIM(a); };
const STAIR = [17.4, 15.6, 18.8, 17.6];
const SOCKETS = [
  { x: 12.0, y: 6.4, col: 'fire2', dim: 'fire1', light: [1.1, 0.55, 0.25], name: 'Courage' },
  { x: 6.4, y: 12.0, col: 'gold3', dim: 'gold1', light: [1.0, 0.85, 0.4], name: 'Wisdom' },
  { x: 12.0, y: 17.6, col: 'pink2', dim: 'pink1', light: [0.9, 0.42, 0.62], name: 'Kindness' },
  { x: 17.6, y: 12.0, col: 'blue6', dim: 'blue4', light: [0.55, 0.8, 1.3], name: 'Hope' },
];
const stars = starVoid(9);

function floorAt(wx, wy) {
  const [r, a] = polar(wx, wy), rim = RIM(a);
  if (r > rim) return null;
  if (wx > STAIR[0] && wx < STAIR[2] && wy > STAIR[1] && wy < STAIR[3]) {                 // the stairwell down into the Spire
    const s = Math.floor((wy - STAIR[1]) / 0.4), f = frac((wy - STAIR[1]) / 0.4);
    if (wx - STAIR[0] < 0.1 || STAIR[2] - wx < 0.1) return C.void;
    return f < 0.25 ? C.void : [C.void, C.ink, C.shadow, C.dusk, C.stone1][Math.min(4, s)];
  }
  if (r > rim - 0.35) return hash2(Math.floor(a * 40), 1, 3) < 0.15 ? C.stone1 : C.stone2;  // the worn edge
  for (const S of SOCKETS) { const d = Math.hypot(wx - S.x, wy - S.y); if (d > 0.95 && d < 1.08) return C[S.dim]; }
  // the golden sun inlaid in the floor
  if (Math.abs(r - 2.6) < 0.09 || Math.abs(r - 9.0) < 0.07) return C.gold2;
  const ray = Math.abs(frac(a / (Math.PI * 2) * 16) - 0.5);
  if (r > 2.7 && r < 8.9 && ray > 0.5 - 0.06 * (1 - (r - 2.6) / 7)) return (r < 5 ? C.gold2 : C.gold1);
  // polished black slabs in rings
  const ring = Math.floor(r / 1.05), fr = r / 1.05 - ring, nSec = Math.max(6, ring * 6), fs = frac((a / (Math.PI * 2) + 0.5) * nSec + ring * 0.37);
  if (fr < 0.06 || fs < 0.05) return C.void;
  const h = hash2(ring, Math.floor((a / (Math.PI * 2) + 0.5) * nSec + ring * 0.37), 5);
  if (fbm(wx * 0.9, wy * 0.9, 4) > 0.68 && hash2(Math.floor(wx * 9), Math.floor(wy * 9), 2) < 0.3) return C.stone1;   // dust
  return h < 0.35 ? C.ink : h < 0.8 ? C.shadow : C.dusk;
}

/** The Dawnlantern: a huge golden lantern on a stepped plinth, its glass shattered, one ember left inside. */
function dawnlantern(B, x, y) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 1.3, y - 1.3, 2.6, 2.6);
  B.add(key - 0.5, () => {
    iso.box(x - 1.4, y - 1.4, 0, 2.8, 2.8, 8, { top: C.dusk, left: (u, z) => (z > 6 ? C.gold1 : C.shadow), right: (u, z) => (z > 6 ? C.wood3 : C.ink) }, key - 0.5, { edge: C.gold2 });
    iso.box(x - 1.0, y - 1.0, 8, 2.0, 2.0, 8, { top: C.shadow, left: (u, z) => (z > 14 ? C.gold2 : C.dusk), right: (u, z) => (z > 14 ? C.gold1 : C.ink) }, key - 0.5, { edge: C.gold3 });
  });
  B.add(key, () => {
    r.d = key;
    const [sx, sy0] = iso.p(x, y, 16), sy = sy0 - 4, H = 112, W = 34;
    // the interior: dark, cold, empty
    for (let j = 6; j < H - 6; j++) {
      const w = Math.round(W - 2 - Math.max(0, j - H + 26) * 0.4);
      for (let i = -w; i <= w; i++) r.pset(sx + i, sy - j, (i + j) % 7 === 0 ? C.shadow : C.ink);
    }
    // what is left of the glass: jagged shards clinging to the frame
    const panes = [[-W, -W / 2], [-W / 2, 0], [0, W / 2], [W / 2, W]];
    for (const [p, [a0, a1]] of panes.entries()) {
      for (let i = Math.round(a0); i <= a1; i++) for (let j = 6; j < H - 6; j++) {
        const dEdge = Math.min(i - a0, a1 - i, j - 6, H - 6 - j);
        const keep = 2 + hash2(Math.floor(i / 4), Math.floor(j / 7), p + 3) * 7 + (p === 1 ? 5 : 0);
        if (dEdge < keep) r.pset(sx + i, sy - j, (i - j) % 13 === 0 ? C.white : dEdge > keep - 1.2 ? C.ghost2 : dEdge < 2 ? C.gold3 : (p & 1 ? C.ghost1 : C.blue3));
      }
    }
    // the golden frame
    const post = (px, c0, c1) => { r.rect(sx + px - 1, sy - H, 3, H, c0); r.rect(sx + px - 1, sy - H, 1, H, c1); };
    for (const px of [-W, -W / 2, 0, W / 2, W]) post(Math.round(px), C.gold1, C.gold3);
    for (const j of [0, 6, H - 6, H]) { r.rect(sx - W - 2, sy - j - 2, W * 2 + 5, 3, C.gold1); r.hline(sx - W - 2, sx + W + 2, sy - j - 2, C.gold3); }
    for (let i = -W; i <= W; i += 4) r.pset(sx + i, sy - 3, C.gold3);                                 // rivets
    // the cap: a ribbed dome with a ring on top
    for (let j = 0; j < 40; j++) {
      const w = Math.round((W + 4) * Math.cos(j / 40 * Math.PI / 2) ** 0.8);
      for (let i = -w; i <= w; i++) r.pset(sx + i, sy - H - j, Math.abs(frac(i / 9) - 0.5) < 0.12 ? C.gold3 : i < -w * 0.3 ? C.gold2 : i > w * 0.5 ? C.wood3 : C.gold1);
    }
    r.ellipse(sx, sy - H - 48, 7, 7, (a, b, dx, dy) => (dx * dx + dy * dy > 0.4 ? (dx < 0 ? C.gold3 : C.gold1) : null));
    // a crack right through the frame
    r.line(sx + 10, sy - H - 2, sx + 6, sy - H + 22, C.ink); r.line(sx + 6, sy - H + 22, sx + 12, sy - H + 40, C.ink);
  });
  // the last ember, flickering weakly
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy0] = iso.p(x, y, 16), sy = sy0 - 4 - 50;
    const p = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 3.7 + 1);
    rr.d = key + 0.01; rr.em = 1;
    const R = 2 + Math.round(p * 2);
    rr.ellipse(sx, sy, R + 2, R + 3, (a, b, dx, dy) => (dx * dx + dy * dy < 0.2 ? C.white : dx * dx + dy * dy < 0.5 ? C.fire3 : C.fire1));
    rr.em = 0;
  });
  B.light(x, y, 70, 210, [1.0, 0.72, 0.42], 0.25);
  // shards of glass circling slowly; the back half passes behind the lantern
  B.anim(key - 0.6, (rr, t) => orbit(rr, t, true));
  B.anim(key + 0.6, (rr, t) => orbit(rr, t, false));
  function orbit(rr, t, back) {
    rr.em = 1;
    for (let k = 0; k < 14; k++) {
      const a = t * 0.18 + k / 14 * Math.PI * 2, rad = 2.3 + 0.5 * Math.sin(k * 2.1);
      const behind = Math.sin(a + Math.PI / 4) < 0;
      if (behind !== back) continue;
      const z = 60 + Math.sin(t * 0.6 + k * 1.7) * 26 + (k % 3) * 18;
      const [px, py] = iso.p(x + Math.cos(a) * rad, y + Math.sin(a) * rad, z);
      rr.d = back ? key - 0.6 : key + 0.6;
      const spin = Math.floor(t * 2 + k) % 3, c = spin === 0 ? C.white : k & 1 ? C.ghost2 : C.gold3;
      rr.pset(px, py, c); rr.pset(px, py - 1, c); rr.pset(px + (spin === 1 ? 1 : -1), py - 2, C.ghost1);
      if (spin === 2) rr.pset(px + 1, py, C.blue5);
    }
    rr.em = 0;
  }
}

/** An empty socket on an obsidian stand, faintly glowing the colour of the shard it waits for. */
function emberSocket(B, S) {
  const { iso, r } = B;
  const { x, y } = S, key = x + y;
  B.block(x - 0.35, y - 0.35, 0.7, 0.7);
  B.add(key, () => {
    iso.box(x - 0.36, y - 0.36, 0, 0.72, 0.72, 4, { top: C.dusk, left: C.shadow, right: C.ink }, key, { edge: C.gold1 });
    iso.box(x - 0.22, y - 0.22, 4, 0.44, 0.44, 22, { top: C.dusk, left: (u, z) => (frac(z / 7) < 0.2 ? C.gold1 : C.shadow), right: C.ink }, key);
    r.d = key;
    const [sx, sy] = iso.p(x, y, 26);
    r.ellipse(sx, sy, 10, 5, (a, b, dx, dy) => (dx * dx + dy * dy > 0.55 ? (dy < 0 ? C.gold2 : C.gold1) : C.void));
    for (const dx of [-7, 0, 7]) { r.pset(sx + dx, sy - 5, C.gold2); r.pset(sx + dx, sy - 4, C.gold1); }   // little prongs to hold the shard
  });
  B.anim(key + 0.01, (rr, t) => {
    const [sx, sy] = iso.p(x, y, 26);
    rr.d = key + 0.01; rr.em = 1;
    const p = Math.sin(t * 1.4 + x);
    if (p > -0.2) { rr.pset(sx, sy, C[S.dim]); rr.pset(sx - 1, sy, C[S.dim]); if (p > 0.6) rr.pset(sx, sy - 1, C[S.col]); }
    rr.em = 0;
  });
  B.light(x, y, 30, 60, S.light.map(v => v * 0.6), 0.25);
}

/** The keeper's brass telescope on a tripod, still pointed down at the realm far below. */
function telescope(B, x, y) {
  const { iso, r } = B;
  const key = x + y;
  B.block(x - 0.3, y - 0.3, 0.6, 0.6);
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0), [tx, ty] = iso.p(x, y, 26);
    for (const [dx, dy] of [[-9, 3], [8, 4], [1, -3]]) { r.line(sx + dx, sy + dy, tx, ty, C.wood1); r.line(sx + dx + 1, sy + dy, tx + 1, ty, C.wood3); }
    for (let i = 0; i < 26; i++) { const px = tx - 12 + i, py = ty - 6 + Math.round(i * 0.45); const w = i < 6 ? 2 : 3; for (let j = -w; j <= w; j++) r.pset(px, py + j, j < 0 ? C.gold3 : j > 1 ? C.gold1 : C.gold2); }
    r.rect(tx - 4, ty - 6, 2, 7, C.gold1); r.rect(tx + 6, ty - 2, 2, 7, C.gold1);
    r.ellipse(tx + 14, ty + 6, 3, 4, (a, b, dx, dy) => (dx * dx + dy * dy < 0.35 ? C.blue5 : C.gold1));
  });
}

/** A pile of letters, tied in ribbon, never sent. */
function letters(B, x, y) {
  const { iso, r } = B;
  const key = x + y;
  B.add(key, () => {
    r.d = key;
    const [sx, sy] = iso.p(x, y, 0);
    for (let k = 0; k < 9; k++) {
      const ox = Math.round((hash2(k, 1, 3) - 0.5) * 14), oy = -k * 2 + Math.round(hash2(k, 2, 3) * 3);
      r.rect(sx + ox - 4, sy + oy - 2, 8, 3, k & 1 ? C.cream : C.stone5); r.hline(sx + ox - 4, sx + ox + 3, sy + oy + 1, C.stone3);
      if (k % 3 === 0) r.pset(sx + ox, sy + oy - 1, C.red3);
    }
    r.line(sx - 3, sy - 16, sx + 3, sy - 4, C.purp3);
  });
}

/** Chunks of the Spire drifting through the void. */
function driftRocks(B, list) {
  const { iso } = B;
  B.anim(-2.4e5, (rr, t) => {
    for (const [k, R] of list.entries()) {
      const [sx, sy] = iso.p(R.x, R.y, R.z + Math.sin(t * 0.5 + k * 1.9) * 6);
      rr.d = -2.4e5;
      const w = R.s, h = Math.round(R.s * 0.6);
      for (let j = -h; j <= h * 2; j++) {
        const ww = j <= 0 ? Math.round(w * Math.sqrt(1 - (j / (h + 1)) ** 2)) : Math.round(w * (1 - j / (h * 2 + 1)));
        for (let i = -ww; i <= ww; i++) rr.pset(sx + i, sy + j, j < -h + 2 ? C.dusk : j <= 0 ? (i < 0 ? C.shadow : C.ink) : (i + j) % 4 === 0 ? C.purp1 : C.ink);
      }
    }
  });
}

export const HEART = {
  id: 'gr_heart',
  name: 'The Lantern Heart',
  origin: [OX, OY],
  ambient: [[0.42, 0.4, 0.62]],
  vignette: 0.6,
  size: [18, 18],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt: (x, y) => (Math.abs(x - CX) < 1.4 && Math.abs(y - CY) < 1.4 ? 16 : 0),
  nav: { x0: 0, y0: 0, x1: 24, y1: 24 },
  walkable(x, y) {
    const [r, a] = polar(x, y);
    if (r > RIM(a) - 0.5) return false;
    return !(x > STAIR[0] && x < STAIR[2] && y > STAIR[1] && y < STAIR[3] - 0.3);
  },
  focus: [12, 12],
  start: 'before_lantern',
  arrive: 'stairs',
  pois: {
    stairs:         { x: 18.1, y: 18.2, label: 'the top of the long stair up through the Spire' },
    before_lantern: { x: 13.6, y: 15.0, label: 'before the shattered Dawnlantern' },
    lantern:        { x: 12.0, y: 13.6, label: 'right beside the Dawnlantern (one tiny ember still glows inside)' },
    socket_courage: { x: 12.8, y: 7.4, label: 'the empty socket of Courage (a warm red-gold glow)' },
    socket_wisdom:  { x: 7.4, y: 12.8, label: 'the empty socket of Wisdom (a golden glow)' },
    socket_kindness:{ x: 11.4, y: 18.6, label: 'the empty socket of Kindness (a pink glow)' },
    socket_hope:    { x: 18.6, y: 12.8, label: 'the empty socket of Hope (a pale blue glow)' },
    nook:           { x: 4.6, y: 11.6, label: 'a lonely little corner: a worn chair, a cot, a pile of letters never sent' },
    telescope:      { x: 12.6, y: 3.6, label: 'the keeper\'s old brass telescope, pointed down at the realm' },
    edge:           { x: 21.4, y: 11.0, label: 'the broken edge of the Spire (nothing below but stars)' },
  },
  exits: [
    'back down the long stair through the Spire to the gates (gr_gate)',
    'once the Dawnlantern is relit, its light can carry the heroes home to Brightspire (bs_throne)',
  ],
  fx: [
    { type: 'sparkles', area: [-6, -6, 26, 26], rate: 6, zmax: 10, cols: ['white', 'ghost3', 'purp4', 'blue6'] },
    { type: 'motes', area: [10, 10, 14, 14], rate: 1.6, cols: ['gold3', 'fire3', 'white'] },
    { type: 'dust', area: [2, 2, 22, 22], n: 14, zmax: 80, col: 'ghost1' },
  ],

  build(B, iso) {
    B.zone = 0;
    // ---------------- the void, the floating floor and its broken edge ----------------
    B.add(-3.1e5, () => iso.box(-30, -30, -170, 80, 80, 0, { top: stars }, -3.1e5));
    B.add(-3e5, () => iso.box(-4, -4, -4, 32, 32, 4, { top: floorAt }, -3e5));
    const edge = []; for (let a = -Math.PI; a <= Math.PI + 0.01; a += 0.02) edge.push([CX + Math.cos(a) * RIM(a), CY + Math.sin(a) * RIM(a)]);
    cliff(B, edge, 0, -170, -2.5e5, 13, { low: (x, y) => !onTop(x, y), lip: 'stone2' });
    abyssFade(B, -2.5e5, 10, 40);
    driftRocks(B, [{ x: 0.0, y: 22.0, z: 10, s: 9 }, { x: 2.4, y: 25.0, z: -40, s: 6 }, { x: 22.0, y: 0.0, z: 20, s: 8 }, { x: 25.0, y: 2.4, z: -30, s: 5 }, { x: -2.0, y: 15.0, z: 50, s: 5 }, { x: 27.0, y: 14.0, z: -60, s: 7 }]);

    // ---------------- a broken ring of low posts round the edge ----------------
    for (let a = -Math.PI; a < Math.PI; a += 0.26) {
      if (hash2(Math.floor(a * 10), 3, 7) < 0.35) continue;
      const rr = RIM(a) - 0.3, x = CX + Math.cos(a) * rr, y = CY + Math.sin(a) * rr, k = x + y;
      const h = hash2(Math.floor(a * 10), 4, 7) < 0.25 ? 6 : 14;
      B.add(k, () => iso.box(x - 0.13, y - 0.13, 0, 0.26, 0.26, h, { top: C.stone3, left: C.dusk, right: C.ink }, k, { edge: C.stone4 }));
    }

    // ---------------- the Dawnlantern and the four sockets ----------------
    dawnlantern(B, CX, CY);
    for (const S of SOCKETS) emberSocket(B, S);

    // ---------------- Vesper's corner ----------------
    chair(B, 4.8, 10.4, 'x');
    table(B, 3.4, 10.0, 1.0, 0.8, [{ type: 'candle', x: 3.7, y: 10.3 }, { type: 'book', x: 4.1, y: 10.4 }]);
    bedroll(B, 2.6, 13.0, 'purp2');
    letters(B, 4.4, 13.2);
    B.light(3.8, 10.4, 20, 60, [1.0, 0.7, 0.4], 0.35);
    telescope(B, 12.4, 2.4);

    // ---------------- lost lanterns that drifted all the way up here ----------------
    lostLanterns(B, [{ x: 0.5, y: 6.0, z: 60 }, { x: 24.0, y: 20.0, z: 10 }, { x: 4.0, y: -1.0, z: 110 }, { x: 24.0, y: 8.0, z: 80, s: 0.8 }], 9);
    moths(B, 12.0, 12.0, 110, 1.6, 6, 8);
  },
};
