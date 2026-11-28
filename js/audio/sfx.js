// Lanternfall - sound effects: one for every on-screen effect kind, plus combat, rewards, emotes, dice
// and the named sounds the Dungeon Master can ask for. All synthesised, all short and non-gory.

import { INST, HIT } from './instruments.js';

const rnd = (a, b) => a + Math.random() * (b - a);
function filt(c, type, f, q = 0.7) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

/** Helpers bound to one output route. */
function kit(eng, o) {
  const c = eng.ctx;
  const N = (t, op) => HIT.noiseHit(eng, o, t, op);
  const T = (t, op) => HIT.toneHit(eng, o, t, op);
  const I = (name, t, m, dur = 0.5, vel = 0.8) => INST[name].play(eng, o, t, m, dur, vel, {});
  /** filtered noise whose filter glides f0 -> f1 */
  const sweep = (t, { kind = 'white', type = 'bandpass', f0, f1, dur, peak = 0.2, q = 1.2, a = null }) => {
    const s = eng.noiseSrc(kind, t, dur + 0.6), fl = filt(c, type, f0, q), g = c.createGain();
    fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const at = a ?? dur * 0.35;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + at); g.gain.setTargetAtTime(0, t + at, (dur - at) / 2.5 + 0.02);
    s.connect(fl).connect(g).connect(o.dry);
  };
  /** an oscillator gliding f0 -> f1 with a simple envelope */
  const gl = (t, { type = 'sine', f0, f1 = f0, dur, peak = 0.15, a = 0.01, lp = null, vib = 0 }) => {
    const os = c.createOscillator(); os.type = type; os.frequency.setValueAtTime(f0, t); os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, dur * 0.6), dur * 0.25 + 0.01);
    let node = os;
    if (lp) { const f = filt(c, 'lowpass', lp); node.connect(f); node = f; }
    if (vib) { const l = c.createOscillator(); l.frequency.value = vib[0]; const lg = c.createGain(); lg.gain.value = vib[1]; l.connect(lg).connect(os.frequency); l.start(t); l.stop(t + dur + 0.5); }
    node.connect(g).connect(o.dry); os.start(t); os.stop(t + dur + 0.6);
  };
  const arp = (name, t, notes, gap, vel = 0.7, dur = 0.8) => notes.forEach((m, i) => I(name, t + i * gap, m, dur, vel));
  const coins = (t, n = 5) => { for (let i = 0; i < n; i++) { const t0 = t + i * rnd(0.04, 0.09), f = rnd(3200, 4800); T(t0, { f, peak: 0.07, tc: 0.06 }); T(t0, { f: f * 1.48, peak: 0.035, tc: 0.04 }); } };
  const bubbles = (t, n, lo = 200, hi = 600, peak = 0.08) => { for (let i = 0; i < n; i++) { const f = rnd(lo, hi); T(t + i * rnd(0.04, 0.11), { f, f2: f * 2.1, glide: 0.06, peak, tc: 0.04 }); } };
  const thud = (t, v = 1) => { T(t, { f: 130, f2: 48, glide: 0.09, peak: 0.55 * v, tc: 0.08 }); N(t, { type: 'lowpass', f: 1400, peak: 0.25 * v, tc: 0.03 }); };
  return { c, N, T, I, sweep, gl, arp, coins, bubbles, thud };
}

export const SFX = {
  // ---------------------------------------------------------------- spell / effect kinds
  fire: (k, t) => { k.sweep(t, { f0: 300, f1: 2400, dur: 0.5, peak: 0.35, q: 0.8 }); k.N(t, { kind: 'brown', type: 'lowpass', f: 300, a: 0.08, peak: 0.4, tc: 0.25 }); for (let i = 0; i < 7; i++) k.N(t + 0.1 + i * rnd(0.04, 0.1), { type: 'highpass', f: 3000, peak: rnd(0.05, 0.12), tc: 0.004 }); },
  ice: (k, t) => { k.arp('glock', t, [100, 96, 93, 91, 88], 0.045, 0.6, 0.6); k.sweep(t, { type: 'highpass', f0: 6000, f1: 3000, dur: 0.6, peak: 0.12 }); k.N(t + 0.25, { type: 'highpass', f: 2500, peak: 0.18, tc: 0.012 }); },
  lightning: (k, t) => { k.N(t, { type: 'highpass', f: 1500, peak: 0.55, tc: 0.03 }); k.gl(t, { type: 'sawtooth', f0: 1400, f1: 150, dur: 0.22, peak: 0.12, lp: 3000 }); k.N(t + 0.08, { kind: 'brown', type: 'lowpass', f: 180, a: 0.15, peak: 0.6, tc: 0.7 }); },
  heal: (k, t) => { k.arp('celesta', t, [72, 76, 79, 84, 88], 0.07, 0.75, 1); k.I('glass', t, 76, 0.8, 0.8); k.I('glass', t, 83, 0.8, 0.6); },
  holy: (k, t) => { for (const m of [60, 64, 67, 72]) k.I('choir', t, m, 1.1, 0.75); k.I('bell', t, 72, 2, 0.5); k.arp('celesta', t + 0.2, [84, 88, 91, 96], 0.09, 0.5); },
  shadow: (k, t) => { k.gl(t, { type: 'sawtooth', f0: 240, f1: 50, dur: 0.8, peak: 0.16, lp: 700 }); k.sweep(t, { f0: 2500, f1: 400, dur: 0.9, peak: 0.12, q: 4 }); k.I('swell', t, 60, 0.5, 0.5); },
  smoke: (k, t) => { k.sweep(t, { kind: 'pink', type: 'lowpass', f0: 1500, f1: 300, dur: 0.8, peak: 0.35, a: 0.06 }); },
  sparkle: (k, t) => { for (let i = 0; i < 7; i++) k.I(Math.random() < 0.5 ? 'celesta' : 'glock', t + i * rnd(0.04, 0.09), [88, 91, 93, 95, 98, 100][Math.floor(rnd(0, 6))], 0.4, 0.45); },
  shield: (k, t) => { k.sweep(t, { type: 'highpass', f0: 1500, f1: 6000, dur: 0.25, peak: 0.12 }); k.gl(t, { type: 'triangle', f0: 440, dur: 0.8, peak: 0.08, a: 0.02 }); k.gl(t, { type: 'triangle', f0: 662, dur: 0.8, peak: 0.06, a: 0.02 }); k.I('bell', t, 79, 1, 0.3); },
  explosion: (k, t) => { k.N(t, { type: 'highpass', f: 800, peak: 0.4, tc: 0.05 }); k.N(t, { kind: 'brown', type: 'lowpass', f: 320, f2: 80, glide: 0.6, a: 0.01, peak: 0.95, tc: 0.45 }); k.T(t, { f: 70, f2: 30, glide: 0.4, peak: 0.6, tc: 0.3 }); },
  impact: (k, t) => k.thud(t),
  slash: (k, t) => { k.sweep(t, { f0: 4000, f1: 700, dur: 0.16, peak: 0.35, a: 0.03, q: 1.5 }); k.T(t + 0.1, { f: 2600, peak: 0.05, tc: 0.08 }); k.T(t + 0.1, { f: 3900, peak: 0.03, tc: 0.06 }); },
  arrow: (k, t) => { k.I('lute', t, 43, 0.3, 0.9); k.sweep(t + 0.03, { type: 'highpass', f0: 3000, f1: 1200, dur: 0.25, peak: 0.15 }); k.T(t + 0.33, { f: 220, f2: 120, glide: 0.04, peak: 0.25, tc: 0.03 }); k.N(t + 0.33, { f: 1800, q: 2, peak: 0.1, tc: 0.01 }); },
  leaves: (k, t) => { for (let i = 0; i < 6; i++) k.N(t + i * rnd(0.05, 0.12), { type: 'highpass', f: rnd(2500, 5000), a: 0.02, peak: rnd(0.04, 0.09), tc: 0.05 }); k.sweep(t, { type: 'highpass', f0: 2000, f1: 4000, dur: 0.8, peak: 0.05 }); },
  water: (k, t) => { k.N(t, { f: 1100, q: 0.6, a: 0.01, peak: 0.35, tc: 0.18 }); k.bubbles(t + 0.08, 6, 400, 1200, 0.05); },
  music: (k, t) => { k.arp('harp', t, [72, 76, 79, 84, 79, 84, 88], 0.08, 0.7, 1); },
  coins: (k, t) => k.coins(t, 6),
  levelup: (k, t) => { k.arp('harp', t, [67, 72, 76, 79, 84], 0.06, 0.8, 1.2); k.arp('glock', t + 0.3, [84, 88, 91, 96], 0.08, 0.55, 1); for (const m of [60, 64, 67, 72]) k.I('brass', t + 0.32, m, 0.9, 0.6); },
  teleport: (k, t) => { k.gl(t, { f0: 200, f1: 2200, dur: 0.5, peak: 0.12, vib: [18, 40] }); k.sweep(t, { f0: 500, f1: 6000, dur: 0.5, peak: 0.15, q: 3 }); k.arp('celesta', t + 0.4, [91, 96], 0.06, 0.5); },
  confetti: (k, t) => { for (let i = 0; i < 5; i++) k.N(t + i * rnd(0.03, 0.08), { f: rnd(800, 2000), q: 1, peak: 0.25, tc: 0.012 }); k.arp('celesta', t + 0.1, [84, 88, 91, 96, 91, 96], 0.06, 0.5); },
  wind: (k, t) => { k.sweep(t, { kind: 'pink', f0: 300, f1: 1400, dur: 0.6, peak: 0.35, q: 1.5 }); k.sweep(t + 0.4, { kind: 'pink', f0: 1400, f1: 350, dur: 0.6, peak: 0.25, q: 1.5, a: 0.05 }); },
  rock: (k, t) => { k.N(t, { kind: 'brown', type: 'lowpass', f: 250, a: 0.05, peak: 0.6, tc: 0.35 }); for (let i = 0; i < 6; i++) k.N(t + i * rnd(0.04, 0.1), { type: 'lowpass', f: rnd(600, 1500), peak: rnd(0.2, 0.35), tc: 0.02 }); },
  poison: (k, t) => { k.bubbles(t, 7, 150, 400, 0.07); k.gl(t, { type: 'sawtooth', f0: 330, f1: 290, dur: 0.6, peak: 0.04, lp: 1200 }); k.gl(t, { type: 'sawtooth', f0: 349, f1: 300, dur: 0.6, peak: 0.04, lp: 1200 }); },
  sleep: (k, t) => { k.arp('celesta', t, [84, 79, 76, 72], 0.22, 0.45, 1.2); },
  hearts: (k, t) => { k.I('bell', t, 76, 1.2, 0.4); k.I('bell', t + 0.18, 83, 1.2, 0.4); k.arp('celesta', t + 0.3, [88, 91], 0.08, 0.35); },
  brew: (k, t) => { k.bubbles(t, 8, 200, 700, 0.06); k.T(t + 0.5, { f: 2900, peak: 0.05, tc: 0.08 }); k.gl(t + 0.4, { f0: 300, f1: 1500, dur: 0.6, peak: 0.07, vib: [12, 30] }); },
  fizzle: (k, t) => { k.gl(t, { type: 'sawtooth', f0: 700, f1: 90, dur: 0.5, peak: 0.08, lp: 1500 }); k.sweep(t + 0.1, { type: 'highpass', f0: 4000, f1: 1500, dur: 0.6, peak: 0.12, a: 0.02 }); for (let i = 0; i < 4; i++) k.N(t + 0.2 + i * 0.09, { type: 'highpass', f: 2500, peak: 0.06, tc: 0.004 }); },

  // ---------------------------------------------------------------- combat + game events
  hit: (k, t) => { k.thud(t, 1); k.sweep(t, { f0: 2500, f1: 800, dur: 0.1, peak: 0.12, a: 0.01 }); },
  swish: (k, t) => k.sweep(t, { f0: 3500, f1: 900, dur: 0.18, peak: 0.25, a: 0.04, q: 1.5 }),
  cast: (k, t) => { k.sweep(t, { f0: 400, f1: 3500, dur: 0.35, peak: 0.15, q: 2.5 }); k.arp('celesta', t + 0.15, [86, 91], 0.05, 0.35); },
  faint: (k, t) => { k.gl(t, { type: 'triangle', f0: 520, f1: 130, dur: 0.6, peak: 0.12 }); k.thud(t + 0.55, 0.7); },
  revive: (k, t) => { k.arp('harp', t, [62, 67, 71, 74, 79, 83, 86], 0.05, 0.7, 1.2); k.I('glass', t + 0.2, 79, 1, 0.8); },
  gold: (k, t) => k.coins(t, 5),
  gold_lose: (k, t) => { for (let i = 0; i < 3; i++) k.T(t + i * 0.09, { f: 3600 - i * 600, peak: 0.05, tc: 0.05 }); },
  item: (k, t) => { k.I('glock', t, 84, 0.5, 0.7); k.I('glock', t + 0.09, 91, 0.8, 0.7); },
  item_remove: (k, t) => k.sweep(t, { type: 'highpass', f0: 3000, f1: 1200, dur: 0.2, peak: 0.07 }),
  xp: (k, t) => k.arp('celesta', t, [79, 84, 88], 0.06, 0.6),
  learn: (k, t) => { k.arp('harp', t, [62, 66, 69, 74, 78, 81, 86], 0.045, 0.75, 1.4); for (const m of [62, 66, 69, 74]) k.I('choir', t + 0.3, m, 1.2, 0.6); k.I('bell', t + 0.3, 74, 2, 0.4); },
  shard: (k, t) => { for (const m of [50, 57, 62, 66, 69]) k.I('glass', t, m + 12, 2, 0.9); for (const m of [62, 66, 69, 74]) k.I('choir', t + 0.2, m, 1.8, 0.6); k.I('bell', t + 0.5, 74, 3, 0.5); k.arp('celesta', t + 0.5, [86, 90, 93, 98], 0.1, 0.5); },
  status_good: (k, t) => k.arp('celesta', t, [76, 83], 0.07, 0.5),
  status_bad: (k, t) => k.gl(t, { type: 'triangle', f0: 400, f1: 280, dur: 0.35, peak: 0.08 }),
  rumble: (k, t) => k.N(t, { kind: 'brown', type: 'lowpass', f: 140, a: 0.1, peak: 0.7, tc: 0.5 }),
  poof: (k, t) => { k.sweep(t, { kind: 'pink', type: 'lowpass', f0: 2000, f1: 400, dur: 0.35, peak: 0.25, a: 0.02 }); k.I('celesta', t + 0.05, 91, 0.3, 0.3); },
  jump: (k, t) => k.gl(t, { type: 'triangle', f0: 200, f1: 620, dur: 0.15, peak: 0.12 }),
  spin: (k, t) => { k.sweep(t, { f0: 600, f1: 2500, dur: 0.25, peak: 0.12 }); k.sweep(t + 0.2, { f0: 2500, f1: 600, dur: 0.25, peak: 0.1, a: 0.03 }); },
  celebrate: (k, t) => { k.arp('musicbox', t, [72, 76, 79, 84], 0.08, 0.6); k.I('tamb', t + 0.32, 60, 0.2, 0.5); },
  travel: (k, t) => { k.sweep(t, { kind: 'pink', f0: 250, f1: 1800, dur: 0.7, peak: 0.25, q: 1 }); },
  bow: (k, t) => k.I('harp', t, 79, 0.5, 0.35),
  wave: (k, t) => k.I('celesta', t, 84, 0.4, 0.3),
  tremble: (k, t) => k.gl(t, { type: 'triangle', f0: 300, f1: 280, dur: 0.6, peak: 0.05, vib: [14, 25] }),
  nod: () => {},
  // emotes
  'emote_!': (k, t) => { k.gl(t, { type: 'square', f0: 660, dur: 0.06, peak: 0.04, lp: 2500 }); k.gl(t + 0.07, { type: 'square', f0: 990, dur: 0.1, peak: 0.04, lp: 2500 }); },
  'emote_?': (k, t) => { k.gl(t, { type: 'triangle', f0: 500, f1: 520, dur: 0.1, peak: 0.08 }); k.gl(t + 0.12, { type: 'triangle', f0: 620, f1: 780, dur: 0.16, peak: 0.08 }); },
  emote_heart: (k, t) => { k.I('bell', t, 76, 1, 0.35); k.I('bell', t + 0.15, 83, 1, 0.35); },
  'emote_...': (k, t) => { for (let i = 0; i < 3; i++) k.I('wood', t + i * 0.18, 60, 0.1, 0.25); },
  emote_zzz: (k, t) => k.arp('celesta', t, [79, 76, 72], 0.2, 0.3),
  emote_anger: (k, t) => k.gl(t, { type: 'sawtooth', f0: 110, f1: 95, dur: 0.4, peak: 0.07, lp: 600, vib: [9, 8] }),
  emote_note: (k, t) => k.arp('musicbox', t, [79, 84], 0.12, 0.45),
  emote_sweat: (k, t) => k.T(t, { f: 1200, f2: 2200, glide: 0.03, peak: 0.08, tc: 0.04 }),
  emote_star: (k, t) => k.arp('glock', t, [91, 96], 0.07, 0.4),
  emote_idea: (k, t) => { k.I('bell', t, 84, 1, 0.35); k.I('glock', t, 96, 0.6, 0.3); },
  emote_laugh: (k, t) => { for (let i = 0; i < 3; i++) k.gl(t + i * 0.12, { type: 'triangle', f0: 520 - i * 30, f1: 440 - i * 30, dur: 0.08, peak: 0.06 }); },
  emote_sad: (k, t) => { k.gl(t, { type: 'triangle', f0: 440, dur: 0.25, peak: 0.07 }); k.gl(t + 0.28, { type: 'triangle', f0: 392, f1: 370, dur: 0.45, peak: 0.07 }); },

  // ---------------------------------------------------------------- dice
  die_click: (k, t) => { k.I('wood', t, 60, 0.05, 0.4); },
  dice_roll: (k, t) => {
    let tt = t;
    for (let i = 0; i < 14; i++) { tt += rnd(0.03, 0.07) * (1 + i * 0.06); k.N(tt, { f: rnd(1800, 3500), q: 2, peak: rnd(0.1, 0.22) * (1 - i / 20), tc: 0.006 }); k.T(tt, { f: rnd(700, 1100), peak: 0.04, tc: 0.012 }); }
    k.N(t, { kind: 'pink', type: 'bandpass', f: 1200, a: 0.1, peak: 0.06, tc: 0.25 });
  },
  dice_land: (k, t) => { k.thud(t, 0.35); k.I('wood', t + 0.09, 60, 0.05, 0.35); },
  sting_crit: (k, t) => { k.arp('harp', t, [62, 66, 69, 74, 78, 81], 0.04, 0.8, 1.2); for (const m of [62, 66, 69, 74]) k.I('brass', t + 0.25, m, 0.8, 0.7); k.I('crash', t + 0.25, 60, 1, 0.5); },
  sting_success: (k, t) => { k.arp('harp', t, [67, 71, 74, 79], 0.05, 0.75, 1.2); k.I('glock', t + 0.2, 91, 0.8, 0.5); },
  sting_partial: (k, t) => { k.I('harp', t, 67, 1, 0.7); k.I('harp', t + 0.12, 72, 1, 0.6); k.I('harp', t + 0.24, 74, 1.2, 0.6); },
  sting_failure: (k, t) => { k.arp('pizz', t, [64, 60, 57], 0.13, 0.8); k.I('cello', t + 0.39, 52, 0.7, 0.5); },
  sting_critfail: (k, t) => {                                                   // comic "wah-wah-wahhh"
    const notes = [[392, 0], [370, 0.35], [349, 0.7], [330, 1.05]];
    for (const [f, dt] of notes) k.gl(t + dt, { type: 'sawtooth', f0: f, f1: dt === 1.05 ? f * 0.94 : f, dur: dt === 1.05 ? 0.9 : 0.3, peak: 0.06, lp: 900, vib: dt === 1.05 ? [6, 6] : 0 });
  },

  // ---------------------------------------------------------------- named sounds the DM may request
  door: (k, t) => { SFX.creak(k, t); k.thud(t + 0.7, 0.4); },
  creak: (k, t) => {
    const c = k.c, os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(30, t); os.frequency.linearRampToValueAtTime(52, t + 0.7);
    const bp = filt(c, 'bandpass', 700, 10); bp.frequency.linearRampToValueAtTime(950, t + 0.7);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.1); g.gain.setTargetAtTime(0, t + 0.6, 0.06);
    os.connect(bp).connect(g).connect(k.out); os.start(t); os.stop(t + 1);
  },
  knock: (k, t) => { for (let i = 0; i < 3; i++) { k.T(t + i * 0.22, { f: 170, f2: 120, glide: 0.03, peak: 0.35, tc: 0.03 }); k.N(t + i * 0.22, { type: 'lowpass', f: 900, peak: 0.25, tc: 0.015 }); } },
  roar: (k, t) => { k.gl(t, { type: 'sawtooth', f0: 95, f1: 60, dur: 1.1, peak: 0.2, lp: 900, vib: [11, 6] }); k.sweep(t, { kind: 'pink', f0: 500, f1: 300, dur: 1.1, peak: 0.25, q: 2 }); },
  growl: (k, t) => k.gl(t, { type: 'sawtooth', f0: 80, f1: 70, dur: 0.8, peak: 0.12, lp: 500, vib: [13, 6] }),
  howl: (k, t) => { const c = k.c, os = c.createOscillator(); os.frequency.setValueAtTime(480, t); os.frequency.linearRampToValueAtTime(820, t + 0.6); os.frequency.linearRampToValueAtTime(620, t + 1.8);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.08, t + 0.3); g.gain.setTargetAtTime(0, t + 1.5, 0.15);
    os.connect(g).connect(k.out); os.start(t); os.stop(t + 2.4); },
  bell: (k, t) => k.I('bell', t, 55, 3, 0.7),
  gong: (k, t) => { k.I('bell', t, 43, 4, 0.9); k.N(t, { kind: 'brown', type: 'lowpass', f: 200, peak: 0.3, tc: 0.4 }); },
  horn: (k, t) => { k.I('horn', t, 50, 1.6, 0.9); k.I('horn', t, 57, 1.6, 0.6); },
  thunder: (k, t) => { k.N(t, { type: 'highpass', f: 700, peak: 0.25, tc: 0.18 }); k.N(t + 0.1, { kind: 'brown', type: 'lowpass', f: 160, a: 0.3, peak: 0.8, tc: 1.5 }); },
  splash: (k, t) => SFX.water(k, t),
  crash: (k, t) => SFX.rock(k, t),
  magic: (k, t) => SFX.sparkle(k, t),
  whoosh: (k, t) => SFX.wind(k, t),
  footsteps: (k, t) => { for (let i = 0; i < 4; i++) k.N(t + i * 0.32, { type: 'lowpass', f: 700, peak: 0.25, tc: 0.025 }); },
  heartbeat: (k, t) => { for (const dt of [0, 0.22, 0.9, 1.12]) k.T(t + dt, { f: 60, f2: 45, glide: 0.06, peak: dt % 0.9 ? 0.35 : 0.5, tc: 0.07 }); },
  chime: (k, t) => SFX.sparkle(k, t),
  click: (k, t) => k.I('wood', t, 60, 0.05, 0.25),
  open: (k, t) => k.sweep(t, { type: 'bandpass', f0: 800, f1: 2400, dur: 0.15, peak: 0.08 }),
  close: (k, t) => k.sweep(t, { type: 'bandpass', f0: 2400, f1: 800, dur: 0.15, peak: 0.08 }),
};
export const SFX_NAMES = Object.keys(SFX);

// loose spellings the DM might use
const ALIAS = {
  door_open: 'door', open_door: 'door', creaking: 'creak', knocking: 'knock', roaring: 'roar', growling: 'growl', wolf: 'howl', howling: 'howl',
  bells: 'bell', church_bell: 'bell', thunderclap: 'thunder', storm: 'thunder', splashing: 'splash', smash: 'crash', break: 'crash', boom: 'explosion',
  sparkles: 'sparkle', magical: 'magic', spell: 'cast', sword: 'slash', swing: 'swish', punch: 'impact', thump: 'impact', hit: 'hit', coin: 'coins',
  treasure: 'coins', potion: 'brew', bubbling: 'brew', bubble: 'brew', trumpet: 'horn', fanfare_short: 'horn', steps: 'footsteps', step: 'footsteps',
  wind: 'wind', gust: 'wind', heal: 'heal', ding: 'chime', cheer: 'celebrate', applause: 'confetti', laugh: 'emote_laugh', gasp: 'emote_!',
};
export function resolveSfx(name) {
  if (!name) return null;
  const k = String(name).toLowerCase().trim().replace(/[\s-]+/g, '_');
  if (SFX[k]) return k;
  if (ALIAS[k]) return ALIAS[k];
  for (const part of k.split('_')) { if (SFX[part]) return part; if (ALIAS[part]) return ALIAS[part]; }
  return null;
}
// level trims so quiet whooshes and loud choirs sit together
const TRIM = {
  slash: 3, swish: 3.5, cast: 2.5, wind: 3, whoosh: 3, leaves: 2.5, travel: 3, spin: 3, creak: 3, item_remove: 3, sleep: 2, hearts: 1.6, sparkle: 1.6, magic: 1.6, chime: 1.6,
  water: 1.6, splash: 1.6, bell: 2, horn: 1.6, open: 3, close: 3, click: 2, wave: 3, bow: 2, status_good: 2, gold_lose: 2, poof: 1.8, die_click: 1.6, dice_roll: 1.6,
  footsteps: 2, emote_sweat: 2, holy: 0.55, shard: 0.8, learn: 0.75, heartbeat: 0.7, thunder: 0.8,
};
export function playSfx(eng, ch, name, { delay = 0, vol = 1 } = {}) {
  const k = resolveSfx(name);
  if (!k || !eng.ready) return false;
  vol *= TRIM[k] ?? 1;
  const route = ch.route(0, 0.3);
  let o = route;
  if (vol !== 1) { const g = eng.ctx.createGain(); g.gain.value = vol; g.connect(route.dry); o = { dry: g }; }
  const K = kit(eng, o); K.out = o.dry;
  SFX[k](K, eng.now() + 0.01 + delay);
  return true;
}
