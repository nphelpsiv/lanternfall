// Lanternfall - the game's audio front door. Owns the engine and decides what plays:
// the theme on the title screen, each location's music + ambience, battle music when the mood turns,
// fanfares for epic moments, and sound effects for everything the Dungeon Master does on screen.

import { AudioEngine, Channel } from './engine.js';
import { SongPlayer } from './score.js';
import { TITLE, BATTLE, FANFARE_FULL, FANFARE_SHORT, LOCATION_SONGS, ALL_SONGS } from './songs.js';
import { AmbScene, RECIPES, INDOORS } from './ambience.js';
import { playSfx, resolveSfx } from './sfx.js';
import { LOCATIONS } from '../data/world.js';

const BAD_STATUS = /poison|curse|sleep|stun|weak|slow|burn|frozen|freez|fear|scare|sick|tired|blind|confus|charm|hex|bleed|sad|lost/i;

export class GameAudio {
  constructor() {
    this.eng = new AudioEngine();
    this.vol = { music: 0.7, amb: 0.7, sfx: 0.8 };
    this.last = new Map();
    this.mood = 'calm';
  }
  /** Build the audio graph. Safe to call early: until the page is clicked the context may wait, suspended. */
  init() {
    if (this.eng.ready) { this.eng.unlock(); return true; }
    try { this.eng.init(); } catch (e) { console.warn('audio unavailable', e); return false; }
    if (!this.eng.ready) return false;
    this.sfxCh = new Channel(this.eng, this.eng.buses.sfx, 1);
    this.setVolumes(this.vol);
    const unlock = () => this.eng.unlock();
    for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, unlock, { capture: true });
    this.eng.unlock();
    return true;
  }
  get ready() { return this.eng.ready; }

  setVolumes({ music = this.vol.music, amb = this.vol.amb, sfx = this.vol.sfx } = {}) {
    this.vol = { music, amb, sfx };
    if (!this.ready) return;
    this.eng.setVolume('music', music); this.eng.setVolume('fan', Math.min(1, music * 1.15));
    this.eng.setVolume('amb', amb); this.eng.setVolume('sfx', sfx);
  }

  // ---------------------------------------------------------------- music
  playMusic(key, song, fade = 2.5) {
    if (!this.ready) return;
    if (this.musicKey === key && this.music && !this.music.stopped) return;
    this.music?.stop(fade);
    this.musicKey = key;
    this.music = song ? new SongPlayer(this.eng, song, 'music', { fadeIn: fade * 0.6, at: this.eng.now() + Math.min(1, fade * 0.3) }) : null;
  }
  /** Title screen: the main theme, no ambience. Keeps playing through character creation. */
  title() {
    this.init();
    this.mood = 'calm';
    this.playMusic('title', TITLE, 1);
    this.amb?.stop(2); this.amb = null; this.ambKey = null; this.locId = null;
  }
  stopAll(fade = 1.5) { this.music?.stop(fade); this.music = null; this.musicKey = null; this.amb?.stop(fade); this.amb = null; this.ambKey = null; }

  /** Entering (or restoring into) a location: crossfade its music and soundscape. */
  location(id, { time = 'night', weather = 'clear' } = {}) {
    id = LOCATIONS[id]?.like || id;                 // the "on the road" stretches borrow their region's music + sounds
    if (!this.init()) return;
    this.locId = id;
    if (this.mood === 'battle') this.playMusic('battle', BATTLE, 1.5);
    else this.playMusic(id, LOCATION_SONGS[id], 2.5);
    if (this.ambKey !== id) {
      this.amb?.stop(2.5);
      this.amb = new AmbScene(this.eng, RECIPES[id] || [], { time, weather, indoors: INDOORS.has(id), fadeIn: 3 });
      this.ambKey = id;
    } else { this.amb.setTime(time); this.amb.setWeather(weather); }
  }
  setTime(time) { this.amb?.setTime(time); }
  setWeather(w) { this.amb?.setWeather(w); }
  setMood(m) {
    const was = this.mood;
    this.mood = m;
    if (!this.ready || !this.locId) return;
    if (m === 'battle' && was !== 'battle') this.playMusic('battle', BATTLE, 0.8);
    else if (was === 'battle' && m !== 'battle') this.playMusic(this.locId, LOCATION_SONGS[this.locId], 3);
  }

  /** The heroic phrase. 'full' for a new region or a big victory, 'short' for double sixes. */
  fanfare(kind = 'full') {
    if (!this.init()) return;
    const now = performance.now();
    if (now - (this.lastFan || 0) < 8000) return;
    this.lastFan = now;
    const song = kind === 'short' ? FANFARE_SHORT : FANFARE_FULL;
    this.eng.duck('B', 0.28, 0.15);
    const p = new SongPlayer(this.eng, song, 'fan', { loop: false, at: this.eng.now() + 0.05 });
    clearTimeout(this.fanTimer);
    this.fanTimer = setTimeout(() => this.eng.duck('B', 1, 1.2), Math.max(1, p.length - (kind === 'short' ? 1.6 : 3)) * 1000);
  }

  /** Narration is speaking: tuck music + ambience under the voice. */
  speaking(on) {
    if (!this.ready) return;
    clearTimeout(this.speakTimer);
    if (on) this.eng.duck('A', 0.5, 0.25);
    else this.speakTimer = setTimeout(() => this.eng.duck('A', 1, 0.9), 600);   // gaps between lines stay tucked
  }

  // ---------------------------------------------------------------- effects
  sfx(name, opts = {}) {
    if (!this.ready) return false;
    const k = resolveSfx(name);
    if (!k) return false;
    const now = performance.now();
    if (now - (this.last.get(k) || 0) < (opts.gap ?? 150)) return false;   // don't stack identical sounds
    this.last.set(k, now);
    return playSfx(this.eng, this.sfxCh, k, opts);
  }
  /** Sounds for a DM event as the play screen runs it. */
  onEvent(ev) {
    if (!ev || !this.ready) return;
    const s = (n, o) => this.sfx(n, o);
    switch (ev.type) {
      case 'anim': {
        const map = { attack: 'swish', cast: 'cast', hurt: 'hit', faint: 'faint', revive: 'revive', jump: 'jump', spin: 'spin', celebrate: 'celebrate', sleep: 'emote_zzz', tremble: 'tremble', bow: 'bow', wave: 'wave' };
        if (map[ev.kind]) s(map[ev.kind]);
        break;
      }
      case 'effect': s(ev.kind); break;
      case 'emote': s('emote_' + ev.kind); break;
      case 'damage': s('hit', { gap: 250 }); break;
      case 'heal': s('heal', { gap: 400 }); break;
      case 'revive': s('revive', { gap: 400 }); break;
      case 'item_add': s('item'); break;
      case 'item_remove': s('item_remove'); break;
      case 'gold': s((ev.amount || 0) >= 0 ? 'gold' : 'gold_lose'); break;
      case 'xp': s('xp', { delay: 0.1 }); break;
      case 'learn_power': s('learn'); break;
      case 'status_add': s(BAD_STATUS.test(ev.kind || ev.text || '') ? 'status_bad' : 'status_good'); break;
      case 'status_remove': s('status_good'); break;
      case 'shard': s('shard'); break;
      case 'shake': s('rumble'); break;
      case 'time': this.setTime(ev.kind); break;
      case 'weather': this.setWeather(ev.kind || 'clear'); break;
      case 'fanfare': this.fanfare('full'); break;
      case 'sound': if (/fanfare|triumph|victory/i.test(ev.kind || '')) this.fanfare('full'); else s(ev.kind); break;
      default: break;
    }
  }

  /** For the Music Room: audition any track by key. */
  preview(key) {
    if (!this.init()) return;
    if (key === 'fanfare' || key === 'fanfare_short') { this.lastFan = 0; this.fanfare(key === 'fanfare' ? 'full' : 'short'); return; }
    this.playMusic('preview:' + key, ALL_SONGS[key], 1);
  }
}
