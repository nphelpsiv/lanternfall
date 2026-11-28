// Lanternfall - ambience. Each location is a recipe of layers (fire, crowd chatter, wind, birds, waves...),
// all synthesised. A layer is a steady "bed" (filtered noise, drones) and/or random "events" (a crackle, a
// bird call, a drip). Layers can belong to the day or the night, and weather adds its own layers on top.

import { Channel } from './engine.js';
import { INST, HIT } from './instruments.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const F = m => 440 * Math.pow(2, (m - 69) / 12);
function filt(c, type, f, q = 0.7) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
function gain(c, v = 0) { const g = c.createGain(); g.gain.value = v; return g; }
/** attack / hold / release envelope on a fresh gain node */
function env(c, t, a, hold, r, peak) {
  const g = gain(c, 0);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + a + hold); g.gain.setTargetAtTime(0, t + a + hold, r / 3);
  return g;
}
function osc(c, type, f, t, end) { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(end); return o; }
const DAY = ['dawn', 'day', 'dusk'], NIGHT = ['dusk', 'night'];

/** A steady noise bed: returns its gain so events can move it around. */
function bed(L, kind, chain, level) {
  const c = L.c, src = L.eng.noiseSrc(kind, L.t0), g = gain(c, level);
  let node = src;
  for (const f of chain) { node.connect(f); node = f; }
  node.connect(g).connect(L.out);
  L.stops.push(src);
  return g;
}
function drift(p, to, t, tc) { p.setTargetAtTime(to, t, tc); }

// ---------------------------------------------------------------- the layer catalogue
// bed(L) runs once when the layer starts; ev(L, t) plays one event at t and returns seconds until the next.
const AMB = {
  room: { bed: L => bed(L, 'brown', [filt(L.c, 'lowpass', 220)], 0.22) },
  fire: {
    bed: L => {
      L.fireBed = bed(L, 'brown', [filt(L.c, 'lowpass', 520)], 0.4);
      bed(L, 'pink', [filt(L.c, 'bandpass', 2400, 0.5)], 0.035);
    },
    ev: (L, t) => {
      const o = { dry: L.out };
      if (Math.random() < 0.06) {                                             // a pop
        HIT.noiseHit(L.eng, o, t, { type: 'lowpass', f: 900, peak: rnd(0.12, 0.25), tc: 0.02 });
        HIT.noiseHit(L.eng, o, t, { type: 'highpass', f: 2500, peak: rnd(0.08, 0.15), tc: 0.006 });
      } else HIT.noiseHit(L.eng, o, t, { type: 'highpass', f: rnd(1500, 4500), peak: rnd(0.02, 0.11), tc: rnd(0.002, 0.008) });
      if (Math.random() < 0.15) drift(L.fireBed.gain, rnd(0.25, 0.55), t, 0.3);
      return Math.random() < 0.2 ? rnd(0.01, 0.04) : rnd(0.05, 0.3);
    },
  },
  crowd: {
    bed: L => {
      bed(L, 'pink', [filt(L.c, 'lowpass', L.spec.outdoor ? 900 : 650)], 0.05);
      const n = L.spec.talkers ?? 5;
      L.talkers = Array.from({ length: n }, (_, i) => {
        const p = L.c.createStereoPanner(); p.pan.value = rnd(-0.7, 0.7); p.connect(L.out);
        return { f: rnd(95, 230), p, pause: 0, vol: rnd(0.6, 1) };
      });
      L.muffle = filt(L.c, 'lowpass', L.spec.outdoor ? 2600 : 1700);
    },
    ev: (L, t) => {
      const tk = pick(L.talkers);
      if (tk.pause > t) return rnd(0.03, 0.08);
      const c = L.c, laugh = Math.random() < 0.012;
      const syl = laugh ? 4 : 1;
      for (let i = 0; i < syl; i++) {
        const t0 = t + i * 0.17, dur = laugh ? 0.09 : rnd(0.07, 0.2);
        const f = tk.f * (laugh ? 1.5 - i * 0.08 : rnd(0.88, 1.18));
        const o = osc(c, 'sawtooth', f, t0, t0 + dur + 0.2);
        o.frequency.linearRampToValueAtTime(f * rnd(0.9, 1.1), t0 + dur);
        const f1 = filt(c, 'bandpass', laugh ? 750 : rnd(300, 850), 5), f2 = filt(c, 'bandpass', laugh ? 1200 : rnd(900, 2300), 7);
        const g = env(c, t0, 0.025, dur, 0.06, 0.055 * tk.vol);
        const mix = gain(c, 1);
        o.connect(f1).connect(mix); o.connect(f2).connect(mix);
        const lp = filt(c, 'lowpass', L.spec.outdoor ? 2600 : 1700);
        mix.connect(lp).connect(g).connect(tk.p);
      }
      if (laugh) tk.pause = t + 1;
      else if (Math.random() < 0.13) tk.pause = t + rnd(0.6, 3.2);
      return rnd(0.04, 0.11);
    },
  },
  clinks: {
    ev: (L, t) => {
      const n = Math.random() < 0.25 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const t0 = t + k * rnd(0.05, 0.1), f = rnd(2200, 3600);
        for (const [r, a] of [[1, 1], [1.53, 0.5], [2.31, 0.3]]) HIT.toneHit(L.eng, { dry: L.out }, t0, { f: f * r, peak: 0.02 * a, tc: 0.07 });
      }
      return rnd(1.5, 6);
    },
  },
  wind: {
    bed: L => { L.wf = filt(L.c, 'bandpass', 500, 0.8); L.wg = bed(L, 'pink', [L.wf], 0.35); },
    ev: (L, t) => { const d = rnd(2, 5); drift(L.wf.frequency, rnd(280, 950), t, d / 2); drift(L.wg.gain, rnd(0.15, 0.7), t, d / 2); return d; },
  },
  howl: {
    bed: L => { L.wf = filt(L.c, 'bandpass', 700, 7); L.wg = bed(L, 'pink', [L.wf], 0.3); },
    ev: (L, t) => { const d = rnd(2.5, 6); drift(L.wf.frequency, rnd(380, 1250), t, d / 2.5); drift(L.wg.gain, Math.random() < 0.3 ? 0.02 : rnd(0.2, 0.7), t, d / 2); return d; },
  },
  leaves: {
    bed: L => { L.lg = bed(L, 'white', [filt(L.c, 'highpass', 3200)], 0.04); },
    ev: (L, t) => { const d = rnd(1.5, 4); drift(L.lg.gain, rnd(0.005, 0.07), t, d / 3); return d; },
  },
  crickets: {
    ev: (L, t) => {
      const c = L.c, f = rnd(4300, 5200), p = c.createStereoPanner(); p.pan.value = rnd(-0.8, 0.8); p.connect(L.out);
      const pulses = Math.random() < 0.5 ? 3 : 4;
      for (let k = 0; k < (Math.random() < 0.5 ? 2 : 1); k++)
        for (let i = 0; i < pulses; i++) {
          const t0 = t + k * 0.25 + i * 0.045;
          osc(c, 'sine', f, t0, t0 + 0.05).connect(env(c, t0, 0.005, 0.015, 0.01, 0.012)).connect(p);
        }
      return rnd(0.15, 0.9);
    },
  },
  birds: {
    ev: (L, t) => {
      const c = L.c, p = c.createStereoPanner(); p.pan.value = rnd(-0.9, 0.9); p.connect(L.out);
      const n = Math.floor(rnd(2, 7)), base = rnd(2000, 4200), trill = Math.random() < 0.3;
      let t0 = t;
      for (let i = 0; i < n; i++) {
        const d = trill ? 0.035 : rnd(0.05, 0.13), f = base * (trill ? 1 : rnd(0.85, 1.25));
        const o = osc(c, 'sine', f, t0, t0 + d + 0.05);
        o.frequency.exponentialRampToValueAtTime(f * (trill ? 1.15 : rnd(0.7, 1.5)), t0 + d);
        o.connect(env(c, t0, 0.008, d * 0.6, 0.02, 0.022)).connect(p);
        t0 += d + (trill ? 0.015 : rnd(0.04, 0.14));
      }
      return rnd(0.8, 4.5);
    },
  },
  owl: {
    ev: (L, t) => {
      const c = L.c;
      for (const [dt, len] of [[0, 0.4], [0.75, 0.22], [1.05, 0.45]]) {
        const t0 = t + dt, o = osc(c, 'sine', 390, t0, t0 + len + 0.3);
        o.frequency.linearRampToValueAtTime(345, t0 + len);
        const o2 = osc(c, 'sine', 780, t0, t0 + len + 0.3); const g2 = gain(c, 0.12); o2.connect(g2);
        const g = env(c, t0, 0.07, len * 0.5, 0.15, 0.05); o.connect(g); g2.connect(g); g.connect(L.out);
      }
      return rnd(7, 16);
    },
  },
  frogs: {
    ev: (L, t) => {
      const c = L.c, n = Math.floor(rnd(4, 9)), f = rnd(170, 320), p = c.createStereoPanner(); p.pan.value = rnd(-0.8, 0.8); p.connect(L.out);
      const bp = filt(c, 'bandpass', f * 2.5, 3); bp.connect(p);
      for (let i = 0; i < n; i++) {
        const t0 = t + i * rnd(0.035, 0.05);
        osc(c, 'sawtooth', f, t0, t0 + 0.04).connect(env(c, t0, 0.003, 0.012, 0.01, 0.06)).connect(bp);
      }
      return Math.random() < 0.3 ? rnd(0.2, 0.5) : rnd(0.8, 2.5);
    },
  },
  bees: {
    bed: L => {
      const c = L.c, g = gain(c, 0.005), bp = filt(c, 'bandpass', 500, 1.5);
      for (const f of [218, 222.5]) { const o = osc(c, 'sawtooth', f, L.t0, L.t0 + 3600); o.connect(bp); L.stops.push(o); }
      const lfo = osc(c, 'sine', 0.35, L.t0, L.t0 + 3600), lg = gain(c, 0.004); lfo.connect(lg).connect(g.gain); L.stops.push(lfo);
      bp.connect(g).connect(L.out);
    },
  },
  stream: {
    bed: L => { bed(L, 'white', [filt(L.c, 'bandpass', 1800, 0.6)], 0.05); bed(L, 'white', [filt(L.c, 'bandpass', 650, 0.8)], 0.06); },
    ev: (L, t) => {
      const f = rnd(450, 1400);
      HIT.toneHit(L.eng, { dry: L.out }, t, { f, f2: f * 1.7, glide: 0.035, peak: rnd(0.005, 0.016), tc: 0.025 });
      return rnd(0.04, 0.25);
    },
  },
  fountain: {
    bed: L => { L.fg = bed(L, 'white', [filt(L.c, 'highpass', 900)], 0.045); bed(L, 'pink', [filt(L.c, 'bandpass', 500, 0.8)], 0.06); },
    ev: (L, t) => {
      drift(L.fg.gain, rnd(0.03, 0.06), t, 0.1);
      const f = rnd(700, 1600); HIT.toneHit(L.eng, { dry: L.out }, t, { f, f2: f * 1.5, glide: 0.03, peak: rnd(0.004, 0.012), tc: 0.02 });
      return rnd(0.05, 0.2);
    },
  },
  drips: {
    ev: (L, t) => {
      const f = rnd(850, 1900), p = L.c.createStereoPanner(); p.pan.value = rnd(-0.8, 0.8); p.connect(L.out);
      HIT.toneHit(L.eng, { dry: p }, t, { f, f2: f * 1.9, glide: 0.03, peak: rnd(0.025, 0.06), tc: 0.045 });
      return rnd(0.5, 3.5);
    },
  },
  waves: {
    bed: L => { L.lo = bed(L, 'brown', [filt(L.c, 'lowpass', 420)], 0.1); L.hi = bed(L, 'white', [filt(L.c, 'bandpass', 1300, 0.5)], 0.01); },
    ev: (L, t) => {
      const d = rnd(5, 9), up = d * 0.42;
      L.lo.gain.setTargetAtTime(rnd(0.45, 0.7), t, up / 3); L.lo.gain.setTargetAtTime(0.1, t + up, d / 5);
      L.hi.gain.setTargetAtTime(0.01, t, 0.3); L.hi.gain.setTargetAtTime(rnd(0.05, 0.09), t + up * 0.9, 0.25); L.hi.gain.setTargetAtTime(0.008, t + up + 0.6, d / 6);
      return d;
    },
  },
  lapping: {
    ev: (L, t) => {
      HIT.noiseHit(L.eng, { dry: L.out }, t, { kind: 'pink', type: 'lowpass', f: rnd(300, 650), a: 0.05, peak: rnd(0.08, 0.16), tc: 0.1 });
      if (Math.random() < 0.3) HIT.toneHit(L.eng, { dry: L.out }, t + 0.03, { f: rnd(100, 140), peak: 0.06, tc: 0.05 });
      return rnd(0.7, 2.2);
    },
  },
  gulls: {
    ev: (L, t) => {
      const c = L.c, p = c.createStereoPanner(); p.pan.value = rnd(-0.9, 0.9); p.connect(L.out);
      const bp = filt(c, 'bandpass', 1500, 1.2); bp.connect(p);
      const n = Math.floor(rnd(2, 5)), f = rnd(1500, 1900);
      for (let i = 0; i < n; i++) {
        const t0 = t + i * rnd(0.28, 0.4), len = i === 0 ? 0.35 : 0.2;
        const o = osc(c, 'triangle', f, t0, t0 + len + 0.1);
        o.frequency.linearRampToValueAtTime(f * 1.15, t0 + 0.05); o.frequency.linearRampToValueAtTime(f * 0.7, t0 + len);
        o.connect(env(c, t0, 0.02, len * 0.6, 0.05, 0.035)).connect(bp);
      }
      return rnd(5, 15);
    },
  },
  creaks: {
    ev: (L, t) => {
      const c = L.c, len = rnd(0.4, 1.3), f = rnd(500, 900);
      const o = osc(c, 'sawtooth', rnd(24, 48), t, t + len + 0.2); o.frequency.linearRampToValueAtTime(rnd(20, 55), t + len);
      const bp = filt(c, 'bandpass', f, 9); bp.frequency.linearRampToValueAtTime(f * rnd(0.8, 1.25), t + len);
      o.connect(bp).connect(env(c, t, 0.08, len * 0.7, 0.15, 0.09)).connect(L.out);
      return rnd(3, 10);
    },
  },
  bell: { ev: (L, t) => { if (L.n++) INST.bell.play(L.eng, { dry: L.out }, t, pick([50, 53, 55]), 3, 0.35); return rnd(25, 60); } },
  forge: {
    ev: (L, t) => {
      L.k = (L.k ?? 0) + 1;
      if (L.k % 8 === 0) {                                                    // bellows
        const s = L.eng.noiseSrc('pink', t, 1.6), g = env(L.c, t, 0.5, 0.3, 0.5, 0.12);
        s.connect(filt(L.c, 'lowpass', 600)).connect(g).connect(L.out);
        return rnd(3, 6);
      }
      INST.anvil.play(L.eng, { dry: L.out }, t, 60, 0.5, rnd(0.25, 0.4));
      return L.k % 8 === 7 ? rnd(2, 4) : rnd(0.42, 0.5);
    },
  },
  bubbles: {
    ev: (L, t) => {
      const f = rnd(140, 420);
      HIT.toneHit(L.eng, { dry: L.out }, t, { f, f2: f * 2.2, glide: 0.06, peak: rnd(0.03, 0.07), tc: 0.04 });
      return Math.random() < 0.3 ? rnd(0.05, 0.12) : rnd(0.15, 0.6);
    },
  },
  chimes: {
    ev: (L, t) => {
      const n = Math.floor(rnd(3, 8)), sc = [76, 79, 81, 84, 86, 88, 91];
      for (let i = 0; i < n; i++) INST[Math.random() < 0.5 ? 'celesta' : 'glock'].play(L.eng, { dry: L.out }, t + i * rnd(0.08, 0.3), pick(sc), 1, rnd(0.15, 0.3));
      return rnd(3, 8);
    },
  },
  tings: { ev: (L, t) => { INST.glock.play(L.eng, { dry: L.out }, t, pick([81, 84, 86, 88, 93, 95]), 1, rnd(0.12, 0.25)); return rnd(1.5, 5); } },
  sandhiss: {
    bed: L => { L.sg = bed(L, 'white', [filt(L.c, 'highpass', 4200)], 0.04); },
    ev: (L, t) => { const d = rnd(1.5, 4); drift(L.sg.gain, rnd(0.01, 0.08), t, d / 3); return d; },
  },
  hum: {
    bed: L => {
      const c = L.c;
      L.hums = (L.spec.notes || [45, 52]).map(m => {
        const g = gain(c, 0.012);
        for (const d of [-0.6, 0.6]) { const o = osc(c, 'sine', F(m) + d, L.t0, L.t0 + 3600); o.connect(g); L.stops.push(o); }
        const o3 = osc(c, 'triangle', F(m) * 2, L.t0, L.t0 + 3600); o3.connect(gain(c, 0.2)).connect(g); L.stops.push(o3);
        g.connect(L.out);
        return g;
      });
    },
    ev: (L, t) => { for (const g of L.hums) drift(g.gain, rnd(0.004, 0.018), t, 2); return rnd(3, 6); },
  },
  whispers: {
    ev: (L, t) => {
      const c = L.c, n = Math.floor(rnd(4, 10)), p = c.createStereoPanner(); p.pan.value = rnd(-0.9, 0.9); p.connect(L.out);
      let t0 = t;
      for (let i = 0; i < n; i++) {
        const len = rnd(0.06, 0.16), s = L.eng.noiseSrc('white', t0, len + 0.3), bp = filt(c, 'bandpass', rnd(1400, 3600), 5);
        s.connect(bp).connect(env(c, t0, 0.03, len, 0.06, 0.06)).connect(p);
        t0 += len + rnd(0.04, 0.12);
      }
      return rnd(5, 13);
    },
  },
  snore: {
    ev: (L, t) => {
      const c = L.c, big = L.spec.big, f = big ? 38 : 70, len = big ? 1.9 : 1.3;
      const o = osc(c, 'sawtooth', f, t, t + len + 1); o.frequency.linearRampToValueAtTime(f * 1.2, t + len);
      const lp = filt(c, 'lowpass', big ? 300 : 500, 2);
      const g = gain(c, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(big ? 0.22 : 0.08, t + len * 0.8); g.gain.setTargetAtTime(0, t + len * 0.85, 0.08);
      o.connect(lp).connect(g).connect(L.out);
      const s = L.eng.noiseSrc('pink', t + len + 0.4, 2.2), lp2 = filt(c, 'lowpass', big ? 500 : 900);
      s.connect(lp2).connect(env(c, t + len + 0.4, 0.3, 0.6, 0.8, big ? 0.16 : 0.06)).connect(L.out);
      return big ? rnd(6.5, 8) : rnd(4.5, 6);
    },
  },
  rats: {
    ev: (L, t) => {
      const c = L.c, p = c.createStereoPanner(); p.pan.value = rnd(-0.9, 0.9); p.connect(L.out);
      if (Math.random() < 0.55) {
        for (let i = 0; i < Math.floor(rnd(2, 4)); i++) {
          const t0 = t + i * rnd(0.09, 0.15), f = rnd(3300, 4300), o = osc(c, 'sine', f, t0, t0 + 0.1);
          o.frequency.linearRampToValueAtTime(f * 1.25, t0 + 0.04); o.connect(env(c, t0, 0.005, 0.03, 0.02, 0.02)).connect(p);
        }
      } else {
        for (let i = 0; i < Math.floor(rnd(8, 16)); i++) HIT.noiseHit(L.eng, { dry: p }, t + i * rnd(0.025, 0.045), { type: 'highpass', f: 3000, peak: rnd(0.02, 0.05), tc: 0.003 });
      }
      return rnd(3, 10);
    },
  },
  chains: {
    ev: (L, t) => {
      const n = Math.floor(rnd(4, 9));
      for (let i = 0; i < n; i++) {
        const t0 = t + i * rnd(0.05, 0.13), f = rnd(1700, 3200);
        HIT.toneHit(L.eng, { dry: L.out }, t0, { f, peak: 0.022, tc: 0.035 }); HIT.toneHit(L.eng, { dry: L.out }, t0, { f: f * 2.7, peak: 0.01, tc: 0.02 });
      }
      return rnd(5, 13);
    },
  },
  flags: {
    bed: L => { L.fl = bed(L, 'pink', [filt(L.c, 'bandpass', 420, 1)], 0); },
    ev: (L, t) => {
      L.gust = (L.gust ?? 0) - 1;
      if (L.gust < -rnd(10, 40)) L.gust = rnd(20, 60);
      L.fl.gain.setTargetAtTime(L.gust > 0 ? rnd(0, 0.28) : 0, t, 0.02);
      return rnd(0.05, 0.1);
    },
  },
  chickens: {
    ev: (L, t) => {
      const c = L.c, p = c.createStereoPanner(); p.pan.value = rnd(-0.8, 0.8); p.connect(L.out);
      const bp = filt(c, 'bandpass', 1100, 2); bp.connect(p);
      const n = Math.floor(rnd(2, 6));
      for (let i = 0; i < n; i++) {
        const t0 = t + i * rnd(0.16, 0.28), f = rnd(430, 650), len = i === n - 1 && Math.random() < 0.4 ? 0.22 : 0.08;
        const o = osc(c, 'sawtooth', f, t0, t0 + len + 0.1); o.frequency.linearRampToValueAtTime(f * (len > 0.1 ? 1.3 : 0.85), t0 + len);
        o.connect(env(c, t0, 0.01, len, 0.03, 0.035)).connect(bp);
      }
      return rnd(2, 7);
    },
  },
  sheep: {
    ev: (L, t) => {
      const c = L.c, f = rnd(230, 300), len = rnd(0.5, 0.8);
      const o = osc(c, 'sawtooth', f, t, t + len + 0.3); o.frequency.linearRampToValueAtTime(f * 0.92, t + len);
      const trem = osc(c, 'sine', 7, t, t + len + 0.3), tg = gain(c, 0.4), g = env(c, t, 0.06, len, 0.1, 0.03);
      const mod = gain(c, 0.6); trem.connect(tg).connect(mod.gain);
      const mix = gain(c, 1); o.connect(filt(c, 'bandpass', 750, 3)).connect(mix); o.connect(filt(c, 'bandpass', 1350, 4)).connect(mix);
      mix.connect(mod).connect(g).connect(L.out);
      return rnd(9, 25);
    },
  },
  rain: {
    bed: L => { bed(L, 'white', [filt(L.c, 'bandpass', 3000, 0.4)], 0.09); bed(L, 'pink', [filt(L.c, 'lowpass', 900)], 0.12); },
    ev: (L, t) => { HIT.noiseHit(L.eng, { dry: L.out }, t, { type: 'highpass', f: 2200, peak: rnd(0.005, 0.03), tc: 0.002 }); return rnd(0.01, 0.05); },
  },
  thunder: {
    ev: (L, t) => {
      if (!L.n++) return rnd(6, 15);
      HIT.noiseHit(L.eng, { dry: L.out }, t, { type: 'highpass', f: 700, peak: 0.12, tc: 0.18 });
      HIT.noiseHit(L.eng, { dry: L.out }, t + 0.12, { kind: 'brown', type: 'lowpass', f: 160, a: 0.3, peak: 0.6, tc: 1.6 });
      return rnd(15, 40);
    },
  },
  scarabs: {
    ev: (L, t) => {
      const p = L.c.createStereoPanner(); p.pan.value = rnd(-0.9, 0.9); p.connect(L.out);
      for (let i = 0, n = Math.floor(rnd(6, 20)); i < n; i++) HIT.noiseHit(L.eng, { dry: p }, t + i * rnd(0.02, 0.05), { f: 4500, q: 3, peak: rnd(0.04, 0.09), tc: 0.002 });
      return rnd(1, 4);
    },
  },
  icecrack: {
    ev: (L, t) => {
      HIT.noiseHit(L.eng, { dry: L.out }, t, { type: 'highpass', f: 2000, peak: 0.08, tc: 0.01 });
      HIT.toneHit(L.eng, { dry: L.out }, t, { f: rnd(2800, 4000), f2: rnd(700, 1000), glide: 0.25, peak: 0.025, tc: 0.15 });
      return rnd(8, 22);
    },
  },
};

// ---------------------------------------------------------------- per-location recipes
// { k: layer, v: volume, when: 'day' | 'night', pan, rev, ...layer options }
export const RECIPES = {
  hh_tavern: [{ k: 'room' }, { k: 'fire', v: 0.9, pan: -0.4 }, { k: 'crowd', talkers: 6 }, { k: 'clinks' }, { k: 'creaks', v: 0.4 }],
  hh_square: [{ k: 'wind', v: 0.4 }, { k: 'fountain', v: 0.8 }, { k: 'crowd', v: 0.5, talkers: 3, outdoor: true, when: 'day' }, { k: 'birds', v: 0.6, when: 'day' },
    { k: 'crickets', v: 0.5, when: 'night' }, { k: 'owl', v: 0.5, when: 'night' }, { k: 'bell', v: 0.6 }, { k: 'flags', v: 0.3 }],
  hh_chapel: [{ k: 'room', v: 0.8 }, { k: 'fire', v: 0.2 }, { k: 'drips', v: 0.3 }, { k: 'hum', v: 0.4, notes: [48, 55] }, { k: 'wind', v: 0.2 }, { k: 'creaks', v: 0.2 }],
  hh_sewers: [{ k: 'stream', v: 0.8 }, { k: 'drips' }, { k: 'rats', v: 0.8 }, { k: 'room', v: 0.6 }, { k: 'bubbles', v: 0.25 }],
  wp_glade: [{ k: 'wind', v: 0.35 }, { k: 'leaves', v: 0.6 }, { k: 'stream', v: 0.6 }, { k: 'birds', when: 'day' }, { k: 'crickets', when: 'night' },
    { k: 'owl', v: 0.7, when: 'night' }, { k: 'frogs', v: 0.5, when: 'night' }, { k: 'chimes', v: 0.3 }, { k: 'bees', v: 0.4, when: 'day' }],
  wp_oak: [{ k: 'wind', v: 0.5 }, { k: 'leaves', v: 0.8 }, { k: 'creaks', v: 0.5 }, { k: 'birds', v: 0.6, when: 'day' }, { k: 'owl', v: 0.8, when: 'night' },
    { k: 'whispers', v: 0.2 }, { k: 'crickets', v: 0.5, when: 'night' }],
  wp_cottage: [{ k: 'fire', v: 0.7 }, { k: 'bubbles' }, { k: 'creaks', v: 0.4 }, { k: 'howl', v: 0.25 }, { k: 'owl', v: 0.6, when: 'night' }, { k: 'chimes', v: 0.4 }, { k: 'frogs', v: 0.4, when: 'night' }],
  gm_farm: [{ k: 'wind', v: 0.4 }, { k: 'chickens', when: 'day' }, { k: 'sheep', v: 0.7, when: 'day' }, { k: 'birds', v: 0.8, when: 'day' }, { k: 'crickets', when: 'night' },
    { k: 'bees', v: 0.5, when: 'day' }, { k: 'owl', v: 0.4, when: 'night' }, { k: 'creaks', v: 0.2 }],
  gm_stones: [{ k: 'wind', v: 0.6 }, { k: 'howl', v: 0.2 }, { k: 'hum', v: 0.6, notes: [40, 47] }, { k: 'chimes', v: 0.4 }, { k: 'whispers', v: 0.3 }, { k: 'crickets', v: 0.6, when: 'night' }],
  gm_crossroads: [{ k: 'fire', v: 0.8 }, { k: 'crickets', when: 'night' }, { k: 'wind', v: 0.4 }, { k: 'owl', v: 0.5, when: 'night' }, { k: 'birds', v: 0.5, when: 'day' },
    { k: 'creaks', v: 0.2 }, { k: 'crowd', v: 0.25, talkers: 2, outdoor: true }],
  sm_docks: [{ k: 'waves', v: 0.7 }, { k: 'lapping' }, { k: 'gulls', when: 'day' }, { k: 'gulls', v: 0.3, when: 'night' }, { k: 'creaks' }, { k: 'bell', v: 0.4 },
    { k: 'crowd', v: 0.35, talkers: 3, outdoor: true, when: 'day' }, { k: 'wind', v: 0.4 }, { k: 'chains', v: 0.3 }],
  sm_lighthouse: [{ k: 'waves' }, { k: 'wind', v: 0.7 }, { k: 'howl', v: 0.3 }, { k: 'gulls', v: 0.6 }, { k: 'fire', v: 0.25 }, { k: 'creaks', v: 0.2 }],
  sm_grotto: [{ k: 'waves', v: 0.5 }, { k: 'lapping', v: 0.8 }, { k: 'drips' }, { k: 'room', v: 0.6 }, { k: 'creaks', v: 0.4 }, { k: 'chains', v: 0.2 }, { k: 'tings', v: 0.2 }],
  ss_bazaar: [{ k: 'crowd', v: 0.8, talkers: 7, outdoor: true }, { k: 'wind', v: 0.3 }, { k: 'sandhiss', v: 0.3 }, { k: 'chimes', v: 0.5 }, { k: 'fire', v: 0.3 }, { k: 'flags', v: 0.4 }, { k: 'clinks', v: 0.4 }],
  ss_dunes: [{ k: 'wind', v: 0.8 }, { k: 'sandhiss' }, { k: 'howl', v: 0.3 }, { k: 'scarabs', v: 0.3 }, { k: 'crickets', v: 0.3, when: 'night' }],
  ss_tomb: [{ k: 'room' }, { k: 'drips', v: 0.3 }, { k: 'scarabs', v: 0.8 }, { k: 'whispers', v: 0.4 }, { k: 'fire', v: 0.3 }, { k: 'hum', v: 0.4, notes: [40] }],
  ff_hold: [{ k: 'fire', v: 0.8 }, { k: 'forge' }, { k: 'crowd', v: 0.4, talkers: 4 }, { k: 'room', v: 0.7 }, { k: 'howl', v: 0.25 }],
  ff_pass: [{ k: 'wind' }, { k: 'howl', v: 0.8 }, { k: 'icecrack', v: 0.5 }],
  ff_caverns: [{ k: 'drips' }, { k: 'tings', v: 0.8 }, { k: 'hum', v: 0.6, notes: [57, 64] }, { k: 'snore', big: true }, { k: 'room', v: 0.6 }, { k: 'icecrack', v: 0.2 }],
  bs_courtyard: [{ k: 'wind', v: 0.4 }, { k: 'flags', v: 0.8 }, { k: 'fountain', v: 0.5 }, { k: 'crowd', v: 0.3, talkers: 3, outdoor: true, when: 'day' }, { k: 'birds', v: 0.5, when: 'day' },
    { k: 'crickets', v: 0.4, when: 'night' }, { k: 'bell', v: 0.4 }, { k: 'chains', v: 0.2 }],
  bs_throne: [{ k: 'room' }, { k: 'fire', v: 0.5 }, { k: 'howl', v: 0.2 }, { k: 'creaks', v: 0.2 }],
  bs_dungeon: [{ k: 'room' }, { k: 'drips', v: 0.8 }, { k: 'chains', v: 0.8 }, { k: 'rats', v: 0.7 }, { k: 'fire', v: 0.4 }, { k: 'snore', v: 0.5 }],
  gr_wastes: [{ k: 'wind', v: 0.8 }, { k: 'howl', v: 0.4 }, { k: 'hum', v: 0.4, notes: [33, 40] }, { k: 'whispers', v: 0.3 }, { k: 'fire', v: 0.2 }, { k: 'tings', v: 0.2 }],
  gr_gate: [{ k: 'wind', v: 0.8 }, { k: 'howl', v: 0.6 }, { k: 'hum', v: 0.6, notes: [26, 33] }, { k: 'whispers', v: 0.4 }, { k: 'fire', v: 0.3 }, { k: 'chains', v: 0.2 }],
  gr_heart: [{ k: 'wind', v: 0.4 }, { k: 'hum', v: 0.7, notes: [38, 45, 50] }, { k: 'tings', v: 0.6 }, { k: 'chimes', v: 0.3 }, { k: 'whispers', v: 0.2 }],
};
export const INDOORS = new Set(['hh_tavern', 'hh_chapel', 'hh_sewers', 'wp_cottage', 'sm_grotto', 'ss_tomb', 'ff_hold', 'ff_caverns', 'bs_throne', 'bs_dungeon']);
export const WEATHER = {
  rain: [{ k: 'rain' }],
  storm: [{ k: 'rain', v: 1.3 }, { k: 'thunder' }, { k: 'wind', v: 0.6 }],
  snow: [{ k: 'wind', v: 0.6 }, { k: 'howl', v: 0.3 }],
  sandstorm: [{ k: 'sandhiss', v: 1.3 }, { k: 'wind' }, { k: 'howl', v: 0.5 }],
  ash: [{ k: 'wind', v: 0.5 }, { k: 'howl', v: 0.2 }],
  gloam: [{ k: 'hum', v: 0.5, notes: [26, 33] }, { k: 'whispers', v: 0.3 }],
};
export const AMB_KINDS = Object.keys(AMB);

// ---------------------------------------------------------------- runtime
class Layer {
  constructor(scene, spec) {
    this.scene = scene; this.spec = spec; this.def = AMB[spec.k];
    this.eng = scene.eng; this.c = scene.eng.ctx; this.stops = []; this.n = 0;
    this.on = scene.matches(spec);
    this.vol = spec.v ?? 1;
    this.out = gain(this.c, this.on ? this.vol : 0);
    this.out.connect(scene.ch.route(spec.pan ?? 0, spec.rev ?? 0.35).dry);
    this.t0 = scene.t0;
    this.next = scene.t0 + (this.def.ev ? rnd(0, 1.5) : 0);
    if (this.def.bed) this.def.bed(this);
  }
  setOn(on, t) { if (on === this.on) return; this.on = on; this.out.gain.setTargetAtTime(on ? this.vol : 0, t, 1.2); }
  run(tEnd) {
    if (!this.def.ev) return;
    for (let guard = 0; this.next < tEnd && guard < 200; guard++) {
      const t = this.next;
      const gap = this.on || this.def.bed ? this.def.ev(this, t) : rnd(0.5, 2);
      this.next = t + Math.max(0.005, gap || 1);
    }
  }
  stop(t) { for (const s of this.stops) { try { s.stop(t); } catch {} } }
}

/** One location's soundscape (plus weather) playing on the ambience bus. */
export class AmbScene {
  constructor(eng, recipe, { time = 'night', weather = 'clear', gain = 1, fadeIn = 2.5, indoors = false } = {}) {
    this.eng = eng; this.time = time; this.indoors = indoors;
    this.ch = new Channel(eng, eng.buses.amb, 0);
    this.ch.fade(gain, fadeIn);
    this.t0 = eng.offline ? 0 : eng.now() + 0.05;
    this.layers = recipe.filter(s => AMB[s.k]).map(s => new Layer(this, s));
    this.weatherLayers = [];
    this.setWeather(weather);
    eng.add(this);
  }
  matches(spec) { return !spec.when || (spec.when === 'day' ? DAY : NIGHT).includes(this.time); }
  run(tEnd) { for (const L of this.layers) L.run(tEnd); for (const L of this.weatherLayers) L.run(tEnd); }
  setTime(time) {
    this.time = time;
    const t = this.eng.now();
    for (const L of this.layers) L.setOn(this.matches(L.spec), t);
  }
  setWeather(kind) {
    if (kind === this.weather) return;
    this.weather = kind;
    const t = this.eng.offline ? 0 : this.eng.now();
    for (const L of this.weatherLayers) { L.out.gain.setTargetAtTime(0, t, 1); L.stop(t + 6); }
    this.weatherLayers = [];
    let list = WEATHER[kind] || [];
    if (this.indoors) list = list.filter(s => s.k === 'rain' || s.k === 'thunder').map(s => ({ ...s, v: (s.v ?? 1) * 0.3 }));
    this.t0 = t + 0.05;
    this.weatherLayers = list.map(s => new Layer(this, s));
    for (const L of this.weatherLayers) { L.out.gain.setValueAtTime(0, t); L.out.gain.setTargetAtTime(L.vol, t, 1.5); }
  }
  stop(fade = 2) {
    if (this.stopped) return;
    this.stopped = true;
    const t = this.eng.offline ? 0 : this.eng.now();
    this.ch.fade(0, fade, t);
    for (const L of [...this.layers, ...this.weatherLayers]) L.stop(t + fade + 0.2);
    const kill = () => this.eng.remove(this);
    if (this.eng.offline) kill(); else setTimeout(kill, fade * 1000 + 100);
    this.ch.dispose(fade + 4);
  }
}
