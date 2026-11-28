// Lanternfall - particles, spell/action effects, emote bubbles, ambient motion and weather.
// Particles live in world space (x, y in tiles, z in world px) and are drawn into the scene
// raster before lighting, depth-tested so they pass behind furniture and characters.
// Glowing particles are emissive and many effects carry a short-lived dynamic light.

import { C } from '../pixel/palette.js';
import { fbm, S } from '../pixel/raster.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const cols = names => names.map(n => C[n]);

// ------------------------------------------------------------------ emote bubbles
const GLYPHS = {
  '!': ['..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '...#.', '..#..', '.....', '..#..'],
  heart: ['.....', '.#.#.', '#####', '#####', '.###.', '..#..'],
  '...': ['.....', '.....', '.....', '#.#.#', '.....', '.....'],
  zzz: ['####.', '..#..', '.#...', '####.', '...##', '...##'],
  anger: ['.#.#.', '##.##', '.....', '##.##', '.#.#.', '.....'],
  note: ['..##.', '..#.#', '..#..', '###..', '###..', '.....'],
  sweat: ['..#..', '..#..', '.###.', '#####', '#####', '.###.'],
  star: ['..#..', '.###.', '#####', '.###.', '##.##', '.....'],
  idea: ['.###.', '#####', '#####', '.###.', '..#..', '.###.'],
  laugh: ['#.#.#', '#.#.#', '###.#', '#.#.#', '#.#.#', '.....'],
  sad: ['.....', '#...#', '.....', '.###.', '#...#', '.....'],
};
const GLYPH_COL = { '!': 'red3', '?': 'blue3', heart: 'pink1', '...': 'stone2', zzz: 'blue3', anger: 'red3', note: 'purp3', sweat: 'blue4', star: 'gold2', idea: 'gold2', laugh: 'gold1', sad: 'blue3' };
export const EMOTES = Object.keys(GLYPHS);
const EMOTE_ALIAS = { exclaim: '!', surprise: '!', alert: '!', question: '?', confused: '?', love: 'heart', happy: 'laugh', silence: '...', thinking: '...', sleep: 'zzz', angry: 'anger', music: 'note', nervous: 'sweat', worried: 'sweat', sparkle: 'star', proud: 'star', cry: 'sad' };
export const emoteName = k => (GLYPHS[k] ? k : EMOTE_ALIAS[k] || '!');

/** Draw an emote bubble straight into the final (already lit) frame buffer, centred above (cx, by). */
export function drawEmote(out, w, h, kind, cx, by, sc = 2) {
  const g = GLYPHS[kind] || GLYPHS['!'];
  const ink = C.ink, wh = C.white, gc = C[GLYPH_COL[kind] || 'red3'];
  const x0 = Math.round(cx - 5.5 * sc), y0 = Math.round(by - 12 * sc);
  const put = (x, y, c) => {
    const X = x0 + x * sc, Y = y0 + y * sc;
    for (let j = 0; j < sc; j++) for (let i = 0; i < sc; i++) { const px = X + i, py = Y + j; if (px >= 0 && py >= 0 && px < w && py < h) out[py * w + px] = c; }
  };
  for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) {
    const corner = (x === 0 || x === 10) && (y === 0 || y === 9);
    if (corner) continue;
    const edge = x === 0 || x === 10 || y === 0 || y === 9;
    put(x, y, edge ? ink : wh);
  }
  put(4, 9, ink); put(5, 9, wh); put(6, 9, ink); put(4, 10, ink); put(5, 10, wh); put(6, 10, ink); put(5, 11, ink);
  for (let y = 0; y < 6; y++) for (let x = 0; x < 5; x++) if (g[y][x] === "#") put(3 + x, 2 + y, gc);
}

// ------------------------------------------------------------------ the FX system
export class FX {
  constructor(stage) {
    this.st = stage;
    this.parts = [];
    this.lights = [];     // { x, y, z, r, c, age, life, flicker }
    this.jobs = [];       // timed emitters: { age, dur, tick(dt, age, job), end?(), resolve? }
    this.bolts = [];      // lightning segments to draw: { pts:[[sx,sy]...], age, life }
    this.ambient = [];    // persistent ambient emitters from the location def
    this.weather = null;
  }
  clear() { this.parts.length = 0; this.lights.length = 0; this.jobs.length = 0; this.bolts.length = 0; this.ambient.length = 0; }

  // ---------------- primitives ----------------
  add(p) {
    p.age = 0;
    p.vx ??= 0; p.vy ??= 0; p.vz ??= 0; p.grav ??= 0; p.drag ??= 0; p.size ??= 1; p.em ??= 1;
    this.parts.push(p);
    return p;
  }
  light(x, y, z, r, c, life = 0.6, flicker = 0.15) { this.lights.push({ x, y, z, r, c, age: 0, life, flicker }); }
  job(dur, tick, end) {
    return new Promise(resolve => this.jobs.push({ age: 0, dur, tick, end, resolve }));
  }
  /** Burst of particles from a point. */
  burst(at, o) {
    const [x, y, z] = at;
    const n = o.n ?? 24;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(0.3, 1) * (o.spd ?? 2);
      const flat = o.flat ? 0 : 1;
      this.add({
        x: x + rnd(-1, 1) * (o.jit ?? 0.05), y: y + rnd(-1, 1) * (o.jit ?? 0.05), z: z + rnd(-2, 2),
        vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp * 0.5, vz: flat ? rnd(-0.4, 1) * (o.up ?? 30) + (o.lift ?? 0) : (o.lift ?? 0),
        grav: o.grav ?? 0, drag: o.drag ?? 1.5, life: rnd(0.6, 1) * (o.life ?? 0.8), cols: o.cols, size: Math.random() < (o.big ?? 0.3) ? 2 : 1, em: o.em ?? 1,
        floor: o.floor,
      });
    }
  }
  ring(at, o) {
    const [x, y, z] = at, n = o.n ?? 24, R = o.r ?? 0.6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.add({ x: x + Math.cos(a) * R * 0.3, y: y + Math.sin(a) * R * 0.3, z, vx: Math.cos(a) * (o.spd ?? 1.6), vy: Math.sin(a) * (o.spd ?? 1.6), vz: o.vz ?? 0, drag: o.drag ?? 2.5, life: o.life ?? 0.6, cols: o.cols, size: 1, em: 1 });
    }
  }

  // ---------------- per frame ----------------
  update(dt, t) {
    for (const j of this.jobs) {
      j.age += dt;
      j.tick?.(dt, Math.min(j.age, j.dur), j);
      if (j.age >= j.dur && !j.done) { j.done = true; j.end?.(); j.resolve?.(); }
    }
    this.jobs = this.jobs.filter(j => !j.done);
    for (const p of this.parts) {
      p.age += dt;
      const dk = Math.max(0, 1 - p.drag * dt);
      p.vx *= dk; p.vy *= dk; p.vz = p.vz * dk - p.grav * dt;
      if (p.wob) { p.vx += Math.sin(t * 5 + p.wob) * p.wobA * dt; p.vy += Math.cos(t * 4.3 + p.wob) * p.wobA * dt; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const fl = p.floor ?? 0;
      if (p.land && p.z < fl) { p.z = fl; p.vx = p.vy = p.vz = 0; p.wob = 0; }
      else if (p.z < fl && p.grav) { p.z = fl; p.vz = -p.vz * (p.bounce ?? 0.3); p.vx *= 0.6; p.vy *= 0.6; }
    }
    this.parts = this.parts.filter(p => p.age < p.life);
    for (const L of this.lights) L.age += dt;
    this.lights = this.lights.filter(L => L.age < L.life);
    for (const b of this.bolts) b.age += dt;
    this.bolts = this.bolts.filter(b => b.age < b.life);
    for (const a of this.ambient) a.tick(dt, t);
    if (this.weather) this.weather.tick(dt, t);
  }

  /** Draw particles into the scene raster (depth-tested). */
  draw(work, iso, t) {
    work.test = true;
    for (const p of this.parts) {
      const f = p.age / p.life;
      const cl = p.cols;
      const c = p.col ?? cl[Math.min(cl.length - 1, (f * cl.length) | 0)];
      if (p.blink && Math.sin(t * p.blink + (p.ph || 0)) < 0) continue;
      const [sx, sy] = iso.p(p.x, p.y, p.z);
      work.d = p.x + p.y + (p.key ?? 0.35);
      work.em = p.em;
      const X = Math.round(sx), Y = Math.round(sy);
      if (p.spr) { this.drawGlyph(work, p.spr, X, Y, c); continue; }
      work.pset(X, Y, c);
      if (p.size > 1) { work.pset(X + 1, Y, c); work.pset(X, Y + 1, c); work.pset(X + 1, Y + 1, c); }
      if (p.streak) { work.pset(X, Y - 1, c); work.pset(X, Y - 2, cl[cl.length - 1]); }
    }
    // lightning bolts
    work.d = 1e6; work.em = 1; work.test = false;
    for (const b of this.bolts) {
      if (b.age > b.life * 0.5 && (b.age * 30 | 0) % 2) continue;
      for (let i = 0; i + 1 < b.pts.length; i++) {
        const [x0, y0] = b.pts[i], [x1, y1] = b.pts[i + 1];
        work.line(x0, y0, x1, y1, C.white);
        work.line(x0 + 1, y0, x1 + 1, y1, C.blue6);
      }
    }
    work.em = 0;
  }
  drawGlyph(work, g, X, Y, c) {
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === '#') work.pset(X - 2 + x, Y - 5 + y, c);
  }
  /** Dynamic lights for this frame, in screen space. */
  dynLights(iso) {
    const out = [];
    for (const L of this.lights) {
      const k = Math.max(0, 1 - L.age / L.life);
      const [sx, sy] = iso.p(L.x, L.y, L.z);
      out.push({ x: sx, y: sy, r: L.r * S, c: L.c.map(v => v * k), flicker: L.flicker, seed: L.x * 7 });
    }
    return out;
  }

  // ------------------------------------------------------------------ effects
  /**
   * Play an effect. at/from: [x, y, z] world points (z = height of the body centre).
   * Returns a promise that resolves on impact (projectiles) or when the effect has mostly played.
   */
  play(kind, at, from = null) {
    kind = EFFECT_ALIAS[kind] || kind;
    const E = EFFECTS[kind] || EFFECTS.sparkle;
    if (from && E.proj) return this.projectile(E.proj, from, at).then(() => E.hit(this, at));
    return E.hit(this, at, from);
  }
  projectile(P, from, to) {
    const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const dur = Math.max(0.25, dist / (P.speed ?? 7));
    const arc = P.arc ?? 6;
    const lc = P.light;
    const head = cols(P.cols), trail = cols(P.trail || P.cols);
    let L = null;
    return this.job(dur, (dt, age) => {
      const u = age / dur;
      const x = from[0] + (to[0] - from[0]) * u, y = from[1] + (to[1] - from[1]) * u;
      const z = from[2] + (to[2] - from[2]) * u + Math.sin(u * Math.PI) * arc;
      for (let k = 0; k < (P.rate ?? 3); k++) this.add({ x: x + rnd(-0.04, 0.04), y: y + rnd(-0.04, 0.04), z: z + rnd(-1.5, 1.5), vz: rnd(-4, 8), life: rnd(0.2, P.trailLife ?? 0.45), cols: trail, drag: 3, em: 1 });
      this.add({ x, y, z, life: 0.06, cols: [head[0]], size: 2, em: 1, key: 0.5 });
      if (P.size > 2) for (const [dx, dy] of [[0.05, 0], [-0.05, 0], [0, 0.05], [0, -0.05]]) this.add({ x: x + dx, y: y + dy, z, life: 0.05, cols: [head[1] ?? head[0]], size: 2, em: 1 });
      if (lc) {
        if (!L) { L = { x, y, z, r: P.lightR ?? 70, c: lc, age: 0, life: dur + 0.05, flicker: 0.2 }; this.lights.push(L); }
        L.x = x; L.y = y; L.z = z; L.age = 0; L.life = 0.1;
      }
    });
  }
  bolt(sx0, sy0, sx1, sy1, life = 0.35) {
    const pts = [[sx0, sy0]];
    const n = 9;
    for (let i = 1; i < n; i++) {
      const u = i / n;
      pts.push([sx0 + (sx1 - sx0) * u + rnd(-7, 7), sy0 + (sy1 - sy0) * u + rnd(-3, 3)]);
    }
    pts.push([sx1, sy1]);
    this.bolts.push({ pts, age: 0, life });
  }

  // ------------------------------------------------------------------ ambient emitters (per location)
  setAmbient(list, iso) {
    this.ambient = (list || []).map(a => makeAmbient(this, a, iso)).filter(Boolean);
  }
  setWeather(kind, stage) {
    this.weather = kind && kind !== 'clear' ? makeWeather(this, kind, stage) : null;
  }
}

// ------------------------------------------------------------------ effect library
const EFFECT_ALIAS = {
  fireball: 'fire', flame: 'fire', burn: 'fire', frost: 'ice', freeze: 'ice', snowball: 'ice', thunder: 'lightning', shock: 'lightning', zap: 'lightning',
  healing: 'heal', cure: 'heal', restore: 'heal', blessing: 'holy', smite: 'holy', radiant: 'holy', light: 'holy', dark: 'shadow', curse: 'shadow', hex: 'shadow', gloam: 'shadow',
  poof: 'smoke', vanish: 'smoke', magic: 'sparkle', arcane: 'sparkle', missile: 'sparkle', protect: 'shield', ward: 'shield', barrier: 'shield', boom: 'explosion', blast: 'explosion',
  hit: 'impact', punch: 'impact', bonk: 'impact', strike: 'slash', sword: 'slash', cut: 'slash', nature: 'leaves', vines: 'leaves', splash: 'water', wave: 'water', song: 'music', notes: 'music',
  gold: 'coins', money: 'coins', level_up: 'levelup', blink: 'teleport', portal: 'teleport', party: 'confetti', celebrate: 'confetti', gust: 'wind', earth: 'rock', quake: 'rock', stone: 'rock',
  sleep_spell: 'sleep', charm: 'hearts', love: 'hearts', potion: 'brew', brew_fail: 'fizzle', fail: 'fizzle',
};

const EFFECTS = {
  fire: {
    proj: { cols: ['fire4', 'fire3'], trail: ['fire3', 'fire2', 'fire1', 'red3'], speed: 6.5, light: [1.3, 0.7, 0.3], size: 3 },
    hit(fx, at) {
      fx.burst(at, { n: 46, cols: cols(['fire4', 'fire3', 'fire2', 'fire1', 'red3']), spd: 3, up: 50, lift: 12, life: 0.8 });
      fx.burst(at, { n: 10, cols: cols(['stone3', 'stone2', 'stone1']), spd: 1, up: 20, lift: 18, life: 1.2, em: 0, big: 1 });
      fx.light(at[0], at[1], at[2], 110, [1.6, 0.8, 0.3], 0.7, 0.3);
      fx.st.shake(2, 0.2);
      return fx.job(0.45);
    },
  },
  ice: {
    proj: { cols: ['white', 'blue6'], trail: ['blue6', 'blue5', 'blue4'], speed: 7, light: [0.5, 0.7, 1.1], size: 3 },
    hit(fx, at) {
      fx.burst(at, { n: 36, cols: cols(['white', 'blue6', 'blue5', 'blue4']), spd: 2.6, up: 30, life: 0.9, grav: 60, floor: at[2] - 18, drag: 1 });
      fx.ring([at[0], at[1], at[2] - 16], { n: 28, cols: cols(['blue6', 'blue5']), spd: 1.8, life: 0.7 });
      fx.light(at[0], at[1], at[2], 90, [0.5, 0.75, 1.2], 0.8, 0.05);
      return fx.job(0.5);
    },
  },
  lightning: {
    hit(fx, at, from) {
      const iso = fx.st.iso;
      const [tx, ty] = iso.p(at[0], at[1], at[2] - 14);
      const [fx0, fy0] = from ? iso.p(from[0], from[1], from[2] + 6) : [tx + rnd(-30, 30), 0];
      fx.bolt(fx0, fy0, tx, ty); setTimeout(() => fx.bolt(fx0 + 3, fy0, tx, ty, 0.25), 90);
      fx.burst([at[0], at[1], at[2] - 14], { n: 24, cols: cols(['white', 'blue6', 'blue5']), spd: 3, up: 40, life: 0.5 });
      fx.light(at[0], at[1], at[2], 160, [1.4, 1.5, 1.9], 0.45, 0.6);
      fx.st.flash('#dfe8ff', 0.18, 0.5); fx.st.shake(3, 0.25);
      return fx.job(0.4);
    },
  },
  heal: {
    hit(fx, at) {
      const base = at[2] - 18;
      fx.light(at[0], at[1], at[2], 90, [0.55, 1.1, 0.55], 1.4, 0.1);
      return fx.job(1.2, () => {
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * Math.PI * 2, r = rnd(0.15, 0.4);
          fx.add({ x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, z: base + rnd(0, 6), vz: rnd(18, 34), life: rnd(0.6, 1), cols: cols(['white', 'grass6', 'grass5', 'gold3']), drag: 0.5, em: 1, streak: Math.random() < 0.3 });
        }
        if (Math.random() < 0.15) fx.add({ x: at[0] + rnd(-0.3, 0.3), y: at[1] + rnd(-0.3, 0.3), z: base + rnd(10, 30), vz: 12, life: 0.8, cols: cols(['grass6', 'grass5']), spr: PLUS, em: 1 });
      });
    },
  },
  holy: {
    proj: { cols: ['white', 'gold3'], trail: ['gold3', 'gold2', 'fire4'], speed: 8, light: [1.3, 1.1, 0.6] },
    hit(fx, at) {
      const base = at[2] - 18;
      fx.light(at[0], at[1], at[2], 130, [1.5, 1.3, 0.75], 1.1, 0.05);
      fx.ring([at[0], at[1], base], { n: 30, cols: cols(['gold3', 'gold2']), spd: 1.4, life: 0.9 });
      return fx.job(0.9, () => {
        for (let k = 0; k < 4; k++) fx.add({ x: at[0] + rnd(-0.15, 0.15), y: at[1] + rnd(-0.15, 0.15), z: base + rnd(0, 70), vz: rnd(-60, -30), life: rnd(0.2, 0.5), cols: cols(['white', 'fire4', 'gold3']), em: 1, streak: true });
      });
    },
  },
  shadow: {
    proj: { cols: ['purp4', 'purp3'], trail: ['purp3', 'purp2', 'purp1'], speed: 5, light: [0.5, 0.25, 0.75], arc: 3 },
    hit(fx, at) {
      fx.light(at[0], at[1], at[2], 90, [0.55, 0.25, 0.85], 1.2, 0.3);
      return fx.job(1.0, (dt, age) => {
        for (let k = 0; k < 3; k++) {
          const a = age * 9 + k * 2.1, r = 0.5 * (1 - age);
          fx.add({ x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, z: at[2] - 14 + rnd(-6, 10), vz: rnd(-4, 10), life: 0.5, cols: cols(['purp4', 'purp3', 'purp2', 'purp1']), drag: 1, em: 1 });
        }
      });
    },
  },
  smoke: {
    hit(fx, at) {
      fx.burst([at[0], at[1], at[2] - 12], { n: 40, cols: cols(['stone5', 'stone4', 'stone3', 'stone2']), spd: 1.8, up: 26, lift: 10, life: 1.1, em: 0, big: 0.8, drag: 2.5, jit: 0.2 });
      return fx.job(0.35);
    },
  },
  sparkle: {
    proj: { cols: ['white', 'blue6'], trail: ['blue6', 'purp4', 'blue4'], speed: 7.5, light: [0.6, 0.6, 1.2] },
    hit(fx, at) {
      fx.burst(at, { n: 30, cols: cols(['white', 'blue6', 'purp4', 'blue4']), spd: 2.2, up: 30, life: 0.8 });
      fx.light(at[0], at[1], at[2], 80, [0.7, 0.7, 1.3], 0.6, 0.2);
      return fx.job(0.4, () => { if (Math.random() < 0.5) fx.add({ x: at[0] + rnd(-0.4, 0.4), y: at[1] + rnd(-0.4, 0.4), z: at[2] + rnd(-15, 15), life: 0.4, cols: cols(['white', 'blue6']), em: 1, blink: 30 }); });
    },
  },
  shield: {
    hit(fx, at) {
      fx.light(at[0], at[1], at[2], 80, [0.5, 0.8, 1.2], 1.6, 0.05);
      return fx.job(1.4, (dt, age) => {
        for (let k = 0; k < 3; k++) {
          const a = age * 5 + k * (Math.PI * 2 / 3) + rnd(-0.1, 0.1), r = 0.55;
          fx.add({ x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, z: at[2] - 18 + rnd(0, 36), life: 0.35, cols: cols(['blue6', 'blue5', 'blue4']), em: 1 });
        }
      });
    },
  },
  explosion: {
    hit(fx, at) {
      fx.burst(at, { n: 90, cols: cols(['white', 'fire4', 'fire3', 'fire2', 'fire1', 'red3']), spd: 5, up: 70, lift: 10, life: 0.9, big: 0.5 });
      fx.burst(at, { n: 30, cols: cols(['stone4', 'stone3', 'stone2', 'stone1']), spd: 2.4, up: 30, lift: 20, life: 1.6, em: 0, big: 1, jit: 0.3 });
      fx.light(at[0], at[1], at[2], 200, [2, 1.1, 0.45], 0.9, 0.4);
      fx.st.shake(6, 0.5); fx.st.flash('#ffd890', 0.25, 0.45);
      return fx.job(0.6);
    },
  },
  impact: {
    hit(fx, at) {
      fx.burst(at, { n: 14, cols: cols(['white', 'fire4', 'stone5']), spd: 3, up: 30, life: 0.3, drag: 4 });
      fx.add({ x: at[0], y: at[1], z: at[2], life: 0.25, cols: [C.white], spr: STAR, em: 1, key: 0.6 });
      fx.st.shake(2, 0.15);
      return fx.job(0.2);
    },
  },
  slash: {
    hit(fx, at) {
      const a0 = rnd(0, Math.PI);
      return fx.job(0.22, (dt, age) => {
        const u = age / 0.22;
        for (let k = 0; k < 4; k++) {
          const a = a0 + (u + k * 0.03) * 2.4;
          fx.add({ x: at[0] + Math.cos(a) * 0.35, y: at[1] - Math.cos(a) * 0.35, z: at[2] + Math.sin(a) * 14, life: 0.18, cols: cols(['white', 'blue6', 'stone5']), em: 1, key: 0.6 });
        }
      }, () => fx.burst(at, { n: 8, cols: cols(['white', 'stone5']), spd: 2.5, up: 20, life: 0.25 }));
    },
  },
  arrow: {
    proj: { cols: ['wood5', 'stone5'], trail: ['wood3'], speed: 12, arc: 8, rate: 1, trailLife: 0.12 },
    hit(fx, at) { return EFFECTS.impact.hit(fx, at); },
  },
  leaves: {
    proj: { cols: ['grass5', 'grass4'], trail: ['grass4', 'grass3', 'grass2'], speed: 5, arc: 4 },
    hit(fx, at) {
      fx.light(at[0], at[1], at[2], 60, [0.5, 0.9, 0.4], 1, 0.1);
      return fx.job(1.1, (dt, age) => {
        for (let k = 0; k < 2; k++) {
          const a = age * 7 + k * Math.PI, r = 0.3 + age * 0.4;
          fx.add({ x: at[0] + Math.cos(a) * r, y: at[1] + Math.sin(a) * r, z: at[2] - 20 + age * 30, life: 0.5, cols: cols(['grass5', 'grass4', 'grass3', 'gold2']), em: 0, size: 2 });
        }
      });
    },
  },
  water: {
    proj: { cols: ['blue6', 'blue5'], trail: ['blue5', 'blue4'], speed: 6 },
    hit(fx, at) {
      fx.burst(at, { n: 40, cols: cols(['white', 'blue6', 'blue5', 'blue4']), spd: 2.4, up: 60, lift: 30, grav: 220, floor: at[2] - 20, life: 0.9, em: 0, drag: 0.6 });
      return fx.job(0.5);
    },
  },
  music: {
    hit(fx, at) {
      return fx.job(1.6, () => {
        if (Math.random() < 0.12) fx.add({ x: at[0] + rnd(-0.3, 0.3), y: at[1] + rnd(-0.3, 0.3), z: at[2] + 6, vz: 18, life: 1.2, cols: cols(['gold3', 'purp4', 'blue5', 'pink2']).slice((Math.random() * 3) | 0), spr: NOTE, em: 1, wob: rnd(0, 6), wobA: 1.5 });
      });
    },
  },
  coins: {
    hit(fx, at) {
      fx.burst(at, { n: 26, cols: cols(['gold3', 'gold2', 'fire4']), spd: 2, up: 70, lift: 40, grav: 260, floor: at[2] - 20, life: 1.2, em: 1, drag: 0.4 });
      fx.light(at[0], at[1], at[2], 60, [1, 0.85, 0.3], 0.8, 0.2);
      return fx.job(0.6);
    },
  },
  levelup: {
    hit(fx, at) {
      const base = at[2] - 18;
      fx.light(at[0], at[1], at[2], 120, [1.4, 1.2, 0.5], 1.8, 0.1);
      fx.ring([at[0], at[1], base], { n: 36, cols: cols(['fire4', 'gold3', 'gold2']), spd: 2.2, life: 1 });
      return fx.job(1.6, (dt, age) => {
        for (let k = 0; k < 3; k++) {
          const a = age * 8 + k * 2.09;
          fx.add({ x: at[0] + Math.cos(a) * 0.4, y: at[1] + Math.sin(a) * 0.4, z: base + age * 40, vz: 10, life: 0.6, cols: cols(['white', 'gold3', 'gold2']), em: 1 });
        }
        if (Math.random() < 0.2) fx.add({ x: at[0] + rnd(-0.4, 0.4), y: at[1] + rnd(-0.4, 0.4), z: base + rnd(0, 40), vz: 14, life: 0.8, cols: cols(['white', 'gold3']), spr: STAR, em: 1 });
      });
    },
  },
  teleport: {
    hit(fx, at) {
      const base = at[2] - 18;
      fx.light(at[0], at[1], at[2], 100, [0.6, 0.7, 1.4], 0.9, 0.2);
      fx.burst([at[0], at[1], base + 18], { n: 30, cols: cols(['white', 'blue6', 'purp4']), spd: 2, up: 30, life: 0.6 });
      return fx.job(0.7, () => {
        for (let k = 0; k < 4; k++) fx.add({ x: at[0] + rnd(-0.2, 0.2), y: at[1] + rnd(-0.2, 0.2), z: base + rnd(0, 10), vz: rnd(60, 110), life: 0.4, cols: cols(['white', 'blue6', 'blue5']), em: 1, streak: true });
      });
    },
  },
  confetti: {
    hit(fx, at) {
      fx.burst([at[0], at[1], at[2] + 10], { n: 60, cols: [C.red4], spd: 2.6, up: 60, lift: 60, grav: 120, floor: at[2] - 20, life: 1.8, em: 0, drag: 1.2, big: 1 });
      for (const p of fx.parts.slice(-60)) { p.col = pick([C.red4, C.gold3, C.blue5, C.grass5, C.pink2, C.purp4, C.white]); p.wob = rnd(0, 6); p.wobA = 2; }
      return fx.job(0.6);
    },
  },
  wind: {
    hit(fx, at) {
      return fx.job(0.9, () => {
        for (let k = 0; k < 3; k++) fx.add({ x: at[0] - 1.5 + rnd(-0.2, 0.2), y: at[1] + 1.5 + rnd(-0.6, 0.6), z: at[2] + rnd(-16, 16), vx: 3, vy: -3, life: 0.6, cols: cols(['white', 'ghost3', 'ghost2']), em: 0, streak: true });
      });
    },
  },
  rock: {
    hit(fx, at) {
      fx.burst([at[0], at[1], at[2] - 18], { n: 30, cols: cols(['wood3', 'stone3', 'stone2', 'wood2']), spd: 2.4, up: 90, lift: 30, grav: 260, floor: at[2] - 18, life: 1.1, em: 0, big: 1, drag: 0.6 });
      fx.burst([at[0], at[1], at[2] - 16], { n: 24, cols: cols(['sand2', 'sand1', 'stone3']), spd: 2, up: 10, life: 1, em: 0, big: 1, drag: 2, flat: true });
      fx.st.shake(5, 0.45);
      return fx.job(0.5);
    },
  },
  poison: {
    proj: { cols: ['grass6', 'grass5'], trail: ['grass5', 'grass4', 'orc2'], speed: 6, light: [0.5, 0.9, 0.3] },
    hit(fx, at) {
      fx.light(at[0], at[1], at[2], 70, [0.45, 0.9, 0.3], 1.2, 0.2);
      return fx.job(1.1, () => {
        if (Math.random() < 0.7) fx.add({ x: at[0] + rnd(-0.35, 0.35), y: at[1] + rnd(-0.35, 0.35), z: at[2] - 18 + rnd(0, 8), vz: rnd(12, 24), life: rnd(0.5, 0.9), cols: cols(['grass6', 'grass5', 'grass4']), em: 1, size: Math.random() < 0.4 ? 2 : 1 });
      });
    },
  },
  sleep: {
    proj: { cols: ['purp4', 'pink2'], trail: ['pink2', 'purp3'], speed: 4, arc: 10 },
    hit(fx, at) {
      fx.burst(at, { n: 20, cols: cols(['pink2', 'purp4', 'white']), spd: 1.2, up: 10, life: 1.0 });
      return fx.job(1.4, () => { if (Math.random() < 0.06) fx.add({ x: at[0] + 0.2, y: at[1] - 0.2, z: at[2] + 14, vz: 12, vx: 0.2, vy: -0.2, life: 1.2, cols: cols(['white', 'blue6']), spr: ZED, em: 1 }); });
    },
  },
  hearts: {
    proj: { cols: ['pink2', 'red4'], trail: ['pink2', 'pink1'], speed: 5, arc: 8 },
    hit(fx, at) {
      return fx.job(1.2, () => { if (Math.random() < 0.15) fx.add({ x: at[0] + rnd(-0.3, 0.3), y: at[1] + rnd(-0.3, 0.3), z: at[2] + rnd(0, 10), vz: 16, life: 1, cols: cols(['pink2', 'red4']), spr: HEART, em: 1, wob: rnd(0, 6), wobA: 1 }); });
    },
  },
  brew: {
    hit(fx, at) {
      fx.light(at[0], at[1], at[2], 70, [0.7, 0.5, 1.1], 1.4, 0.3);
      return fx.job(1.3, () => {
        if (Math.random() < 0.8) fx.add({ x: at[0] + rnd(-0.12, 0.12), y: at[1] + rnd(-0.12, 0.12), z: at[2] + rnd(-4, 2), vz: rnd(14, 30), life: rnd(0.5, 0.9), cols: cols(['pink2', 'purp4', 'blue6', 'white']), em: 1 });
      }, () => fx.burst(at, { n: 30, cols: cols(['white', 'pink2', 'purp4', 'gold3']), spd: 2, up: 30, life: 0.7 }));
    },
  },
  fizzle: {
    hit(fx, at) {
      fx.burst(at, { n: 30, cols: cols(['grass4', 'orc2', 'stone3', 'stone2']), spd: 1.6, up: 26, lift: 14, life: 1.2, em: 0, big: 1, jit: 0.15 });
      fx.add({ x: at[0], y: at[1], z: at[2] + 12, vz: 10, life: 1.2, cols: [C.stone5], spr: SWIRL, em: 1 });
      return fx.job(0.6);
    },
  },
};
export const EFFECT_KINDS = Object.keys(EFFECTS);

// tiny particle glyphs (5 wide)
const PLUS = ['.....', '..#..', '.###.', '..#..'];
const STAR = ['..#..', '.....', '#.#.#', '.....', '..#..'];
const NOTE = ['..##.', '..#.#', '..#..', '###..', '###..'];
const ZED = ['###', '..#', '.#.', '###'];
const HEART = ['#.#', '###', '.#.'];
const SWIRL = ['.##.', '#..#', '..#.', '.#..'];

// ------------------------------------------------------------------ ambient emitters
function makeAmbient(fx, a, iso) {
  const area = a.area || [0, 0, 10, 10];
  const inArea = () => [rnd(area[0], area[2]), rnd(area[1], area[3])];
  switch (a.type) {
    case 'dust': {   // slow drifting motes, lit by nearby lights
      const n = a.n ?? 40;
      for (let i = 0; i < n; i++) { const [x, y] = inArea(); fx.add({ x, y, z: rnd(6, a.zmax ?? 70), life: 1e9, cols: [C[a.col || 'cream']], em: 0, wob: rnd(0, 9), wobA: 0.05, drag: 0.4, vz: rnd(-1, 1), amb: 1 }); }
      return { tick(dt, t) { for (const p of fx.parts) if (p.amb === 1) { p.vz += Math.sin(t * 0.7 + p.wob) * 0.6 * dt; if (p.x < area[0] || p.x > area[2]) p.vx = -p.vx; if (p.y < area[1] || p.y > area[3]) p.vy = -p.vy; if (p.z < 4 || p.z > (a.zmax ?? 70)) p.vz = -p.vz; } } };
    }
    case 'embers': {   // sparks rising from a fire
      const [x, y, z] = a.at;
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 6)) fx.add({ x: x + rnd(-0.12, 0.12), y: y + rnd(-0.25, 0.25), z, vz: rnd(18, 36), life: rnd(0.8, 1.6), cols: cols(['fire4', 'fire3', 'fire2', 'fire1', 'red3']), em: 1, wob: rnd(0, 9), wobA: 0.6, drag: 0.3 }); } };
    }
    case 'smoke': {    // chimney / incense smoke
      const [x, y, z] = a.at;
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 4)) fx.add({ x: x + rnd(-0.08, 0.08), y: y + rnd(-0.08, 0.08), z, vz: rnd(10, 18), vx: 0.12, vy: -0.12, life: rnd(2, 3.2), cols: cols(a.cols || ['stone4', 'stone3', 'stone2', 'stone1']), em: 0, size: 2, wob: rnd(0, 9), wobA: 0.2, drag: 0.1 }); } };
    }
    case 'fireflies': {
      const n = a.n ?? 18;
      for (let i = 0; i < n; i++) { const [x, y] = inArea(); fx.add({ x, y, z: rnd(4, 30), life: 1e9, cols: [C[a.col || 'grass6']], em: 1, wob: rnd(0, 9), wobA: 0.5, drag: 0.8, blink: rnd(1.2, 2.6), ph: rnd(0, 6), amb: 2 }); }
      return { tick(dt) { for (const p of fx.parts) if (p.amb === 2) { if (p.x < area[0] || p.x > area[2]) p.vx = -p.vx * 0.5 + (p.x < area[0] ? 0.2 : -0.2); if (p.y < area[1] || p.y > area[3]) p.vy = -p.vy * 0.5 + (p.y < area[1] ? 0.2 : -0.2); if (p.z < 3) p.vz = 3; if (p.z > 34) p.vz = -3; p.vz += rnd(-8, 8) * dt; } } };
    }
    case 'sparkles': {  // magical twinkles
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 5)) { const [x, y] = inArea(); fx.add({ x, y, z: rnd(4, a.zmax ?? 50), life: rnd(0.4, 0.9), cols: cols(a.cols || ['white', 'blue6', 'purp4']), em: 1, blink: 25 }); } } };
    }
    case 'leaves': {    // falling leaves
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 2)) { const [x, y] = inArea(); fx.add({ x, y, z: rnd(50, 90), vz: -12, life: 6, cols: [pick(cols(a.cols || ['grass4', 'gold2', 'fire1', 'wood4']))], em: 0, size: 2, wob: rnd(0, 9), wobA: 0.8, drag: 0.2, land: true, floor: fx.st.floorAt(x, y) }); } } };
    }
    case 'drips': {     // water dripping from a ceiling
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 3)) { const [x, y] = inArea(); const fl = fx.st.floorAt(x, y); fx.add({ x, y, z: a.zmax ?? 70, vz: -20, grav: 300, floor: fl, bounce: 0, life: 1.2, cols: cols(['blue6', 'blue5']), em: 0 }); } } };
    }
    case 'bubbles': {   // a cauldron / swamp
      const [x, y, z] = a.at;
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 5)) fx.add({ x: x + rnd(-0.2, 0.2), y: y + rnd(-0.2, 0.2), z, vz: rnd(8, 16), life: rnd(0.6, 1.2), cols: cols(a.cols || ['grass6', 'grass5', 'grass4']), em: 1, size: Math.random() < 0.3 ? 2 : 1 }); } };
    }
    case 'motes': {     // drifting glowing motes (gloam, fae light, sacred places)
      return { tick(dt) { if (Math.random() < dt * (a.rate ?? 4)) { const [x, y] = inArea(); fx.add({ x, y, z: rnd(2, 20), vz: rnd(4, 10), life: rnd(2, 4), cols: cols(a.cols || ['purp4', 'purp3', 'purp2']), em: 1, wob: rnd(0, 9), wobA: 0.3, drag: 0.2 }); } } };
    }
    case 'birds': {     // a few distant birds crossing the sky (screen-space handled as high particles)
      return { tick(dt) { if (Math.random() < dt * 0.05) { const [x, y] = inArea(); const vx = rnd(0.8, 1.4); for (let k = 0; k < 3; k++) fx.add({ x: x + k * 0.3, y: y - k * 0.2, z: 160 + k * 4, vx, vy: -vx, life: 12, cols: [C.ink], em: 0, size: 1 }); } } };
    }
    default: return null;
  }
}

// ------------------------------------------------------------------ weather (screen space, outdoor zones only)
function makeWeather(fx, kind, st) {
  const W = st.w, H = st.h;
  const drops = [];
  const N = { rain: 260, storm: 420, snow: 180, sandstorm: 260, ash: 120 }[kind] ?? 0;
  for (let i = 0; i < N; i++) drops.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(0.7, 1.3), ph: rnd(0, 6) });
  let mist = null;
  if (kind === 'fog' || kind === 'mist' || kind === 'gloam' || kind === 'sandstorm' || kind === 'storm') {
    const mw = W >> 1, mh = H >> 1;
    mist = new Float32Array(mw * mh);
    for (let y = 0; y < mh; y++) for (let x = 0; x < mw; x++) mist[y * mw + x] = Math.max(0, fbm(x / 38, y / 22, 7, 4) - 0.38) * 1.6;
    mist.w = mw; mist.h = mh;
  }
  let nextFlash = rnd(4, 10);
  const W_COL = { rain: C.ghost2, storm: C.ghost2, snow: C.white, sandstorm: C.sand3, ash: C.stone4 };
  const MIST_COL = { fog: [196, 204, 214], mist: [186, 200, 214], gloam: [92, 54, 128], sandstorm: [214, 176, 112], storm: [120, 130, 150] };
  const MIST_K = { fog: 0.55, mist: 0.4, gloam: 0.6, sandstorm: 0.5, storm: 0.25 };
  return {
    kind,
    tick(dt, t) {
      for (const d of drops) {
        if (kind === 'snow' || kind === 'ash') { d.y += 38 * d.s * dt; d.x += Math.sin(t * 1.3 + d.ph) * 12 * dt - 6 * dt; }
        else if (kind === 'sandstorm') { d.x += 420 * d.s * dt; d.y += Math.sin(t * 3 + d.ph) * 20 * dt + 20 * dt; }
        else { d.y += 520 * d.s * dt; d.x -= 110 * d.s * dt; }
        if (d.y > H) { d.y -= H + 10; d.x = rnd(0, W + 60); }
        if (d.x < -10) d.x += W + 20; if (d.x > W + 10) d.x -= W + 20;
      }
      if (kind === 'storm') {
        nextFlash -= dt;
        if (nextFlash <= 0) { nextFlash = rnd(6, 14); st.flash('#c8d4ff', 0.2, 0.35); setTimeout(() => st.flash('#c8d4ff', 0.12, 0.25), 160); }
      }
    },
    /** Applied to the scene raster before lighting. */
    draw(work, t, isOut) {
      const { color, zone, emit, w } = work;
      if (mist) {
        const mc = MIST_COL[kind], mk = MIST_K[kind];
        const off = (t * (kind === 'sandstorm' ? 40 : 6)) | 0;
        const mw = mist.w, mh = mist.h;
        for (let y = 0; y < work.h; y++) {
          const row = ((y >> 1) % mh) * mw;
          for (let x = 0; x < w; x++) {
            const i = y * w + x;
            if (!isOut[zone[i]] || emit[i]) continue;
            const m = mist[row + (((x + off) >> 1) % mw)] * mk;
            if (m < 0.04) continue;
            const k = m > 0.85 ? 0.85 : m;
            const c = color[i];
            const r = (c & 255) * (1 - k) + mc[0] * k, g = ((c >>> 8) & 255) * (1 - k) + mc[1] * k, b = ((c >>> 16) & 255) * (1 - k) + mc[2] * k;
            color[i] = (255 << 24 | b << 16 | g << 8 | r) >>> 0;
          }
        }
      }
      if (!drops.length) return;
      const c = W_COL[kind];
      const put = (x, y) => {
        x |= 0; y |= 0;
        if (x < 0 || y < 0 || x >= w || y >= work.h) return;
        const i = y * w + x;
        if (!isOut[zone[i]]) return;
        color[i] = c; emit[i] = kind === 'snow' ? 0 : 0;
      };
      for (const d of drops) {
        if (kind === 'snow' || kind === 'ash') { put(d.x, d.y); if (d.s > 1.1) put(d.x + 1, d.y); }
        else if (kind === 'sandstorm') { put(d.x, d.y); put(d.x - 1, d.y); put(d.x - 2, d.y); }
        else { put(d.x, d.y); put(d.x + 0.2, d.y - 1); put(d.x + 0.4, d.y - 2); put(d.x + 0.6, d.y - 3); }
      }
    },
  };
}
