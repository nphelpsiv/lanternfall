// Lanternfall - procedural pixel-art character sprites (heroes, NPCs).
// Sprites are ~32px tall at native 960x540 (64px on a 1080p screen), lightly chibi proportioned,
// shaded with a light source from the upper left, and given a coloured "sel-out" outline.
// Feet anchor is (ANCHOR_X, ANCHOR_Y) inside a SPR_W x SPR_H canvas.

import { C, pack } from './palette.js';
import { makeSprite } from './raster.js';

export const SPR_W = 44, SPR_H = 60, ANCHOR_X = 22, ANCHOR_Y = 56;

// skin: [highlight, mid, shadow, deep]
const RACE = {
  human:   { skin: ['skin4', 'skin3', 'skin2', 'skin1'], legLen: 7, torsoLen: 10, hw: 4 },
  elf:     { skin: ['skin4', 'skin4', 'skin3', 'skin2'], legLen: 8, torsoLen: 10, hw: 4, ears: true },
  orc:     { skin: ['orc3', 'orc3', 'orc2', 'orc1'], legLen: 8, torsoLen: 11, hw: 5, tusks: true },
  dwarf:   { skin: ['skin3', 'skin3', 'skin2', 'skin1'], legLen: 4, torsoLen: 9, hw: 5, beard: true },
  banshee: { skin: ['ghost3', 'ghost3', 'ghost2', 'ghost1'], legLen: 7, torsoLen: 10, hw: 4, ghost: true },
  // NPC-only peoples
  goblin:   { skin: ['grass5', 'grass4', 'grass3', 'grass2'], legLen: 4, torsoLen: 7, hw: 4, ears: true },
  skeleton: { skin: ['white', 'stone6', 'stone5', 'stone4'], legLen: 7, torsoLen: 10, hw: 4, skull: true },
  yeti:     { skin: ['blue6', 'ghost3', 'ghost2', 'ghost1'], legLen: 8, torsoLen: 12, hw: 6, tusks: true },
  shade:    { skin: ['purp3', 'purp2', 'purp1', 'purp0'], legLen: 7, torsoLen: 10, hw: 4, ghost: true, glowEyes: 'purp4' },
};

// Class outfits: main/light/shade (+dark) / legs / boots / belt + hat + weapon
const CLASS = {
  knight:  { main: 'stone5', light: 'stone6', shade: 'stone3', dark: 'stone2', legs: 'stone3', boots: 'stone2', belt: 'wood1', hat: 'helm', plume: 'red3', weapon: 'sword', shield: ['blue3', 'gold2'], cape: 'blue2', armor: true },
  mage:    { main: 'blue3', light: 'blue4', shade: 'blue2', dark: 'blue1', legs: 'blue2', boots: 'wood2', belt: 'gold2', hat: 'wizard', hatCol: ['blue3', 'blue2', 'blue4'], weapon: 'staff', orb: 'blue6', robe: true, trim: 'gold2' },
  healer:  { main: 'cream', light: 'white', shade: 'stone5', dark: 'stone4', legs: 'stone5', boots: 'wood3', belt: 'grass4', hat: 'hood_light', weapon: 'leafstaff', orb: 'grass6', robe: true, sash: 'grass4', trim: 'gold2' },
  witch:   { main: 'purp2', light: 'purp3', shade: 'purp1', dark: 'purp0', legs: 'ink', boots: 'ink', belt: 'grass4', hat: 'witch', hatCol: ['purp1', 'purp0', 'purp2'], weapon: 'wand', orb: 'grass6', robe: true, trim: 'grass4' },
  paladin: { main: 'gold2', light: 'gold3', shade: 'gold1', dark: 'wood3', legs: 'stone4', boots: 'stone2', belt: 'red2', hat: 'circlet', weapon: 'hammer', cape: 'cream', tabard: 'white', armor: true },
  rogue:   { main: 'shadow', light: 'dusk', shade: 'ink', dark: 'void', legs: 'stone1', boots: 'wood1', belt: 'wood2', hat: 'hood', hatCol: ['stone1', 'stone0', 'stone2'], weapon: 'daggers', mask: 'red1', straps: 'wood2' },
  archer:  { main: 'grass3', light: 'grass4', shade: 'grass2', dark: 'grass1', legs: 'wood2', boots: 'wood1', belt: 'wood1', hat: 'cap', hatCol: ['grass2', 'grass1', 'grass3'], feather: 'red3', weapon: 'bow', quiver: true, straps: 'wood2' },
};

export const HAIR = {
  brown: ['wood4', 'wood3', 'wood2'], black: ['dusk', 'shadow', 'ink'], blond: ['sand3', 'gold3', 'gold2'], red: ['red4', 'red3', 'red2'],
  white: ['white', 'stone6', 'stone5'], grey: ['stone5', 'stone4', 'stone3'], ginger: ['fire2', 'fire1', 'rust'], blue: ['blue5', 'blue4', 'blue3'],
  silver: ['ghost3', 'ghost2', 'ghost1'], green: ['grass5', 'grass4', 'grass3'], pink: ['pink2', 'pink1', 'red2'],
};

const col = k => (k == null ? null : C[k] ?? pack(k));

/**
 * spec: { race, cls?, hair:'brown', hairStyle:'short'|'long'|'bald'|'bun'|'spiky'|'pony',
 *         outfit?: override colours, big?, horns?, beard?, noBeard?, blush?,
 *         facing:'front'|'back', frame: 0..3, pose:'idle'|'walk'|'cast'|'attack' }
 */
export function makeCharacter(spec) {
  const race = RACE[spec.race] || RACE.human;
  const cls = { ...(CLASS[spec.cls] || {}), ...(spec.outfit || {}) };
  const big = spec.big ? 1 : 0;
  const legLen = (spec.legLen ?? race.legLen) + big;
  const torsoLen = (spec.torsoLen ?? race.torsoLen) + big * 2;
  const hw = (spec.hw ?? race.hw) + big;
  const [sk0, sk1, sk2, sk3] = race.skin.map(k => C[k]);
  const [hH, hM, hD] = (HAIR[spec.hair] || HAIR.brown).map(k => C[k]);
  const main = col(cls.main || 'wood3'), light = col(cls.light || cls.main || 'wood4');
  const shade = col(cls.shade || cls.main || 'wood2'), dark = col(cls.dark || cls.shade || 'wood1');
  const legs = col(cls.legs || 'wood2'), boots = col(cls.boots || 'wood1'), belt = col(cls.belt || 'wood1');
  const front = spec.facing !== 'back';
  const frame = spec.frame || 0;
  const pose = spec.pose || 'idle';
  const lift = race.ghost ? 3 : 0;
  const hasBeard = (race.beard && !spec.noBeard) || !!spec.beard;

  return makeSprite(SPR_W, SPR_H, r => {
    const cx = ANCHOR_X;   // body is symmetric around cx - 0.5 (columns cx-hw .. cx+hw-1)
    const P = (x, y, c) => { if (c != null) r.pset(x, y - lift, c); };
    const R = (x0, y0, x1, y1, c) => { if (c == null) return; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, typeof c === 'function' ? c(x, y) : c); };
    // shaded horizontal span: left highlight, right shadow
    const span = (x0, x1, y, L, M, D, D2) => {
      for (let x = x0; x <= x1; x++) P(x, y, x === x0 ? L : x === x1 ? (D2 || D) : (x === x1 - 1 && x1 - x0 >= 5) ? D : M);
    };

    // ---- vertical layout from the feet up ----
    const footY = ANCHOR_Y - 1;
    const bootY0 = footY - 2;
    const legY0 = bootY0 - legLen, legY1 = bootY0 - 1;
    const beltY = legY0 - 1;
    const torsoY0 = beltY - torsoLen;
    const headY1 = torsoY0 - 1, headY0 = headY1 - 9;     // 10 rows of head
    const bob = (pose === 'idle' && frame % 2) ? 1 : 0;
    const U = y => y + bob;
    const hx0 = cx - 4, hx1 = cx + 3;                    // head 8 wide
    const tx0 = cx - hw, tx1 = cx + hw - 1;              // torso
    const ey = U(headY0 + 5);                            // eye row
    const step = pose === 'walk' ? [0, 1, 0, -1][frame % 4] : 0;
    const raise = pose === 'cast' || pose === 'attack';

    // ================= behind the body =================
    if (cls.cape) {
      const cc = col(cls.cape), cd = darkOf(cls.cape);
      for (let y = U(torsoY0 + 1); y <= bootY0 - 1; y++) {
        const spread = Math.floor((y - torsoY0) / 5);
        for (let x = tx0 - 1 - spread; x <= tx1 + 1 + spread; x++) {
          const edge = x <= tx0 - spread || x >= tx1 + spread;
          P(x, y, edge ? cd : (x + y) % 5 === 0 ? cd : cc);
        }
      }
      for (let x = tx0 - 2; x <= tx1 + 2; x += 2) P(x, bootY0, cd);    // ragged hem
    }
    if (cls.quiver) {
      for (let k = 0; k < 13; k++) { const x = tx1 - 1 + Math.floor(k / 5), y = U(torsoY0 - 5 + k); P(x, y, C.wood3); P(x + 1, y, C.wood2); P(x + 2, y, C.wood1); }
      P(tx1 - 1, U(torsoY0 - 6), C.cream); P(tx1, U(torsoY0 - 7), C.red3); P(tx1 + 1, U(torsoY0 - 6), C.cream); P(tx1, U(torsoY0 - 6), C.wood4);
      P(tx1 + 2, U(torsoY0 - 7), C.red3); P(tx1 - 2, U(torsoY0 - 7), C.red3);
    }
    const hatCovers = ['helm', 'hood', 'hood_light'].includes(cls.hat) && !spec.horns;
    if (spec.hairStyle === 'long' && !hatCovers) {
      R(hx0 - 1, U(headY0 + 2), hx1 + 1, U(torsoY0 + 6), (x, y) => (x === hx0 - 1 ? hM : x >= hx1 ? hD : (y + x) % 4 === 0 ? hD : hM));
      for (let x = hx0; x <= hx1; x += 2) P(x, U(torsoY0 + 7), hD);
    }
    if (spec.hairStyle === 'pony' && !hatCovers) R(hx1 + 1, U(headY0 + 3), hx1 + 2, U(headY0 + 10), (x, y) => (x === hx1 + 2 ? hD : hM));

    // ================= legs / robe / ghost tail =================
    if (race.ghost) {
      for (let y = beltY; y <= footY; y++) {
        const t = (y - beltY) / (footY - beltY);
        const half = Math.round((hw + 1) * (1 - t * 0.75));
        const sway = Math.round(Math.sin(y * 0.7 + frame) * t * 2);
        for (let x = cx - half; x <= cx + half - 1; x++) {
          if (t > 0.45 && (x + y) % 2) continue;
          if (t > 0.78 && (x + y) % 4) continue;
          P(x + sway, y, t < 0.25 ? main : x === cx - half ? C.ghost3 : t < 0.55 ? C.ghost2 : C.ghost1);
        }
      }
    } else if (cls.robe) {
      for (let y = beltY + 1; y <= footY - 1; y++) {
        const spread = Math.floor((y - beltY) / 3);
        const x0 = tx0 - spread, x1 = tx1 + spread;
        for (let x = x0; x <= x1; x++) {
          let c = x === x0 ? light : x >= x1 - 1 ? shade : main;
          if ((x - cx) % 3 === 0 && y > beltY + 2 && x !== x0 && x < x1 - 1) c = shade;      // folds
          if (y === footY - 1) c = cls.trim ? col(cls.trim) : dark;                             // hem
          P(x, y, c);
        }
      }
      R(cx - 3 - step, footY, cx - 1 - step, footY, boots); R(cx + 1 + step, footY, cx + 3 + step, footY, boots);
    } else {
      const lUp = Math.max(0, step), rUp = Math.max(0, -step);
      for (let y = legY0; y <= legY1; y++) {
        if (y <= legY1 - lUp) { P(cx - 3, y, legs); P(cx - 2, y, legs); P(cx - 1, y, darkOfC(legs)); }
        if (y <= legY1 - rUp) { P(cx, y, legs); P(cx + 1, y, legs); P(cx + 2, y, darkOfC(legs)); }
      }
      P(cx - 3, legY0, lightOfC(legs));
      // boots (cuff, body, sole) - toes point outward a little
      for (const [x0, up, out] of [[cx - 4, lUp, -1], [cx, rUp, 1]]) {
        const yb = bootY0 - up;
        R(x0, yb, x0 + 3, yb, lightOfC(boots));
        R(x0, yb + 1, x0 + 3, yb + 1, boots);
        R(x0 + (out < 0 ? -1 : 0), yb + 2, x0 + 3 + (out > 0 ? 1 : 0), yb + 2, darkOfC(boots));
      }
      if (cls.apron) R(cx - 3, legY0, cx + 2, legY0 + Math.max(2, legLen - 2), (x, y) => (x === cx + 2 ? darkOfC(col(cls.apron)) : col(cls.apron)));
    }

    // ================= torso =================
    for (let y = U(torsoY0); y <= U(beltY - 1); y++) span(tx0, tx1, y, light, main, shade, dark);
    span(tx0 - 1, tx1 + 1, U(torsoY0), light, main, shade, dark);                 // shoulders
    span(tx0 - 1, tx1 + 1, U(torsoY0 + 1), light, main, shade, dark);
    P(cx - 1, U(torsoY0), sk2); P(cx, U(torsoY0), sk2);                            // neck
    if (cls.armor) {
      // breastplate shine + plate seams, pauldrons
      R(tx0 + 1, U(torsoY0 + 3), tx0 + 2, U(torsoY0 + 4), C.white);
      R(tx0 + 1, U(torsoY0 + 6), tx1 - 1, U(torsoY0 + 6), shade);
      for (const sx of [tx0 - 2, tx1]) R(sx, U(torsoY0), sx + 2, U(torsoY0 + 2), (x, y) => (y === U(torsoY0) ? light : x === sx + 2 ? shade : main));
    }
    if (cls.robe) {
      const tr = col(cls.trim || cls.light);
      P(cx - 2, U(torsoY0 + 1), tr); P(cx - 1, U(torsoY0 + 2), tr); P(cx, U(torsoY0 + 2), tr); P(cx + 1, U(torsoY0 + 1), tr);   // V collar
      P(cx - 1, U(torsoY0 + 1), sk1); P(cx, U(torsoY0 + 1), sk2);
      for (let y = U(torsoY0 + 3); y <= U(beltY - 1); y++) P(cx - 1, y, tr);
    }
    if (cls.tabard) {
      R(cx - 2, U(torsoY0 + 2), cx + 1, U(beltY + 4), (x, y) => (x === cx + 1 ? C.stone5 : col(cls.tabard)));
      R(cx - 1, U(torsoY0 + 4), cx, U(torsoY0 + 7), C.gold2); R(cx - 2, U(torsoY0 + 5), cx + 1, U(torsoY0 + 5), C.gold2);   // sun cross
    }
    if (cls.apron) R(cx - 3, U(torsoY0 + 3), cx + 2, U(beltY), (x, y) => (x === cx + 2 ? darkOfC(col(cls.apron)) : col(cls.apron)));
    if (cls.sash) for (let k = 0; k <= torsoLen; k++) { const x = tx0 + Math.round(k * (hw * 2 - 1) / torsoLen); P(x, U(torsoY0 + k), col(cls.sash)); P(x + 1, U(torsoY0 + k), col(cls.sash)); }
    if (cls.straps) for (let k = 0; k <= torsoLen; k++) P(tx1 - Math.round(k * (hw * 2 - 1) / torsoLen), U(torsoY0 + k), col(cls.straps));
    if (!cls.armor && !cls.robe && !cls.tabard && !cls.apron) {           // tunic V-neck + fold
      P(cx - 1, U(torsoY0 + 1), sk2); P(cx, U(torsoY0 + 1), sk2); P(cx - 1, U(torsoY0 + 2), shade); P(cx, U(torsoY0 + 2), shade);
      P(tx0 + 2, U(beltY - 2), shade); P(tx1 - 2, U(beltY - 3), dark);
    }
    // belt + buckle (+ pouch)
    R(tx0, U(beltY), tx1, U(beltY), belt);
    P(cx - 1, U(beltY), C.gold2); P(cx, U(beltY), C.gold1);
    if (!cls.robe && !race.ghost) { P(tx1 - 1, U(beltY + 1), C.wood3); P(tx1, U(beltY + 1), C.wood2); P(tx1 - 1, U(beltY + 2), C.wood2); P(tx1, U(beltY + 2), C.wood1); }

    // ================= arms + hands =================
    const armTop = U(torsoY0 + 1), armBot = U(beltY);
    const sleeveL = cls.armor ? light : light, sleeveR = cls.armor ? shade : shade;
    for (let y = armTop + 2; y <= armBot - 1; y++) { P(tx0, y, darkOfC(main)); P(tx1, y, darkOfC(dark)); }   // shadow between arms and body
    R(tx0 - 2, armTop, tx0 - 1, armBot, (x, y) => (x === tx0 - 2 ? sleeveL : main));
    if (cls.robe) { R(tx0 - 3, armBot - 1, tx0 - 1, armBot, (x) => (x === tx0 - 3 ? light : main)); }    // wide cuff
    R(tx0 - 2, armBot + 1, tx0 - 1, armBot + 2, (x, y) => (y === armBot + 2 || x === tx0 - 1 ? sk2 : sk1));
    let handR;
    if (raise) {
      R(tx1 + 1, armTop - 5, tx1 + 2, armTop + 1, (x) => (x === tx1 + 2 ? dark : sleeveR));
      R(tx1 + 1, armTop - 7, tx1 + 2, armTop - 6, sk1);
      handR = [tx1 + 1, armTop - 7];
    } else {
      R(tx1 + 1, armTop, tx1 + 2, armBot, (x) => (x === tx1 + 2 ? dark : sleeveR));
      if (cls.robe) R(tx1 + 1, armBot - 1, tx1 + 3, armBot, (x) => (x === tx1 + 3 ? dark : shade));
      R(tx1 + 1, armBot + 1, tx1 + 2, armBot + 2, (x, y) => (x === tx1 + 2 || y === armBot + 2 ? sk3 : sk2));
      handR = [tx1 + 1, armBot + 1];
    }
    const handL = [tx0 - 2, armBot + 1];

    // ================= head =================
    const hy0 = U(headY0), hy1 = U(headY1);
    for (let y = hy0; y <= hy1; y++) {
      const inset = (y === hy0 || y === hy1) ? 1 : 0;
      for (let x = hx0 + inset; x <= hx1 - inset; x++) {
        let c = sk1;
        if (x === hx0 + inset && y < hy1 - 1) c = sk0;
        if (x >= hx1 - inset) c = sk2;
        if (y >= hy1 - 1 && x > hx0 + 1) c = sk2;            // jaw shadow
        if (y === hy1 && x > hx0 + 2 && x < hx1 - 1) c = sk3;
        P(x, y, c);
      }
    }
    // ears
    if (race.ears) { P(hx0 - 1, ey, sk1); P(hx0 - 2, ey - 1, sk0); P(hx0 - 3, ey - 2, sk0); P(hx0 - 1, ey + 1, sk2); P(hx1 + 1, ey, sk2); P(hx1 + 2, ey - 1, sk2); P(hx1 + 3, ey - 2, sk1); P(hx1 + 1, ey + 1, sk3); }
    else { P(hx0 - 1, ey + 1, sk1); P(hx1 + 1, ey + 1, sk2); }
    if (front) {
      if (race.skull) {
        R(cx - 3, ey, cx - 2, ey + 1, C.ink); R(cx + 1, ey, cx + 2, ey + 1, C.ink); P(cx - 1, ey + 2, C.stone3); P(cx, ey + 2, C.stone3);
        for (let x = cx - 2; x <= cx + 1; x++) P(x, ey + 4, x % 2 ? C.stone4 : C.white);
      } else if (race.ghost) {
        const g = race.glowEyes ? C[race.glowEyes] : C.blue6;
        r.em = 1; P(cx - 3, ey, g); P(cx - 2, ey, race.glowEyes ? C.white : C.blue5); P(cx + 1, ey, g); P(cx + 2, ey, race.glowEyes ? C.white : C.blue5); r.em = 0;
        P(cx - 3, ey + 1, sk2); P(cx + 2, ey + 1, sk2);
        P(cx - 1, ey + 3, sk2); P(cx, ey + 3, sk2);
      } else {
        // eyes: white + pupil, brows
        P(cx - 3, ey, C.white); P(cx - 2, ey, C.ink); P(cx - 2, ey + 1, C.ink); P(cx - 3, ey + 1, sk1);
        P(cx + 1, ey, C.ink); P(cx + 2, ey, C.white); P(cx + 1, ey + 1, C.ink);
        const brow = race.tusks ? sk3 : hD;
        P(cx - 3, ey - 1, brow); P(cx - 2, ey - 1, brow); P(cx + 1, ey - 1, brow); P(cx + 2, ey - 1, brow);
        if (race.tusks) { P(cx - 4, ey - 1, sk3); P(cx + 3, ey - 1, sk3); }
        // nose + mouth
        P(cx, ey + 2, sk2); if (race.beard || race.tusks) { P(cx - 1, ey + 2, sk2); P(cx, ey + 3, sk3); }
        if (!hasBeard && !cls.mask) { P(cx - 1, ey + 4, C.red2); P(cx, ey + 4, sk3); }
        if (race.tusks) { P(cx - 2, ey + 4, C.white); P(cx - 2, ey + 3, C.cream); P(cx + 1, ey + 4, C.white); P(cx + 1, ey + 3, C.cream); P(cx - 1, ey + 4, sk3); }
        if (spec.blush || race.beard) { P(cx - 4, ey + 2, C.pink2); P(cx + 3, ey + 2, C.pink1); }
      }
    }

    // ================= hair =================
    const style = spec.hairStyle || 'short';
    if (!hatCovers && style !== 'bald') {
      R(hx0 + 1, hy0 - 2, hx1 - 1, hy0 - 2, hM);
      R(hx0, hy0 - 1, hx1, hy0 + 1, (x, y) => (x === hx0 ? hM : x >= hx1 - 1 ? hD : hM));
      P(hx0 + 2, hy0 - 2, hH); P(hx0 + 3, hy0 - 2, hH); P(hx0 + 1, hy0 - 1, hH); P(hx0 + 2, hy0 - 1, hH); P(hx0 + 1, hy0, hH);
      if (front) {
        // fringe with a parting
        for (let x = hx0; x <= hx1; x++) if (x !== cx && x !== cx + 1) P(x, hy0 + 2, x > cx ? hD : hM);
        P(hx0, hy0 + 3, hM); P(hx0, hy0 + 4, hD); P(hx1, hy0 + 3, hD); P(hx1, hy0 + 4, hD);
        if (style === 'long' || style === 'pony') { R(hx0 - 1, hy0, hx0 - 1, hy1 + 2, hM); R(hx1 + 1, hy0, hx1 + 1, hy1 + 2, hD); R(hx0, hy0 + 3, hx0, hy1, hM); R(hx1, hy0 + 3, hx1, hy1, hD); }
      } else {
        R(hx0, hy0, hx1, hy1 - 1, (x) => (x >= hx1 - 1 ? hD : hM));
      }
      if (style === 'spiky') { for (const [dx, dy] of [[1, -3], [1, -4], [3, -3], [3, -4], [3, -5], [5, -3], [5, -4], [6, -2]]) P(hx0 + dx, hy0 + dy, dx < 4 ? hM : hD); P(hx0 + 3, hy0 - 5, hH); }
      if (style === 'bun') { R(cx - 2, hy0 - 5, cx + 1, hy0 - 3, (x, y) => (x === cx - 2 || y === hy0 - 5 ? hM : hD)); P(cx - 1, hy0 - 5, hH); }
    }
    if (hasBeard) {
      const bc = spec.beard && HAIR[spec.beard] ? HAIR[spec.beard].map(k => C[k]) : [hH, hM, hD];
      const by1 = U(torsoY0 + (race.beard ? 5 : 3));
      for (let y = ey + 2; y <= by1; y++) {
        const inset = y > hy1 ? Math.floor((y - hy1) / 2) : 0;
        for (let x = hx0 + inset; x <= hx1 - inset; x++) {
          if (y === ey + 2 && x > hx0 && x < hx1) continue;          // keep the nose row open
          P(x, y, x === hx0 + inset ? bc[1] : x >= hx1 - inset - 1 ? bc[2] : (x + y) % 3 === 0 ? bc[2] : bc[1]);
        }
      }
      // moustache
      R(cx - 3, ey + 3, cx + 2, ey + 3, bc[1]); P(cx - 3, ey + 3, bc[0]); P(cx - 1, ey + 3, bc[0]);
      P(cx, ey + 2, sk2); P(cx - 1, ey + 2, sk2);
      if (front) P(cx - 1, ey + 4, C.red1);
    }
    if (cls.mask && front) { R(hx0, ey + 2, hx1, hy1, (x) => (x >= hx1 - 1 ? darkOfC(col(cls.mask)) : col(cls.mask))); }

    // ================= hats =================
    const hc = (cls.hatCol || ['stone4', 'stone3', 'stone5']).map(k => C[k]);
    switch (cls.hat) {
      case 'wizard': {
        R(hx0 - 3, hy0 + 1, hx1 + 3, hy0 + 1, hc[1]); R(hx0 - 2, hy0, hx1 + 2, hy0, hc[0]); P(hx0 - 3, hy0 + 1, hc[0]);
        R(hx0, hy0 - 1, hx1, hy0 - 1, C.gold2); P(hx0 + 1, hy0 - 1, C.gold3);
        for (let k = 0; k < 12; k++) {
          const half = Math.max(0, 4 - Math.floor(k / 2.6)), bend = k > 8 ? k - 8 : 0;
          for (let x = cx - half + bend; x <= cx + half - 1 + bend; x++) P(x, hy0 - 2 - k, x === cx - half + bend ? hc[2] : x === cx + half - 1 + bend ? hc[1] : hc[0]);
        }
        P(cx + 4, hy0 - 13, hc[0]); P(cx + 5, hy0 - 13, hc[1]);
        r.em = 1; P(cx - 1, hy0 - 5, C.gold3); P(cx + 1, hy0 - 8, C.gold3); P(cx, hy0 - 4, C.fire4); r.em = 0;
        break;
      }
      case 'witch': {
        R(hx0 - 4, hy0 + 1, hx1 + 4, hy0 + 1, hc[1]); R(hx0 - 3, hy0, hx1 + 3, hy0, hc[0]);
        R(hx0, hy0 - 1, hx1, hy0 - 1, col(cls.belt || 'grass4')); P(cx - 1, hy0 - 1, C.gold2); P(cx, hy0 - 1, C.gold2);
        for (let k = 0; k < 13; k++) {
          const half = Math.max(0, 4 - Math.floor(k / 2.5)), bend = k > 6 ? -(k - 6) : 0;
          for (let x = cx - half + bend; x <= cx + half - 1 + bend; x++) P(x, hy0 - 2 - k, x === cx - half + bend ? hc[2] : x === cx + half - 1 + bend ? hc[1] : hc[0]);
        }
        P(cx - 8, hy0 - 13, hc[1]);
        break;
      }
      case 'helm': {
        const st = [C.white, C.stone6, C.stone5, C.stone4, C.stone3, C.stone2];
        if (spec.horns) {
          // open-faced viking-style helm
          for (let y = hy0 - 2; y <= hy0 + 3; y++) {
            const inset = y === hy0 - 2 ? 2 : y === hy0 - 1 ? 1 : 0;
            for (let x = hx0 - 1 + inset; x <= hx1 + 1 - inset; x++) P(x, y, x <= hx0 + inset ? st[1] : x >= hx1 - inset ? st[4] : y === hy0 + 3 ? st[4] : st[2]);
          }
          R(hx0 + 1, hy0 + 3, hx1 - 1, hy0 + 3, C.gold1);
          R(hx0 - 1, hy0 + 4, hx0, ey + 3, st[3]); R(hx1, hy0 + 4, hx1 + 1, ey + 3, st[4]);
          R(cx - 1, hy0 + 4, cx - 1, ey + 2, st[2]);                                  // nose guard
          P(hx0 + 1, hy0 - 1, C.white);
          // horns
          const hornL = [[-2, 1], [-3, 0], [-4, -1], [-4, -2], [-5, -3], [-5, -4], [-4, -5]];
          for (const [dx, dy] of hornL) { P(hx0 + dx, hy0 + dy, C.cream); P(hx0 + dx + 1, hy0 + dy, C.sand2); }
          for (const [dx, dy] of hornL) { P(hx1 - dx, hy0 + dy, C.sand2); P(hx1 - dx - 1, hy0 + dy, C.cream); }
          P(hx0 - 4, hy0 - 5, C.white);
        } else {
          for (let y = hy0 - 2; y <= hy1; y++) {
            const inset = y === hy0 - 2 ? 2 : y === hy0 - 1 ? 1 : 0;
            for (let x = hx0 - 1 + inset; x <= hx1 + 1 - inset; x++) {
              let c = x <= hx0 + inset ? st[1] : x >= hx1 + 1 - inset ? st[5] : x >= hx1 - inset ? st[4] : st[2];
              if (x === cx - 1 && y < ey) c = st[1];                                 // crest ridge
              P(x, y, c);
            }
          }
          if (front) {
            R(hx0, ey, hx1, ey, C.ink); R(cx - 1, ey, cx, ey + 3, C.ink);             // T visor
            R(hx0 + 1, ey + 1, cx - 2, ey + 1, st[4]);
            for (const [x, y] of [[hx0 + 1, ey + 4], [hx0 + 3, ey + 4], [hx1 - 2, ey + 4]]) P(x, y, C.ink);   // breaths
          }
          P(hx0, hy0, C.white); P(hx0 + 1, hy0 - 1, C.white);
          if (cls.plume) { const pc = col(cls.plume), pd = darkOfC(pc); for (const [dx, dy, c] of [[0, -3, pc], [1, -3, pc], [1, -4, pc], [2, -4, pc], [3, -4, pd], [3, -3, pd], [4, -3, pd], [5, -2, pd], [0, -4, lightOfC(pc)]]) P(cx + dx - 1, hy0 + dy, c); }
        }
        break;
      }
      case 'hood': case 'hood_light': {
        const c0 = cls.hat === 'hood_light' ? C.cream : hc[0], c1 = cls.hat === 'hood_light' ? C.stone5 : hc[1], c2 = cls.hat === 'hood_light' ? C.white : hc[2];
        for (let y = hy0 - 3; y <= hy1 + 2; y++) {
          const inset = y === hy0 - 3 ? 3 : y === hy0 - 2 ? 1 : 0;
          for (let x = hx0 - 1 + inset; x <= hx1 + 1 - inset; x++) {
            const inFace = front && y >= hy0 + 2 && y <= hy1 && x > hx0 && x < hx1;
            if (inFace) continue;
            P(x, y, x <= hx0 + inset - 1 + 1 ? c2 : x >= hx1 - inset ? c1 : c0);
          }
        }
        P(cx - 1, hy0 - 4, c0);
        if (cls.hat === 'hood' && front) { R(hx0 + 1, hy0 + 2, hx1 - 1, hy0 + 3, (x, y) => (y === hy0 + 2 ? C.ink : sk3)); }
        if (cls.hat === 'hood_light') { R(hx0, hy0 + 1, hx1, hy0 + 1, C.gold2); }
        break;
      }
      case 'circlet':
        R(hx0, hy0 + 1, hx1, hy0 + 1, C.gold2); P(hx0, hy0 + 1, C.gold3); P(hx1, hy0 + 1, C.gold1);
        r.em = 1; P(cx - 1, hy0 + 1, C.fire4); P(cx, hy0 + 1, C.red4); r.em = 0;
        break;
      case 'cap': {
        R(hx0 - 1, hy0 - 1, hx1 + 2, hy0 + 1, (x, y) => (x === hx0 - 1 ? hc[2] : x >= hx1 + 1 ? hc[1] : hc[0]));
        R(hx0, hy0 - 3, hx1, hy0 - 2, (x) => (x === hx0 ? hc[2] : x >= hx1 - 1 ? hc[1] : hc[0]));
        R(hx0, hy0 + 1, hx1 + 2, hy0 + 1, hc[1]);
        if (cls.feather) { const fc = col(cls.feather); for (const [dx, dy] of [[2, -2], [3, -3], [4, -4], [5, -5], [5, -6], [6, -6], [4, -5]]) P(hx1 + dx - 1, hy0 + dy, fc); P(hx1 + 4, hy0 - 6, C.white); }
        break;
      }
      case 'bandana': R(hx0, hy0 - 1, hx1, hy0 + 1, col(cls.bandana || 'red3')); P(hx1 + 1, hy0 + 1, col(cls.bandana || 'red3')); P(hx1 + 2, hy0 + 2, col(cls.bandana || 'red3')); break;
      case 'crown':
        R(hx0, hy0 - 2, hx1, hy0, C.gold2); for (const x of [hx0, cx - 1, hx1]) { P(x, hy0 - 3, C.gold3); P(x, hy0 - 4, C.gold3); }
        r.em = 1; P(cx - 1, hy0 - 1, C.red4); r.em = 0;
        break;
    }

    // ================= weapons / held items =================
    const [rx, ry] = handR;
    switch (cls.weapon) {
      case 'sword':
        for (let k = 1; k <= 13; k++) { P(rx + 1, ry - k, C.stone6); P(rx + 2, ry - k, C.stone4); }
        P(rx + 1, ry - 14, C.white);
        R(rx - 1, ry, rx + 4, ry, C.gold2); P(rx - 1, ry, C.gold3); R(rx + 1, ry + 1, rx + 2, ry + 2, C.wood2); P(rx + 1, ry + 3, C.gold2);
        break;
      case 'staff': case 'leafstaff':
        for (let k = -16; k <= 8; k++) { P(rx + 1, ry + k, k % 5 === 0 ? C.wood2 : C.wood4); P(rx + 2, ry + k, C.wood2); }
        if (cls.weapon === 'staff') {
          P(rx, ry - 17, C.wood3); P(rx + 3, ry - 17, C.wood3); P(rx, ry - 18, C.wood3); P(rx + 3, ry - 18, C.wood3);
          r.em = 1; R(rx, ry - 21, rx + 3, ry - 18, col(cls.orb)); P(rx + 1, ry - 20, C.white); P(rx + 2, ry - 21, C.blue5); r.em = 0;
        } else {
          for (const [dx, dy, c] of [[-1, -17, C.grass4], [-2, -18, C.grass5], [3, -16, C.grass4], [4, -17, C.grass3], [0, -19, C.grass4], [2, -19, C.grass5]]) P(rx + dx, ry + dy, c);
          r.em = 1; R(rx + 1, ry - 19, rx + 2, ry - 18, col(cls.orb)); r.em = 0;
        }
        break;
      case 'wand':
        for (let k = 0; k <= 6; k++) P(rx + 1 + (k > 3 ? 1 : 0), ry - k, k < 2 ? C.wood1 : C.wood3);
        r.em = 1; P(rx + 2, ry - 7, col(cls.orb)); P(rx + 3, ry - 8, col(cls.orb)); P(rx + 2, ry - 9, C.white); P(rx + 4, ry - 9, col(cls.orb)); r.em = 0;
        break;
      case 'hammer':
        for (let k = -10; k <= 3; k++) { P(rx + 1, ry + k, C.wood4); P(rx + 2, ry + k, C.wood2); }
        R(rx - 2, ry - 14, rx + 5, ry - 10, (x, y) => (y === ry - 14 ? C.stone6 : x >= rx + 4 ? C.stone3 : x <= rx - 1 ? C.stone5 : C.stone4));
        R(rx - 2, ry - 12, rx + 5, ry - 12, C.gold2);
        break;
      case 'daggers':
        for (let k = 1; k <= 6; k++) P(rx + 1, ry + k, k < 2 ? C.wood1 : C.stone6); P(rx + 2, ry + 3, C.stone4); P(rx, ry + 1, C.gold2); P(rx + 2, ry + 1, C.gold2);
        for (let k = 1; k <= 6; k++) P(handL[0], handL[1] + k, k < 2 ? C.wood1 : C.stone6); P(handL[0] - 1, handL[1] + 1, C.gold2); P(handL[0] + 1, handL[1] + 1, C.gold2);
        break;
      case 'bow': {
        const bx = tx0 - 5, y0 = U(torsoY0 - 4), y1 = beltY + 5;
        for (let y = y0; y <= y1; y++) {
          const t = (y - y0) / (y1 - y0);
          const o = Math.round(Math.sin(t * Math.PI) * 3);
          P(bx - o, y, C.wood4); P(bx - o + 1, y, t > 0.4 && t < 0.6 ? C.wood1 : C.wood2);
        }
        for (let y = y0; y <= y1; y++) P(bx + 1, y, C.stone5);
        break;
      }
      case 'axe':
        for (let k = -13; k <= 4; k++) { P(rx + 1, ry + k, C.wood3); P(rx + 2, ry + k, C.wood1); }
        for (let j = 0; j < 8; j++) { const w = j < 1 || j > 6 ? 3 : 5; for (let i = 0; i < w; i++) P(rx + 3 + i, ry - 15 + j, i === w - 1 ? C.stone6 : j < 2 ? C.stone5 : C.stone4); }
        P(rx + 7, ry - 15, C.white); R(rx, ry - 14, rx, ry - 12, C.stone3);
        break;
      case 'mug':
        R(rx - 1, ry - 4, rx + 2, ry, (x, y) => (x === rx + 2 ? C.wood2 : y === ry - 2 ? C.stone3 : C.wood4));
        R(rx - 1, ry - 5, rx + 2, ry - 5, C.cream); P(rx, ry - 6, C.white); P(rx + 3, ry - 3, C.wood2); P(rx + 3, ry - 2, C.wood2);
        break;
      case 'lute':
        r.ellipse(cx - 1, U(beltY - 2), 4, 3.5, (x, y, dx) => (dx < -0.3 ? C.wood5 : dx > 0.4 ? C.wood3 : C.wood4));
        P(cx - 1, U(beltY - 2), C.ink); P(cx - 2, U(beltY - 2), C.wood1);
        for (let k = 0; k < 7; k++) P(cx + 2 + k, U(beltY - 4 - Math.floor(k / 1.5)), C.wood2);
        P(cx + 9, U(beltY - 9), C.wood1); P(cx + 8, U(beltY - 9), C.wood1);
        break;
    }
    if (cls.shield) {
      const [sc, se] = cls.shield.map(k => C[k]);
      const sx0 = tx0 - 6, sy0 = U(torsoY0 + 1);
      for (let j = 0; j < 12; j++) {
        const inset = j > 7 ? j - 7 : 0;
        for (let i = inset; i < 7 - inset; i++) {
          const rim = i === inset || i === 6 - inset || j === 0 || (j === 11);
          P(sx0 + i, sy0 + j, rim ? se : i < 3 ? lightOfC(sc) : sc);
        }
      }
      R(sx0 + 3, sy0 + 2, sx0 + 3, sy0 + 8, se); R(sx0 + 1, sy0 + 4, sx0 + 5, sy0 + 4, se);
      P(sx0 + 1, sy0 + 1, C.white);
    }

    selOut(r);
  });
}

/** Coloured outline: every transparent pixel next to an opaque one becomes a very dark version of it. */
function selOut(r) {
  const { w, h, color } = r;
  const src = color.slice();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (src[y * w + x]) continue;
    const n = (y < h - 1 && src[(y + 1) * w + x]) || (x > 0 && src[y * w + x - 1]) || (x < w - 1 && src[y * w + x + 1]) || (y > 0 && src[(y - 1) * w + x]);
    if (n) color[y * w + x] = mix(n, C.ink, 0.78);
  }
}
function mix(a, b, t) {
  const ch = (c, s) => (c >>> s) & 255;
  const m = s => Math.round(ch(a, s) * (1 - t) + ch(b, s) * t);
  return (255 << 24 | m(16) << 16 | m(8) << 8 | m(0)) >>> 0;
}
function darkOfC(c) { return mix(c, C.ink, 0.45); }
function lightOfC(c) { return mix(c, C.white, 0.3); }
function darkOf(k) { return darkOfC(col(k)); }

/** Little curled-up sleeping cat (ambient prop). */
export function makeCat(fur = 'fire1', dark = 'rust') {
  const spr = makeSprite(22, 14, r => {
    const F = C[fur], D = C[dark], L = C.fire2;
    r.ellipse(12, 8, 8, 4.5, (x, y, dx, dy) => (dy < -0.5 ? L : dy > 0.5 ? D : F));
    r.ellipse(5, 6.5, 3.8, 3.2, (x, y, dx, dy) => (dy < -0.4 ? L : F));
    r.pset(2, 2, F); r.pset(3, 3, F); r.pset(7, 2, F); r.pset(6, 3, F); r.pset(2, 3, C.pink1); r.pset(7, 3, C.pink1);
    r.hline(3, 4, 6, C.ink); r.hline(6, 7, 6, C.ink); r.pset(5, 8, C.pink1);
    for (const x of [10, 13, 16]) { r.pset(x, 5, D); r.pset(x, 6, D); r.pset(x + 1, 7, D); }
    for (let x = 14; x <= 20; x++) r.pset(x, 11 - (x > 18 ? 1 : 0), x > 17 ? D : F);
    selOut(r);
  });
  spr.ax = 11; spr.ay = 12;
  return spr;
}

export const HERO_CLASSES = Object.keys(CLASS);
export const HERO_RACES = Object.keys(RACE);
export const HAIR_COLORS = Object.keys(HAIR);
