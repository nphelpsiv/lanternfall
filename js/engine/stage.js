// Lanternfall - the live scene. Owns one location at a time: the baked background, the lighting
// field, characters (heroes, NPCs, creatures) that walk around with A* pathing, animations,
// effects, emotes, floating numbers, weather and time of day. Renders 960x540 pixel frames onto
// `canvas` (scaled up 2x by CSS) and crisp text onto an optional 1920x1080 `overlay` canvas.

import { buildLocation } from '../pixel/scene.js';
import { Raster, S, VW, VH } from '../pixel/raster.js';
import { LightField } from '../pixel/lighting.js';
import { C, pack } from '../pixel/palette.js';
import { makeCharacter, makeCat, ANCHOR_X, ANCHOR_Y } from '../pixel/sprites.js';
import { CREATURES } from '../pixel/creatures.js';
import { NPC_PRESETS } from '../game/npcs.js';
import { NavGrid } from './path.js';
import { FX, drawEmote, emoteName } from './fx.js';

const TIME_AMB = {   // ambient light for outdoor zones by time of day (night uses the map's own value)
  dawn: [0.68, 0.55, 0.62], day: [1.0, 0.97, 0.9], dusk: [0.74, 0.5, 0.5],
};
const TIME_LAMP = { dawn: 0.55, day: 0.12, dusk: 0.85, night: 1 };   // outdoor lamp strength
const WALK = 2.4, RUN = 4.2;
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- sprite helpers ----------
function scaleSprite(s, k) {
  if (!k || k === 1) return s;
  const w = Math.round(s.w * k), h = Math.round(s.h * k);
  const data = new Uint32Array(w * h), emit = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = Math.min(s.h - 1, (y / k) | 0) * s.w + Math.min(s.w - 1, (x / k) | 0);
    data[y * w + x] = s.data[i]; emit[y * w + x] = s.emit ? s.emit[i] : 0;
  }
  return { w, h, data, emit, ax: Math.round((s.ax ?? ANCHOR_X) * k), ay: Math.round((s.ay ?? ANCHOR_Y) * k) };
}
/** Lying-down version (fainted / asleep): rotate 90 degrees, head to the left. */
function lieDown(s) {
  const w = s.h, h = s.w;
  const data = new Uint32Array(w * h), emit = new Uint8Array(w * h);
  let minX = w, maxX = 0, maxY = 0;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.data[y * s.w + x];
    if (!c) continue;
    const nx = y, ny = s.w - 1 - x;
    data[ny * w + nx] = c; emit[ny * w + nx] = s.emit ? s.emit[y * s.w + x] : 0;
    if (nx < minX) minX = nx; if (nx > maxX) maxX = nx; if (ny > maxY) maxY = ny;
  }
  return { w, h, data, emit, ax: Math.round((minX + maxX) / 2), ay: maxY - 2 };
}
/** White silhouette for the hit flash. */
function whiteOut(s) {
  const data = s.data.map(c => (c ? C.white : 0));
  return { ...s, data, emit: new Uint8Array(s.w * s.h).fill(1) };
}
function withAnchor(s, from) { s.ax = from.ax; s.ay = from.ay; return s; }

/** Characters are drawn a little bigger than their pixel art so they're easy to see on the TV. */
const CHAR_K = 1.1;
const SPEAK_FLASH = 2.4;   // seconds the speaker's outline flashes when they start talking
/**
 * The same sprite with a 1px glowing outline around it (emissive, so it shows even in dark scenes).
 * Used for each hero (in their player colour) and for whoever is speaking.
 */
function outlined(s, col) {
  const w = s.w + 2, h = s.h + 2;
  const data = new Uint32Array(w * h), emit = new Uint8Array(w * h);
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    const c = s.data[y * s.w + x];
    if (!c) continue;
    const i = (y + 1) * w + x + 1;
    data[i] = c; emit[i] = s.emit ? s.emit[y * s.w + x] : 0;
  }
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[y * w + x] !== 0;
  const ring = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[y * w + x]) continue;
    if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) ring.push(y * w + x);
  }
  for (const i of ring) { data[i] = col; emit[i] = 1; }
  return { w, h, data, emit, ax: (s.ax ?? ANCHOR_X) + 1, ay: (s.ay ?? ANCHOR_Y) + 1 };
}

export class Stage {
  constructor(canvas, overlay = null) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d');
    canvas.width = VW; canvas.height = VH;
    this.overlay = overlay; this.octx = overlay ? overlay.getContext('2d') : null;
    if (overlay) { overlay.width = VW * 2; overlay.height = VH * 2; }
    this.w = VW; this.h = VH;
    this.img = this.ctx.createImageData(VW, VH);
    this.out = new Uint32Array(this.img.data.buffer);
    this.work = new Raster(VW, VH);
    this.ents = new Map();
    this.fx = new FX(this);
    this.t = 0;
    this.time = 'night'; this.weatherKind = 'clear';
    this.floats = []; this.emotes = [];
    this.shakeAmt = 0; this.shakeLeft = 0; this.shakeDur = 1;
    this.flashes = [];
    this.fadeA = 0; this.fadeTarget = 0; this.fadeSpeed = 3; this.fadeResolve = null;
    this.marker = null; this.speaker = null;
    this.running = false;
    this.stats = { frameMs: 0, frames: 0 };
  }

  // =========================================================== location
  setLocation(def, { time, weather } = {}) {
    const t0 = performance.now();
    this.def = def;
    this.loc = buildLocation(def);
    this.iso = this.loc.iso;
    this.nav = new NavGrid(def, this.loc.blocks);
    this.ents.clear(); this.fx.clear(); this.floats.length = 0; this.emotes.length = 0;
    this.marker = null; this.speaker = null;
    const ext = def.exterior ?? [1];
    this.isOut = Array.from({ length: 8 }, (_, z) => ext.includes(z));
    this.fx.setAmbient(def.fx, this.iso);
    this.time = time || def.time || 'night';
    this.rebuildLight();
    this.setWeather(weather ?? def.weather ?? 'clear');
    this.buildMs = performance.now() - t0;
  }
  rebuildLight() {
    const def = this.def, time = this.time;
    let amb = def.ambient;
    if (!Array.isArray(amb[0])) amb = [amb, amb];
    amb = amb.map((a, z) => {
      if (this.isOut[z]) return def.ambientByTime?.[time] ?? TIME_AMB[time] ?? a;
      return time === 'day' ? a.map(v => v * 1.12) : a;
    });
    const lamp = TIME_LAMP[time] ?? 1;
    const lights = this.loc.lights.map(L => (this.isOut[L.zone] && lamp !== 1 ? { ...L, c: L.c.map(v => v * lamp) } : L));
    this.field = new LightField(this.loc.base, lights, amb, { vignette: def.vignette ?? 0.9, dither: def.dither ?? 12 });
  }
  setTime(time) { if (time && time !== this.time) { this.time = time; if (this.loc) this.rebuildLight(); } }
  setWeather(kind) { this.weatherKind = kind || 'clear'; this.fx.setWeather(this.weatherKind, this); }
  floorAt(x, y) { return this.def?.heightAt?.(x, y) ?? 0; }

  // =========================================================== entities
  /**
   * o: { id, kind? (NPC preset), hero? ({race, cls, hair, hairStyle, color}), spec?, creature?,
   *      name?, at? (poi / entity id), x?, y?, facing?: 'left'|'right'|'back'|'front', light? }
   */
  addEntity(o) {
    const preset = o.kind ? NPC_PRESETS[o.kind] : null;
    if (o.kind && !preset) console.warn('unknown NPC kind', o.kind);
    let spec = o.spec || preset?.spec || null;
    if (o.hero) spec = { race: o.hero.race, cls: o.hero.cls, hair: o.hero.hair, hairStyle: o.hero.hairStyle };
    const creature = o.creature || preset?.creature || null;
    const e = {
      id: o.id, name: o.name || preset?.label || o.id, kind: o.kind || (o.hero ? 'hero' : 'npc'),
      hero: !!o.hero, color: o.hero?.color || o.color || null,
      spec, creature, scale: o.scale || preset?.scale || 1, fly: preset?.fly || 0,
      light: o.light || preset?.light || (spec && (spec.race === 'banshee') ? { r: 40, c: [0.25, 0.4, 0.5] } : null),
      ghost: spec && (spec.race === 'banshee' || spec.race === 'shade'),
      x: 0, y: 0, z: 0, dx: 1, dy: 0, back: false, flipX: false,
      path: [], moving: false, speed: WALK, walkDist: 0, phase: Math.random() * 4,
      act: null, down: false, asleep: false, cache: new Map(), alpha: 1, hidden: false,
    };
    const p = this.resolvePoint(o.at ?? (o.x != null ? { x: o.x, y: o.y } : 'door'), e);
    const [sx, sy] = this.findSpot(p[0], p[1], e.id);
    e.x = sx; e.y = sy; e.z = this.floorAt(sx, sy);
    this.ents.set(e.id, e);
    if (o.facing) this.setFacing(e, o.facing);
    else this.faceToward(e, this.def?.focus ?? [this.def.size[0] / 2, this.def.size[1] / 2]);
    return e;
  }
  removeEntity(id) { this.ents.delete(id); if (this.marker === id) this.marker = null; }
  has(id) { return this.ents.has(id); }
  get(id) { return this.ents.get(id); }

  /** World point for a reference: entity id, POI name, {x, y} or [x, y]. Returns [x, y, z]. */
  resolvePoint(ref, self = null) {
    if (ref == null) return [this.def.size[0] / 2, this.def.size[1] / 2, 0];
    if (Array.isArray(ref)) return [ref[0], ref[1], this.floorAt(ref[0], ref[1])];
    if (typeof ref === 'object') return [ref.x, ref.y, this.floorAt(ref.x, ref.y)];
    const e = this.ents.get(ref);
    if (e && e !== self) return [e.x, e.y, e.z];
    const poi = this.def.pois?.[ref];
    if (poi) return [poi.x, poi.y, this.floorAt(poi.x, poi.y)];
    // loose match ("the bar" -> bar, "table" -> first poi containing it)
    const key = String(ref).toLowerCase().replace(/^the\s+/, '').replace(/\s+/g, '_');
    const k2 = Object.keys(this.def.pois || {}).find(k => k === key || k.includes(key) || key.includes(k));
    if (k2) { const q = this.def.pois[k2]; return [q.x, q.y, this.floorAt(q.x, q.y)]; }
    const byName = [...this.ents.values()].find(x => x.name.toLowerCase() === String(ref).toLowerCase());
    if (byName) return [byName.x, byName.y, byName.z];
    return null;
  }
  /** Body-centre point (for effects) of a reference. */
  bodyPoint(ref) {
    const e = this.ents.get(ref);
    if (e) return [e.x, e.y, e.z + (e.creature ? 8 : 20) * e.scale + (e.fly || 0)];
    const p = this.resolvePoint(ref) || this.resolvePoint(null);
    return [p[0], p[1], p[2] + 12];
  }

  /** Free spot near (x, y), not on top of another character, on the same floor level. */
  findSpot(x, y, selfId, avoid = 0.6) {
    const nav = this.nav;
    const h0 = nav.heightAt(x, y);
    const taken = [];
    for (const e of this.ents.values()) {
      if (e.id === selfId) continue;
      taken.push([e.x, e.y]);
      if (e.goal) taken.push(e.goal);
    }
    const okAt = (px, py) => nav.free(px, py) && Math.abs(nav.heightAt(px, py) - h0) <= 12 && taken.every(([tx, ty]) => (tx - px) ** 2 + (ty - py) ** 2 > avoid * avoid);
    if (okAt(x, y)) return [x, y];
    for (let r = 1; r <= 6; r++) {
      const n = r * 8;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + r;
        const px = x + Math.cos(a) * r * 0.45, py = y + Math.sin(a) * r * 0.45;
        if (okAt(px, py)) return [px, py];
      }
    }
    return nav.nearestFree(x, y);
  }

  // =========================================================== actions (all return promises)
  /** Walk to a POI / entity / point. opts: { run, face } */
  moveTo(id, dest, opts = {}) {
    const e = this.ents.get(id);
    if (!e) return Promise.resolve();
    const p = this.resolvePoint(dest, e);
    if (!p) return Promise.resolve();
    let [tx, ty] = [p[0], p[1]];
    const other = typeof dest === 'string' ? this.ents.get(dest) : null;
    if (other && other !== e) {   // stop beside the other character, on our side of them
      const vx = e.x - other.x, vy = e.y - other.y, d = Math.hypot(vx, vy) || 1;
      tx = other.x + (vx / d) * 0.8; ty = other.y + (vy / d) * 0.8;
    }
    const [gx, gy] = this.findSpot(tx, ty, id);
    e.goal = [gx, gy];
    e.path = this.nav.find(e.x, e.y, gx, gy);
    e.speed = opts.run ? RUN : WALK;
    e.down = false; e.asleep = false;
    e.faceAfter = other ? other.id : opts.face ?? null;
    if (e.arrive) e.arrive();
    const dist = Math.hypot(gx - e.x, gy - e.y);
    return new Promise(resolve => {
      e.arrive = resolve;
      e.arriveBy = this.t + 2 + dist / e.speed * 3;   // safety timeout
    });
  }
  teleport(id, dest) {
    const e = this.ents.get(id); if (!e) return;
    const p = this.resolvePoint(dest, e); if (!p) return;
    const [x, y] = this.findSpot(p[0], p[1], id);
    e.x = x; e.y = y; e.z = this.floorAt(x, y); e.path = []; e.moving = false; e.goal = null;
  }
  face(id, target) {
    const e = this.ents.get(id); if (!e) return;
    if (['left', 'right', 'back', 'front'].includes(target)) return this.setFacing(e, target);
    const p = this.resolvePoint(target, e);
    if (p) this.faceToward(e, p);
  }
  setFacing(e, f) {
    e.back = f === 'back';
    if (f === 'left' || f === 'right') e.flipX = (f === 'left') !== !!e.creature;
  }
  faceToward(e, p) {
    const dx = p[0] - e.x, dy = p[1] - e.y;
    if (Math.abs(dx) + Math.abs(dy) < 0.05) return;
    e.dx = dx; e.dy = dy;
    const sdx = dx - dy, sdy = dx + dy;
    e.back = sdy < 0 && Math.abs(sdy) > 0.6 * Math.abs(sdx);
    if (Math.abs(sdx) > 0.05) e.flipX = e.creature ? sdx > 0 : sdx < 0;
  }

  /**
   * Character animation: attack | cast | hurt | faint | sleep | revive | celebrate | jump | nod |
   * tremble | spin | bow | wave. `target` (optional) is faced first.
   */
  anim(id, type, target = null) {
    const e = this.ents.get(id);
    if (!e) return Promise.resolve();
    if (target != null) this.face(id, target);
    const T = {
      attack: { dur: 0.45, pose: 'attack' }, cast: { dur: 0.9, pose: 'cast' }, hurt: { dur: 0.5 },
      faint: { dur: 0.35 }, sleep: { dur: 0.35 }, revive: { dur: 0.6, pose: 'cast' }, celebrate: { dur: 1.0, pose: 'cast' },
      jump: { dur: 0.5 }, nod: { dur: 0.5 }, tremble: { dur: 0.8 }, spin: { dur: 0.6 }, bow: { dur: 0.7 }, wave: { dur: 0.9, pose: 'cast' },
    }[type] || { dur: 0.5 };
    if (type === 'faint' || type === 'sleep') { e.down = true; e.asleep = type === 'sleep'; e.zzzAt = this.t + 0.5; }
    if (type === 'revive') { e.down = false; e.asleep = false; }
    if (e.act?.resolve) e.act.resolve();
    return new Promise(resolve => { e.act = { type, t0: this.t, dur: T.dur, pose: T.pose, resolve }; });
  }

  /** Visual effect at a reference, optionally flying from another one. */
  effect(kind, at, from = null) {
    const to = this.bodyPoint(at);
    const src = from != null ? this.bodyPoint(from) : null;
    if (src && from != null) this.face(from, at);
    return this.fx.play(kind, to, src);
  }
  emote(id, kind, dur = 2.0) {
    const e = this.ents.get(id);
    if (!e) return Promise.resolve();
    this.emotes = this.emotes.filter(m => m.id !== id);
    this.emotes.push({ id, kind: emoteName(kind), t0: this.t, dur });
    return new Promise(r => setTimeout(r, dur * 500));
  }
  /** Floating text above someone: '-3' (damage), '+2' (heal), 'MISS', '+10 XP'... */
  floatText(id, text, color = '#ffffff') {
    const p = this.bodyPoint(id);
    const n = this.floats.filter(f => f.id === id && this.t - f.t0 < 0.5).length;
    this.floats.push({ id, text: String(text), color, x: p[0], y: p[1], z: p[2] + 22 + n * 12, t0: this.t, life: 1.6 });
  }
  shake(amount = 3, dur = 0.3) { this.shakeAmt = Math.max(this.shakeAmt * (this.shakeLeft > 0 ? 1 : 0), amount); this.shakeLeft = dur; this.shakeDur = dur; }
  flash(color = '#ffffff', alpha = 0.5, dur = 0.3) { this.flashes.push({ color, alpha, t0: this.t, dur }); }
  fade(to, speed = 2.5) {
    this.fadeTarget = to; this.fadeSpeed = speed;
    if (this.fadeResolve) this.fadeResolve();
    return new Promise(r => { this.fadeResolve = r; });
  }
  setMarker(id) { this.marker = id; }
  /** Highlight whoever is talking: their outline flashes for a moment, then stays lit while they speak. */
  setSpeaker(id) { if (id) this.speakerT0 = this.t; this.speaker = id; }
  /** The outline colour for an entity right now (or null for none). */
  outlineOf(e) {
    if (this.speaker === e.id) {
      const u = this.t - (this.speakerT0 ?? -99);
      const base = e.color || "#f7cd5f";
      return u < SPEAK_FLASH && ((u * 5) | 0) % 2 === 0 ? "#ffffff" : base;
    }
    return e.hero && e.color ? e.color : null;
  }

  /** Where a character is on the 1920x1080 overlay (for UI anchoring). */
  screenOf(id) {
    const e = this.ents.get(id); if (!e) return null;
    const [sx, sy] = this.iso.p(e.x, e.y, e.z + (e.fly || 0));
    return [sx * 2, sy * 2];
  }
  /** Nearest POI name to an entity (for telling the DM where everyone is). */
  nearestPoi(id) {
    const e = this.ents.get(id); if (!e || !this.def.pois) return null;
    let best = null, bd = Infinity;
    for (const [k, p] of Object.entries(this.def.pois)) {
      const d = (p.x - e.x) ** 2 + (p.y - e.y) ** 2 + Math.abs(this.floorAt(p.x, p.y) - e.z) * 0.1;
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  }

  // =========================================================== loop
  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = now => {
      if (!this.running) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      this.update(dt);
      this.render();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  stop() { this.running = false; }

  update(dt) {
    this.t += dt;
    const t = this.t;
    for (const e of this.ents.values()) {
      // --- walking along the path ---
      if (e.path.length) {
        e.moving = true;
        let step = e.speed * dt;
        while (step > 0 && e.path.length) {
          const [px, py] = e.path[0];
          const vx = px - e.x, vy = py - e.y, d = Math.hypot(vx, vy);
          if (d > 0.02) this.faceToward(e, [px, py]);
          if (d <= step) { e.x = px; e.y = py; e.path.shift(); step -= d; e.walkDist += d; }
          else { e.x += (vx / d) * step; e.y += (vy / d) * step; e.walkDist += step; step = 0; }
        }
        if (!e.path.length || t > e.arriveBy) {
          if (e.path.length) { const g = e.path[e.path.length - 1]; e.x = g[0]; e.y = g[1]; e.path = []; }
          e.moving = false; e.goal = null;
          if (e.faceAfter != null) this.face(e.id, e.faceAfter);
          else if (e.back) e.back = false;
          e.arrive?.(); e.arrive = null;
        }
      }
      // --- floor height (smooth on stairs) ---
      const fh = this.floorAt(e.x, e.y);
      e.z += (fh - e.z) * Math.min(1, dt * 16);
      // --- animations ---
      if (e.act && t - e.act.t0 >= e.act.dur) { const r = e.act.resolve; e.act = null; r?.(); }
      if (e.asleep && t >= e.zzzAt) {
        e.zzzAt = t + 1.4;
        const p = this.bodyPoint(e.id);
        this.fx.add({ x: p[0] + 0.15, y: p[1] - 0.15, z: e.z + 10, vz: 10, vx: 0.15, vy: -0.15, life: 1.4, cols: [C.white, C.blue6], spr: ['###', '..#', '.#.', '###'], em: 1 });
      }
    }
    this.fx.update(dt, t);
    this.floats = this.floats.filter(f => t - f.t0 < f.life);
    this.emotes = this.emotes.filter(m => t - m.t0 < m.dur);
    this.flashes = this.flashes.filter(f => t - f.t0 < f.dur);
    if (this.shakeLeft > 0) this.shakeLeft -= dt;
    if (this.fadeA !== this.fadeTarget) {
      const d = this.fadeTarget - this.fadeA, s = this.fadeSpeed * dt;
      this.fadeA = Math.abs(d) <= s ? this.fadeTarget : this.fadeA + Math.sign(d) * s;
      if (this.fadeA === this.fadeTarget && this.fadeResolve) { const r = this.fadeResolve; this.fadeResolve = null; r(); }
    }
  }

  /** Pick the current sprite frame for an entity (cached per entity). */
  spriteOf(e) {
    const t = this.t;
    let key, make;
    const act = e.act, u = act ? (t - act.t0) / act.dur : 0;
    if (e.creature || e.kind === 'cat') {
      const f = e.moving ? ((e.walkDist * 3) | 0) % 2 : e.down ? 0 : ((t * 2 + e.phase) | 0) % 2;
      key = 'c' + f;
      make = () => scaleSprite(e.kind === 'cat' ? makeCat() : (CREATURES[e.creature] || CREATURES.rat)(f), e.scale * CHAR_K);
    } else {
      let pose = act?.pose || (e.moving ? 'walk' : 'idle');
      if (act?.type === 'celebrate' || act?.type === 'wave') pose = ((u * 6) | 0) % 2 ? 'cast' : 'idle';
      const frame = pose === 'walk' ? ((e.walkDist * 4) | 0) % 4 : pose === 'idle' ? ((t * 1.6 + e.phase) | 0) % 2 : 0;
      const back = e.back && !e.down;
      key = pose + frame + (back ? 'b' : 'f');
      make = () => scaleSprite(makeCharacter({ ...e.spec, pose, frame, facing: back ? 'back' : 'front' }), e.scale * CHAR_K);
    }
    if (e.down) key += 'R';
    const hurtFlash = act?.type === 'hurt' && u < 0.5 && ((u * 16) | 0) % 2 === 0;
    if (hurtFlash) key += 'W';
    let s = e.cache.get(key);
    if (!s) {
      const baseKey = key.replace(/W$/, '');
      let base = e.cache.get(baseKey);
      if (!base) {
        const raw = e.cache.get(baseKey.replace(/R$/, '')) || make();
        if (!e.cache.has(baseKey.replace(/R$/, ''))) e.cache.set(baseKey.replace(/R$/, ''), raw);
        base = e.down ? lieDown(raw) : raw;
        e.cache.set(baseKey, base);
      }
      s = hurtFlash ? withAnchor(whiteOut(base), base) : base;
      e.cache.set(key, s);
    }
    return s;
  }

  /** Offsets applied by the current animation: [dx, dy (world), dz (px), extra flip]. */
  actOffset(e) {
    const a = e.act;
    let ox = 0, oy = 0, oz = 0, flip = false;
    if (e.ghost) oz += 2 + Math.sin(this.t * 2.2 + e.phase) * 1.5;
    if (e.fly) oz += e.fly + Math.sin(this.t * 3 + e.phase) * 2;
    if (!a) return [ox, oy, oz, flip];
    const u = Math.min(1, (this.t - a.t0) / a.dur);
    const d = Math.hypot(e.dx, e.dy) || 1, nx = e.dx / d, ny = e.dy / d;
    switch (a.type) {
      case 'attack': { const k = Math.sin(Math.min(1, u * 1.4) * Math.PI) * 0.35; ox = nx * k; oy = ny * k; break; }
      case 'hurt': { const k = (1 - u) * 0.18; ox = -nx * k; oy = -ny * k; oz += Math.sin(u * 40) * (1 - u) * 1.5; break; }
      case 'celebrate': oz += Math.abs(Math.sin(u * Math.PI * 3)) * 8; break;
      case 'jump': oz += Math.sin(u * Math.PI) * 14; break;
      case 'revive': oz += Math.sin(u * Math.PI) * 6; break;
      case 'nod': oz -= Math.abs(Math.sin(u * Math.PI * 2)) * 1.5; break;
      case 'bow': oz -= Math.sin(u * Math.PI) * 3; break;
      case 'tremble': ox = Math.sin(u * 70) * 0.03; break;
      case 'spin': flip = ((u * 6) | 0) % 2 === 1; break;
      case 'cast': oz += Math.sin(u * Math.PI) * 2; break;
      case 'faint': case 'sleep': oz += (1 - u) * 6; break;
    }
    return [ox, oy, oz, flip];
  }

  render() {
    if (!this.loc) return;
    const t0 = performance.now();
    const { work, loc, iso, t } = this;
    work.copyFrom(loc.base);
    work.test = true;
    for (const a of loc.anims) { work.d = a.key; work.zn = a.zone || 0; a.draw(work, t); }

    const dyn = [];
    const ents = [...this.ents.values()].filter(e => !e.hidden).sort((a, b) => (a.x + a.y) - (b.x + b.y));
    const heads = new Map();
    for (const e of ents) {
      const [ox, oy, oz, flipX] = this.actOffset(e);
      const x = e.x + ox, y = e.y + oy, floor = e.z;
      const zone = this.def.zoneAt?.(x, y) ?? 0;
      const key = x + y + (floor > 0.5 ? 0.6 : 0) + (e.down ? 0.3 : 0);
      // contact shadow on the floor
      const [gx, gy] = iso.p(x, y, floor);
      const sh = (e.creature ? 0.8 : 1) * e.scale * CHAR_K * (e.down ? 1.5 : 1);
      const rx = 6 * S * sh, ry = 2.2 * S * sh;
      for (let j = -Math.ceil(ry); j <= Math.ceil(ry); j++) for (let i = -Math.ceil(rx); i <= Math.ceil(rx); i++) {
        const q = (i * i) / (rx * rx) + (j * j) / (ry * ry);
        if (q > 1) continue;
        const px = Math.round(gx + i), py = Math.round(gy + j);
        if (px < 0 || py < 0 || px >= work.w || py >= work.h) continue;
        const idx = py * work.w + px;
        if (work.depth[idx] > key) continue;
        const k = (q > 0.6 ? 0.75 : 0.55) + (oz > 4 ? 0.15 : 0);
        const c = work.color[idx];
        const rr = (c & 255) * k, gg = ((c >>> 8) & 255) * k, bb = ((c >>> 16) & 255) * (k + 0.05);
        work.color[idx] = (255 << 24 | bb << 16 | gg << 8 | rr) >>> 0;
      }
      let spr = this.spriteOf(e);
      const oc = this.outlineOf(e);
      if (oc) {   // outlined copies are cached per sprite frame and colour
        const byCol = (e.outlines ||= new WeakMap()).get(spr) || new Map();
        e.outlines.set(spr, byCol);
        if (!byCol.has(oc)) byCol.set(oc, outlined(spr, pack(oc)));
        spr = byCol.get(oc);
      }
      const [sx, sy] = iso.p(x, y, floor + oz);
      work.d = key; work.zn = zone;
      work.blit(spr, sx - (spr.ax ?? ANCHOR_X), sy - (spr.ay ?? ANCHOR_Y), e.flipX !== flipX);
      heads.set(e.id, [sx, sy - (spr.ay ?? ANCHOR_Y) + (e.creature ? 2 : 6)]);
      if (e.light) dyn.push({ x: sx, y: sy - 18 * S, r: e.light.r * S, c: e.light.c, flicker: e.light.flicker || 0.1, seed: e.phase * 3, zone });
    }
    this.heads = heads;
    this.fx.draw(work, iso, t);
    if (this.fx.weather) this.fx.weather.draw(work, t, this.isOut);
    work.test = false; work.zn = 0; work.em = 0;
    this.field.render(work, this.out, t, dyn.concat(this.fx.dynLights(iso)));

    // emote bubbles (unlit, straight into the frame)
    for (const m of this.emotes) {
      const h = heads.get(m.id); if (!h) continue;
      const pop = Math.min(1, (t - m.t0) / 0.12);
      drawEmote(this.out, this.w, this.h, m.kind, h[0], h[1] - 2 + (1 - pop) * 4);
    }
    this.ctx.putImageData(this.img, 0, 0);
    this.drawOverlay(heads);

    // screen shake (moves both canvases)
    let sx = 0, sy = 0;
    if (this.shakeLeft > 0) { const k = this.shakeAmt * (this.shakeLeft / this.shakeDur); sx = Math.round(rnd(-k, k)); sy = Math.round(rnd(-k, k)); }
    const tr = sx || sy ? `translate(${sx * 2}px, ${sy * 2}px)` : '';
    if (this.canvas.style.transform !== tr) { this.canvas.style.transform = tr; if (this.overlay) this.overlay.style.transform = tr; }

    const ms = performance.now() - t0;
    this.stats.frameMs = this.stats.frameMs * 0.9 + ms * 0.1; this.stats.frames++;
  }

  drawOverlay(heads) {
    const g = this.octx || this.ctx;
    const k = this.octx ? 2 : 1;
    if (this.octx) g.clearRect(0, 0, this.overlay.width, this.overlay.height);
    g.save();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // current-player marker: a bobbing arrow in the hero's colour
    if (this.marker && heads.has(this.marker)) {
      const [hx, hy] = heads.get(this.marker);
      const e = this.ents.get(this.marker);
      const bob = Math.sin(this.t * 5) * 2;
      const x = hx * k, y = (hy - 10 + bob) * k;
      g.fillStyle = e.color || '#f2d46c'; g.strokeStyle = '#16121b'; g.lineWidth = 3 * k / 2;
      g.beginPath(); g.moveTo(x - 7 * k / 2, y - 8 * k / 2); g.lineTo(x + 7 * k / 2, y - 8 * k / 2); g.lineTo(x, y + 2 * k / 2); g.closePath();
      g.stroke(); g.fill();
    }
    // name tag above whoever is speaking
    // (a speech-bubble tag in their colour, with a little pointer; it pops in and pulses while the outline flashes)
    if (this.speaker && heads.has(this.speaker)) {
      const [hx, hy] = heads.get(this.speaker);
      const e = this.ents.get(this.speaker);
      const col = e.color || '#f7cd5f';
      const u = this.t - (this.speakerT0 ?? -99);
      const pop = u < 0.15 ? 0.6 + u / 0.15 * 0.4 : 1;
      const flash = u < SPEAK_FLASH && ((u * 5) | 0) % 2 === 0;
      const label = e.name;
      const fs = Math.round(15 * k * pop);
      g.font = `700 ${fs}px "LF Digits", "Pixelify Sans", monospace`;
      const tw = g.measureText(label).width + 14 * k, th = fs + 6 * k;
      const lift = (this.marker === this.speaker ? 22 : 10) + (this.emotes.some(m => m.id === this.speaker) ? 16 : 0);
      const x = hx * k, y = (hy - lift) * k - th / 2;
      const bx = Math.round(x - tw / 2), by = Math.round(y - th / 2);
      g.fillStyle = 'rgba(22,18,27,0.9)'; g.strokeStyle = flash ? '#ffffff' : col; g.lineWidth = 2 * k / 2 * 2;
      g.beginPath(); g.rect(bx, by, Math.round(tw), Math.round(th));
      g.moveTo(x - 5 * k, by + th); g.lineTo(x, by + th + 6 * k); g.lineTo(x + 5 * k, by + th);
      g.fill(); g.stroke();
      g.fillStyle = 'rgba(22,18,27,0.9)'; g.fillRect(x - 4 * k, by + th - 2 * k, 8 * k, 3 * k);   // hide the box edge where the pointer joins
      g.fillStyle = flash ? '#ffffff' : col; g.fillText(label, x, y + k);
    }
    // floating numbers / words
    for (const f of this.floats) {
      const u = (this.t - f.t0) / f.life;
      const [px, py] = this.iso.p(f.x, f.y, f.z + u * 18);
      const pop = u < 0.12 ? 1 + (0.12 - u) * 4 : 1;
      g.globalAlpha = u > 0.7 ? (1 - u) / 0.3 : 1;
      g.font = `700 ${Math.round(19 * k * pop)}px "LF Digits", "Pixelify Sans", monospace`;
      g.lineWidth = 3; g.strokeStyle = '#16121b';
      g.strokeText(f.text, px * k, py * k); g.fillStyle = f.color; g.fillText(f.text, px * k, py * k);
    }
    g.globalAlpha = 1;
    // flashes + fade
    for (const f of this.flashes) {
      const u = (this.t - f.t0) / f.dur;
      g.globalAlpha = f.alpha * (1 - u); g.fillStyle = f.color; g.fillRect(0, 0, this.w * k, this.h * k);
    }
    if (this.fadeA > 0) { g.globalAlpha = this.fadeA; g.fillStyle = '#0b0910'; g.fillRect(0, 0, this.w * k, this.h * k); }
    g.restore();
  }
}
