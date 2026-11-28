// Lanternfall - audio engine. Everything you hear is synthesised live with Web Audio: no sound files.
// Four buses (music, fanfare, ambience, effects), each with its own reverb, feed a gentle master
// compressor. A small look-ahead scheduler drives "jobs" (song players, ambience layers) so music
// loops seamlessly and the same code can render offline for tests.

export const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);

const BASE = { music: 0.42, fan: 0.55, amb: 0.5, sfx: 0.75 };          // internal mix, before the player's sliders

function makeIR(ctx, sec, decay) {
  const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(2, len, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += ((Math.random() * 2 - 1) - lp) * (0.75 - 0.6 * t);          // the tail gets darker as it fades
      d[i] = lp * Math.pow(1 - t, decay) * Math.min(1, i / (sr * 0.008));
    }
  }
  return b;
}

function makeNoise(ctx, kind, sec = 4) {
  const sr = ctx.sampleRate, len = Math.floor(sr * sec), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0;
  for (let i = 0; i < len; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'white') d[i] = w * 0.5;
    else if (kind === 'pink') {                                           // Paul Kellet's pink filter
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    } else { br = (br + 0.02 * w) / 1.02; d[i] = br * 3.2; }              // brown
  }
  // crossfade the ends so the loop has no click
  const X = Math.floor(sr * 0.05);
  for (let i = 0; i < X; i++) { const k = i / X; d[i] = d[i] * k + d[len - X + i] * (1 - k); }
  return b;
}

/** A pair of gains (dry + reverb send) that a song or ambience scene plays through, so it can fade as one. */
export class Channel {
  constructor(eng, bus, gain = 1) {
    const c = eng.ctx;
    this.eng = eng;
    this.g = c.createGain(); this.g.gain.value = gain; this.g.connect(bus.in);
    this.s = c.createGain(); this.s.gain.value = gain; this.s.connect(bus.send);
    this.routes = new Map();
  }
  /** Output point for a voice: { dry, send } with this pan and reverb amount (cached). */
  route(pan = 0, rev = 0.3) {
    const k = `${pan.toFixed(2)}|${rev.toFixed(2)}`;
    let r = this.routes.get(k);
    if (!r) {
      const c = this.eng.ctx;
      const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(this.g);
      const sg = c.createGain(); sg.gain.value = rev; sg.connect(this.s);
      const inp = c.createGain(); inp.connect(p); inp.connect(sg);
      r = { dry: inp, send: null };                                         // voices connect to dry only; it splits itself
      this.routes.set(k, r);
    }
    return r;
  }
  fade(to, sec, t = this.eng.ctx.currentTime) {
    for (const p of [this.g.gain, this.s.gain]) {
      p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(to, t + Math.max(0.01, sec));
    }
  }
  dispose(afterSec = 0) {
    const kill = () => { try { this.g.disconnect(); this.s.disconnect(); } catch {} };
    if (this.eng.offline) return;
    afterSec ? setTimeout(kill, afterSec * 1000) : kill();
  }
}

export class AudioEngine {
  constructor(ctx = null) {
    this.ctx = ctx;
    this.offline = !!ctx && typeof OfflineAudioContext !== 'undefined' && ctx instanceof OfflineAudioContext;
    this.jobs = new Set();
    this.buses = {};
    this.cache = new Map();
    this.vol = { master: 1, music: 1, amb: 1, sfx: 1, fan: 1 };
  }
  get ready() { return !!this.master; }

  init() {
    if (this.master) return this;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!this.ctx) { if (!AC) return this; this.ctx = new AC({ latencyHint: 'playback' }); }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 14; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.35;
    this.master.connect(comp).connect(c.destination);
    const bus = (name, irSec, decay) => {
      const out = c.createGain(); out.gain.value = BASE[name];
      const duckA = c.createGain(), duckB = c.createGain();
      out.connect(duckA).connect(duckB).connect(this.master);
      const inp = c.createGain(); inp.connect(out);
      const send = c.createGain(); const conv = c.createConvolver(); conv.buffer = makeIR(c, irSec, decay);
      send.connect(conv).connect(out);
      this.buses[name] = { name, in: inp, send, out, duckA, duckB };
    };
    bus('music', 2.6, 2.4); bus('fan', 2.8, 2.2); bus('amb', 1.8, 3); bus('sfx', 1.3, 3);
    this.noise = { white: makeNoise(c, 'white'), pink: makeNoise(c, 'pink'), brown: makeNoise(c, 'brown') };
    if (!this.offline) this.timer = setInterval(() => this.tick(), 25);
    return this;
  }
  unlock() { if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {}); }
  now() { return this.ctx.currentTime; }

  setVolume(name, v) {
    this.vol[name] = v;
    if (!this.master) return;
    const t = this.now();
    if (name === 'master') this.master.gain.setTargetAtTime(0.9 * v, t, 0.08);
    else if (this.buses[name]) this.buses[name].out.gain.setTargetAtTime(BASE[name] * v, t, 0.08);
  }
  /** Turn music + ambience down (which = 'A' for narration, 'B' for fanfares). */
  duck(which, level, tc = 0.25) {
    if (!this.master) return;
    const t = this.now();
    for (const n of ['music', 'amb']) this.buses[n][which === 'A' ? 'duckA' : 'duckB'].gain.setTargetAtTime(level, t, tc);
  }

  add(job) { this.jobs.add(job); if (!this.offline) job.run(this.now() + 0.4); return job; }
  remove(job) { this.jobs.delete(job); }
  tick() {
    const tEnd = this.ctx.currentTime + 0.4;
    for (const j of [...this.jobs]) { try { j.run(tEnd); } catch (e) { console.warn('audio job failed', e); this.jobs.delete(j); } }
  }
  /** Offline rendering: schedule everything up to tEnd at once. */
  advance(tEnd) { for (const j of [...this.jobs]) j.run(tEnd); }

  /** A looping noise source starting at t. */
  noiseSrc(kind, t, dur = null) {
    const s = this.ctx.createBufferSource(); s.buffer = this.noise[kind]; s.loop = true;
    s.start(t, Math.random() * 3.5);
    if (dur != null) s.stop(t + dur);
    return s;
  }
}
