// Lanternfall - synthesised instruments. Each instrument is { pan, rev, play(eng, out, t, midi, dur, vel, opts) }
// where out is a Channel route and dur is in seconds. Sounds are built from oscillators, filtered noise,
// Karplus-Strong plucks (lute, harp, oud...) and additive bell partials, in a late-90s console-orchestra spirit.

import { midiFreq as F } from './engine.js';

// ---------------------------------------------------------------- helpers
function oscs(c, type, f, t, dets) {
  return dets.map(d => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = d; o.start(t); return o; });
}
/** ADSR on a gain param; returns the time the voice can be stopped. */
function adsr(p, t, dur, a, d, s, r, peak) {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(peak, t + a);
  p.setTargetAtTime(peak * s, t + a, Math.max(0.005, d / 3));
  const te = t + Math.max(dur, a + 0.01);
  p.setTargetAtTime(0, te, Math.max(0.01, r / 4));
  return te + r * 1.6 + 0.05;
}
function vib(c, list, t, rate, cents, delay, end) {
  const l = c.createOscillator(); l.frequency.value = rate * (0.94 + Math.random() * 0.12);
  const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0, t + delay); g.gain.linearRampToValueAtTime(cents, t + delay + 0.35);
  l.connect(g); for (const o of list) g.connect(o.detune);
  l.start(t); l.stop(end);
}
function filt(c, type, f, q = 0.7) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(18000, Math.max(20, f)); b.Q.value = q; return b; }
function gain(c, v = 1) { const g = c.createGain(); g.gain.value = v; return g; }
const stop = (list, t) => list.forEach(o => o.stop(t));

/** Karplus-Strong plucked string, rendered once per pitch and cached. */
function ksBuffer(e, m, bright, t60, sec) {
  const key = `ks|${m}|${bright}|${t60}|${sec}`;
  let v = e.cache.get(key);
  if (v) return v;
  const c = e.ctx, sr = c.sampleRate, f = F(m), N = Math.max(2, Math.floor(sr / f)), f0 = sr / (N - (0.5 - 0.42 * bright));
  const len = Math.floor(sr * sec), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(N), s = 0.5 - 0.42 * bright;
  let lp = 0, mx = 0;
  for (let i = 0; i < N; i++) { lp += ((Math.random() * 2 - 1) - lp) * (0.12 + 0.88 * bright); line[i] = lp; mx = Math.max(mx, Math.abs(lp)); }
  for (let i = 0; i < N; i++) line[i] /= mx || 1;
  const loss = Math.pow(10, -3 / (f0 * t60));
  let idx = 0;
  for (let i = 0; i < len; i++) {
    const nx = idx + 1 === N ? 0 : idx + 1, v0 = line[idx];
    d[i] = v0;
    line[idx] = loss * (v0 * (1 - s) + line[nx] * s);
    idx = nx;
  }
  const fadeN = Math.min(len, Math.floor(sr * 0.08));
  for (let i = 0; i < fadeN; i++) d[len - 1 - i] *= i / fadeN;
  v = { b, rate: f / f0 };
  e.cache.set(key, v);
  return v;
}
function pluck(cfg) {
  return {
    pan: cfg.pan ?? 0, rev: cfg.rev ?? 0.3,
    play(e, o, t, m, dur, vel, op = {}) {
      const c = e.ctx, { b, rate } = ksBuffer(e, m, cfg.bright, cfg.t60, cfg.sec);
      const src = c.createBufferSource(); src.buffer = b; src.playbackRate.value = rate;
      const g = gain(c, 0);
      g.gain.setValueAtTime(cfg.peak * vel, t);
      let end = t + cfg.sec / rate;
      if (cfg.damp || op.damp) { g.gain.setTargetAtTime(0, t + dur, 0.05); end = Math.min(end, t + dur + 0.4); }
      let node = src;
      if (cfg.lp) { const f = filt(c, 'lowpass', cfg.lp); node.connect(f); node = f; }
      if (cfg.body) { const f = filt(c, 'peaking', cfg.body, 1.2); f.gain.value = 5; node.connect(f); node = f; }
      node.connect(g); g.connect(o.dry);
      src.start(t); src.stop(end);
    },
  };
}
/** Additive bell/mallet voice. */
function bell(cfg) {
  return {
    pan: cfg.pan ?? 0, rev: cfg.rev ?? 0.45,
    play(e, o, t, m, dur, vel) {
      const c = e.ctx, f = cfg.fixed || F(m) * (cfg.mul || 1), out = gain(c, 1); out.connect(o.dry);
      let end = t;
      cfg.ratios.forEach((r, i) => {
        const fr = f * r; if (fr > 16000) return;
        const os = c.createOscillator(); os.type = 'sine'; os.frequency.value = fr;
        const g = gain(c, 0), dk = cfg.decays[i] * (cfg.scale ? Math.pow(440 / f, 0.25) : 1);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(cfg.amps[i] * cfg.peak * vel, t + 0.003);
        g.gain.setTargetAtTime(0, t + 0.003, dk / 6.9);
        os.connect(g).connect(out); os.start(t); os.stop(t + dk + 0.1); end = Math.max(end, t + dk);
      });
    },
  };
}

function noiseHit(e, o, t, { kind = 'white', type = 'bandpass', f = 1000, q = 0.7, peak = 0.3, tc = 0.05, a = 0.001, f2 = null, glide = 0.1 }) {
  const c = e.ctx, s = e.noiseSrc(kind, t, a + tc * 7 + 0.05), fl = filt(c, type, f, q), g = gain(c, 0);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + glide);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tc);
  s.connect(fl).connect(g).connect(o.dry);
}
function toneHit(e, o, t, { type = 'sine', f, f2 = null, glide = 0.05, peak = 0.4, tc = 0.1, a = 0.002 }) {
  const c = e.ctx, os = c.createOscillator(); os.type = type; os.frequency.setValueAtTime(f, t);
  if (f2) os.frequency.exponentialRampToValueAtTime(f2, t + glide);
  const g = gain(c, 0); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tc);
  os.connect(g).connect(o.dry); os.start(t); os.stop(t + a + tc * 7 + 0.05);
}
export const HIT = { noiseHit, toneHit };

// ---------------------------------------------------------------- the orchestra
function bowed({ dets, lp, lpVel = 0.5, a, r, peak, vibR = 5.2, vibC = 8, vibD = 0.25, pan = 0, rev = 0.45, body = 0 }) {
  return {
    pan, rev,
    play(e, o, t, m, dur, vel, op = {}) {
      const c = e.ctx, f = F(m);
      const os = oscs(c, 'sawtooth', f, t, dets);
      const fl = filt(c, 'lowpass', (f * lp[0] + lp[1]) * (1 - lpVel + lpVel * vel * 1.1), 0.5);
      const g = gain(c, 0);
      const end = adsr(g.gain, t, dur, op.a ?? a, 0.4, 0.85, op.r ?? r, peak * vel);
      os.forEach(x => x.connect(fl));
      let node = fl;
      if (body) { const b = filt(c, 'peaking', body, 1); b.gain.value = 4; fl.connect(b); node = b; }
      node.connect(g).connect(o.dry);
      if (vibC) vib(c, os, t, vibR, vibC, vibD, end);
      stop(os, end);
    },
  };
}
function blown({ wave = 'sine', harm = [[1, 1]], breath = 1, a = 0.06, r = 0.16, peak = 0.09, vibR = 5, vibC = 9, vibD = 0.22, scoop = 0, pan = 0, rev = 0.45, lp = null }) {
  return {
    pan, rev,
    play(e, o, t, m, dur, vel) {
      const c = e.ctx, f = F(m), g = gain(c, 0), list = [];
      const end = adsr(g.gain, t, dur, a, 0.2, 0.85, r, peak * vel);
      let dest = g;
      if (lp) { const fl = filt(c, 'lowpass', f * lp[0] + lp[1], 0.8); fl.connect(g); dest = fl; }
      for (const [ratio, amp] of harm) {
        const os = c.createOscillator(); os.type = ratio === 1 ? wave : 'sine'; os.frequency.value = f * ratio;
        if (scoop) { os.detune.setValueAtTime(-scoop, t); os.detune.linearRampToValueAtTime(0, t + 0.12); }
        const hg = gain(c, amp); os.connect(hg).connect(dest); os.start(t); list.push(os);
      }
      if (breath) {                                                           // breath noise around the pitch
        const n = e.noiseSrc('pink', t, end - t), bp = filt(c, 'bandpass', Math.min(9000, f * 2), 1.4), bg = gain(c, 0);
        bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(0.5 * breath * vel, t + 0.03); bg.gain.setTargetAtTime(0.16 * breath * vel, t + 0.05, 0.08);
        bg.gain.setTargetAtTime(0, t + dur, 0.05);
        n.connect(bp).connect(bg).connect(g);
      }
      g.connect(o.dry);
      if (vibC) vib(c, list, t, vibR, vibC, vibD, end);
      stop(list, end);
    },
  };
}
function brassy({ dets = [-5, 5], open = [2.5, 4.5], settle = 2.6, a = 0.045, r = 0.22, peak = 0.04, pan = 0.15, rev = 0.4 }) {
  return {
    pan, rev,
    play(e, o, t, m, dur, vel, op = {}) {
      const c = e.ctx, f = F(m), os = oscs(c, 'sawtooth', f, t, dets);
      const fl = filt(c, 'lowpass', f * 1.2 + 200, 0.9), top = Math.min(9000, f * (open[0] + open[1] * vel) + 500);
      fl.frequency.setValueAtTime(f * 1.2 + 200, t); fl.frequency.linearRampToValueAtTime(top, t + (op.a ?? a) + 0.03);
      fl.frequency.setTargetAtTime(Math.min(8000, f * settle + 400), t + (op.a ?? a) + 0.05, 0.25);
      const g = gain(c, 0), end = adsr(g.gain, t, dur, op.a ?? a, 0.3, 0.82, r, peak * vel);
      os.forEach(x => x.connect(fl)); fl.connect(g).connect(o.dry);
      vib(c, os, t, 5, 6, 0.35, end);
      stop(os, end);
    },
  };
}
function choir({ formants, peak = 0.5, a = 0.45, r = 1.1, pan = 0, rev = 0.6 }) {
  return {
    pan, rev,
    play(e, o, t, m, dur, vel, op = {}) {
      const c = e.ctx, f = F(m), os = oscs(c, 'sawtooth', f, t, [-11, 0, 10]);
      const sum = gain(c, 1), g = gain(c, 0);
      os.forEach(x => x.connect(sum));
      const shift = Math.pow(f / 260, 0.12);
      for (const [ff, amp, q] of formants) { const b = filt(c, 'bandpass', ff * shift, q), bg = gain(c, amp); sum.connect(b).connect(bg).connect(g); }
      const end = adsr(g.gain, t, dur, op.a ?? a, 0.5, 0.9, op.r ?? r, peak * vel);
      g.connect(o.dry);
      vib(c, os, t, 4.8, 11, 0.3, end);
      stop(os, end);
    },
  };
}

export const INST = {
  // strings
  strings: bowed({ dets: [-8, 0, 7], lp: [3.2, 500], a: 0.3, r: 0.75, peak: 0.03, pan: -0.15, rev: 0.5 }),
  spic: { pan: -0.25, rev: 0.3, play(e, o, t, m, dur, vel) {
    const c = e.ctx, f = F(m), os = oscs(c, 'sawtooth', f, t, [-6, 6]), fl = filt(c, 'lowpass', f * 4 + 900, 0.6), g = gain(c, 0);
    const end = adsr(g.gain, t, Math.min(dur, 0.1), 0.006, 0.07, 0.35, 0.09, 0.045 * vel);
    os.forEach(x => x.connect(fl)); fl.connect(g).connect(o.dry); stop(os, end);
  } },
  violin: bowed({ dets: [-3, 4], lp: [5, 1000], a: 0.07, r: 0.3, peak: 0.042, vibR: 5.6, vibC: 14, vibD: 0.2, pan: 0.1, rev: 0.45, body: 2800 }),
  fiddle: bowed({ dets: [-4, 3], lp: [6.5, 1200], a: 0.018, r: 0.12, peak: 0.04, vibR: 6, vibC: 9, vibD: 0.12, pan: 0.1, rev: 0.28, body: 3200 }),
  cello: bowed({ dets: [-4, 4], lp: [3, 300], a: 0.09, r: 0.4, peak: 0.05, vibR: 5, vibC: 10, vibD: 0.25, pan: -0.1, rev: 0.45, body: 900 }),
  bass: { pan: 0, rev: 0.2, play(e, o, t, m, dur, vel, op = {}) {
    const c = e.ctx, f = F(m), os = oscs(c, 'sawtooth', f, t, [0]), sub = oscs(c, 'sine', f, t, [0]);
    const fl = filt(c, 'lowpass', 360 + f * 1.5, 0.6), g = gain(c, 0), gs = gain(c, 1.4);
    const end = adsr(g.gain, t, dur, op.a ?? 0.04, 0.3, 0.8, 0.25, 0.06 * vel);
    os[0].connect(fl); sub[0].connect(gs).connect(g); fl.connect(g); g.connect(o.dry); stop([...os, ...sub], end);
  } },
  pizz: pluck({ bright: 0.3, t60: 0.45, sec: 0.7, peak: 0.34, pan: -0.2, rev: 0.35, lp: 3000 }),
  pbass: pluck({ bright: 0.22, t60: 1.4, sec: 1.6, peak: 0.5, lp: 900, rev: 0.15 }),
  // winds
  flute: blown({ harm: [[1, 1], [2, 0.12], [3, 0.04]], breath: 0.06, peak: 0.085, pan: 0.2, rev: 0.5 }),
  whistle: blown({ harm: [[1, 1], [2, 0.18]], breath: 0.09, a: 0.02, peak: 0.07, vibC: 7, vibD: 0.15, pan: 0.2, rev: 0.3 }),
  ney: blown({ harm: [[1, 1], [2, 0.2], [3, 0.08]], breath: 0.2, a: 0.1, peak: 0.08, vibC: 16, vibR: 4.6, scoop: 45, pan: 0.15, rev: 0.6 }),
  reed: blown({ wave: 'square', harm: [[1, 1]], breath: 0.02, a: 0.04, peak: 0.032, lp: [2.6, 300], vibC: 7, pan: 0.15, rev: 0.4 }),
  bassoon: blown({ wave: 'sawtooth', harm: [[1, 1]], breath: 0.02, a: 0.05, peak: 0.05, lp: [2.2, 150], vibC: 6, pan: -0.15, rev: 0.35 }),
  accordion: { pan: 0.1, rev: 0.3, play(e, o, t, m, dur, vel) {
    const c = e.ctx, f = F(m), os = [...oscs(c, 'square', f, t, [-13, 12]), ...oscs(c, 'sawtooth', f, t, [0])];
    const fl = filt(c, 'lowpass', f * 3.5 + 600, 0.7), g = gain(c, 0), end = adsr(g.gain, t, dur, 0.04, 0.1, 0.95, 0.1, 0.02 * vel);
    os.forEach(x => x.connect(fl)); fl.connect(g).connect(o.dry); stop(os, end);
  } },
  // brass
  brass: brassy({}),
  horn: brassy({ open: [1.6, 2.2], settle: 1.9, a: 0.08, peak: 0.048, pan: -0.1, rev: 0.55 }),
  trumpet: brassy({ dets: [-3, 3], open: [4, 6], settle: 4.5, a: 0.025, peak: 0.034, pan: 0.2, rev: 0.35 }),
  // voices + keys
  choir: choir({ formants: [[800, 1, 6], [1150, 0.5, 8], [2900, 0.22, 10]], peak: 0.55 }),
  choirM: choir({ formants: [[320, 1, 5], [870, 0.35, 7], [2240, 0.12, 9]], peak: 0.6, a: 0.35, rev: 0.5 }),
  organ: { pan: 0, rev: 0.6, play(e, o, t, m, dur, vel) {
    const c = e.ctx, f = F(m), g = gain(c, 0), list = [];
    const end = adsr(g.gain, t, dur, 0.035, 0.1, 1, 0.16, 0.04 * vel);
    [[0.5, 0.3], [1, 0.7], [2, 0.45], [3, 0.2], [4, 0.16], [6, 0.06]].forEach(([r, a]) => {
      if (f * r > 12000) return;
      const os = c.createOscillator(); os.frequency.value = f * r; const hg = gain(c, a); os.connect(hg).connect(g); os.start(t); list.push(os);
    });
    g.connect(o.dry); stop(list, end);
  } },
  drone: { pan: 0, rev: 0.6, play(e, o, t, m, dur, vel) {
    const c = e.ctx, f = F(m), os = [...oscs(c, 'sawtooth', f, t, [-6, 6]), ...oscs(c, 'sine', f / 2, t, [0])];
    const fl = filt(c, 'lowpass', f * 1.6 + 180, 0.7), g = gain(c, 0), end = adsr(g.gain, t, dur, 2.2, 0.5, 1, 2.5, 0.03 * vel);
    os.forEach(x => x.connect(fl)); fl.connect(g).connect(o.dry); stop(os, end);
  } },
  glass: { pan: 0, rev: 0.75, play(e, o, t, m, dur, vel) {
    const c = e.ctx, f = F(m), os = [...oscs(c, 'sine', f, t, [-4, 4]), ...oscs(c, 'triangle', f * 2, t, [7])];
    const g = gain(c, 0), end = adsr(g.gain, t, dur, 1.4, 0.5, 0.9, 2.2, 0.045 * vel);
    os.forEach(x => x.connect(g)); g.connect(o.dry); stop(os, end);
  } },
  // plucked
  lute: pluck({ bright: 0.5, t60: 2.0, sec: 2.4, peak: 0.3, lp: 4200, body: 400, pan: -0.15 }),
  guitar: pluck({ bright: 0.42, t60: 2.4, sec: 2.6, peak: 0.28, lp: 3600, body: 220, pan: -0.15 }),
  harp: pluck({ bright: 0.72, t60: 3.2, sec: 3.4, peak: 0.24, lp: 6000, pan: -0.1, rev: 0.5 }),
  oud: pluck({ bright: 0.6, t60: 1.5, sec: 1.8, peak: 0.3, lp: 3400, body: 300, pan: 0.1 }),
  dulcimer: pluck({ bright: 0.95, t60: 2.2, sec: 2.4, peak: 0.18, pan: 0.15, rev: 0.4 }),
  // mallets + bells
  celesta: bell({ ratios: [1, 2, 3], decays: [1.1, 0.45, 0.2], amps: [1, 0.3, 0.12], peak: 0.07, rev: 0.55 }),
  glock: bell({ ratios: [1, 2.76, 5.4], decays: [1.7, 0.55, 0.25], amps: [1, 0.35, 0.18], peak: 0.06, rev: 0.6 }),
  musicbox: bell({ ratios: [1, 3, 4.2], decays: [1.4, 0.35, 0.18], amps: [1, 0.22, 0.12], peak: 0.07, rev: 0.6, pan: 0.05 }),
  bell: bell({ ratios: [0.5, 1, 1.2, 1.5, 2, 2.5, 3, 4.2], decays: [6, 5, 3.5, 2.8, 2.2, 1.6, 1.2, 0.8], amps: [0.6, 1, 0.45, 0.3, 0.4, 0.2, 0.15, 0.1], peak: 0.05, rev: 0.7 }),
  // percussion (pitch ignored unless tuned)
  timpani: { pan: -0.1, rev: 0.45, play(e, o, t, m, dur, vel) {
    const f = F(m);
    toneHit(e, o, t, { f: f * 1.4, f2: f, glide: 0.06, peak: 0.5 * vel, tc: 0.45 });
    toneHit(e, o, t, { type: 'triangle', f: f * 1.5, peak: 0.12 * vel, tc: 0.2 });
    noiseHit(e, o, t, { type: 'lowpass', f: 500, peak: 0.25 * vel, tc: 0.05 });
  } },
  bigdrum: { pan: 0, rev: 0.5, play(e, o, t, m, dur, vel) {
    toneHit(e, o, t, { f: 78, f2: 44, glide: 0.18, peak: 0.75 * vel, tc: 0.22 });
    noiseHit(e, o, t, { type: 'lowpass', f: 220, peak: 0.35 * vel, tc: 0.05 });
  } },
  frame: { pan: 0.05, rev: 0.3, play(e, o, t, m, dur, vel) {
    toneHit(e, o, t, { f: 110, f2: 70, glide: 0.08, peak: 0.5 * vel, tc: 0.09 });
    noiseHit(e, o, t, { f: 420, q: 1, peak: 0.22 * vel, tc: 0.03 });
  } },
  snare: { pan: 0.1, rev: 0.3, play(e, o, t, m, dur, vel) {
    noiseHit(e, o, t, { type: 'highpass', f: 1200, peak: 0.3 * vel, tc: 0.05 });
    toneHit(e, o, t, { type: 'triangle', f: 190, peak: 0.22 * vel, tc: 0.03 });
  } },
  shaker: { pan: 0.3, rev: 0.2, play(e, o, t, m, dur, vel) { noiseHit(e, o, t, { type: 'highpass', f: 5500, peak: 0.12 * vel, a: 0.012, tc: 0.03 }); } },
  tamb: { pan: 0.35, rev: 0.25, play(e, o, t, m, dur, vel) {
    noiseHit(e, o, t, { type: 'highpass', f: 6500, peak: 0.13 * vel, tc: 0.07 });
    toneHit(e, o, t, { f: 7200, peak: 0.02 * vel, tc: 0.08 }); toneHit(e, o, t, { f: 9300, peak: 0.015 * vel, tc: 0.06 });
  } },
  dum: { pan: -0.05, rev: 0.25, play(e, o, t, m, dur, vel) {
    toneHit(e, o, t, { f: 135, f2: 92, glide: 0.06, peak: 0.55 * vel, tc: 0.12 });
    noiseHit(e, o, t, { type: 'lowpass', f: 400, peak: 0.15 * vel, tc: 0.03 });
  } },
  tek: { pan: 0.15, rev: 0.25, play(e, o, t, m, dur, vel) {
    noiseHit(e, o, t, { f: 3800, q: 2, peak: 0.32 * vel, tc: 0.02 });
    toneHit(e, o, t, { f: 680, peak: 0.12 * vel, tc: 0.02 });
  } },
  zil: bell({ fixed: 2650, ratios: [1, 1.47, 2.09, 2.56], decays: [1.6, 1.1, 0.8, 0.6], amps: [1, 0.6, 0.4, 0.3], peak: 0.03, rev: 0.5, pan: 0.25 }),
  crash: { pan: 0.2, rev: 0.4, play(e, o, t, m, dur, vel) {
    noiseHit(e, o, t, { type: 'highpass', f: 3500, peak: 0.22 * vel, tc: 0.6 });
    noiseHit(e, o, t, { f: 8000, q: 1.5, peak: 0.08 * vel, tc: 0.9 });
  } },
  swell: { pan: 0, rev: 0.5, play(e, o, t, m, dur, vel) {
    const c = e.ctx, s = e.noiseSrc('white', t, dur + 0.1), fl = filt(c, 'highpass', 2500), g = gain(c, 0);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2 * vel, t + dur); g.gain.setTargetAtTime(0, t + dur, 0.02);
    fl.frequency.setValueAtTime(5000, t); fl.frequency.exponentialRampToValueAtTime(1500, t + dur);
    s.connect(fl).connect(g).connect(o.dry);
  } },
  anvil: { pan: 0.25, rev: 0.45, play(e, o, t, m, dur, vel) {
    [[1, 1, 1.1], [2.42, 0.55, 0.8], [3.9, 0.4, 0.55], [5.6, 0.25, 0.35]].forEach(([r, a, d]) => toneHit(e, o, t, { f: 1250 * r, peak: 0.06 * a * vel, tc: d / 5 }));
    noiseHit(e, o, t, { f: 4000, q: 1, peak: 0.15 * vel, tc: 0.01 });
  } },
  stomp: { pan: 0, rev: 0.3, play(e, o, t, m, dur, vel) {
    toneHit(e, o, t, { f: 95, f2: 50, glide: 0.08, peak: 0.6 * vel, tc: 0.08 });
    noiseHit(e, o, t, { type: 'lowpass', f: 600, peak: 0.25 * vel, tc: 0.03 });
  } },
  clap: { pan: -0.2, rev: 0.35, play(e, o, t, m, dur, vel) {
    for (const d of [0, 0.011, 0.022]) noiseHit(e, o, t + d, { f: 1400, q: 0.9, peak: 0.25 * vel, tc: d === 0.022 ? 0.06 : 0.006 });
  } },
  wood: { pan: 0.2, rev: 0.3, play(e, o, t, m, dur, vel) { toneHit(e, o, t, { f: 980, peak: 0.25 * vel, tc: 0.025 }); toneHit(e, o, t, { type: 'triangle', f: 1960, peak: 0.06 * vel, tc: 0.012 }); } },
  tri: bell({ fixed: 1850, ratios: [1, 1.64, 2.33, 3.1], decays: [1.6, 1.0, 0.6, 0.4], amps: [1, 0.5, 0.3, 0.2], peak: 0.03, rev: 0.5, pan: 0.3 }),
};
