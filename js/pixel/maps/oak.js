// Whisperpine Wilds - The Grandmother Oak. A tree as big as a castle fills the middle of the scene: a
// wise old face in her bark (she blinks), a round door between her roots, little glowing windows, an
// owl in a hollow, stairs winding up to a branch balcony, a rope swing, a wishing spring among the
// roots, giant acorns, and lanterns hanging from a canopy that covers the sky.

import { C } from '../palette.js';
import { fbm, hash2, vnoise, S } from '../raster.js';
import { pine, bush } from '../exterior.js';
import { MAT, railing, platform, post, frac, darken } from '../props.js';
import { polyDist, forestFloor, pathDirt, waterArea, lilyPads, fern, tallGrass, reeds, rock, stump, hangingLantern } from '../forest.js';
import { mushrooms, smallLantern } from '../underground.js';

const OX = 480, OY = 120;
const TX = 6, TY = 6, R = 3.4;                  // the trunk
const DECK = { x0: 9.4, y0: 2.5, x1: 13.2, y1: 5.2, z: 48 };
const ST = { x0: 10.4, x1: 11.4, y0: 5.2, y1: 9.6, n: 6 };
const path = polyDist([[-4, 23], [2, 15.4], [5.2, 11.6], [7.4, 10.2], [8.8, 9.2]]);
const isSpring = (x, y) => Math.hypot((x - 2.0) / 1.3, (y - 11.6) / 1.0) < 1;
const floor = forestFloor(0.75, 9);

function groundAt(wx, wy) {
  if (isSpring(wx, wy)) return null;
  const pd = path(wx, wy) + (fbm(wx, wy, 4) - 0.5) * 0.3;
  if (pd < 0.5) return Math.hypot(wx - 8.4, wy - 8.6) < 1.4 && frac(wx * 1.3 + wy * 0.4) < 0.75 && frac(wy * 1.3) < 0.7 ? C.stone4 : pathDirt(wx, wy);
  const td = Math.hypot(wx - TX, wy - TY);
  if (td < R + 1.2) return hash2(Math.floor(wx * 12), Math.floor(wy * 12), 3) < 0.55 ? C.moss : C.grass2;   // moss round her feet
  return floor(wx, wy);
}

function stairZ(y) { const k = Math.floor((y - ST.y0) / ((ST.y1 - ST.y0) / ST.n)); return Math.round(DECK.z * (ST.n - k) / (ST.n + 1)); }

// ---------------------------------------------------------------- the great tree
function bark(i, y, rx, seed = 1) {
  const f = i / rx;
  const ridge = Math.floor((i + 400) / 5 + Math.sin(y * 0.05 + i * 0.02) * 1.5);
  const n = hash2(ridge, Math.floor(y / 7), seed);
  let t = f < -0.55 ? 4 : f < -0.15 ? 3 : f < 0.45 ? 2 : 1;
  if (frac((i + 400) / 5 + Math.sin(y * 0.05 + i * 0.02) * 1.5) < 0.2) t -= 1;   // grooves
  if (n < 0.15) t -= 1;
  if (vnoise(i * 0.08, y * 0.03, seed + 4) > 0.72) return f < 0 ? C.moss : C.grass1;
  return [C.wood0, C.wood1, C.wood2, C.wood3, C.wood4][Math.max(0, Math.min(4, t))];
}

function grandmotherOak(B, iso) {
  const { r } = B;
  const [cx, cy] = iso.p(TX, TY, 0);
  const rx = Math.round(R * 24 * Math.SQRT2), ry = R * 12 * Math.SQRT2;
  const depthAt = i => TX + TY + R * Math.sqrt(Math.max(0, 2 - (i / (R * 24)) ** 2));
  // footprint for walking
  B.block(TX - R * 0.72, TY - R * 0.72, R * 1.44, R * 1.44);
  for (const [a, b, w, d] of [[TX - R, TY - R * 0.5, R * 0.4, R], [TX + R * 0.6, TY - R * 0.5, R * 0.4, R], [TX - R * 0.5, TY - R, R, R * 0.4], [TX - R * 0.5, TY + R * 0.6, R, R * 0.4]]) B.block(a, b, w, d);

  B.add(TX + TY, () => {
    for (let i = -rx; i <= rx; i++) {
      const f = i / rx, base = cy + Math.sqrt(Math.max(0, 1 - f * f)) * ry;
      r.d = depthAt(i);
      for (let y = base; y >= -4; y--) {
        // the trunk flares out a little near the ground
        const flare = Math.max(0, (base - y < 30) ? (30 - (base - y)) * 0.4 : 0);
        if (Math.abs(i) > rx - (y < cy - 200 ? 0 : 0) + flare) continue;
        r.pset(cx + i, y, bark(i, y, rx));
      }
      for (let k = 1; k < 10; k++) {                                            // flared foot
        const ff = (Math.abs(i) + k * 1.5) / rx; if (ff > 1) continue;
        const b2 = cy + Math.sqrt(1 - ff * ff) * ry; r.pset(cx + i + Math.sign(i) * k * 1.5, b2 - (10 - k), bark(i, b2, rx, 3));
      }
    }
    // the round door + steps, little windows, the face, the owl's hollow
    const front = (dz, di = 0) => [cx + di, cy + ry - dz * S];
    r.d = depthAt(0) + 0.01;
    const [dx, dy] = front(0);
    for (let j = 0; j < 50; j++) for (let i = -17; i <= 17; i++) {
      const top = j > 34 ? Math.sqrt(Math.max(0, 1 - ((j - 34) / 16) ** 2)) * 17 : 17;
      if (Math.abs(i) > top + 3) continue;
      const frame = Math.abs(i) > top - 0.5;
      r.pset(dx + i, dy - 3 - j, frame ? C.wood1 : Math.abs(i) > top - 3 ? C.wood5 : (frac((i + 17) / 6) < 0.18 ? C.wood2 : hash2(Math.floor((i + 17) / 6), Math.floor(j / 9), 2) < 0.5 ? C.wood3 : C.wood4));
    }
    for (const yy of [14, 34]) r.hline(dx - 15, dx + 15, dy - 3 - yy, C.stone2);
    r.ellipse(dx + 9, dy - 25, 2.5, 2.5, C.gold2); r.pset(dx + 8, dy - 26, C.gold3);
    r.em = 1; r.ellipse(dx, dy - 41, 5, 5, C.fire2); r.ellipse(dx, dy - 41, 3, 3, C.fire3); r.em = 0;   // round window in the door
    r.hline(dx - 5, dx + 5, dy - 41, C.wood1); r.rect(dx, dy - 46, 1, 10, C.wood1);
    for (let k = 0; k < 3; k++) r.ellipse(dx, dy + 2 + k * 3, 22 - k * 2, 3, k === 0 ? C.stone4 : C.stone3);
    // windows higher up
    for (const [wi, wz] of [[-62, 70], [58, 92], [-30, 150]]) {
      const [wx, wy] = front(wz, wi);
      r.d = depthAt(wi) + 0.01;
      r.ellipse(wx, wy, 8, 9, C.wood1);
      r.em = 1; r.ellipse(wx, wy, 6, 7, (a, b, ddx, ddy) => (ddy < -0.2 ? C.fire3 : C.fire2)); r.em = 0;
      r.rect(wx, wy - 7, 1, 14, C.wood1); r.hline(wx - 6, wx + 6, wy, C.wood1);
    }
    // owl hollow (eyes are animated)
    { const [hx, hy] = front(170, -78); r.d = depthAt(-78) + 0.01; r.ellipse(hx, hy, 10, 12, C.wood1); r.ellipse(hx, hy, 8, 10, C.void); }
    // the face: brows, nose knot, gentle smile
    r.d = depthAt(0) + 0.01;
    const [fx, fy] = front(118);
    for (const s of [-1, 1]) {
      for (let k = -14; k <= 14; k++) { const yy = Math.round(-Math.cos(k / 14 * 1.4) * 6); r.pset(fx + s * 26 + k, fy - 14 + yy, C.wood1); r.pset(fx + s * 26 + k, fy - 15 + yy, C.wood4); r.pset(fx + s * 26 + k, fy - 13 + yy, C.wood1); }
      r.ellipse(fx + s * 26, fy, 12, 8, C.wood0);
    }
    r.ellipse(fx, fy + 18, 7, 9, (a, b, ddx, ddy) => (ddx + ddy < -0.3 ? C.wood4 : ddx + ddy > 0.5 ? C.wood1 : C.wood3));
    for (let k = -24; k <= 24; k++) { const yy = Math.round((1 - (k / 24) ** 2) * 6); r.pset(fx + k, fy + 40 + yy, C.ink); r.pset(fx + k, fy + 41 + yy, C.wood1); if (Math.abs(k) < 20) r.pset(fx + k, fy + 39 + yy, C.wood4); }
  });

  // blinking eyes + the owl
  B.anim(depthAt(0) + 0.02, (rr, t) => {
    const [fx, fy] = [cx, cy + ry - 118 * S];
    const cyc = t % 7.3, shut = cyc > 6.95 ? 1 : 0;
    rr.d = depthAt(0) + 0.02;
    for (const s of [-1, 1]) {
      const ex = fx + s * 26;
      if (shut) { rr.hline(ex - 10, ex + 10, fy, C.wood1); continue; }
      rr.em = 1;
      rr.ellipse(ex, fy + 1, 10, 6, (a, b, ddx, ddy) => (ddy < -0.35 ? null : ddx * ddx + ddy * ddy < 0.25 ? C.fire3 : C.gold2));
      rr.ellipse(ex + Math.round(Math.sin(t * 0.3) * 2), fy + 2, 2.5, 3, C.ink);
      rr.pset(ex + Math.round(Math.sin(t * 0.3) * 2) - 1, fy, C.white);
      rr.em = 0;
      rr.hline(ex - 10, ex + 10, fy - 2, C.wood2);                                     // sleepy half-lids
    }
    const [hx, hy] = [cx - 78, cy + ry - 170 * S];
    const owlBlink = (t % 4.1) > 3.9;
    rr.em = 1;
    for (const s of [-1, 1]) { if (owlBlink) rr.hline(hx + s * 3 - 1, hx + s * 3 + 1, hy, C.gold1); else { rr.rect(hx + s * 3 - 1, hy - 1, 3, 3, C.gold3); rr.pset(hx + s * 3, hy, C.ink); } }
    rr.em = 0;
    rr.pset(hx, hy + 2, C.fire1); rr.rect(hx - 5, hy + 3, 11, 5, C.wood3); rr.pset(hx - 2, hy + 5, C.wood2); rr.pset(hx + 2, hy + 5, C.wood2);
  });
  B.light(TX + R * 0.8, TY + R * 0.8, 20, 110, [1.0, 0.66, 0.34], 0.1);                 // door window
  B.light(TX + 1, TY + 3, 80, 110, [0.7, 0.46, 0.26], 0.1);                          // upper windows
  B.light(TX + 2.6, TY + 2.6, 120, 80, [0.5, 0.4, 0.22], 0.05);                      // the face's eyes

  // great roots spreading over the ground (front + sides only)
  const roots = [[0.1, 3.2, 0.8], [1.45, 3.0, 0.8], [2.4, 2.6, 0.7], [-0.5, 2.6, 0.6], [2.95, 2.2, 0.6]];
  for (const [ang, L, wd] of roots) {
    const blobs = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16, d = R - 0.3 + t * L + Math.sin(t * 5 + ang) * 0.15;
      const a = ang + Math.sin(t * 3 + ang * 2) * 0.12;
      blobs.push([TX + Math.cos(a) * d, TY + Math.sin(a) * d, (1 - t) * 15 + 2, wd * (1 - t * 0.7)]);
    }
    for (const [x, y, h, w] of blobs) if (h > 8) B.block(x - w * 0.35, y - w * 0.35, w * 0.7, w * 0.7);
    for (const [x, y, h, w] of blobs) {
      const key = x + y;
      B.add(key, () => {
        r.d = key;
        const [sx, sy] = iso.p(x, y, 0);
        r.ellipse(sx, sy + 1, w * 16, 3, (px, py) => darken(r.get(px, py), 0.6));          // contact shadow
        r.ellipse(sx, sy - h * S * 0.5, w * 14, h * S * 0.5 + 1.5, (px, py, ddx, ddy) => {
          if (ddy < -0.55 && hash2(px, py, 6) < 0.45) return C.moss;
          return ddx + ddy < -0.5 ? C.wood3 : ddx + ddy > 0.4 ? C.wood0 : hash2(px >> 1, py >> 2, 5) < 0.3 ? C.wood1 : C.wood2;
        });
      });
    }
  }
}

/** The leafy canopy that covers the sky (drawn over the top of everything). */
function canopy(B, iso) {
  const { r } = B;
  const pods = [];
  const edge = x => 96 + Math.sin(x * 0.021) * 12 + Math.sin(x * 0.071 + 1) * 6 - 8 * Math.exp(-(((x - 480) / 150) ** 2));
  const leaf = (px, py, dx, dy) => {
    const n = hash2(px, py, 8);
    if (dx * dx + dy * dy > 0.7 && n < 0.45) return null;
    const lit = -dx * 0.5 - dy;
    if (lit > 0.6) return n < 0.3 ? C.grass5 : C.grass4;
    if (lit > 0) return n < 0.2 ? C.grass4 : C.grass3;
    return n < 0.35 ? C.grass0 : C.grass1;
  };
  B.add(1e5, () => {
    r.d = 1e5;
    // two great branches reaching out from the trunk into the leaves
    const [cx] = iso.p(TX, TY, 0);
    for (const s of [-1, 1]) for (let k = 0; k < 260; k++) {
      const x = cx + s * (70 + k), y = 96 - k * 0.22 - Math.sin(k / 40) * 8, w = Math.max(3, 15 - k * 0.05);
      for (let j = -w; j <= w; j++) r.pset(x, y + j, j < -w * 0.4 ? C.wood3 : j > w * 0.4 ? C.wood0 : (hash2(x >> 2, (y + j) | 0, 2) < 0.3 ? C.wood1 : C.wood2));
    }
    // a solid ceiling of leaves...
    for (let x = 0; x < r.w; x++) {
      const yb = edge(x);
      for (let y = 0; y < yb; y++) {
        const d = yb - y, n = vnoise(x * 0.09, y * 0.13, 3) * 0.8 + hash2(x, y, 4) * 0.2;
        let c = n > 0.62 ? C.grass2 : n > 0.42 ? C.grass1 : C.grass0;
        if (n > 0.66 && hash2(x, y, 5) < 0.25) c = C.grass3;
        if (d < 10) c = d < 4 ? C.ink : C.grass0;                                      // dark underside
        r.pset(x, y, c);
      }
    }
    for (let k = 0; k < 420; k++) {                                                   // clumps of moonlit leaves all over it
      const bx = hash2(k, 11, 31) * 1000 - 20, yb = edge(bx), by = -12 + hash2(k, 12, 31) * (yb + 4), rad = 9 + hash2(k, 13, 31) * 14;
      if (by + rad * 0.5 > yb) continue;
      r.ellipse(bx, by, rad, rad * 0.62, leaf);
    }
    // ...with leafy clumps along its edge and vines hanging down
    for (let k = 0; k < 46; k++) {
      const bx = k * 22 + (hash2(k, 1, 31) - 0.5) * 16, by = edge(bx) - 6 + hash2(k, 2, 31) * 10, rad = 12 + hash2(k, 3, 31) * 12;
      r.ellipse(bx, by, rad, rad * 0.65, leaf);
      if (hash2(k, 4, 31) < 0.45) pods.push([bx + (hash2(k, 5, 31) - 0.5) * rad, by + rad * 0.55]);
    }
    for (let k = 0; k < 22; k++) {
      const vx = Math.round(hash2(k, 7, 31) * 960), top = edge(vx) + 4, L = 14 + hash2(k, 8, 31) * 40;
      for (let j = 0; j < L; j++) { const x = vx + Math.round(Math.sin(j * 0.2 + k) * 1.5); r.pset(x, top + j, C.grass1); if (j % 4 === 0) { r.pset(x - 1, top + j, C.grass2); r.pset(x + 1, top + j + 1, C.grass3); } }
    }
  });
  B.anim(1e5 + 1, (rr, t) => {
    rr.em = 1;
    for (let i = 0; i < pods.length; i++) {
      const [px, py] = pods[i];
      const glow = Math.sin(t * 1.3 + i * 1.7) > -0.2;
      rr.rect(px - 1, py, 3, 4, glow ? C.gold3 : C.gold2); rr.pset(px, py + 4, C.fire3); rr.pset(px, py - 1, C.grass1);
    }
    rr.em = 0;
  });
}

export const OAK = {
  id: 'wp_oak',
  name: 'The Grandmother Oak',
  origin: [OX, OY],
  ambient: [[0.4, 0.42, 0.6]],
  vignette: 0.7,
  size: [16, 16],
  time: 'night',
  exterior: [0],
  zoneAt: () => 0,
  heightAt(x, y) {
    if (x >= DECK.x0 && x < DECK.x1 && y >= DECK.y0 && y < DECK.y1) return DECK.z;
    if (x >= ST.x0 && x < ST.x1 && y >= ST.y0 && y < ST.y1) return stairZ(y);
    return 0;
  },
  nav: { x0: -12, y0: -12, x1: 30, y1: 30 },
  walkable(x, y) {
    const sx = OX + (x - y) * 24, sy = OY + (x + y) * 12;
    if (sx < 30 || sx > 930 || sy < 150 || sy > 525) return false;
    return !isSpring(x, y);
  },
  focus: [TX, TY],
  start: 'center',
  arrive: 'path_glade',
  pois: {
    center:     { x: 9.0, y: 12.6, label: 'the mossy clearing before the Grandmother Oak' },
    door:       { x: 9.2, y: 9.2, label: 'the round door between her roots' },
    face:       { x: 8.0, y: 10.4, label: "right beneath the Grandmother's great wooden face (talk to her here)" },
    spring:     { x: 3.4, y: 12.6, label: 'the wishing spring among the roots' },
    roots:      { x: 2.2, y: 8.6, label: 'the great twisting roots on her west side' },
    owl:        { x: 4.0, y: 10.2, label: "below the owl's hollow, high on the trunk" },
    stairs:     { x: 10.9, y: 10.0, label: 'the foot of the wooden stairs up her trunk' },
    balcony:    { x: 11.8, y: 3.6, label: 'the branch balcony high up the trunk' },
    telescope:  { x: 12.6, y: 2.9, label: 'the brass telescope on the balcony' },
    swing:      { x: 1.2, y: 8.4, label: 'the old rope swing' },
    acorns:     { x: 12.4, y: 13.0, label: 'a heap of giant acorns' },
    path_glade: { x: 2.4, y: 16.2, label: 'the path back to Mossheart Glade' },
  },
  exits: [
    'the path back to Mossheart Glade (wp_glade)',
    'through the round door into the hollow heart of the oak (still this location - narrate the inside)',
    "the wild paths east out of the forest toward Wayfarer's Crossroads (gm_crossroads)",
  ],
  fx: [
    { type: 'fireflies', area: [0, 6, 18, 18], n: 24, col: 'grass6' },
    { type: 'fireflies', area: [-4, -4, 20, 20], n: 10, col: 'fire4' },
    { type: 'leaves', area: [-4, -4, 22, 22], rate: 2.5, cols: ['grass4', 'grass3', 'gold2', 'fire1'] },
    { type: 'motes', area: [1, 10.6, 3, 12.6], rate: 1.2, cols: ['teal4', 'blue6', 'white'] },
  ],

  build(B, iso) {
    B.zone = 0;
    waterArea(B, isSpring, 0, 10, 4, 13, { cols: { deep: 'teal2', mid: 'teal3', hi: 'teal4', glint: 'blue6', shore: 'stone3' }, glow: true });
    B.add(-3e5, () => iso.box(-16, -16, -4, 50, 50, 4, { top: groundAt }, -3e5));
    B.light(2.0, 11.6, 6, 80, [0.35, 0.85, 0.85], 0.06);
    lilyPads(B, 2.0, 11.6, 3, 0.6, 5);

    // background woods (behind and to the sides)
    for (const [x, y, h, s] of [[-4, 2, 100, 1], [-6, 7, 92, 2], [-3.5, 11.5, 84, 3], [-5, -3, 110, 4], [0, -5, 110, 5], [5, -6.5, 120, 6], [11, -5, 110, 7], [15, -3, 100, 8], [17.5, 1, 96, 9], [18, 6, 90, 10], [19.5, 10.5, 84, 11], [16.5, 15, 76, 12], [-6, 16, 80, 13], [21, 15, 80, 14]])
      pine(B, x, y, h, s);
    for (const [x, y, s] of [[-1.8, 4.6, 1.1], [15.4, 6.6, 1.0], [16.4, 12.4, 1.2], [-2, 14, 1]]) bush(B, x, y, s);

    grandmotherOak(B, iso);
    canopy(B, iso);

    // branch balcony + stairs
    const deckTop = (wx, wy) => (frac(wx * 3) < 0.12 ? C.wood1 : hash2(Math.floor(wx * 3), 1, 4) < 0.5 ? C.wood3 : C.wood4);
    platform(B, DECK.x0, DECK.y0, DECK.x1, DECK.y1, DECK.z, deckTop, MAT.balconyFront, 5);
    for (const [px, py] of [[DECK.x1 - 0.2, DECK.y1 - 0.2], [DECK.x0 + 0.3, DECK.y1 - 0.2], [DECK.x1 - 0.2, DECK.y0 + 0.2]]) post(B, px, py, DECK.z - 5, 0.2);
    railing(B, 'x', DECK.x0, ST.x0, DECK.y1, DECK.z); railing(B, 'x', ST.x1, DECK.x1, DECK.y1, DECK.z);
    railing(B, 'y', DECK.y0, DECK.y1, DECK.x1, DECK.z);
    const stepD = (ST.y1 - ST.y0) / ST.n;
    for (let k = 0; k < ST.n; k++) {
      const y = ST.y0 + k * stepD, h = stairZ(y + 0.01), key = ST.x0 + 0.5 + y + stepD / 2;
      B.add(key, () => iso.box(ST.x0, y, 0, ST.x1 - ST.x0, stepD, h, { top: (wx, wy) => (wy - y < 0.08 ? C.wood5 : C.wood3), left: (u, z) => (z > h - 2 ? C.wood4 : C.wood2), right: (u, z) => (frac(z / 7) < 0.15 ? C.wood0 : C.wood1) }, key, { edge: C.wood5, topKey: key - 1 }));
    }
    // a telescope + a little bench on the balcony
    B.add(12.6 + 2.9 + 0.6, () => {
      const k = 16.1; B.r.d = k;
      const [sx, sy] = iso.p(12.7, 2.9, DECK.z);
      B.r.line(sx, sy, sx - 5, sy - 18, C.wood2); B.r.line(sx, sy, sx + 5, sy - 18, C.wood2); B.r.line(sx, sy + 1, sx, sy - 18, C.wood1);
      for (let k2 = 0; k2 < 16; k2++) { B.r.rect(sx - 8 + k2, sy - 20 - Math.round(k2 * 0.55), 2, 4, k2 < 3 ? C.gold3 : C.gold2); B.r.pset(sx - 8 + k2, sy - 17 - Math.round(k2 * 0.55), C.gold1); }
    });
    hangingLantern(B, 12.9, 4.9, DECK.z + 30, 170);

    // the swing, lanterns in the branches, acorns, mushrooms, odds and ends
    B.anim(7.9, (rr, t) => {
      rr.d = 7.9;
      const sw = Math.sin(t * 1.1) * 6;
      const [ax, ay] = iso.p(-0.1, 7.4, 150), [bx, by] = iso.p(0.5, 7.4, 150);
      const [sx, sy] = iso.p(0.2, 7.4, 12);
      const x = Math.round(sx + sw);
      rr.line(ax, ay, x - 7, sy - 1, C.sand1); rr.line(bx, by, x + 7, sy - 1, C.sand1);
      rr.rect(x - 9, sy - 1, 19, 3, C.wood4); rr.hline(x - 9, x + 9, sy + 2, C.wood2);
    });
    hangingLantern(B, 2.6, 9.2, 70, 180); hangingLantern(B, 9.8, 10.6, 64, 170); hangingLantern(B, 13.6, 7.0, 90, 180, [1.0, 0.85, 0.5], 'gold3');
    smallLantern(B, 9.9, 7.8, 0);
    B.add(12.4 + 12.8, () => {                                                            // giant acorns
      B.r.d = 25.2;
      for (let i = 0; i < 6; i++) {
        const [sx, sy] = iso.p(12.0 + (i % 3) * 0.35, 12.6 + Math.floor(i / 3) * 0.35, 0);
        B.r.ellipse(sx, sy - 6, 5, 6, (a, b, dx, dy) => (dy < -0.3 ? (dx < 0 ? C.wood3 : C.wood2) : dx < -0.3 ? C.fire1 : C.rust));
        B.r.hline(sx - 5, sx + 5, sy - 8, C.wood1); B.r.pset(sx, sy - 13, C.wood2);
      }
    });
    B.block(11.8, 12.4, 1.0, 1.0);
    mushrooms(B, 3.6, 4.0, 6, 21, ['gold3', 'fire3', 'cream'], [0.9, 0.75, 0.4]);
    mushrooms(B, 10.4, 3.6, 4, 23, ['teal4', 'blue6'], [0.4, 0.8, 0.9]);
    reeds(B, 0.6, 12.6, 7, 4);
    for (const [x, y, s] of [[1.0, 14.6, 1.1], [13.8, 13.8, 1], [6.4, 13.6, 0.8], [15.0, 4.0, 1]]) fern(B, x, y, s, Math.round(x * 3 + y));
    for (const [x, y] of [[5.4, 14.2], [11.0, 15.0], [15.6, 11.0]]) tallGrass(B, x, y, 3, Math.round(x * 11 + y));
    rock(B, 15.2, 14.6, 0.9, 3); stump(B, 3.2, 15.6, 0.4, 7);
  },
};
