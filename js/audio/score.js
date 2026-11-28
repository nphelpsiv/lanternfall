// Lanternfall - a tiny score language and the player that loops songs seamlessly.
//
// A song is { bpm, beats (per bar), bars, chords, tracks[] }.
//   chords: "Dm Bb:2 C:2 | A" - one token per chord, ":n" = length in beats (default: one bar), "|" is decoration.
// Track types (all accept bars:[from,to) to limit where they play, vel, pan, rev, tail):
//   pad    chord held for each chord change, voiced near octave `oct`
//   bass   `rhythm` per bar: x root, f fifth, o octave, 3 third, . rest ('|' separates bar variants)
//   arp    `pattern` "0 1 2 . -1 b" of chord-tone indexes stepped every `step` beats
//   strum  `rhythm` per bar: x/d down, u up, . rest
//   drum   `pat` per bar: . rest, o soft, x normal, X accent, 1-9 velocity; `note` (name or 'root')
//   mel    `notes` "D4/1.5 A4/.5 | r/1 ~/1 [D4,F#4]/2 G4/1!" placed at bar `at` (number or list),
//          `inst` may be a list, with `shift` semitones per instrument.

import { Channel } from './engine.js';
import { INST } from './instruments.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function pcOf(s) { let v = PC[s[0]]; for (const ch of s.slice(1)) v += ch === '#' ? 1 : ch === 'b' ? -1 : 0; return (v + 12) % 12; }
export function nm(s) {
  const m = /^([A-G])([#b]*)(-?\d)$/.exec(s);
  if (!m) throw new Error(`bad note "${s}"`);
  let v = PC[m[1]];
  for (const ch of m[2]) v += ch === '#' ? 1 : -1;
  return v + 12 * (+m[3] + 1);
}

const QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus2: [0, 2, 7], sus4: [0, 5, 7],
  dim: [0, 3, 6], aug: [0, 4, 8], 5: [0, 7], add9: [0, 4, 7, 14], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], dim7: [0, 3, 6, 9], m7b5: [0, 3, 6, 10],
};
export function parseChord(tok) {
  const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(tok);
  if (!m || !(m[2] in QUAL)) throw new Error(`bad chord "${tok}"`);
  const root = pcOf(m[1]);
  return { name: tok, root, ivs: QUAL[m[2]], bass: m[3] ? pcOf(m[3]) : root };
}

function parseChords(str, bpb, warn) {
  const out = [];
  let b = 0;
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|') { if (b % bpb) warn.push(`chords: bar line at beat ${b}`); continue; }
    const [name, len] = tok.split(':');
    const d = len ? +len : bpb;
    out.push({ start: b, end: b + d, ...parseChord(name) });
    b += d;
  }
  return { list: out, len: b };
}

/** Melody string -> [{ b, notes[], d, v }] and its length in beats. */
export function parseMel(str, bpb, warn, label = '') {
  const out = [];
  let b = 0, last = 1, bar = 0;
  for (const raw of str.trim().split(/\s+/)) {
    if (raw === '|') {
      bar++;
      if (Math.abs(b - bar * bpb) > 1e-6) { warn.push(`${label}: bar ${bar} ends at beat ${+(b - (bar - 1) * bpb).toFixed(3)} of ${bpb}`); b = bar * bpb; }
      continue;
    }
    let tok = raw, v = 1;
    if (tok.endsWith('!')) { v = 1.25; tok = tok.slice(0, -1); } else if (tok.endsWith('?')) { v = 0.65; tok = tok.slice(0, -1); }
    const [p, ds] = tok.split('/');
    const d = ds ? +ds : last;
    if (!(d > 0)) { warn.push(`${label}: bad length in "${raw}"`); continue; }
    last = d;
    if (p === 'r') { /* rest */ } else if (p === '~') { if (out.length) out[out.length - 1].d += d; } else {
      try {
        const notes = p.startsWith('[') ? p.slice(1, -1).split(',').map(nm) : [nm(p)];
        out.push({ b, notes, d, v });
      } catch (e) { warn.push(`${label}: ${e.message}`); }
    }
    b += d;
  }
  return { list: out, len: b };
}

/** Chord tones close-voiced in [lo, lo+12). */
function voice(ch, lo) {
  const set = new Set(ch.ivs.map(i => (ch.root + i) % 12));
  return [...set].map(pc => lo + ((pc - lo) % 12 + 12) % 12).sort((a, b) => a - b);
}
/** Ascending chord tones from the root in octave `oct`, extended up/down by index. */
function toneAt(ch, oct, i) {
  const base = 12 * (oct + 1) + ch.root, n = ch.ivs.length;
  const k = ((i % n) + n) % n, o = Math.floor(i / n);
  return base + ch.ivs[k] + 12 * o;
}
function chordAt(chords, beat) {
  const L = chords.list;
  if (!L.length) return null;
  const b = ((beat % chords.len) + chords.len) % chords.len;
  for (const c of L) if (b >= c.start - 1e-9 && b < c.end - 1e-9) return c;
  return L[L.length - 1];
}
const DRUMV = { o: 0.4, x: 0.72, X: 1 };

// tiny seeded RNG for humanising
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5 >>> 0) / 4294967296); }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }

export function compile(song) {
  if (song._c) return song._c;
  const warn = [], bpb = song.beats || 4, total = song.bars * bpb, spb = 60 / song.bpm;
  const chords = parseChords(song.chords, bpb, warn);
  if (Math.abs(chords.len - total) > 1e-6) warn.push(`chords last ${chords.len} beats, song is ${total}`);
  const evs = [];
  const push = (tr, inst, b, m, d, v) => {
    if (b < 0 || b >= total - 1e-9) return;
    const I = INST[inst];
    if (!I) { warn.push(`unknown instrument ${inst}`); return; }
    evs.push({ b, inst, m, d: d + (tr.tail || 0), v: Math.max(0.05, Math.min(1.4, v * (tr.vel ?? 0.8))), pan: (I.pan || 0) + (tr.pan || 0), rev: (I.rev ?? 0.3) * (tr.rev ?? 1), op: tr.op, drum: tr.type === 'drum' });
  };
  for (const [ti, tr] of song.tracks.entries()) {
    const label = `${song.name || 'song'} track ${ti} (${tr.type} ${[].concat(tr.inst).join('+')})`;
    const [b0, b1] = tr.bars || [0, song.bars];
    const from = b0 * bpb, to = b1 * bpb;
    const inRange = b => b >= from - 1e-9 && b < to - 1e-9;
    const oct = tr.oct ?? 3;
    switch (tr.type) {
      case 'pad':
        for (const ch of chords.list) {
          const s = Math.max(ch.start, from), e = Math.min(ch.end, to);
          if (e <= s) continue;
          for (const m of voice(ch, 12 * (oct + 1) + (tr.lo ?? 2))) push(tr, tr.inst, s, m, e - s, 1);
        }
        break;
      case 'bass': case 'strum': {
        const variants = tr.rhythm.split('|').map(x => x.trim());
        for (let bar = b0; bar < b1; bar++) {
          const pat = variants[(bar - b0) % variants.length], step = bpb / pat.length;
          const onsets = [];
          for (let i = 0; i < pat.length; i++) if (pat[i] !== '.' && pat[i] !== '-') onsets.push(i);
          onsets.forEach((i, k) => {
            const b = bar * bpb + i * step, ch = chordAt(chords, b), nxt = (k + 1 < onsets.length ? onsets[k + 1] : pat.length) * step + bar * bpb;
            const d = (nxt - b) * (tr.gate ?? 0.92), c = pat[i];
            if (tr.type === 'bass') {
              const lo = 12 * (oct + 1) + 4, rootM = lo + ((ch.root - 4 + 12) % 12), bassM = lo + ((ch.bass - 4 + 12) % 12);
              const m = c === 'f' ? rootM + 7 : c === 'o' ? rootM + 12 : c === '3' ? rootM + ch.ivs[1] : bassM;
              push(tr, tr.inst, b, m, d, c === 'X' ? 1.15 : 1);
            } else {
              const notes = voice(ch, 12 * (oct + 1) + (tr.lo ?? 4));
              const ord = c === 'u' ? [...notes].reverse() : notes;
              ord.forEach((m, j) => push(tr, tr.inst, b + j * (tr.spread ?? 0.03), m, d, (c === 'u' ? 0.75 : 1) * (1 - j * 0.05)));
            }
          });
        }
        break;
      }
      case 'arp': {
        const toks = tr.pattern.trim().split(/\s+/), step = tr.step ?? 0.5;
        let k = 0;
        for (let b = from; b < to - 1e-9; b += step, k++) {
          const tk = toks[k % toks.length];
          if (tk === '.') continue;
          const ch = chordAt(chords, b);
          const m = tk === 'b' ? 12 * oct + ch.bass : toneAt(ch, oct, parseInt(tk, 10));
          push(tr, tr.inst, b, m, step * (tr.gate ?? 1.6), k % (tr.accent ?? 1e9) === 0 ? 1.15 : 1);
        }
        break;
      }
      case 'drum': {
        const variants = tr.pat.split('|').map(x => x.trim()), step = tr.step ?? 0.25;
        for (let bar = b0; bar < b1; bar++) {
          const pat = variants[(bar - b0) % variants.length];
          if (Math.abs(pat.length * step - bpb) > 1e-6) { warn.push(`${label}: pattern "${pat}" is ${pat.length * step} beats`); }
          for (let i = 0; i < pat.length; i++) {
            const c = pat[i];
            if (c === '.') continue;
            const v = DRUMV[c] ?? (/\d/.test(c) ? +c / 9 : 0.7), b = bar * bpb + i * step;
            const m = tr.note === 'root' ? 12 * (oct + 1) + chordAt(chords, b).root : tr.note ? nm(tr.note) : 60;
            push(tr, tr.inst, b, m, tr.dur ?? step, v);
          }
        }
        break;
      }
      case 'mel': {
        const mel = parseMel(tr.notes, bpb, warn, label);
        const insts = [].concat(tr.inst), shifts = [].concat(tr.shift ?? 0);
        for (const at of [].concat(tr.at ?? 0)) {
          if (at + mel.len / bpb > song.bars + 1e-6) warn.push(`${label}: phrase at bar ${at} runs past the song end`);
          for (const n of mel.list) {
            insts.forEach((inst, j) => {
              const sh = shifts[j] ?? shifts[0];
              for (const m of n.notes) push(tr, inst, at * bpb + n.b, m + sh, n.d * (tr.gate ?? 0.95), n.v * (j ? (tr.dblVel ?? 0.8) : 1));
            });
          }
        }
        break;
      }
      default: warn.push(`${label}: unknown type`);
    }
  }
  // humanise + to seconds
  const r = rng(hashStr(song.name || 'x'));
  for (const e of evs) {
    let b = e.b;
    if (song.swing && Math.abs((b % 1) - 0.5) < 1e-6) b += song.swing * 0.5;
    e.t = Math.max(0, b * spb + (r() - 0.5) * (e.drum ? 0.006 : 0.014));
    e.d = e.d * spb;
    e.v *= 0.93 + r() * 0.14;
  }
  evs.sort((a, b) => a.t - b.t);
  song._c = { events: evs, len: total * spb, warn };
  return song._c;
}

/** Plays a compiled song through its own Channel; loops seamlessly (tails ring over the seam). */
export class SongPlayer {
  constructor(eng, song, bus = 'music', { loop = true, gain = 1, fadeIn = 0, at = null } = {}) {
    this.eng = eng; this.song = song; this.c = compile(song); this.loop = loop;
    const g = gain * (song.gain ?? 1);
    this.ch = new Channel(eng, eng.buses[bus], fadeIn ? 0 : g);
    if (fadeIn) this.ch.fade(g, fadeIn);
    this.t0 = at ?? eng.now() + 0.08;
    this.i = 0; this.n = 0; this.done = false;
    eng.add(this);
  }
  get length() { return this.c.len; }
  run(tEnd) {
    const ev = this.c.events, L = this.c.len, now = this.eng.offline ? 0 : this.eng.now();
    if (!ev.length || this.done) return;
    for (let guard = 0; guard < 5000; guard++) {
      if (this.i >= ev.length) {
        if (!this.loop) { this.done = true; this.eng.remove(this); this.onEnd?.(); return; }
        this.i = 0; this.n++;
      }
      const e = ev[this.i], t = this.t0 + this.n * L + e.t;
      if (t > tEnd) return;
      this.i++;
      if (t < now - 0.03) continue;                                       // fell behind (tab hidden): skip, don't pile up
      INST[e.inst].play(this.eng, this.ch.route(e.pan, e.rev), Math.max(t, now), e.m, e.d, e.v, e.op || {});
    }
  }
  setGain(g, sec = 0.6) { this.ch.fade(g * (this.song.gain ?? 1), sec); }
  stop(fade = 1.5) {
    if (this.stopped) return;
    this.stopped = true;
    this.ch.fade(0, fade);
    const kill = () => { this.done = true; this.eng.remove(this); };
    if (this.eng.offline) kill(); else setTimeout(kill, fade * 1000 + 30);
    this.ch.dispose(fade + 6);
  }
}
